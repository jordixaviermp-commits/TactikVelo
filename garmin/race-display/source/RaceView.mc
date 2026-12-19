import Toybox.Activity;
import Toybox.Application;
import Toybox.Graphics;
import Toybox.Lang;
import Toybox.Math;
import Toybox.WatchUi;

class RaceView extends WatchUi.DataField {
    const NAVY=0x0B111E;
    const VOLT=0xD2FF00;
    const AMBER=0xFF9900;
    const WHITE=0xFFFFFF;
    const GRAY=0xEEF1F5;
    var plan=null;
    var invalid=false;
    var changed=false;
    var verified=false;
    var started=false;
    var elapsed=0.0;
    var progress=0.0;
    var lastProgress=null;
    var lastElapsed=0.0;
    var status="CARGA EL PLAN";
    var delta=null;
    var reference=null;
    var actual=null;
    var powerSamples=[];
    var nextName=null;
    var nextDistance=null;
    var stopIndex=-1;
    var stopEntered=0.0;
    var lastStop=-1;

    function initialize(){ DataField.initialize(); reload(); }

    function reload(){
        var code=Application.Properties.getValue("planCode");
        var p=new RacePlan();
        // El cambio de ajustes nunca sustituye un plan durante una actividad.
        if(started){ changed=true; return; }
        plan=null; invalid=false; verified=false; delta=null; reference=null;
        if(code==null || code.equals("")){status="CARGA EL PLAN";return;}
        try { if(p.load(code)){plan=p;status="REVISA TRAYECTO";}else{invalid=true;status="CODIGO INVALIDO";} }
        catch(e){ invalid=true; status="CODIGO INVALIDO"; }
    }

    function onTimerStart(){ started=true; }
    function onTimerReset(){
        started=false; verified=false; elapsed=0; progress=0; lastProgress=null; lastElapsed=0;
        stopIndex=-1; lastStop=-1; powerSamples=[]; actual=null; nextName=null; nextDistance=null;
        changed=false; reload();
    }

    function suppress(message){delta=null;reference=null;status=message;nextName=null;nextDistance=null;}
    function nearStart(info){
        if(info.currentLocation==null){return false;}
        var xy=info.currentLocation.toDegrees();
        var dy=(xy[0]-plan.lat)*111195.0;
        var dx=(xy[1]-plan.lon)*111195.0*Math.cos(plan.lat*Math.PI/180.0);
        return dx*dx+dy*dy<=150.0*150.0;
    }

