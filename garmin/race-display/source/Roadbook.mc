import Toybox.Application;
import Toybox.Graphics;
import Toybox.Lang;
import Toybox.Math;
import Toybox.System;
import Toybox.WatchUi;

// El Edge gestiona los deslizamientos y los toques fuera del perfil.
class RoadbookInput extends WatchUi.InputDelegate {
    private var book as Roadbook;
    function initialize(value as Roadbook) {
        InputDelegate.initialize();
        book=value;
    }
    function onTap(event as WatchUi.ClickEvent) as Boolean {
        var xy=event.getCoordinates();
        if(!book.tap(xy[0],xy[1],System.getTimer())){return false;}
        WatchUi.requestUpdate();
        return true;
    }
}

class Roadbook {
    // IDs estables para que un cambio de previsión K1 no mueva la marca
    // de consumo a otra toma. 0..159 = cue, 160..319 = índice K1.
    private var checked as Array<Number> = [];
    private var logged as Array<Number> = [];
    private var fixed as Array<Number> = [];
    var keys as Array<Number> = [];
    private var positions as Array<Number> = [];
    private var products as Array<Number> = [];
    private var indexed as Boolean = false;
    private var manual as Boolean = false;
    private var visible as Boolean = false;
    private var top as Number = 0;
    private var bottom as Number = 0;
    private var mode as Number = -1;
    private var opened as Number = 0;
    private var autoAt as Number = 0;
    private var page as Number = -1;
    private var firstRow as Number = 0;
    private var total as Number = 0;
    private var passed as Number = 0;
    private const NAVY=0x0A111D;
    private const LIME=0xC2FF19;

    function reset() as Void {
        checked=[];logged=[];fixed=[];keys=[];positions=[];products=[];
        indexed=false;mode=-1;total=0;passed=0;
        compact();
    }
    function compact() as Void {
        top=0;bottom=0;visible=false;manual=false;page=-1;
    }
    function tappable() as Boolean {return bottom>0;}

    // Esta proyección no adelanta el reloj ni confirma consumo. La primera
    // posición utiliza el intervalo vivo, las siguientes el intervalo completo.
    static function project(v as RaceView,route as RacePlan,spec as WorkPlan,
                            at as Float,first as Boolean) as Float {
        var ms=first?v.intake.limitMs(spec)-v.intake.ageMs:
            (spec.mode==2?spec.everyMin:(spec.backupMin<10?10:spec.backupMin))*60000;
        var point=route.afterMoving(at,ms/1000.0);
        if(spec.mode==1 && !(first && v.intake.missing)){
            var kj=first?v.intake.remainingKj(spec,v.workKj):spec.everyKj.toFloat();
            var powerAt=spec.distanceForWork(at,kj);
            var earliest=route.afterMoving(at,first?(600000-v.intake.ageMs)/1000.0:600.0);
            if(powerAt<earliest){powerAt=earliest;}
            if(powerAt<point){point=powerAt;}
        }
        return point;
    }

    // Distancia observada cuando se lanzó cada aviso dinámico, nunca se
    // recalcula desde la velocidad actual. El signo conserva el modo estimado.
    function sample(v as RaceView) as Void {
        if(v.intake.count<=logged.size() || !v.studio.liveFood()){return;}
        var m=v.progress.toNumber();
        while(logged.size()<v.intake.count && logged.size()<160){
            logged.add(v.estimated?-m-1:m);
        }
    }

    function marked(id as Number) as Boolean {
        return id>=0 && id<320 && checked.size()>id/30 && (checked[id/30] & (1<<(id%30)))!=0;
    }
    private function toggle(id as Number) as Void {
        if(id<0 || id>=320){return;}
        var slot=id/30;
        while(checked.size()<=slot){checked.add(0);}
        checked[slot]=checked[slot] ^ (1<<(id%30));
    }
    function tap(x as Number,y as Number,now as Number) as Boolean {
        if(bottom==0 || x<0 || x>=420 || y<0 || y>=600){return false;}
        if(!visible){
            if(y<top || y>=bottom || manual){return false;}
            manual=true;page=-1;
        }else if(y<94){
            compact();autoAt=now;return true;
        }else if(y>=514){
            if(x<140){page=firstRow<6?0:firstRow-6;}
            else if(x>=280){if(firstRow+6<total){page=firstRow+6;}}
            else{page=-1;}
        }else{
            // Solo se modifica el estado local de la fila que se llegó a pintar.
            var row=(y-94)/70;
            if(row>=keys.size() || keys[row]<0){return true;}
            toggle(keys[row]);
        }
        manual=true;opened=now;autoAt=now;
        return true;
    }

