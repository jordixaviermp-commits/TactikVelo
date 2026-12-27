import Toybox.Lang;
import Toybox.Math;

// Bloque K1 opcional. Los nudos compactos guardan [metros, kJ, ...].
// A igual distancia, el trabajo previsto es independiente del tiempo real.
class WorkPlan {
    var mode as Number = 0;
    var firstKj as Number = 0;
    var everyKj as Number = 0;
    var firstMin as Number = 0;
    var everyMin as Number = 0;
    var backupMin as Number = 0;
    var count as Number = 0;
    var budget as Number = 0;
    var points as Array<Number> = [];

    function plannedKj(d as Float) as Float {
        var last=points.size()-2;
        if(d<=0){return 0.0;}
        if(d>=points[last]){return points[last+1].toFloat();}
        var i=0, hi=last;
        while(hi-i>2){
            var mid=((i+hi)/4)*2;
            if(points[mid]<=d){i=mid;}else{hi=mid;}
        }
        var fraction=(d-points[i])/(points[i+2]-points[i]);
        return points[i+1]+fraction*(points[i+3]-points[i+1]);
    }

    // Proyección visual sobre la misma curva K1. Una meseta no adelanta la toma.
    function distanceForWork(d as Float,remaining as Float) as Float {
        if(remaining<=0){return d;}
        var target=plannedKj(d)+remaining;
        for(var i=2;i<points.size();i+=2){
            var gain=points[i+1]-points[i-1];
            if(gain>0 && points[i+1]>=target){
                return points[i-2]+(target-points[i-1])*(points[i]-points[i-2])/gain;
            }
        }
        return points[points.size()-2].toFloat();
    }
}

// TD1 y TD2 usan W para agua. TD3 separa bebida (D) y recarga (R).
class DisplaySettings {
    // v63. Escala vertical del perfil completo en metros y fuente de avisos.
    // Los TD anteriores no incluyen la amplitud en metros.
    var relief as Number = 0;
    var fitAlerts as Boolean = false;
    var alertSourceSet as Boolean = false;
    var feeds as Array<Number> = [];
    var work as WorkPlan?;
    var layout as Number = 0;
    var climbRanges as Array<Number> = [];
    // Sin Y1 se conservan los cuatro ajustes locales de Connect IQ.
    var race66 as Array<Number> = [];
    var climb66 as Array<Number> = [0,16,17,18,19];
    var xcm66 as Array<Number> = [0,9];
    var titles as Dictionary<Number,String> = {};
    function climbName(idx as Number) as String {
        var title=titles.get(idx);
        return title==null?"":title;
    }
    // Buscar la siguiente cima en O(log n), también en recorridos muy largos.
    private function upperTop(list as Array<Number>,d as Float,stride as Number) as Number {
        var lo=0,hi=list.size()/stride;
        while(lo<hi){
            var mid=(lo+hi)/2;
            if(list[mid*stride+stride-1]<=d){lo=mid+1;}else{hi=mid;}
        }
        return lo*stride;
    }
    function activeClimb(d as Float) as Number {
        if(layout<2){return -1;}
        var i=upperTop(climbRanges,d,2);
        return i<climbRanges.size() && d>=climbRanges[i]?i:-1;
    }
    function nextTop(d as Float) as Number? {
        var i=upperTop(climbRanges,d,2);
        if(i<climbRanges.size()){return climbRanges[i+1];}
        var j=upperTop(summits,d,1);
        return j<summits.size()?summits[j]:null;
    }
    var mapFields as Array<Number> = [0,1,2];
    var fields as Array<Number> = [0,0];
    var dark as Boolean = true;
    var splitWater as Boolean = false;
    var profile as Array<Number> = [];
    // v62. Una entrada por aviso F o por índice de aviso de trabajo.
    // 1 gel, 2 sólido, 3 bebida, 4 mixto, 5 comida. ZZ indica HC desconocidos.
    var portions as Array<Number> = [];
    var cues as Array<Array<Number>> = [];
    // R, S, P y X en TD1/TD2 son marcas visuales, fuera de la cola de avisos.
    var stops as Array<Array<Number>> = [];
    var ascent as Array<Number> = [];
    var knots as Array<Number> = [];
    var summits as Array<Number> = [];

