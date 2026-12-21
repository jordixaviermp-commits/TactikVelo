import Toybox.Activity;
import Toybox.Application;
import Toybox.Graphics;
import Toybox.Lang;
import Toybox.Math;
import Toybox.Position;
import Toybox.System;
import Toybox.WatchUi;

class RaceView extends WatchUi.DataField {
    const NAVY=0x0B111E;
    const VOLT=0xD2FF00;
    const AMBER=0xFF9900;
    const WHITE=0xFFFFFF;
    const GRAY=0xEEF1F5;
    var plan as RacePlan?;
    var replay as RaceReplay?;
    var finishTime as Number?;
    var finishDelta as Number?;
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
    var averageSpeed as Float?;
    var measuredMeters as Float?;
    var hasClock as Boolean = false;
    var npSamples as Array<Number> = [];
    var npCursor as Number = 0;
    var npSize as Number = 0;
    var npSum as Number = 0;
    var npFourth as Float = 0.0;
    var npWindows as Number = 0;
    var npIncomplete as Boolean = false;
    var npStarted as Boolean = false;
    var powerSamples as Array<Number> = [0,0,0];
    var powerCount as Number = 0;
    var powerCursor as Number = 0;
    var powerTime as Number?;
    var powerTimer as Number?;
    var nextName as String?;
    var nextDistance as Float?;
    var stopIndex as Number = -1;
    var stopEntered as Float = 0.0;
    var lastStop as Number = -1;

    function initialize(){ DataField.initialize(); reload(); }

    function reload() as Void {
        // El ajuste durante una salida real se difiere hasta el reinicio.
        if(started && replay==null){changed=true;return;}
        loadMode(true);
    }

    function resetMeasures() as Void {
        started=false;paused=false;verified=false;changed=false;
        elapsed=0.0;progress=0.0;lastProgress=null;lastElapsed=0.0;
        stopIndex=-1;stopEntered=0.0;lastStop=-1;
        averageSpeed=null;measuredMeters=null;hasClock=false;
        heart=null;cadence=null;speedNow=null;altitudeNow=null;
        npFourth=0.0;npWindows=0;npIncomplete=false;npStarted=false;
        clearPower();clearWindow();finishTime=null;finishDelta=null;
        suppress("CARGA EL PLAN");
    }

    function loadMode(allowReplay as Boolean) as Void {
        resetMeasures();
        plan=null;studio=new DisplaySettings();studioInvalid=false;replay=null;
        var kind=Application.Properties.getValue("raceMode");
        var code=Application.Properties.getValue("planCode");
        var config=Application.Properties.getValue("displayCode");
        if(allowReplay && kind instanceof Number && (kind==1 || kind==2)){
            var situation=Application.Properties.getValue("raceScenario");
            var rate=Application.Properties.getValue("replaySpeed");
            var sim=new RaceReplay(kind,situation instanceof Number?situation:0,rate instanceof Number?rate:60);
            replay=sim;
            if(kind==2){code=sim.demoPlan();config=sim.demoDisplay();}
        }
        if(code==null || code.equals("")){return;}
        var p=new RacePlan();
        if(!(code instanceof String) || !p.load(code)){status="CODIGO INVALIDO";return;}
        plan=p;status="SIN REFERENCIA";
        if(config!=null && !config.equals("")){
            if(!(config instanceof String) || !studio.load(config,p)){studioInvalid=true;}
        }
        var play=replay;
        if(play!=null){play.begin(self,p);}
    }

    function advanceReplay(now as Number) as Void {
        var sim=replay;
        if(sim!=null && plan!=null){sim.tick(self,now);}
    }

    function replayTitle() as String {
        var sim=replay;
        if(sim==null){return "";}
        return (sim.mode==2?"DEMO ":"SIM ")+sim.speed.format("%d")+"X";
    }

    function onTimerStart() as Void {
        // La actividad pertenece al Edge. Un START real invalida todos los
        // datos ficticios y restaura el TV1 del usuario sin alterar los ajustes.
        if(replay!=null){loadMode(false);}
        if(!started){verified=false;}
        started=true; paused=false; clearPower();
    }
    function onTimerPause() as Void {if(replay!=null){loadMode(false);}started=true;paused=true;clearPower();}
    function onTimerStop() as Void {if(replay!=null){loadMode(false);}started=true;paused=true;clearPower();}
    function onTimerResume() as Void {onTimerStart();}
    function onTimerReset() as Void {loadMode(true);}

