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
    var studio as DisplaySettings = new DisplaySettings();
    var studioInvalid as Boolean = false;
    var heart as Number?;
    var cadence as Number?;
    var speedNow as Float?;
    var altitudeNow as Float?;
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
        plan=null;studio=new DisplaySettings();studioInvalid=false;
        verified=false;
        suppress("CARGA EL PLAN");
        if(code==null || code.equals("")){return;}
        var p=new RacePlan();
        if(code instanceof String && p.load(code)){plan=p;status="REVISA TRAYECTO";}
        else{status="CODIGO INVALIDO";}
        var config=Application.Properties.getValue("displayCode");
        if(plan!=null && config!=null && !config.equals("")){
            if(!(config instanceof String) || !studio.load(config, p)){studioInvalid=true;}
        }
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
        heart=info.currentHeartRate;cadence=info.currentCadence;
        speedNow=info.currentSpeed;altitudeNow=info.altitude;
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
    // No recortar cifras o sus unidades: una duración truncada puede significar otra cosa.
    // Si ni la fuente mínima cabe se muestra un guion, no un número parcial.
    function writeValue(dc as Graphics.Dc,x as Numeric,y as Numeric,text as String,color as Number,width as Numeric,height as Numeric) as Void {
        var font=numberFont(dc,text,width,height);
        if(dc.getTextWidthInPixels(text,font)>width || dc.getFontHeight(font)>height){
            text="--";font=Graphics.FONT_XTINY;
        }
        if(dc.getTextWidthInPixels(text,font)>width || dc.getFontHeight(font)>height){return;}
        dc.setColor(color,Graphics.COLOR_TRANSPARENT);
        dc.drawText(x,y,font,text,Graphics.TEXT_JUSTIFY_CENTER|Graphics.TEXT_JUSTIFY_VCENTER);
    }
    function writeSummary(dc as Graphics.Dc,x as Numeric,y as Numeric,text as String,color as Number,width as Numeric,height as Numeric) as Void {
        var font=Graphics.FONT_XTINY;
        if(dc.getTextWidthInPixels(text,font)>width || dc.getFontHeight(font)>height){return;}
        dc.setColor(color,Graphics.COLOR_TRANSPARENT);
        dc.drawText(x,y,font,text,Graphics.TEXT_JUSTIFY_CENTER|Graphics.TEXT_JUSTIFY_VCENTER);
    }
    static function displayTier(w as Numeric,h as Numeric) as Number {
        if(h<290 || w<220){return 0;}
        if(h<380 || w<250){return 1;}
        return 2;
    }
    function fieldLabel(id as Number) as String {
        var labels=["","PULSO · ppm","CADENCIA · rpm","VELOCIDAD · km/h","ALTITUD · m","RESTANTE · km","TRANSCURRIDO"];
        return labels[id];
    }
    function fieldValue(id as Number) as String {
        if(id==1){return heart==null?"--":heart.format("%d");}
        if(id==2){return cadence==null?"--":cadence.format("%d");}
        if(id==3){return speedNow==null?"--":(speedNow*3.6).format("%.1f");}
        if(id==4){return altitudeNow==null?"--":altitudeNow.format("%.0f");}
        if(id==5){return plan==null||reference==null?"--":(Math.max(0,plan.distance-progress)/1000.0).format("%.1f");}
        if(id==6){return started?clock(elapsed.toNumber()):"--";}
        return "";
    }
    function pair(dc as Graphics.Dc, x as Numeric, y as Numeric, width as Numeric, height as Numeric, label as String, value as String, color as Number) as Void {
        write(dc,x,y+height*0.20,Graphics.FONT_XTINY,label,color,width-8);
        writeValue(dc,x,y+height*0.65,value,color,width-8,height*0.54);
    }
    function cueDistance(typ as Number) as String {
        if(reference==null||studioInvalid){return "--";}
        var d=studio.nextCue(typ,progress);
        if(d==null){return "--";}
        var gap=Math.max(0,d-progress);
        return gap<1000?gap.format("%.0f")+" m":(gap/1000.0).format("%.1f")+" km";
    }
    function onUpdate(dc as Graphics.Dc) as Void {
        var route=plan, ref=reference;
        var w=dc.getWidth();var h=dc.getHeight();
        var bg=studio.dark?NAVY:WHITE;var ink=studio.dark?WHITE:NAVY;
        var accent=studio.dark?VOLT:NAVY;
        dc.setColor(ink,bg);dc.clear();
        // La configuración completa se muestra en una pantalla de un único campo.
        var tier=displayTier(w,h);
        if(tier==0){
            dc.setColor(tint(),Graphics.COLOR_TRANSPARENT);dc.fillRectangle(0,0,w,h);
            var value=delta==null?"SIN REF":difference();
            writeValue(dc,w/2,h/2,value,NAVY,w-8,h-8);
            return;
        }
        // Pantallas completas estrechas: prioridad a desfase, potencia, controles y objetivo.
        // Las opciones adicionales y el perfil gráfico se reservan al formato amplio.
        if(tier==1){
            write(dc,w/2,h*0.045,Graphics.FONT_XTINY,route==null?"TACTIKVELO":"TACTIKVELO TV"+route.id+" ESTIM.",ink,w-12);
            dc.setColor(tint(),Graphics.COLOR_TRANSPARENT);dc.fillRectangle(0,h*0.09,w,h*0.29);
            write(dc,w/2,h*0.125,Graphics.FONT_XTINY,"DIFERENCIA PLAN",NAVY,w-12);
            writeValue(dc,w/2,h*0.23,difference(),NAVY,w-16,h*0.18);
            write(dc,w/2,h*0.34,Graphics.FONT_XTINY,status,NAVY,w-12);
            if(route==null){write(dc,w/2,h*0.60,Graphics.FONT_SMALL,"Ajustes Connect IQ",ink,w-12);return;}
            pair(dc,w/4,h*0.39,w/2,h*0.18,"POTENCIA 3 s",actual==null?"--":actual.format("%d"),ink);
            pair(dc,w*3/4,h*0.39,w/2,h*0.18,"MEDIA TRAMO",ref==null||ref[1]<0?"--":ref[1].format("%d"),ink);
            pair(dc,w/4,h*0.59,w/2,h*0.18,"PROX. COMIDA",cueDistance(15),ink);
            pair(dc,w*3/4,h*0.59,w/2,h*0.18,"PROX. AGUA",cueDistance(32),ink);
            writeSummary(dc,w/2,h*0.83,"OBJETIVO "+clock(route.total),ink,w-12,h*0.07);
            var compactBottom=studioInvalid?"REVISA CONFIG. TD1":changed?"NUEVOS AJUSTES TRAS RESET":ref==null?"REVISA NAVEGACION":(progress/1000.0).format("%.1f")+" / "+(route.distance/1000.0).format("%.1f")+" km";
            writeSummary(dc,w/2,h*0.95,compactBottom,studioInvalid?AMBER:ink,w-12,h*0.09);
            return;
        }
        write(dc,w/2,h*0.045,Graphics.FONT_SMALL,route==null?"TACTIKVELO":"TACTIKVELO TV"+route.id+" ESTIM.",ink,w-12);
        dc.setColor(tint(),Graphics.COLOR_TRANSPARENT);dc.fillRectangle(0,h*0.09,w,h*0.22);
        write(dc,w/2,h*0.12,Graphics.FONT_XTINY,"DIFERENCIA PLAN",NAVY,w-12);
        writeValue(dc,w/2,h*0.205,difference(),NAVY,w-18,h*0.13);
        write(dc,w/2,h*0.285,Graphics.FONT_XTINY,status,NAVY,w-12);
        if(route==null){write(dc,w/2,h*0.50,Graphics.FONT_SMALL,"Ajustes Connect IQ",ink,w-12);return;}
        pair(dc,w/4,h*0.31,w/2,h*0.15,"POTENCIA 3 s · W",actual==null?"--":actual.format("%d"),ink);
        pair(dc,w*3/4,h*0.31,w/2,h*0.15,"MEDIA TRAMO · W",ref==null||ref[1]<0?"--":ref[1].format("%d"),ink);
        var current=ref==null?"--":(progress/1000.0).format("%.1f");
        writeSummary(dc,w/2,h*0.48,current+" / "+(route.distance/1000.0).format("%.1f")+" km",ink,w-12,h*0.045);
        dc.setColor(GRAY,Graphics.COLOR_TRANSPARENT);dc.fillRectangle(12,h*0.505,w-24,4);
        if(ref!=null){dc.setColor(accent,Graphics.COLOR_TRANSPARENT);dc.fillRectangle(12,h*0.505,(w-24)*Math.min(1.0,progress/route.distance),4);}
        var lower=0.53;
        if(studio.profile.size()==24 && !studioInvalid){
            dc.setColor(accent,Graphics.COLOR_TRANSPARENT);
            for(var i=1;i<24;i++){
                dc.drawLine(12+(w-24)*(i-1)/23,h*(0.62-0.08*studio.profile[i-1]/35.0),12+(w-24)*i/23,h*(0.62-0.08*studio.profile[i]/35.0));
            }
            if(ref!=null){var mark=12+(w-24)*Math.min(1.0,progress/route.distance);dc.drawLine(mark,h*0.53,mark,h*0.63);}
            lower=0.64;
        }
        var a=studio.fields[0];var b=studio.fields[1];
        var extraHeight=(a==0 && b==0)?0.0:0.11;
        if(a!=0){pair(dc,b==0?w/2:w/4,h*lower,b==0?w:w/2,h*extraHeight,fieldLabel(a),fieldValue(a),ink);}
        if(b!=0){pair(dc,a==0?w/2:w*3/4,h*lower,a==0?w:w/2,h*extraHeight,fieldLabel(b),fieldValue(b),ink);}
        lower+=extraHeight;
        pair(dc,w/4,h*lower,w/2,h*0.125,"PROX. COMIDA",cueDistance(15),ink);
        pair(dc,w*3/4,h*lower,w/2,h*0.125,"PROX. AGUA",cueDistance(32),ink);
        // Keep the objective present on all user profiles.
        writeSummary(dc,w/2,h*0.90,"OBJETIVO "+clock(route.total),ink,w-12,h*0.065);
        var bottom=studioInvalid?"REVISA CONFIG. TD1":changed?"NUEVOS AJUSTES TRAS RESET":ref==null?(started?"REVISA NAVEGACION":(route.mode.equals("C")?"CENTRAL":"CONSERVADOR")):progress>=route.distance?"META":"CONTROL "+(Math.max(0,ref[2]-progress)/1000.0).format("%.1f")+" km";
        if(!studioInvalid && !changed && ref!=null && progress<route.distance && stopIndex<0){
            var control=route.reference(ref[2],-1,0);
            bottom=bottom+" · "+clock(control[0].toNumber());
        }
        writeSummary(dc,w/2,h*0.966,bottom,studioInvalid?AMBER:ink,w-12,h*0.065);
    }
}