    function compute(info){
        if (info.elapsedTime != null){elapsed=info.elapsedTime/1000.0; if(elapsed>0){started=true;}}
        if(plan==null){return;}
        if(info.currentPower==null){powerSamples=[];actual=null;}
        else{
            powerSamples.add(info.currentPower);
            if(powerSamples.size()>3){powerSamples.remove(powerSamples[0]);}
            var sum=0;for(var j=0;j<powerSamples.size();j++){sum+=powerSamples[j];}
            actual=Math.round(sum.toFloat()/powerSamples.size()).toNumber();
        }
        // Usamos la navegación del Garmin. No se sustituye por el odómetro
        // cuando no hay curso, pues los rodeos darían una ventaja ficticia.
        if(info.distanceToDestination==null || info.offCourseDistance==null || info.currentLocationAccuracy==null || info.currentLocationAccuracy<3){suppress("SIN REFERENCIA");return;}
        var left=info.distanceToDestination;
        var d=plan.distance-left;
        if(info.offCourseDistance>35 || left<0 || d < -150 || d>plan.distance+50){suppress("FUERA DE RUTA");return;}
        // Se comprueba el inicio y longitud del curso; la identidad TV se revisa manualmente.
        if(!verified){
            if(elapsed>30 || d>150 || !nearStart(info)){suppress("REVISA TRAYECTO");return;}
            verified=true;
        }
        if(!started){suppress("PLAN LISTO");return;}
        if(info.elapsedTime==null){suppress("SIN RELOJ");return;}
        var dest=info.nameOfDestination;
        if(dest!=null && dest.length()>=5 && dest.substring(0,2).equals("TV") && !dest.substring(0,5).equals("TV"+plan.id)){suppress("TRAYECTO DISTINTO");return;}
        if(d<0){d=0;}if(d>plan.distance){d=plan.distance;}
        // Invalida saltos de tramo o reinicios del curso; mantiene el último punto fiable.
        if(lastProgress!=null){
            var gap=elapsed-lastElapsed;
            if(gap<0 || d<lastProgress-50 || d>lastProgress+50+Math.max(0,gap)*25){suppress("SIN REFERENCIA");return;}
        }
        if(info.elapsedDistance!=null && d>info.elapsedDistance+150){suppress("SIN REFERENCIA");return;}
        progress=d;lastProgress=d;lastElapsed=elapsed;
        // El tiempo consumido en una parada empieza al entrar en su zona y detenerse.
        // El presupuesto se acredita una vez, y se incluye por completo al pasarla.
        if(stopIndex>=0 && (Math.abs(d-plan.rows[stopIndex][0])>25 || (info.currentSpeed!=null && info.currentSpeed>1.5))){lastStop=stopIndex;stopIndex=-1;}
        if(stopIndex<0 && info.currentSpeed!=null && info.currentSpeed<1.0){
            var idx=plan.index(d);var best=-1;
            for(var k=idx;k<=idx+1 && k<plan.rows.size();k++){
                var r=plan.rows[k];if(k>lastStop && r[2]>0 && Math.abs(d-r[0])<=25){best=k;break;}
            }
            if(best>=0){stopIndex=best;stopEntered=elapsed;}
        }
        reference=plan.reference(d,stopIndex,elapsed-stopEntered);
        delta=Math.round(elapsed-reference[0]).toNumber();
        if(delta < -10){status="ADELANTADO";}else if(delta>10){status="RETRASADO";}else{status="EN TIEMPO";}
        nextName=info.nameOfNextPoint;nextDistance=info.distanceToNextPoint;
    }

