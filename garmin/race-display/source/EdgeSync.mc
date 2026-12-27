import Toybox.Application;
import Toybox.Communications;
import Toybox.Cryptography;
import Toybox.Lang;
import Toybox.StringUtil;
import Toybox.System;

// Con Bluetooth aún no disponible, el Edge puede responder en la propia
// llamada sin entregar el tercer argumento. El método enlazado guarda el
// número de esta petición, incluso si ya se inició otra al volver a la página.
class EdgeSyncReply {
    private var target as EdgeSync;
    private var requestId as Number;

    function initialize(sync as EdgeSync,id as Number) {
        target=sync;
        requestId=id;
    }

    function onResponse(code as Number,body as Communications.ContentType?) as Void {
        target.receive(code,body,requestId);
    }
}

// La descarga sólo se inicia al pintar el campo antes de START. El callback
// deja el mensaje en espera. La vista vuelve a comprobar el reloj antes de
// decodificar, guardar o confirmar, incluso si la respuesta llega tarde.
class EdgeSync {
    const ENDPOINT="https://tmubzjoozqrkszrailbc.supabase.co/rest/v1/rpc/tactikvelo_edge_pull_v1";
    // Clave publicable del mismo proyecto que config.js. La autorización del
    // dispositivo viaja exclusivamente en el cuerpo privado del POST.
    const API_KEY="sb_publishable_QNgAauN2-w67v8iSaXlVqA_FpDupgBI";
    static const ACTIVE="edgeActive";
    static const A="edgePlanA";
    static const B="edgePlanB";
    private var token as String = "";
    private var owner as String = "";
    private var serial as Number = 0;
    private var pending as Boolean = false;
    private var sentAt as Number = 0;
    private var tries as Number = 0;
    private var waitMs as Number = 0;
    private var ack as String = "";
    private var attemptDue as Boolean = true;
    var incoming as Dictionary?;
    var local as Boolean = false;
    var label as String = "CONECTANDO";
    var confirmed as Boolean = false;

    // Clave de 128 bits de configuración y revisión UUID, nunca el ID corto
    // TV de tres letras como identidad de una entrega.
    private function validHex(text as String,uuid as Boolean) as Boolean {
        var size=uuid?36:32;
        if(text.length()!=size){return false;}
        var bytes=text.toUtf8Array();
        if(bytes.size()!=size){return false;}
        for(var i=0;i<size;i++){
            var n=bytes[i];
            if(uuid && (i==8 || i==13 || i==18 || i==23)){
                if(n!=45){return false;}
            }else if(!(n>=48 && n<=57) && !(n>=97 && n<=102)){return false;}
        }
        return true;
    }

    function initialize(key as String) {
        var normalized=key.toLower();
        if(!validHex(normalized,false)){label="REVISA LA CLAVE";return;}
        try {
            var hash=new Cryptography.Hash({:algorithm=>Cryptography.HASH_SHA256});
            hash.update(StringUtil.convertEncodedString(normalized,{
                :fromRepresentation=>StringUtil.REPRESENTATION_STRING_HEX,
                :toRepresentation=>StringUtil.REPRESENTATION_BYTE_ARRAY}) as ByteArray);
            owner=StringUtil.convertEncodedString(hash.digest(),{
                :fromRepresentation=>StringUtil.REPRESENTATION_BYTE_ARRAY,
                :toRepresentation=>StringUtil.REPRESENTATION_STRING_HEX}) as String;
            token=normalized;
        } catch(e){label="REVISA EL VINCULO";}
    }

    static function clearCache() as Void {
        // Puede faltar el selector si se interrumpió la primera escritura.
        // Una instalación manual sin copias no gasta ciclos de escritura.
        var keys=[A,B,ACTIVE];
        for(var i=0;i<keys.size();i++){
            try {
                if(Application.Storage.getValue(keys[i])!=null){Application.Storage.deleteValue(keys[i]);}
            } catch(e){}
        }
    }

    function valid(data as Dictionary) as Boolean {
        var rev=data["rev"];
        return rev instanceof String && validHex(rev,true) &&
            data["tv"] instanceof String && data["td"] instanceof String;
    }

    function restore() as Dictionary? {
        if(token.length()==0){return null;}
        try {
            var slot=Application.Storage.getValue(ACTIVE);
            if(!A.equals(slot) && !B.equals(slot)){return null;}
            var copy=Application.Storage.getValue(slot as String);
            if(copy instanceof Dictionary && owner.equals(copy["owner"]) && valid(copy)){return copy;}
        } catch(e){label="ERROR DE MEMORIA";}
        return null;
    }