    // El decodificador conserva el cursor fuera de la pila. Publicar los datos
    // solo tras validar todas las secciones mantiene atómica la actualización.
    function load(code as String, route as RacePlan) as Boolean {
        var reader=new DisplayDecoder();
        if(!reader.header(code,route)){return false;}
        if(!reader.climbs() || reader.lastTitle>=reader.data.climbRanges.size()){return false;}
        if(!reader.strategy()){return false;}
        if(!reader.reminders()){return false;}
        if(!reader.terrain()){return false;}
        if(!reader.peaks()){return false;}
        var data=reader.data;
        relief=data.relief;fitAlerts=data.fitAlerts;alertSourceSet=data.alertSourceSet;
        feeds=data.feeds;
        layout=data.layout;climbRanges=data.climbRanges;work=data.work;
        race66=data.race66;climb66=data.climb66;xcm66=data.xcm66;titles=data.titles;
        mapFields=data.mapFields;splitWater=data.splitWater;fields=data.fields;
        dark=data.dark;profile=data.profile;portions=data.portions;cues=data.cues;ascent=data.ascent;
        knots=data.knots;summits=data.summits;stops=data.stops;
        return true;
    }
    function liveFood() as Boolean {
        var spec=work;
        return spec!=null && spec.mode!=0;
    }
    function ascentRemaining(d as Float, distance as Number) as Number? {
        var last=ascent.size()-1;
        if(last<1 || distance<=0){return null;}
        if(d<=0){return ascent[last];}
        if(d>=distance){return 0;}
        var index=0;
        var fraction=0.0;
        if(knots.size()>0){
            while(index+1<last && knots[index+1]<=d){index++;}
            fraction=(d-knots[index])/(knots[index+1]-knots[index]);
        }else{
            var position=23.0*d/distance;
            index=Math.floor(position).toNumber();
            if(index>=last){return 0;}
            fraction=position-index;
        }
        var completed=ascent[index]+fraction*(ascent[index+1]-ascent[index]);
        return Math.floor(ascent[last]-completed+0.5).toNumber();
    }
    function climbsRemaining(d as Float) as Number? {
        if(ascent.size()<2){return null;}
        return summits.size()-upperTop(summits,d,1);
    }
    function nextCue(typ as Number, d as Float) as Number? {
        for(var i=0;i<cues.size();i++){var c=cues[i];if(c[0]==typ && c[1]>=d){return c[1];}}
        return null;
    }

    // El aviso AGUA de un relleno sigue en la banda, sin duplicar la gota.
    function profileDrink(d as Float,rows as Array<Array<Number>>) as Number? {
        var j=0,k=0;
        for(var i=0;i<cues.size();i++){
            var c=cues[i];
            if(c[1]<d || c[0]==15 || c[0]==27){continue;}
            if(c[0]==32){
                while(j<stops.size() && stops[j][1]<c[1]){j++;}
                if(j<stops.size() && stops[j][1]==c[1]){continue;}
                while(k<rows.size() && rows[k][0]<c[1]){k++;}
                if(k<rows.size() && rows[k][0]==c[1] && rows[k][2]>0){continue;}
            }
            return c[1];
        }
        return null;
    }
}

// Cada etapa vuelve al mismo marco pequeño. Ninguna guarda el texto
// ni referencias al lector después de terminar la carga.
class DisplayDecoder {
    var lastTitle as Number = -1;
    var data as DisplaySettings = new DisplaySettings();
    private var chars as Array<Number> = [];
    private var start as Number = 0;
    private var end as Number = 0;
    private var distance as Number = 0;
    private var td2 as Boolean = false;
    private var td3 as Boolean = false;
    private var compactView as Boolean = false;
    private var hasTerrain as Boolean = false;

