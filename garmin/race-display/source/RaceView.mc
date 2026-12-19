import Toybox.Activity;
import Toybox.Application;
import Toybox.Graphics;
import Toybox.Lang;
import Toybox.Math;
import Toybox.Position;
import Toybox.WatchUi;

class RaceView extends WatchUi.DataField {
    const NAVY=0x0B111E;
    const VOLT=0xD2FF00;
    const AMBER=0xFF9900;
    const WHITE=0xFFFFFF;
    const GRAY=0xEEF1F5;
    var plan as RacePlan?;
    var changed as Boolean = false;
    var verified as Boolean = false;
    var started as Boolean = false;
    var paused as Boolean = false;
    var elapsed as Float = 0.0;
    var progress as Float = 0.0;
    var lastProgress as Float?;
    var lastElapsed as Float = 0.0;
    var status as String = "CARGA EL PLAN";
    var delta as Number?;
    var reference as Array<Number or Float>?;
    var actual as Number?;
    var powerSamples as Array<Number> = [0,0,0];
    var powerCount as Number = 0;
    var powerCursor as Number = 0;
    var powerTime as Number?;
    var nextName as String?;
    var nextDistance as Float?;
    var stopIndex as Number = -1;
    var stopEntered as Float = 0.0;
    var lastStop as Number = -1;

    function initialize(){ DataField.initialize(); reload(); }

    function reload() as Void {
        // El cambio de ajustes nunca sustituye un plan durante una actividad.
        if(started){ changed=true; return; }
        var code=Application.Properties.getValue("planCode");
        plan=null;
        verified=false;
        suppress("CARGA EL PLAN");
        if(code==null || code.equals("")){return;}
        var p=new RacePlan();
        if(code instanceof String && p.load(code)){plan=p;status="REVISA TRAYECTO";}
        else{status="CODIGO INVALIDO";}
    }

    function onTimerStart() as Void {
        if(!started){verified=false;}
        started=true; paused=false; clearPower();
    }
    function onTimerPause() as Void {started=true; paused=true; clearPower();}
    function onTimerStop() as Void {paused=true; clearPower();}
    function onTimerResume() as Void {onTimerStart();}
    function onTimerReset() as Void {
        started=false; paused=false; verified=false; elapsed=0.0; progress=0.0;
        lastProgress=null; lastElapsed=0.0; stopIndex=-1; stopEntered=0.0; lastStop=-1;
        clearPower(); changed=false; reload();
    }

    function clearPower() as Void {
        actual=null; powerTime=null; powerCount=0; powerCursor=0;
    }
    function samplePower(power as Number?, ms as Number?) as Void {
        // compute() se invoca cada segundo, incluso fuera de la grabación.
        if(!started || paused || power==null || ms==null){clearPower();return;}
        if(powerTime!=null && (ms<=powerTime || ms-powerTime>1500)){clearPower();}
        powerTime=ms;
        powerSamples[powerCursor]=power;
        powerCursor=(powerCursor+1)%3;
        if(powerCount<3){powerCount++;}
        if(powerCount==3){actual=(powerSamples[0]+powerSamples[1]+powerSamples[2]+1)/3;}
    }

    function suppress(message as String) as Void {
        delta=null;reference=null;status=message;nextName=null;nextDistance=null;
    }

    function nearStart(location as Position.Location, route as RacePlan) as Boolean {
        var xy=location.toDegrees();
        var dy=(xy[0]-route.lat)*111195.0;
        var dx=(xy[1]-route.lon)*111195.0*Math.cos(route.lat*Math.PI/180.0);
        return dx*dx+dy*dy<=150.0*150.0;
    }