    // TD3 R y los puntos W coincidentes con una recarga son paradas,
    // no tomas. Una fracción de bidón Q/H en ese mismo metro sí es una toma.
    private function refill(v as RaceView,r as RacePlan,d as Number) as Boolean {
        var stops=v.studio.stops;
        for(var i=0;i<stops.size() && stops[i][1]<=d;i++){
            if(stops[i][1]==d){return true;}
        }
        var k=r.index(d);
        return r.rows[k][0]==d && r.rows[k][2]>0;
    }
    private function build(v as RaceView,r as RacePlan) as Void {
        if(indexed){return;}
        var live=v.studio.liveFood();
        var cues=v.studio.cues;
        var food=0;
        for(var i=0;i<cues.size();i++){
            var c=cues[i];
            if(c[0]==27 || (c[0]==32 && refill(v,r,c[1])) || (c[0]==15 && live)){continue;}
            if(c[0]==15){food++;}
            fixed.add(i+256*(c[0]==15?food:0));
        }
        var spec=v.studio.work;
        total=fixed.size()+(spec!=null && spec.mode!=0?spec.count:0);
        keys=[-1,-1,-1,-1,-1,-1];
        positions=[0,0,0,0,0,0];products=[0,0,0,0,0,0];
        indexed=true;
    }
    private function centerPage(v as RaceView) as Void {
        var n=0;
        if(v.started){
            while(n<fixed.size() && v.studio.cues[fixed[n]%256][1]<=v.progress){n++;}
        }
        passed=n+logged.size();
        var start=passed>2?passed-2:0;
        if(start+6>total){start=total>6?total-6:0;}
        firstRow=page>=0?page:start;
    }
    function draw(dc as Graphics.Dc,v as RaceView) as Boolean {
        var r=v.plan;
        var now=System.getTimer();
        if(mode<0){
            var pref=Application.Properties.getValue("roadbookMode");
            mode=pref instanceof Number?pref:0;
            autoAt=now;
        }
        if(mode==2 || r==null || v.studioInvalid || v.changed ||
            (v.studio.cues.size()==0 && !v.studio.liveFood())){
            compact();return false;
        }
        if(v.alertActive() || v.turnKind()!=0){
            compact();autoAt=now;return false;
        }
        var layout=v.strategyMode();
        top=!v.started?257:layout==1?264:layout==2?314:326;
        bottom=v.started?558:424;
        if(!manual && (!v.started || v.paused || v.finishTime!=null || v.stopIndex>=0)){
            autoAt=now;visible=false;
        }
        if(mode==1 && !manual && !visible && now-autoAt>=60000){
            visible=true;opened=now;autoAt=now;page=-1;
        }
        if(!manual && !visible){return false;}
        if(now-opened>=(manual?25000:7000)){
            compact();return false;
        }
        collect(v,r);
        visible=true;
        paint(dc,v);
        return true;
    }