    function header(code as String,route as RacePlan) as Boolean {
        var n=code.length();
        td2=code.find("TD2")==0;
        td3=code.find("TD3")==0;
        if(n<13 || n>837 || (!td2 && !td3 && code.find("TD1")!=0) ||
            !(code.substring(3,6) as String).equals(route.id)){return false;}
        chars=code.toUtf8Array();
        if(chars.size()!=n){return false;}
        var sum=0;
        for(var i=0;i<n;i++){
            var c=chars[i];
            if(c>=48 && c<=57){chars[i]=c-48;}
            else if(c>=65 && c<=90){chars[i]=c-55;}
            else{return false;}
            if(i<n-3){sum=(sum*31+c)%46656;}
        }
        if(value(chars,n-3,3)!=sum || chars[6]>8 || chars[7]>8 ||
            (chars[6]!=0 && chars[6]==chars[7]) || (chars[8]!=13 && chars[8]!=21) || chars[9]>2){return false;}
        distance=route.distance;
        start=chars[9]==1?34:10;
        end=n-3;
        if(chars[9]==2){
            if(td3 || end<12){return false;}
            var count=value(chars,10,2);
            if(count<25 || count>192){return false;}
            start=12+count;
        }
        if(end<start){return false;}
        data.splitWater=td3;
        data.fields=[chars[6],chars[7]];
        data.dark=chars[8]==13;
        for(var j=(chars[9]==2?12:10);j<start;j++){data.profile.add(chars[j]);}
        // J + propietario (0 campo, 1 FIT) + amplitud en metros (3 cifras base 36).
        if(start<end && chars[start]==19){
            if(td3 || start+5>end || chars[start+1]>1){return false;}
            data.alertSourceSet=true;
            data.fitAlerts=chars[start+1]==1;
            data.relief=value(chars,start+2,3);
            if(data.relief>15000 || (data.relief>0 && data.profile.size()==0)){return false;}
            start+=5;
        }
        if(start<end && chars[start]==22){
            if(td3 || start+4>end){return false;}
            var band=[chars[start+1],chars[start+2],chars[start+3]];
            if(band[0]>7 || band[1]>7 || band[2]>7 || band[0]==band[1] ||
               band[1]==band[2] || band[0]==band[2]){return false;}
            data.mapFields=band;
            start+=4;
        }
        if(start<end && chars[start]==34){
            if(td3 || start+15>end || chars[start+1]!=1){return false;}
            start+=2;
            data.climb66=[];data.xcm66=[];
            if(!slots(data.race66,4,15) || !slots(data.climb66,5,20) ||
               !slots(data.xcm66,2,15)){return false;}
            return titles(code);
        }
        return true;
    }

    private function slots(dest as Array<Number>,count as Number,limit as Number) as Boolean {
        var mask=0;
        for(var i=0;i<count;i++){
            var id=chars[start];
            start++;
            if(id>limit || (mask & (1<<id))!=0){return false;}
            dest.add(id);mask=mask | (1<<id);
        }
        return true;
    }
    // El índice de activeClimb apunta al primer metro del par [pie,cima].
    private function titles(code as String) as Boolean {
        var extra="0ZÁÉÍÓÚÀÈÒÏÜÑÇ'-·.";
        var count=value(chars,start,2);
        start+=2;
        for(var i=0;i<count;i++){
            if(start+3>end){return false;}
            var key=value(chars,start,2)*2;
            var len=chars[start+2];
            start+=3;
            if(len==0 || start+len>end || data.titles.hasKey(key)){return false;}
            var title="";
            var stop=start+len;
            while(start<stop){
                var c=chars[start];
                if(c==35){
                    start++;
                    if(start>=stop || chars[start]>=extra.length()){return false;}
                    title+=extra.substring(chars[start],chars[start]+1) as String;
                }else if(c==0){title+=" ";}
                else{title+=code.substring(start,start+1) as String;}
                start++;
            }
            data.titles.put(key,title);
            if(key>lastTitle){lastTitle=key;}
        }
        return true;
    }

    function climbs() as Boolean {
        if(start==end || chars[start]!=31){return true;}
        if(td3 || start+4>end){return false;}
        var view=chars[start+1];
        if(view<1 || view>6){return false;}
        compactView=view>=4;
        data.layout=compactView?view-3:view;
        if(compactView){return compactClimbs();}
        var count=value(chars,start+2,2);
        start+=4;
        if(count>40 || start+8*count>end){return false;}
        var lastTop=0;
        for(var k=0;k<count;k++){
            var foot=value(chars,start,4),top=value(chars,start+4,4);
            if(foot<lastTop || top<=foot || top>distance){return false;}
            data.climbRanges.add(foot);data.climbRanges.add(top);lastTop=top;start+=8;
        }
        return true;
    }

    private function compactClimbs() as Boolean {
        if(start+5>end){return false;}
        var step=positionStep(chars[start+2]);
        var count=value(chars,start+3,2);
        start+=5;
        if(step==0 || count<1 || start+2*count>end){return false;}
        var prevUnits=0;var lastTop=0;
        for(var k=0;k<count;k++){
            var gap=readDelta(chars,start,end);
            if(gap==null){return false;}
            var len=readDelta(chars,gap[1],end);
            if(len==null){return false;}
            var footUnits=prevUnits+gap[0],topUnits=footUnits+len[0];
            var foot=expandPosition(footUnits,step,distance);
            var top=expandPosition(topUnits,step,distance);
            if(foot<lastTop || top<=foot || top>distance){return false;}
            data.climbRanges.add(foot);data.climbRanges.add(top);lastTop=top;prevUnits=topUnits;start=len[1];
        }
        return true;
    }