    function clock(seconds){
        var n=Math.max(0,seconds.toNumber());
        return (n/3600).format("%d")+":"+((n/60)%60).format("%02d")+":"+(n%60).format("%02d");
    }
    function difference(){
        if(delta==null){return "--:--";}
        var n=Math.abs(delta);var m=n/60;
        return (delta<0?"-":delta>0?"+":"")+(m>=60?(m/60).format("%d")+":":"")+(m%60).format("%02d")+":"+(n%60).format("%02d");
    }
    function tint(){return delta==null?GRAY:delta<-10?VOLT:delta>10?AMBER:GRAY;}
    function write(dc,x,y,font,text,color,width){
        // Fuentes nativas legibles; limita los textos largos a su rectángulo.
        while(dc.getTextWidthInPixels(text,font)>width && text.length()>1){text=text.substring(0,text.length()-1);}
        dc.setColor(color,Graphics.COLOR_TRANSPARENT);dc.drawText(x,y,font,text,Graphics.TEXT_JUSTIFY_CENTER|Graphics.TEXT_JUSTIFY_VCENTER);
    }
    function numberFont(dc,text,width,height){
        var fonts=[Graphics.FONT_NUMBER_THAI_HOT,Graphics.FONT_NUMBER_HOT,Graphics.FONT_NUMBER_MEDIUM,Graphics.FONT_NUMBER_MILD,Graphics.FONT_MEDIUM,Graphics.FONT_SMALL];
        for(var i=0;i<fonts.size();i++){var f=fonts[i];if(dc.getTextWidthInPixels(text,f)<=width && dc.getFontHeight(f)<=height){return f;}}
        return Graphics.FONT_XTINY;
    }
    function onUpdate(dc){
        var w=dc.getWidth();var h=dc.getHeight();
        dc.setColor(NAVY,WHITE);dc.clear();
        // La página completa del 850 mide 420x600; los demás diseños disponen de menos espacio.
        if(h<260 || w<250){
            if(h>=70 && w>=280){
                dc.setColor(tint(),Graphics.COLOR_TRANSPARENT);dc.fillRectangle(0,0,w/2,h);
                write(dc,w/4,h/2,numberFont(dc,difference(),w/2-8,h-8),difference(),NAVY,w/2-8);
                write(dc,w*3/4,h/3,Graphics.FONT_XTINY,status,NAVY,w/2-6);
                write(dc,w*3/4,h*2/3,Graphics.FONT_XTINY,plan==null?"TACTIKVELO":"TV"+plan.id+" ESTIM.",NAVY,w/2-6);
            }else{
                dc.setColor(tint(),Graphics.COLOR_TRANSPARENT);dc.fillRectangle(0,0,w,h);
                write(dc,w/2,h/2,Graphics.FONT_SMALL,delta==null?"SIN REF":difference(),NAVY,w-6);
            }return;
        }
        dc.setColor(NAVY,Graphics.COLOR_TRANSPARENT);dc.fillRectangle(0,0,w,h*0.10);
        write(dc,w/2,h*0.05,Graphics.FONT_SMALL,plan==null?"TACTIKVELO":"TACTIKVELO  TV"+plan.id+" ESTIM.",WHITE,w-12);
        dc.setColor(tint(),Graphics.COLOR_TRANSPARENT);dc.fillRectangle(0,h*0.10,w,h*0.35);
        write(dc,w/2,h*0.25,numberFont(dc,difference(),w-18,h*0.28),difference(),NAVY,w-18);
        write(dc,w/2,h*0.40,Graphics.FONT_SMALL,status,NAVY,w-12);
        if(plan==null){write(dc,w/2,h*0.58,Graphics.FONT_SMALL,"Ajustes Connect IQ",NAVY,w-12);return;}
        var km=(progress/1000.0).format("%.1f")+" / "+(plan.distance/1000.0).format("%.1f")+" km";
        write(dc,w/2,h*0.49,Graphics.FONT_SMALL,km,NAVY,w-12);
        dc.setColor(GRAY,Graphics.COLOR_TRANSPARENT);dc.fillRectangle(12,h*0.53,w-24,8);
        dc.setColor(NAVY,Graphics.COLOR_TRANSPARENT);dc.fillRectangle(12,h*0.53,(w-24)*progress/plan.distance,8);
        write(dc,w/4,h*0.60,Graphics.FONT_XTINY,"POTENCIA 3 s · W",NAVY,w/2-6);
        write(dc,w*3/4,h*0.60,Graphics.FONT_XTINY,"MEDIA TRAMO · W",NAVY,w/2-6);
        write(dc,w/4,h*0.70,numberFont(dc,actual==null?"--":actual.format("%d"),w/2-8,h*0.16),actual==null?"--":actual.format("%d"),NAVY,w/2-8);
        write(dc,w*3/4,h*0.70,numberFont(dc,reference==null||reference[1]<0?"--":reference[1].format("%d"),w/2-8,h*0.16),reference==null||reference[1]<0?"--":reference[1].format("%d"),NAVY,w/2-8);
        dc.setColor(NAVY,Graphics.COLOR_TRANSPARENT);dc.fillRectangle(0,h*0.80,w,h*0.20);
        if(!started){write(dc,w/2,h*0.85,Graphics.FONT_SMALL,"OBJETIVO "+clock(plan.total),WHITE,w-12);write(dc,w/2,h*0.94,Graphics.FONT_XTINY,plan.mode.equals("C")?"CENTRAL":"CONSERVADOR",WHITE,w-12);}
        else if(changed){write(dc,w/2,h*0.90,Graphics.FONT_SMALL,"NUEVO PLAN TRAS RESET",WHITE,w-12);}
        else if(reference!=null && nextName!=null && nextDistance!=null){write(dc,w/2,h*0.85,Graphics.FONT_XTINY,"SIGUIENTE PUNTO",WHITE,w-12);write(dc,w/2,h*0.93,Graphics.FONT_SMALL,nextName+" "+(nextDistance/1000.0).format("%.1f")+" km",WHITE,w-12);}
        else if(reference!=null){write(dc,w/2,h*0.86,Graphics.FONT_XTINY,stopIndex>=0?"PARADA PREVISTA":"PROXIMO CONTROL",WHITE,w-12);write(dc,w/2,h*0.94,Graphics.FONT_SMALL,(Math.max(0,reference[2]-progress)/1000.0).format("%.1f")+" km",WHITE,w-12);}
        else{write(dc,w/2,h*0.90,Graphics.FONT_SMALL,"REVISA NAVEGACION",WHITE,w-12);}
    }
}