    private function same(copy as Dictionary?,data as Dictionary) as Boolean {
        return copy!=null && owner.equals(copy["owner"]) &&
            data["rev"].equals(copy["rev"]) && data["tv"].equals(copy["tv"]) &&
            data["td"].equals(copy["td"]);
    }

    // Nunca se sobrescribe la copia activa. Se comprueba la lectura del par
    // completo y sólo después se mueve el selector. Una repetición con el
    // mismo UUID sólo se confirma si coincide byte a byte con lo guardado.
    function store(data as Dictionary) as Boolean {
        if(token.length()==0){return false;}
        try {
            var prev=restore();
            if(prev!=null && data["rev"].equals(prev["rev"])){return same(prev,data);}
            var slot=A.equals(Application.Storage.getValue(ACTIVE))?B:A;
            Application.Storage.setValue(slot,{"owner"=>owner,"rev"=>data["rev"],
                                              "tv"=>data["tv"],"td"=>data["td"]});
            var copy=Application.Storage.getValue(slot);
            if(!(copy instanceof Dictionary) || !same(copy,data)){return false;}
            Application.Storage.setValue(ACTIVE,slot);
            return slot.equals(Application.Storage.getValue(ACTIVE));
        } catch(e){return false;}
    }

    function cancel() as Void {
        incoming=null;
        if(pending){
            pending=false;
            serial++;
            try { Communications.cancelAllRequests(); } catch(e){}
        }
    }

    // Volver a la página permite consultar un plan enviado posteriormente.
    function reopen() as Void {
        cancel();
        if(tries>0){waitMs=5000;}
        tries=0;ack="";attemptDue=true;
    }

    private function retry() as Void {
        attemptDue=tries<3;
        waitMs=tries==1?10000:30000;
    }

    private function unavailable() as Void {
        label=ack.length()>0?"GUARDADO LOCAL":local?"LOCAL SIN RED":"SIN CONEXION";
        ack="";
        retry();
    }

    function post(key as String,revision as String,id as Number) as Void {
        var reply=new EdgeSyncReply(self,id);
        Communications.makeWebRequest(ENDPOINT,{"p_token"=>key,"p_ack"=>revision},{
            :method=>Communications.HTTP_REQUEST_METHOD_POST,
            :headers=>{"Content-Type"=>Communications.REQUEST_CONTENT_TYPE_JSON,"apikey"=>API_KEY},
            :responseType=>Communications.HTTP_RESPONSE_CONTENT_TYPE_JSON
        },reply.method(:onResponse));
    }

    function tick(now as Number) as Void {
        if(token.length()==0 || incoming!=null){return;}
        if(pending){
            if(now-sentAt>=25000){cancel();unavailable();}
            return;
        }
        if(!attemptDue || (waitMs>0 && now-sentAt<waitMs)){return;}
        attemptDue=false;pending=true;sentAt=now;serial++;confirmed=false;
        if(ack.length()==0){tries++;label=local?"LOCAL - BUSCANDO":"BUSCANDO PLAN";}
        try {post(token,ack,serial);}
        catch(e){pending=false;unavailable();}
    }

    function receive(code as Number,body as Communications.ContentType?,id as Number) as Void {
        if(!pending || id!=serial){return;}
        pending=false;
        if(code!=200 || !(body instanceof Dictionary)){unavailable();return;}
        var state=body["state"];
        if("revoked".equals(state)){
            label=local?"LOCAL SIN VINCULO":"REVISA EL VINCULO";
        }else if(ack.length()>0){
            if("ok".equals(state)){label="PLAN GUARDADO";confirmed=true;}
            else if("stale".equals(state)){label="LOCAL - HAY OTRO";retry();}
            else{unavailable();}
        }else if("empty".equals(state)){
            label=local?"PLAN LOCAL":"ESPERANDO PLAN";
            if(!local){retry();}
        }else if("plan".equals(state) && valid(body)){incoming=body;}
        else{label=local?"LOCAL - ERROR":"PLAN INVALIDO";}
        ack="";
    }

    function saved(rev as String) as Void {
        local=true;label="GUARDADO LOCAL";ack=rev;
        waitMs=0;attemptDue=true;
    }
}