    // Una pausa abre una ventana nueva de potencia 3 s. El tiempo activo
    // se detiene, y la NP conserva las muestras válidas de antes de la pausa.
    function clearPower() as Void {
        actual=null; powerTime=null; powerTimer=null; powerCount=0; powerCursor=0;
    }
    function clearWindow() as Void {
        npCursor=0; npSize=0; npSum=0;
    }
    function interruptPower() as Void {
        if(npStarted){npIncomplete=true;}
        clearPower();
        clearWindow();
    }
    function samplePower(power as Number?, ms as Number?) as Void {
        sampleTimedPower(power,ms,null);
    }
    function sampleTimedPower(power as Number?, ms as Number?, timerMs as Number?) as Void {
        if(!started || paused){clearPower();return;}
        if(ms!=null && ms<0){ms=null;}
        if(timerMs!=null && timerMs<0){timerMs=null;}
        if(power==null || power<0 || power>5000 || (ms==null && timerMs==null)){
            interruptPower();return;
        }

        // Comparar tiempos del mismo reloj en dos muestras consecutivas.
        // Si falta timerTime, elapsedTime sigue permitiendo detectar huecos.
        var interval=0;var comparable=true;
        if(timerMs!=null && powerTimer!=null){interval=timerMs-powerTimer;}
        else if(ms!=null && powerTime!=null){interval=ms-powerTime;}
        else{comparable=false;}
        if(comparable){
            if(interval>=0 && interval<500){return;}
            if(interval<0 || interval>1500){interruptPower();}
        }else if(powerTime!=null || powerTimer!=null){interruptPower();}
        powerTime=ms;powerTimer=timerMs;
        if(!npStarted){
            npStarted=true;
            var first=timerMs!=null?timerMs:ms;
            if(first!=null && first>3500){npIncomplete=true;}
        }
        // Un hueco deja la NP marcada como parcial durante la actividad.
        // Retomar con 30 muestras válidas, sin inventar ceros ni perder la suma.
        if(npSize==30){npSum-=npSamples[npCursor];}else{npSize++;}
        if(npCursor<npSamples.size()){npSamples[npCursor]=power;}else{npSamples.add(power);}
        npCursor=(npCursor+1)%30;
        npSum+=power;
        if(npSize==30){
            var mean=npSum/30.0;
            var squared=mean*mean;
            npFourth+=squared*squared;
            npWindows++;
        }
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
        var timer=info.timerState;
        var ms=info.elapsedTime;
        if(timer==Activity.TIMER_STATE_OFF && started && replay==null){onTimerReset();}
        if(replay!=null){
            // compute también se ejecuta en segundo plano. La reproducción
            // avanza al dibujar el campo para no gastar la demo antes de abrirlo.
            if(timer==Activity.TIMER_STATE_OFF){return;}
            // Si el estado no está disponible se mantiene la última imagen,
            // salvo que el reloj indique que la actividad ya está en marcha.
            if(timer==null && (ms==null || ms<=0)){return;}
            onTimerStart();
        }
        heart=info.currentHeartRate;cadence=info.currentCadence;
        speedNow=info.currentSpeed;altitudeNow=info.altitude;
        if(!started && (timer==Activity.TIMER_STATE_ON || timer==Activity.TIMER_STATE_PAUSED ||
            timer==Activity.TIMER_STATE_STOPPED || (timer==null && ms!=null && ms>0))){onTimerStart();}
        if(timer!=null){paused=timer==Activity.TIMER_STATE_PAUSED || timer==Activity.TIMER_STATE_STOPPED;}
        var recordedDistance=info.elapsedDistance;
        measuredMeters=(recordedDistance!=null && recordedDistance>=0)?recordedDistance:null;
        hasClock=ms!=null && ms>=0;
        averageSpeed=started && ms!=null && ms>0 && recordedDistance!=null && recordedDistance>=0
            ? recordedDistance*3600.0/ms : null;
        var route=plan;
        if(route==null){return;}
        sampleTimedPower(info.currentPower,ms,info.timerTime);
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
        if(location==null || gps==null || gps<Position.QUALITY_USABLE){
            suppress(started?"SIN REFERENCIA":"ESPERANDO GPS");return;
        }
        if(left==null || deviation==null){
            // Una referencia parcial no basta para decidir si el curso está activo.
            var noCourse=left==null && deviation==null && (dest==null || dest.equals(""));
            suppress(!started && noCourse?"ACTIVA EL TRAYECTO":"SIN REFERENCIA");return;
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
        if(stopIndex>=0 && (RaceView.absValue(d-route.rows[stopIndex][0])>25 || (speed!=null && speed>1.5))){
            lastStop=stopIndex;stopIndex=-1;
        }
        if(stopIndex<0 && ((speed!=null && speed<1.0) || (speed==null && timer==Activity.TIMER_STATE_PAUSED))){
            var idx=route.index(d);
            for(var k=idx;k<=idx+1 && k<route.rows.size();k++){
                var r=route.rows[k];
                if(k>lastStop && r[2]>0 && RaceView.absValue(d-r[0])<=25){stopIndex=k;stopEntered=elapsed;break;}
            }
        }
        var ref=route.reference(d,stopIndex,elapsed-stopEntered);
        if(stopIndex<0 && lastStop>=0 && d<=route.rows[lastStop][0]){
            var prev=route.rows[lastStop];
            ref=[prev[1]+prev[2],prev[3],route.rows[lastStop+1][0]];
        }
        reference=ref;
        updateDelta(ref[0]);
        nextName=info.nameOfNextPoint;nextDistance=info.distanceToNextPoint;
    }

    function updateDelta(planned as Float or Number) as Void {
        var diff=Math.floor(elapsed-planned+0.5).toNumber();
        delta=diff;
        if(diff < -10){status="ADELANTADO";}else if(diff>10){status="RETRASADO";}else{status="EN TIEMPO";}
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
    function normalizedPower() as String {
        if(npWindows<571 || npSize<30){return "--";}
        return Math.sqrt(Math.sqrt(npFourth/npWindows)).format("%.0f");
    }
    function tint() as Number {return delta==null?GRAY:delta<-10?VOLT:delta>10?AMBER:GRAY;}
    function write(dc as Graphics.Dc,x as Numeric,y as Numeric,font as Graphics.FontType,text as String,color as Number,width as Numeric) as Void {
        // Evitar partir etiquetas o perder las unidades al final del texto.
        if(dc.getTextWidthInPixels(text,font)+2>width){font=Graphics.FONT_XTINY;}
        if(dc.getTextWidthInPixels(text,font)+2<=width){drawBold(dc,x,y,font,text,color);}
    }
    function drawBold(dc as Graphics.Dc,x as Numeric,y as Numeric,font as Graphics.FontType,text as String,color as Number) as Void {
        dc.setColor(color,Graphics.COLOR_TRANSPARENT);
        dc.drawText(x,y,font,text,Graphics.TEXT_JUSTIFY_CENTER|Graphics.TEXT_JUSTIFY_VCENTER);
        dc.drawText(x+1,y,font,text,Graphics.TEXT_JUSTIFY_CENTER|Graphics.TEXT_JUSTIFY_VCENTER);
    }
    static function numericText(text as String) as Boolean {
        var chars=text.toUtf8Array();
        for(var i=0;i<chars.size();i++){
            var c=chars[i];
            if((c<48 || c>57) && c!=43 && c!=45 && c!=46 && c!=58){return false;}
        }
        return chars.size()>0;
    }
    // Los tipos NUMBER no garantizan letras, espacios ni unidades.
    function fitFont(dc as Graphics.Dc,text as String,width as Numeric,height as Numeric,numeric as Boolean) as Graphics.FontType {
        var fonts = [Graphics.FONT_NUMBER_THAI_HOT,Graphics.FONT_NUMBER_HOT,Graphics.FONT_NUMBER_MEDIUM,Graphics.FONT_NUMBER_MILD,Graphics.FONT_LARGE,Graphics.FONT_MEDIUM,Graphics.FONT_SMALL,Graphics.FONT_TINY] as Array<Graphics.FontType>;
        for(var i=numeric?0:4;i<fonts.size();i++){
            var f=fonts[i];
            if(dc.getFontHeight(f)<=height && dc.getTextWidthInPixels(text,f)+2<=width){return f;}
        }
        return Graphics.FONT_XTINY;
    }
    // No recortar cifras o sus unidades: una duración truncada puede significar otra cosa.
    // Si ni la fuente mínima cabe se muestra un guion, no un número parcial.
    function writeValue(dc as Graphics.Dc,x as Numeric,y as Numeric,text as String,color as Number,width as Numeric,height as Numeric) as Void {
        var font=fitFont(dc,text,width,height,numericText(text));
        if(dc.getTextWidthInPixels(text,font)+2>width || dc.getFontHeight(font)>height){
            text="--";font=Graphics.FONT_XTINY;
        }
        if(dc.getTextWidthInPixels(text,font)+2>width || dc.getFontHeight(font)>height){return;}
        drawBold(dc,x,y,font,text,color);
    }
    function writeSummary(dc as Graphics.Dc,x as Numeric,y as Numeric,text as String,color as Number,width as Numeric,height as Numeric) as Void {
        var font=fitFont(dc,text,width,height,false);
        if(dc.getTextWidthInPixels(text,font)+2>width || dc.getFontHeight(font)>height){return;}
        drawBold(dc,x,y,font,text,color);
    }
    // Math.min/max/abs son API 6.0.3. El manifiesto admite API 5.0.0:
    // evitar estos símbolos incluso si el dispositivo declara API 6.0.3.
    static function maxValue(a as Numeric,b as Numeric) as Numeric {return a>=b?a:b;}
    static function minValue(a as Numeric,b as Numeric) as Numeric {return a<=b?a:b;}
    static function absValue(a as Numeric) as Numeric {return a<0?-a:a;}

    static function displayTier(w as Numeric,h as Numeric) as Number {
        if(h<290 || w<220){return 0;}
        if(h<380 || w<250){return 1;}
        return 2;
    }
    function fieldLabel(id as Number) as String {
        var labels=["","PULSO ppm","CAD. rpm","VEL. km/h","ALT. m","REST. km","TIEMPO","T. REST. EST."];
        return labels[id];
    }
    function fieldValue(id as Number) as String {
        if(id==1){return heart==null?"--":heart.format("%d");}
        if(id==2){return cadence==null?"--":cadence.format("%d");}
        if(id==3){return speedNow==null?"--":(speedNow*3.6).format("%.1f");}
        if(id==4){return altitudeNow==null?"--":altitudeNow.format("%.0f");}
        if(id==5){return plan==null||reference==null?"--":(RaceView.maxValue(0,plan.distance-progress)/1000.0).format("%.1f");}
        if(id==6){return started?clock(elapsed.toNumber()):"--";}
        if(id==7){return !verified||!started||plan==null||reference==null?"--":clock(RaceView.maxValue(0,plan.total-reference[0]).toNumber());}
        return "";
    }
    function pair(dc as Graphics.Dc, x as Numeric, y as Numeric, width as Numeric, height as Numeric, label as String, value as String, color as Number) as Void {
        var labelHeight=RaceView.maxValue(dc.getFontHeight(Graphics.FONT_XTINY),height*0.37);
        var valueHeight=height-labelHeight-2;
        writeSummary(dc,x,y+labelHeight/2.0,label,color,width-8,labelHeight);
        writeValue(dc,x,y+labelHeight+1+valueHeight/2.0,value,color,width-8,valueHeight);
    }
    function cueDistance(typ as Number) as String {
        if((started && reference==null)||studioInvalid){return "--";}
        if(replay!=null && replay.cueNow(typ)){return "AQUI";}
        var d=studio.nextCue(typ,progress);
        if(d==null){return "--";}
        return formatDistance(d-progress);
    }
    function planAverage(route as RacePlan) as Float {
        // El objetivo total se expresa en segundos e incluye las paradas.
        return route.distance*3.6/route.total;
    }
    function cueStrip(dc as Graphics.Dc,w as Numeric,y as Numeric,h as Numeric,ink as Number) as Void {
        if(studio.splitWater){
            pair(dc,w/6,y,w/3,h,"COMIDA",cueDistance(15),ink);
            pair(dc,w/2,y,w/3,h,"BEBIDA",cueDistance(13),ink);
            pair(dc,w*5/6,y,w/3,h,"RECARGA",cueDistance(27),ink);
        }else{
            pair(dc,w/4,y,w/2,h,"PROX. COMIDA",cueDistance(15),ink);
            pair(dc,w*3/4,y,w/2,h,"PROX. AGUA",cueDistance(32),ink);
        }
    }
    static function formatDistance(gap as Numeric) as String {
        if(gap<=0){return "0 m";}
        if(gap<1000){return RaceView.maxValue(1,Math.floor(gap+0.5)).toNumber().format("%d")+" m";}
        return (gap/1000.0).format("%.1f")+" km";
    }
    function rect(dc as Graphics.Dc,x as Numeric,y as Numeric,w as Numeric,h as Numeric,ink as Number) as Void {
        dc.setColor(ink,Graphics.COLOR_TRANSPARENT);
        dc.fillRectangle(x,y,w,h);
    }
    function onUpdate(dc as Graphics.Dc) as Void {
        advanceReplay(System.getTimer());
        var route=plan, ref=reference;
        var w=dc.getWidth();var h=dc.getHeight();
        var bg=studio.dark?NAVY:WHITE;var ink=studio.dark?WHITE:0x000000;
        var accent=studio.dark?VOLT:0x000000;
        dc.setColor(ink,bg);dc.clear();
        // La configuración completa se muestra en una pantalla de un único campo.
        var tier=displayTier(w,h);
        if(tier==0){
            dc.setColor(tint(),Graphics.COLOR_TRANSPARENT);dc.fillRectangle(0,0,w,h);
            var value=delta==null?"SIN REF":difference();
            if(replay!=null){
                writeSummary(dc,w/2,h*0.23,replayTitle(),NAVY,w-6,h*0.4);
                writeValue(dc,w/2,h*0.69,value,NAVY,w-6,h*0.5);
            }else{writeValue(dc,w/2,h/2,value,NAVY,w-8,h-8);}
            return;
        }
        if(!started && route!=null){
            // Página de salida adaptable para Edge con tipografías de sistema.
            rect(dc,0,0,w,h*0.10,NAVY);
            writeSummary(dc,w/2,h*0.05,"PLAN CARGADO   TV"+route.id,VOLT,w-8,h*0.09);
            rect(dc,0,h*0.10,w,h*0.21,VOLT);
            pair(dc,w*0.30,h*0.11,w*0.60,h*0.19,"OBJETIVO",clock(route.total),NAVY);
            pair(dc,w*0.80,h*0.11,w*0.40,h*0.19,"MEDIA km/h",planAverage(route).format("%.1f"),NAVY);
            var up=studio.ascentRemaining(0.0,route.distance);
            pair(dc,w/4,h*0.325,w/2,h*0.15,"DISTANCIA",(route.distance/1000.0).format("%.1f")+" km",ink);
            pair(dc,w*3/4,h*0.325,w/2,h*0.15,"DESNIVEL +",up==null?"--":up.format("%d")+" m",ink);
            if(studio.profile.size()==24){
                dc.setColor(ink,Graphics.COLOR_TRANSPARENT);
                for(var j=1;j<24;j++){
                    dc.drawLine(10+(w-20)*(j-1)/23,h*(0.62-0.125*studio.profile[j-1]/35.0),
                                10+(w-20)*j/23,h*(0.62-0.125*studio.profile[j]/35.0));
                }
            }
            if(up!=null){
                writeSummary(dc,w/2,h*0.662,studio.summits.size().format("%d")+" SUBIDAS",ink,w-12,h*0.07);
            }
            cueStrip(dc,w,h*0.71,h*0.15,ink);
            rect(dc,0,h*0.88,w,h*0.12,NAVY);
            var msg=studioInvalid?"REVISA PANTALLA":status.equals("PLAN LISTO")?"LISTO PARA SALIR":status;
            writeSummary(dc,w/2,h*0.94,msg,studioInvalid?AMBER:WHITE,w-10,h*0.095);
            return;
        }
        // Pantallas completas estrechas: prioridad a desfase, potencia, controles y objetivo.
        // Las opciones adicionales y el perfil gráfico se reservan al formato amplio.
        if(tier==1){
            write(dc,w/2,h*0.045,Graphics.FONT_XTINY,replay!=null?replayTitle():route==null?"TACTIKVELO":"TV"+route.id+" · ESTIM.",ink,w-12);
            dc.setColor(tint(),Graphics.COLOR_TRANSPARENT);dc.fillRectangle(0,h*0.09,w,h*0.29);
            write(dc,w/2,h*0.125,Graphics.FONT_XTINY,"DIFERENCIA PLAN",NAVY,w-12);
            writeValue(dc,w/2,h*0.23,difference(),NAVY,w-16,h*0.18);
            write(dc,w/2,h*0.34,Graphics.FONT_XTINY,status,NAVY,w-12);
            if(route==null){write(dc,w/2,h*0.60,Graphics.FONT_SMALL,"Ajustes Connect IQ",ink,w-12);return;}
            pair(dc,w/4,h*0.39,w/2,h*0.18,"POTENCIA 3 s",actual==null?"--":actual.format("%d"),ink);
            pair(dc,w*3/4,h*0.39,w/2,h*0.18,"PLAN TRAMO",ref==null||ref[1]<0?"--":ref[1].format("%d"),ink);
            cueStrip(dc,w,h*0.59,h*0.18,ink);
            writeSummary(dc,w/2,h*0.83,"OBJETIVO "+clock(route.total),ink,w-12,h*0.07);
            var compactBottom=finishTime!=null?"META":stopIndex>=0?"PARADA PLANIFICADA":studioInvalid?"REVISA CONFIG. PANTALLA":changed?"NUEVOS AJUSTES TRAS RESET":ref==null?"REVISA NAVEGACION":(progress/1000.0).format("%.1f")+" / "+(route.distance/1000.0).format("%.1f")+" km";
            writeSummary(dc,w/2,h*0.95,compactBottom,studioInvalid?(studio.dark?AMBER:0x9B4000):ink,w-12,h*0.09);
            return;
        }
        var border=studio.dark?0xB9C4D0:0x10151B;
        rect(dc,0,0,w,h*0.075,NAVY);
        writeSummary(dc,w/4,h*0.0375,replay!=null?replayTitle():!started && route!=null?"TV"+route.id:"TACTIKVELO",WHITE,w/2-8,h*0.07);
        if(route!=null){writeSummary(dc,w*3/4,h*0.0375,"META "+clock(route.total),WHITE,w/2-8,h*0.07);}
        writeSummary(dc,w/2,h*0.102,"DIFERENCIA PLAN · ESTIM.",ink,w-12,h*0.05);
        if(delta==null){
            writeSummary(dc,w/2,h*0.182,status,ink,w-16,h*0.10);
        }else{
            writeValue(dc,w/2,h*0.172,difference(),ink,w-16,h*0.11);
            rect(dc,w*0.24,h*0.23,w*0.52,h*0.046,tint());
            writeSummary(dc,w/2,h*0.253,status,NAVY,w*0.52-6,h*0.046);
        }
        if(route==null){
            write(dc,w/2,h*0.48,Graphics.FONT_SMALL,"Ajustes Connect IQ",ink,w-12);
            return;
        }
        rect(dc,0,h*0.29,w,2,border);
        rect(dc,0,h*0.415,w,2,border);
        rect(dc,0,h*0.54,w,2,border);
        rect(dc,w/2-1,h*0.29,2,h*0.25,border);
        pair(dc,w/4,h*0.296,w/2,h*0.118,"POT. 3 s W",actual==null?"--":actual.format("%d"),ink);
        pair(dc,w*3/4,h*0.296,w/2,h*0.118,"PLAN TRAMO W",ref==null||ref[1]<0?"--":ref[1].format("%d"),ink);
        pair(dc,w/4,h*0.42,w/2,h*0.118,npIncomplete?"NP PARCIAL W":"NP EST. W",normalizedPower(),ink);
        pair(dc,w*3/4,h*0.42,w/2,h*0.118,"MEDIA km/h",averageSpeed==null?"--":averageSpeed.format("%.1f"),ink);

        var remaining=ref==null?"--":(RaceView.maxValue(0,route.distance-progress)/1000.0).format("%.1f");
        rect(dc,w/3-1,h*0.55,2,h*0.09,border);
        rect(dc,w*2/3-1,h*0.55,2,h*0.09,border);
        pair(dc,w/6,h*0.55,w/3,h*0.105,"REST. km",remaining,ink);
        var climb=ref==null||studioInvalid?null:studio.ascentRemaining(progress,route.distance);
        var climbs=ref==null||studioInvalid?null:studio.climbsRemaining(progress);
        pair(dc,w/2,h*0.55,w/3,h*0.105,"D+ EST. m",climb==null?"--":climb.format("%d"),ink);
        pair(dc,w*5/6,h*0.55,w/3,h*0.105,"SUBIDAS",climbs==null?"--":climbs.format("%d"),ink);

        // En el formato amplio la distancia restante ya tiene una celda fija.
        var a=studio.fields[0]==5?0:studio.fields[0];
        var b=studio.fields[1]==5?0:studio.fields[1];
        var extras=a!=0 || b!=0;
        var profileUp=0.652;
        var profileDown=extras?0.735:0.80;
        if(studio.profile.size()==24 && !studioInvalid){
            dc.setColor(ink,Graphics.COLOR_TRANSPARENT);
            for(var i=1;i<24;i++){
                var x1=12+(w-24)*(i-1)/23;var x2=12+(w-24)*i/23;
                var y1=h*(profileDown-(profileDown-profileUp)*studio.profile[i-1]/35.0);
                var y2=h*(profileDown-(profileDown-profileUp)*studio.profile[i]/35.0);
                dc.drawLine(x1,y1,x2,y2);
                dc.drawLine(x1,y1+1,x2,y2+1);
                dc.drawLine(x1,y1-1,x2,y2-1);
            }
            if(ref!=null){
                var mark=12+(w-24)*RaceView.minValue(1.0,progress/route.distance);
                rect(dc,mark-1,h*profileUp,3,h*(profileDown-profileUp),accent);
                dc.setColor(ink,Graphics.COLOR_TRANSPARENT);
                for(var i=0;i<studio.summits.size();i++){
                    var summit=studio.summits[i];
                    if(summit>progress){
                        var sample=RaceView.minValue(23.0,23.0*summit/route.distance);
                        var index=RaceView.minValue(22,Math.floor(sample).toNumber()).toNumber();
                        var elevation=studio.profile[index]+(sample-index)*(studio.profile[index+1]-studio.profile[index]);
                        var sx=12+(w-24)*summit/route.distance;
                        var sy=h*(profileDown-(profileDown-profileUp)*elevation/35.0);
                        dc.drawLine(sx-3,sy-2,sx,sy-6);
                        dc.drawLine(sx,sy-6,sx+3,sy-2);
                    }
                }
            }
        }
        if(extras){
            rect(dc,0,h*0.747,w,2,border);
            if(a!=0 && b!=0){rect(dc,w/2-1,h*0.747,2,h*0.093,border);}
            if(a!=0){pair(dc,b==0?w/2:w/4,h*0.75,b==0?w:w/2,h*0.09,fieldLabel(a),fieldValue(a),ink);}
            if(b!=0){pair(dc,a==0?w/2:w*3/4,h*0.75,a==0?w:w/2,h*0.09,fieldLabel(b),fieldValue(b),ink);}
        }
        var cueTop=extras?0.846:0.813;
        rect(dc,0,h*cueTop,w,2,border);
        var cells=studio.splitWater?3:2;
        for(var cut=1;cut<cells;cut++){
            rect(dc,w*cut/cells-1,h*cueTop,2,h*(0.937-cueTop),border);
        }
        cueStrip(dc,w,h*(cueTop+0.006),h*(0.937-cueTop-0.006),ink);
        rect(dc,0,h*0.94,w,h*0.06,NAVY);
        var bottom=replay!=null && stopIndex>=0?"PARADA PLANIFICADA":studioInvalid?"REVISA CONFIG. PANTALLA":changed?"NUEVOS AJUSTES TRAS RESET":ref==null?(started?"REVISA NAVEGACION":(route.mode.equals("C")?"CENTRAL":"CONSERVADOR")):progress>=route.distance?"META":"CONTROL "+formatDistance(ref[2]-progress);
        if(!studioInvalid && !changed && ref!=null && progress<route.distance && stopIndex<0){
            var control=route.reference(ref[2],-1,0);
            bottom=bottom+" · "+clock(control[0].toNumber());
        }
        writeSummary(dc,w/2,h*0.97,bottom,studioInvalid?AMBER:WHITE,w-12,h*0.06);
    }
}