    function compute(info as Activity.Info) as Void {
        var ms=info.elapsedTime;
        var timer=info.timerState;
        if(timer==Activity.TIMER_STATE_OFF && started){onTimerReset();}
        if(!started && (timer==Activity.TIMER_STATE_ON || timer==Activity.TIMER_STATE_PAUSED ||
            timer==Activity.TIMER_STATE_STOPPED || (timer==null && ms!=null && ms>0))){onTimerStart();}
        if(timer!=null){paused=timer==Activity.TIMER_STATE_PAUSED || timer==Activity.TIMER_STATE_STOPPED;}
        var route=plan;
        if(route==null){return;}
        samplePower(info.currentPower,ms);
        if(started && (ms==null || ms<0)){suppress("SIN RELOJ");return;}
        elapsed=(started && ms!=null)?ms/1000.0:0.0;

        // Un trayecto incompatible se rechaza incluso ANTES de pulsar START.
        var dest=info.nameOfDestination;
        if(dest!=null && dest.length()>=5 && dest.find("TV")==0 && !(dest.substring(0,5) as String).equals("TV"+route.id)){
            suppress("TRAYECTO DISTINTO");return;
        }
        // El odómetro solo descarta saltos. Nunca sustituye a la navegación.
        var left=info.distanceToDestination;
        var deviation=info.offCourseDistance;
        var gps=info.currentLocationAccuracy;
        var location=info.currentLocation;
        if(left==null || deviation==null || location==null || gps==null || gps<Position.QUALITY_USABLE){
            suppress("SIN REFERENCIA");return;
        }
        var d=route.distance-left;
        if(deviation<0 || deviation>35 || left<0 || d < -150){suppress("FUERA DE RUTA");return;}
        var recorded=info.elapsedDistance;
        if(!verified || !started){
            // Permite que el GPS tarde en fijar la salida, pero no validar desde
            // mitad de la ruta ni al regresar al origen de una ruta circular.
            if(d>150 || !nearStart(location,route) || (elapsed>30 && (recorded==null || recorded>150))){
                suppress("REVISA TRAYECTO");return;
            }
            if(!started){suppress("PLAN LISTO");return;}
        }
        if(d<0){d=0.0;}
        if(lastProgress!=null){
            var gap=elapsed-lastElapsed;
            if(gap<0 || d<lastProgress-50 || d>lastProgress+50+gap*25){suppress("SIN REFERENCIA");return;}
        }
        if(recorded!=null && d>recorded+150){suppress("SIN REFERENCIA");return;}
        var currentStop=stopIndex>=0?stopIndex:lastStop;
        if(currentStop>=0 && d<route.rows[currentStop][0]-25){suppress("SIN REFERENCIA");return;}
        verified=true;
        progress=d;lastProgress=d;lastElapsed=elapsed;
        var speed=info.currentSpeed;
        // Acredita la parada una vez. Al reanudar, conserva la referencia
        // de salida aunque el GPS siga unos metros antes del control.
        if(stopIndex>=0 && (Math.abs(d-route.rows[stopIndex][0])>25 || (speed!=null && speed>1.5))){
            lastStop=stopIndex;stopIndex=-1;
        }
        if(stopIndex<0 && ((speed!=null && speed<1.0) || (speed==null && timer==Activity.TIMER_STATE_PAUSED))){
            var idx=route.index(d);
            for(var k=idx;k<=idx+1 && k<route.rows.size();k++){
                var r=route.rows[k];
                if(k>lastStop && r[2]>0 && Math.abs(d-r[0])<=25){stopIndex=k;stopEntered=elapsed;break;}
            }
        }
        var ref=route.reference(d,stopIndex,elapsed-stopEntered);
        if(stopIndex<0 && lastStop>=0 && d<=route.rows[lastStop][0]){
            var prev=route.rows[lastStop];
            ref=[prev[1]+prev[2],prev[3],route.rows[lastStop+1][0]];
        }
        reference=ref;
        var diff=Math.floor(elapsed-ref[0]+0.5).toNumber();
        delta=diff;
        if(diff < -10){status="ADELANTADO";}else if(diff>10){status="RETRASADO";}else{status="EN TIEMPO";}
        nextName=info.nameOfNextPoint;nextDistance=info.distanceToNextPoint;
    }