    function strategy() as Boolean {
        if(start==end || chars[start]!=20){return true;}
        if(td3){return false;}
        var spec=readWork(start);
        if(spec==null){return false;}
        data.work=spec;
        start+=23+4*spec.points.size();
        return true;
    }

    // Leer directamente las referencias de la tabla sin duplicarla en memoria.
    private function readPortions() as Boolean {
        if(td3 || start+4>end){return false;}
        var n=value(chars,start+1,2),size=chars[start+3];
        var first=start+4;
        var entries=size>0?size:n;
        var index=first+3*entries;
        var next=size>0?index+n:index;
        if(n<1 || n>160 || size>n || next>end){return false;}
        for(var i=0;i<entries;i++){
            var tag=chars[first+3*i];
            if(tag<1 || tag>5){return false;}
        }
        for(var j=0;j<n;j++){
            var k=size>0?chars[index+j]:j;
            if(k>=entries){return false;}
            data.portions.add(value(chars,first+3*k,3));
        }
        start=next;
        return true;
    }

    private function portionsMatch() as Boolean {
        var count=data.portions.size();
        if(count==0){return true;}
        var fixed=0;
        for(var j=0;j<data.cues.size();j++){
            if(data.cues[j][0]==15){fixed++;}
        }
        var spec=data.work;
        if(spec!=null && spec.mode!=0){return fixed==0 && count==spec.count;}
        return fixed==count;
    }

    function reminders() as Boolean {
        if(start<end && chars[start]==23 && !readPortions()){return false;}
        var cueEnd=start;
        // TD2 exige terreno A o B. TD3 permite omitirlo y solo admite B.
        while(cueEnd<end){
            var tag=chars[cueEnd];
            if((td2 && tag==10) || ((td2 || td3) && tag==11)){break;}
            cueEnd+=5;
        }
        if(cueEnd>end || (cueEnd-start)/5>160 || (td2 && cueEnd==end)){return false;}
        // Tipos en base 36 entre D y X. Una máscara por metro evita añadir
        // variables locales al lector de v58 con cada nuevo tipo de marca.
        var last=-1;var seen=0;
        for(var k=start;k<cueEnd;k+=5){
            var typ=chars[k];var d=value(chars,k+1,4);
            if(d<last || d>=distance){return false;}
            var feed=(typ==30 && data.alertSourceSet);
            var stop=!td3 && (typ==28 || typ==27 || typ==25 || typ==33 || feed);
            if(!stop && typ!=15 && !(td3?(typ==13 || typ==27):(typ==32 || typ==26 || typ==17))){return false;}
            if(d!=last){seen=0;}
            // P, R y X son estados mutuamente excluyentes de la misma agua.
            var bit=1<<((stop && typ!=28 && !feed)?12:typ-13);
            if((seen & bit)!=0){return false;}
            seen=seen | bit;
            if(feed){data.feeds.add(d);data.stops.add([28,d]);}
            else if(stop){data.stops.add([typ,d]);}
            else{data.cues.add([typ,d]);}
            last=d;
        }
        start=cueEnd;
        return portionsMatch();
    }

    function terrain() as Boolean {
        if(start==end){return true;}
        hasTerrain=true;
        // A: 24 puntos equidistantes. B: pares distancia/ascenso adaptativos.
        var adaptive=chars[start]==11;
        if(start+3>end){return false;}
        var size=adaptive?value(chars,start+1,2):24;
        var offset=start+(adaptive?3:1);
        var suffix=offset+size*(adaptive?8:4);
        if(size<2 || size>56 || suffix>=end){return false;}
        var lastAscent=-1;
        var previous=-1;
        for(var j=0;j<size;j++){
            if(adaptive){
                var point=value(chars,offset,4);
                if(point<=previous || (j==0 && point!=0) || (j==size-1 && point!=distance)){return false;}
                data.knots.add(point);
                previous=point;
                offset+=4;
            }
            var meters=value(chars,offset,4);
            if(meters<lastAscent || (j==0 && meters!=0)){return false;}
            data.ascent.add(meters);
            lastAscent=meters;
            offset+=4;
        }
        start=suffix;
        return true;
    }