    // Mezcla de dos secuencias ya ordenadas. No se guarda una segunda
    // copia del plan ni se proyectan eventos posteriores a la página visible.
    private function liveAt(v as RaceView,r as RacePlan,index as Number,prev as Float) as Float {
        if(index<logged.size()){
            var old=logged[index];
            return (old<0?-old-1:old).toFloat();
        }
        var spec=v.studio.work;
        if(spec==null || spec.mode==0 || index>=spec.count){return r.distance+1.0;}
        var first=index==logged.size();
        return Roadbook.project(v,r,spec,first?v.progress:prev,first);
    }
    function collect(v as RaceView,r as RacePlan) as Void {
        build(v,r);
        centerPage(v);
        var i=0,j=0;
        var at=liveAt(v,r,0,v.progress);
        for(var h=0;h<6;h++){keys[h]=-1;}
        for(var n=0;n<firstRow+6 && n<total;n++){
            var d=i<fixed.size()?v.studio.cues[fixed[i]%256][1]:r.distance+2;
            var dynamic=at<d;
            // Tras un reenganche, un aviso ya emitido puede quedar por
            // delante del GPS. Sigue perteneciendo al historial.
            if(n<passed){dynamic=j<logged.size() && (i>=passed-logged.size() || at<d);}
            if(i>=fixed.size()){dynamic=true;}
            if(n>=firstRow){
                var index=n-firstRow;
                keys[index]=dynamic?160+j:fixed[i]%256;
                products[index]=dynamic?j:fixed[i]/256-1;
                positions[index]=dynamic?at.toNumber():d;
            }
            if(dynamic){j++;at=liveAt(v,r,j,at);}
            else{i++;}
        }
    }
    private function row(dc as Graphics.Dc,v as RaceView,n as Number,product as Number,d as Number) as Void {
        var index=n-firstRow;
        var id=keys[index];
        var done=marked(id);
        var past=n<passed;
        var next=n==passed && !done && v.finishTime==null;
        var cy=129+70*index;
        var color=next?NAVY:done?LIME:past?0xA6B4C7:0xFFFFFF;
        v.rect(dc,0,cy-35,420,69,next?LIME:past?NAVY:0x152335);
        dc.setColor(color,Graphics.COLOR_TRANSPARENT);
        dc.setPenWidth(3);
        dc.drawRectangle(14,cy-13,26,26);
        if(done){
            dc.drawLine(18,cy,25,cy+7);
            dc.drawLine(25,cy+7,36,cy-7);
        }
        dc.setPenWidth(1);
        var label=product>=0 && product<v.studio.portions.size()?
            v.portionLabel(v.studio.portions[product],0):id>=160?"COMIDA":v.cueTitle(v.studio.cues[id][0]);
        v.writeSummary(dc,163,cy-11,label,color,225,34);
        if(done){v.rect(dc,58,cy-12,210,2,color);}
        var tag=done?"TOMADA":past?"PASADA":next?"SIGUIENTE":"PENDIENTE";
        v.writeSummary(dc,163,cy+17,tag,color,225,23);
        var pos=RaceView.formatDistance(d);
        if(id>=160){
            var k=id-160;
            if(!past || (k<logged.size() && logged[k]<0)){pos="~"+pos;}
            if(!past && v.plan!=null && d>=v.plan.distance){pos="SIN KM";}
        }
        v.writeSummary(dc,346,cy,pos,color,142,32);
    }
    private function paint(dc as Graphics.Dc,v as RaceView) as Void {
        v.rect(dc,0,0,420,600,NAVY);
        v.rect(dc,0,0,420,56,LIME);
        var title="TOMAS";
        if(total>0){
            var last=firstRow+6>total?total:firstRow+6;
            title+=" "+(firstRow+1).format("%d")+"-"+last.format("%d")+"/"+total.format("%d");
        }
        v.writeSummary(dc,131,28,title,NAVY,250,42);
        v.rect(dc,267,8,2,40,NAVY);
        v.writeSummary(dc,344,28,"VOLVER",NAVY,140,38);
        var hint=v.estimated?"PLAN ESTIMADO":"TOCA PARA MARCAR O DESMARCAR";
        v.writeSummary(dc,210,75,hint,0xFFFFFF,410,28);
        v.rect(dc,0,94,420,420,0x394659);
        if(total>0){
            for(var i=0;i<6 && keys[i]>=0;i++){row(dc,v,firstRow+i,products[i],positions[i]);}
        }
        else{v.writeSummary(dc,210,285,"SIN TOMAS",0xFFFFFF,390,40);}
        v.rect(dc,0,514,420,86,NAVY);
        v.rect(dc,140,514,140,86,0x1D3044);
        v.writeSummary(dc,70,557,"ANTES",firstRow==0?0x7D8B9C:0xFFFFFF,130,38);
        v.writeSummary(dc,210,557,"AHORA",LIME,130,38);
        v.writeSummary(dc,350,557,"DESPUES",firstRow+6>=total?0x7D8B9C:0xFFFFFF,130,38);
    }
}