    function clock(seconds as Number) as String {
        var n=seconds<0?0:seconds;
        return (n/3600).format("%d")+":"+((n/60)%60).format("%02d")+":"+(n%60).format("%02d");
    }
    function difference() as String {
        if(delta==null){return "--:--";}
        var n=delta.abs();var m=n/60;
        return (delta<0?"-":delta>0?"+":"")+(m>=60?(m/60).format("%d")+":":"")+(m%60).format("%02d")+":"+(n%60).format("%02d");
    }
    function tint() as Number {return delta==null?GRAY:delta<-10?VOLT:delta>10?AMBER:GRAY;}
    function write(dc as Graphics.Dc,x as Numeric,y as Numeric,font as Graphics.FontType,text as String,color as Number,width as Numeric) as Void {
        // Fuentes nativas legibles; limita los textos largos a su rectángulo.
        while(dc.getTextWidthInPixels(text,font)>width && text.length()>1){text=text.substring(0,text.length()-1) as String;}
        dc.setColor(color,Graphics.COLOR_TRANSPARENT);dc.drawText(x,y,font,text,Graphics.TEXT_JUSTIFY_CENTER|Graphics.TEXT_JUSTIFY_VCENTER);
    }
    function numberFont(dc as Graphics.Dc,text as String,width as Numeric,height as Numeric) as Graphics.FontType {
        var fonts = [Graphics.FONT_NUMBER_THAI_HOT,Graphics.FONT_NUMBER_HOT,Graphics.FONT_NUMBER_MEDIUM,Graphics.FONT_NUMBER_MILD,Graphics.FONT_MEDIUM,Graphics.FONT_SMALL] as Array<Graphics.FontType>;
        for(var i=0;i<fonts.size();i++){var f=fonts[i];if(dc.getTextWidthInPixels(text,f)<=width && dc.getFontHeight(f)<=height){return f;}}
        return Graphics.FONT_XTINY;
    }
    function onUpdate(dc as Graphics.Dc) as Void {
        var route=plan, ref=reference, nextD=nextDistance, nextN=nextName;
        var w=dc.getWidth();var h=dc.getHeight();
        dc.setColor(NAVY,WHITE);dc.clear();
        // La página completa del 850 mide 420x600; los demás diseños disponen de menos espacio.
        if(h<260 || w<250){
            if(h>=70 && w>=280){
                dc.setColor(tint(),Graphics.COLOR_TRANSPARENT);dc.fillRectangle(0,0,w/2,h);
                write(dc,w/4,h/2,numberFont(dc,difference(),w/2-8,h-8),difference(),NAVY,w/2-8);
                write(dc,w*3/4,h/3,Graphics.FONT_XTINY,status,NAVY,w/2-6);
                write(dc,w*3/4,h*2/3,Graphics.FONT_XTINY,route==null?"TACTIKVELO":"TV"+route.id+" ESTIM.",NAVY,w/2-6);
            }else{
                dc.setColor(tint(),Graphics.COLOR_TRANSPARENT);dc.fillRectangle(0,0,w,h);
                write(dc,w/2,h/2,Graphics.FONT_SMALL,delta==null?"SIN REF":difference(),NAVY,w-6);
            }return;
        }
        dc.setColor(NAVY,Graphics.COLOR_TRANSPARENT);dc.fillRectangle(0,0,w,h*0.10);
        write(dc,w/2,h*0.05,Graphics.FONT_SMALL,route==null?"TACTIKVELO":"TACTIKVELO  TV"+route.id+" ESTIM.",WHITE,w-12);
        dc.setColor(tint(),Graphics.COLOR_TRANSPARENT);dc.fillRectangle(0,h*0.10,w,h*0.35);
        write(dc,w/2,h*0.25,numberFont(dc,difference(),w-18,h*0.28),difference(),NAVY,w-18);
        write(dc,w/2,h*0.40,Graphics.FONT_SMALL,status,NAVY,w-12);
        if(route==null){write(dc,w/2,h*0.58,Graphics.FONT_SMALL,"Ajustes Connect IQ",NAVY,w-12);return;}
        var current=(started && ref==null)?"--":(progress/1000.0).format("%.1f");
        var km=current+" / "+(route.distance/1000.0).format("%.1f")+" km";
        write(dc,w/2,h*0.49,Graphics.FONT_SMALL,km,NAVY,w-12);
        dc.setColor(GRAY,Graphics.COLOR_TRANSPARENT);dc.fillRectangle(12,h*0.53,w-24,8);
        if(ref!=null){dc.setColor(NAVY,Graphics.COLOR_TRANSPARENT);dc.fillRectangle(12,h*0.53,(w-24)*progress/route.distance,8);}
        write(dc,w/4,h*0.60,Graphics.FONT_XTINY,"POTENCIA 3 s · W",NAVY,w/2-6);
        write(dc,w*3/4,h*0.60,Graphics.FONT_XTINY,"MEDIA TRAMO · W",NAVY,w/2-6);
        write(dc,w/4,h*0.70,numberFont(dc,actual==null?"--":actual.format("%d"),w/2-8,h*0.16),actual==null?"--":actual.format("%d"),NAVY,w/2-8);
        write(dc,w*3/4,h*0.70,numberFont(dc,ref==null||ref[1]<0?"--":ref[1].format("%d"),w/2-8,h*0.16),ref==null||ref[1]<0?"--":ref[1].format("%d"),NAVY,w/2-8);
        dc.setColor(NAVY,Graphics.COLOR_TRANSPARENT);dc.fillRectangle(0,h*0.80,w,h*0.20);
        if(!started){write(dc,w/2,h*0.85,Graphics.FONT_SMALL,"OBJETIVO "+clock(route.total),WHITE,w-12);write(dc,w/2,h*0.94,Graphics.FONT_XTINY,route.mode.equals("C")?"CENTRAL":"CONSERVADOR",WHITE,w-12);}
        else if(changed){write(dc,w/2,h*0.90,Graphics.FONT_SMALL,"NUEVO PLAN TRAS RESET",WHITE,w-12);}
        else if(ref!=null && progress>=route.distance){write(dc,w/2,h*0.90,Graphics.FONT_SMALL,"META",WHITE,w-12);}
        else if(ref!=null && stopIndex<0 && nextN!=null && nextD!=null && nextD>=0){write(dc,w/2,h*0.85,Graphics.FONT_XTINY,"SIGUIENTE PUNTO",WHITE,w-12);write(dc,w/2,h*0.93,Graphics.FONT_SMALL,nextN+" "+(nextD/1000.0).format("%.1f")+" km",WHITE,w-12);}
        else if(ref!=null){write(dc,w/2,h*0.86,Graphics.FONT_XTINY,stopIndex>=0?"PARADA PREVISTA":"PROXIMO CONTROL",WHITE,w-12);write(dc,w/2,h*0.94,Graphics.FONT_SMALL,(Math.max(0,ref[2]-progress)/1000.0).format("%.1f")+" km",WHITE,w-12);}
        else{write(dc,w/2,h*0.90,Graphics.FONT_SMALL,"REVISA NAVEGACION",WHITE,w-12);}
    }
}