    function peaks() as Boolean {
        if(!hasTerrain){return start==end;}
        var suffix=start;
        var ranges=data.climbRanges;
        var tops=data.summits;
        if(chars[suffix]==16){ // G: cimas compartidas con los rangos V compactos.
            if(td3 || !compactView || ranges.size()==0 || suffix+1!=end){return false;}
            for(var j=1;j<ranges.size();j+=2){tops.add(ranges[j]);}
        }else if(chars[suffix]==14){ // E: lista de cimas delta-codificada.
            if(td3 || suffix+4>end){return false;}
            var step=positionStep(chars[suffix+1]);
            var count=value(chars,suffix+2,2);
            var at=suffix+4;
            if(step==0 || count<1 || at+count>end){return false;}
            var units=0;var lastTop=0;
            for(var j=0;j<count;j++){
                var delta=readDelta(chars,at,end);
                if(delta==null || delta[0]==0){return false;}
                units+=delta[0];at=delta[1];
                var top=expandPosition(units,step,distance);
                if(top<=lastTop || top>distance){return false;}
                tops.add(top);lastTop=top;
            }
            if(at!=end){return false;}
        }else{
            if(chars[suffix]!=12 || suffix+3>end){return false;}
            var count=value(chars,suffix+1,2);
            if(count>160 || suffix+3+count*4!=end){return false;}
            var lastTop=0;
            for(var i=suffix+3;i<end;i+=4){
                var summit=value(chars,i,4);
                if(summit<=lastTop || summit>distance){return false;}
                tops.add(summit);lastTop=summit;
            }
        }
        return true;
    }

    // Leer en un objeto temporal. Un TD dañado nunca sustituye parte
    // de una estrategia válida y un TD antiguo elimina K al cargarlo.
    private function readWork(i as Number) as WorkPlan? {
        if(i+23>end || chars[i+1]!=1){return null;}
        var spec=new WorkPlan();
        spec.mode=chars[i+2];
        spec.firstKj=value(chars,i+3,3);
        spec.everyKj=value(chars,i+6,3);
        spec.firstMin=value(chars,i+9,2);
        spec.everyMin=value(chars,i+11,2);
        spec.backupMin=value(chars,i+13,2);
        spec.count=value(chars,i+15,2);
        spec.budget=value(chars,i+17,4);
        var size=value(chars,i+21,2);
        i+=23;
        if(spec.mode>2 || spec.firstKj<1 || spec.firstKj>3000 || spec.everyKj<1 || spec.everyKj>3000 ||
           spec.firstMin<1 || spec.firstMin>180 || spec.everyMin<1 || spec.everyMin>180 ||
           spec.backupMin<1 || spec.backupMin>180 || spec.count>160 || (spec.mode==0 && spec.count!=0) ||
           spec.budget>99999 || size<2 || size>40 || i+8*size>end){return null;}
        var previous=-1, lastKj=0;
        for(var j=0;j<size;j++){
            var d=value(chars,i,4), kj=value(chars,i+4,4);
            if(d<=previous || kj<lastKj || (j==0 && (d!=0 || kj!=0))){return null;}
            spec.points.add(d);spec.points.add(kj);
            previous=d;lastKj=kj;i+=8;
        }
        if(previous!=distance){return null;}
        return spec;
    }
    // v55: pasos de cuantización y enteros variables, idénticos al emisor web.
    private function positionStep(index as Number) as Number {
        if(index==0){return 1;}if(index==1){return 5;}if(index==2){return 10;}
        if(index==3){return 25;}if(index==4){return 50;}return 0;
    }
    private function expandPosition(units as Number,step as Number,distance as Number) as Number {
        if(units<0 || units>(distance+step-1)/step){return -1;}
        var pos=units*step;
        return pos>distance?distance:pos;
    }
    private function readDelta(chars as Array<Number>,at as Number,end as Number) as Array<Number>? {
        var n=0,factor=1;
        for(var k=0;k<5 && at<end;k++){
            var digit=chars[at];at++;
            n+=(digit%18)*factor;
            if(digit<18){
                if(k>0 && digit==0){return null;}
                return [n,at];
            }
            factor*=18;
        }
        return null;
    }
    private function value(chars as Array<Number>,i as Number,n as Number) as Number {
        var out=0;for(var j=i;j<i+n;j++){out=out*36+chars[j];}return out;
    }
}
