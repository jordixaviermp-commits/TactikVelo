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
    var edge as EdgeSync?;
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
    // lastProgress y anchorMeters pertenecen exclusivamente a un enlace confirmado.
    // La proyección provisional nunca realimenta el filtro de navegación.
    var estimated as Boolean = false;
    var anchorMeters as Float?;
    private var furthest as Float = 0.0;
    private var fixOdo as Float?;
    private var fixes as Number = 0;
    private var fixStart as Float = 0.0;
    private var fixTime as Float = 0.0;
    private var fixMeters as Float = 0.0;
    private var fixOrigin as Float = 0.0;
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
    var workKj as Float = 0.0;
    var wholeKj as Number = 0;
    var remainderMj as Number = 0;
    var intake as IntakeTracker = new IntakeTracker();
    var book as Roadbook = new Roadbook();
    var segments as SegmentMetrics = new SegmentMetrics();
    var notice as ClimbNotice = new ClimbNotice();
    var cueAlerts as CueAlerts = new CueAlerts();
    var fitOverride as Boolean = false;
    var workValid as Boolean = false;
    var npFourth as Float = 0.0;
    private var npRounding as Float = 0.0;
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

    // El constructor se ejecuta dentro de getInitialView: no decodificar TD/K1 ahí.
    var initialLoadPending as Boolean = true;
    function initialize(){ DataField.initialize(); }

    // El Edge también llama a onLayout al cambiar el tamaño de la vista.
    // Una vista activa conserva sus medidas y el mismo plan durante ese cambio.
    function onLayout(dc as Graphics.Dc) as Void {
        if(initialLoadPending){loadMode(true);}
    }

    function reload() as Void {
        // El ajuste durante una salida real se difiere hasta el reinicio.
        if(started && replay==null){changed=true;return;}
        loadMode(true);
    }

    function resetMeasures() as Void {
        started=false;paused=false;verified=false;changed=false;
        elapsed=0.0;progress=0.0;lastProgress=null;lastElapsed=0.0;
        estimated=false;anchorMeters=null;fixes=0;fixOdo=null;furthest=0.0;
        stopIndex=-1;stopEntered=0.0;lastStop=-1;
        averageSpeed=null;measuredMeters=null;hasClock=false;
        heart=null;cadence=null;speedNow=null;altitudeNow=null;
        intake=new IntakeTracker();wholeKj=0;remainderMj=0;
        book.reset();cueAlerts.reset();segments.reset();
        notice.reset();
        workKj=0.0;workValid=false;npFourth=0.0;npRounding=0.0;npWindows=0;npIncomplete=false;npStarted=false;
        clearPower();clearWindow();finishTime=null;finishDelta=null;
        suppress("CARGA EL PLAN");
    }

    function loadMode(allowReplay as Boolean) as Void {
        initialLoadPending=false;
        if(edge!=null){edge.cancel();edge=null;}
        resetMeasures();
        segments.options();
        plan=null;studio=new DisplaySettings();studioInvalid=false;replay=null;
        fitOverride=Application.Properties.getValue("fitAlerts")==true;
        var kind=Application.Properties.getValue("raceMode");
        var code=Application.Properties.getValue("planCode");
        var config=Application.Properties.getValue("displayCode");
        if(allowReplay && kind instanceof Number && (kind==1 || kind==2 || kind==3)){
            var situation=Application.Properties.getValue("raceScenario");
            var rate=Application.Properties.getValue("replaySpeed");
            var sim=new RaceReplay(kind,situation instanceof Number?situation:0,rate instanceof Number?rate:60);
            replay=sim;
            if(kind==2){code=sim.demoPlan();config=sim.demoDisplay();}
            if(kind==3){code=sim.demoPlan();config=sim.demo63();}
        }
        var link=Application.Properties.getValue("edgeLink");
        if(link==null || link.equals("")){EdgeSync.clearCache();}
        else if(link instanceof String && (replay==null || kind==1)){
            edge=new EdgeSync(link);
            var saved=edge.restore();
            if(saved==null){return;}
            code=saved["tv"];config=saved["td"];
        }
        if(code==null || code.equals("")){return;}
        var p=new RacePlan();
        if(!(code instanceof String) || !p.load(code)){status="CODIGO INVALIDO";return;}
        plan=p;status="SIN REFERENCIA";
        if(edge!=null){
            if(!(config instanceof String) || !studio.load(config,p) || !studio.alertSourceSet){
                plan=null;studio=new DisplaySettings();status="PLAN INVALIDO";return;
            }
            edge.local=true;edge.label="PLAN LOCAL";
        }else if(config!=null && !config.equals("")){
            if(!(config instanceof String) || !studio.load(config,p)){studioInvalid=true;}
        }
        var play=replay;
        if(play!=null){play.begin(self,p);}
    }

    // Los campos de datos reciben onShow al volver a la página. Algunos
    // dispositivos omiten onHide al pasar a otra pantalla del perfil.
    function onShow() as Void {
        if(edge!=null && !started && replay==null){edge.reopen();}
    }

    function onHide() as Void {
        if(edge!=null && !started && replay==null){edge.cancel();}
    }

    // Sólo en primer plano. Un campo de datos puede recibir onUpdate antes
    // que compute al volver a un perfil con una actividad ya en marcha.
    function syncBeforeStart(now as Number) as Void {
        var sync=edge;
        if(sync==null || started || paused || replay!=null || initialLoadPending){return;}
        var info=Activity.getActivityInfo();
        if(info.timerState!=Activity.TIMER_STATE_OFF && (info.timerState!=null ||
            (info.elapsedTime!=null && info.elapsedTime>0))){return;}
        if(sync.incoming!=null){acceptDelivery(sync);}
        sync.tick(now);
    }

    function acceptDelivery(sync as EdgeSync) as Void {
        var data=sync.incoming;
        sync.incoming=null;
        if(sync!=edge || data==null || started || paused || replay!=null || initialLoadPending){return;}
        var route=new RacePlan();
        var display=new DisplaySettings();
        if(!sync.valid(data) || !route.load(data["tv"] as String) ||
           !display.load(data["td"] as String,route) || !display.alertSourceSet){
            sync.label=sync.local?"LOCAL - ERROR":"PLAN INVALIDO";return;
        }
        if(!sync.store(data)){sync.label=sync.local?"LOCAL - ERROR":"ERROR DE MEMORIA";return;}
        plan=route;studio=display;studioInvalid=false;
        suppress("SIN REFERENCIA");
        sync.saved(data["rev"] as String);
    }

    function advanceReplay(now as Number) as Void {
        var sim=replay;
        if(sim!=null && plan!=null){sim.tick(self,now);}
    }

    function replayTitle() as String {
        var sim=replay;
        if(sim==null){return "";}
        return (sim.mode>=2?"DEMO ":"SIM ")+sim.speed.format("%d")+"X";
    }

    function onTimerStart() as Void {
        // La actividad pertenece al Edge. Un START real invalida todos los
        // datos ficticios y restaura el TV1 del usuario sin alterar los ajustes.
        if(initialLoadPending || replay!=null){loadMode(false);}
        if(!started){verified=false;}
        started=true; paused=false; clearPower(); clearTurn();
    }
    function onTimerPause() as Void {if(initialLoadPending || replay!=null){loadMode(false);}started=true;paused=true;fixes=0;intake.detach();clearPower();clearTurn();}
    function onTimerStop() as Void {if(initialLoadPending || replay!=null){loadMode(false);}started=true;paused=true;fixes=0;intake.detach();clearPower();clearTurn();}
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
        intake.missing=true;
        if(npStarted){npIncomplete=true;}
        clearPower();
        clearWindow();
    }
    // W × ms son milijulios. Conservar el resto entero evita deriva de
    // Float en esfuerzos largos y al cruzar el umbral exacto de una toma.
    function recordWork(power as Number,interval as Number) as Void {
        remainderMj+=power*interval;
        wholeKj+=remainderMj/1000000;
        remainderMj%=1000000;
        workKj=wholeKj+remainderMj/1000000.0;
        workValid=true;
    }
    function samplePower(power as Number?, ms as Number?) as Void {
        sampleTimedPower(power,ms,null);
    }
    function sampleTimedPower(power as Number?, ms as Number?, timerMs as Number?) as Void {
        if(!started || paused){clearPower();return;}
        if(ms!=null && ms<0){ms=null;}
        if(timerMs!=null && timerMs<0){timerMs=null;}
        // Comparar tiempos del mismo reloj en dos muestras consecutivas.
        // Si falta timerTime, elapsedTime sigue permitiendo detectar huecos.
        var interval=0;var comparable=true;
        if(timerMs!=null && powerTimer!=null){interval=timerMs-powerTimer;}
        else if(ms!=null && powerTime!=null){interval=ms-powerTime;}
        else{comparable=false;}
        // Una segunda llamada para el mismo instante puede venir sin potencia.
        // No estropear la muestra que ya quedó registrada.
        if(comparable && interval>=0 && interval<500){return;}
        if(power==null || power<0 || power>5000 || (ms==null && timerMs==null)){
            interruptPower();return;
        }
        if(comparable){
            if(interval<0 || interval>1500){interruptPower();}
            else{recordWork(power,interval);}
        }else if(powerTime!=null || powerTimer!=null){interruptPower();}
        powerTime=ms;powerTimer=timerMs;
        if(!npStarted){
            npStarted=true;
            var first=timerMs!=null?timerMs:ms;
            if(first!=null && first>3500){npIncomplete=true;intake.missing=true;}
            // Replay emits one sample per completed second, starting at t=1.
            if(replay!=null && first==1000){recordWork(power,1000);}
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
            // Suma compensada de Kahan. En una ultra, un Float pierde precisión
            // al sumar ventanas suaves a las cuartas potencias de las subidas.
            var term=squared*squared-npRounding;
            var total=npFourth+term;
            npRounding=(total-npFourth)-term;
            npFourth=total;
            npWindows++;
        }
        powerSamples[powerCursor]=power;
        powerCursor=(powerCursor+1)%3;
        if(powerCount<3){powerCount++;}
        if(powerCount==3){actual=(powerSamples[0]+powerSamples[1]+powerSamples[2]+1)/3;}
    }

    function clearTurn() as Void {
        nextName=null;nextDistance=null;
    }
    function suppress(message as String) as Void {
        delta=null;reference=null;status=message;clearTurn();
    }

    function nearStart(location as Position.Location, route as RacePlan) as Boolean {
        var xy=location.toDegrees();
        var dy=(xy[0]-route.lat)*111195.0;
        var dx=(xy[1]-route.lon)*111195.0*Math.cos(route.lat*Math.PI/180.0);
        return dx*dx+dy*dy<=150.0*150.0;
    }

    function compute(info as Activity.Info) as Void {
        // Puede llegar una muestra en segundo plano antes del primer onLayout.
        var timer=info.timerState;
        var ms=info.elapsedTime;
        var active=timer==Activity.TIMER_STATE_ON || timer==Activity.TIMER_STATE_PAUSED ||
            timer==Activity.TIMER_STATE_STOPPED || (timer==null && ms!=null && ms>0);
        if(initialLoadPending){loadMode(!active);}
        else if(timer==Activity.TIMER_STATE_OFF && started && replay==null){loadMode(true);}
        if(replay!=null){
            // compute también se ejecuta en segundo plano. La reproducción
            // avanza al dibujar el campo para no gastar la demo antes de abrirlo.
            if(timer==Activity.TIMER_STATE_OFF){return;}
            // Si el estado no está disponible se mantiene la última imagen,
            // salvo que el reloj indique que la actividad ya está en marcha.
            if(timer==null && (ms==null || ms<=0)){return;}
            onTimerStart();
        }
        if(!started && active){onTimerStart();}
        processActivity(info);
        segments.sample(self,info);
        // compute continúa activo al cambiar de página. Ningún dibujo,
        // cambio de tamaño o retorno al perfil puede disparar un sonido.
        var route=plan;
        if(route!=null && started && replay==null && !studioInvalid && !segments.outside && !status.equals("FUERA DE RUTA")){
            book.sample(self);
            if(!paused && hasClock && stopIndex<0 && finishTime==null && !usesFitAlerts() &&
               cueAlerts.due(studio,route,progress,elapsed,intake.count)){cueAlerts.play();}
            notice.check(self);
        }
    }

    // El ajuste permite usar también un FIT antiguo que ya lleve las tomas.
    function usesFitAlerts() as Boolean {
        return replay==null && (studio.alertSourceSet?studio.fitAlerts:fitOverride);
    }

    function alertActive() as Boolean {
        return started && !paused && !studioInvalid && finishTime==null && !usesFitAlerts() &&
            (intake.showMs>0 || cueAlerts.active(elapsed));
    }

    private function processActivity(info as Activity.Info) as Void {
        var timer=info.timerState;
        var ms=info.elapsedTime;
        heart=info.currentHeartRate;cadence=info.currentCadence;
        speedNow=info.currentSpeed;altitudeNow=info.altitude;
        if(timer!=null){paused=timer==Activity.TIMER_STATE_PAUSED || timer==Activity.TIMER_STATE_STOPPED;}
        var previous=measuredMeters;
        var recordedDistance=info.elapsedDistance;
        measuredMeters=(recordedDistance!=null && recordedDistance>=0)?recordedDistance:null;
        hasClock=ms!=null && ms>=0;
        averageSpeed=started && ms!=null && ms>0 && recordedDistance!=null && recordedDistance>=0
            ? recordedDistance*3600.0/ms : null;
        var route=plan;
        if(route==null){return;}
        if(finishTime==null || studio.work==null){sampleTimedPower(info.currentPower,ms,info.timerTime);}
        else{clearPower();}
        if(paused || !hasClock){intake.detach();}
        if(finishTime!=null){clearTurn();return;}
        var before=elapsed;
        if(!started){elapsed=0.0;}
        else if(ms!=null && ms>=0){elapsed=ms/1000.0;}
        var wasStopped=stopIndex>=0;
        var issue=navigationIssue(info,route);
        if(!started){suppress(issue==null?"PLAN LISTO":issue);return;}
        if(issue==null){
            confirmPosition(info,route);
        }else{
            if(!issue.equals("ENLAZANDO")){fixes=0;}
            estimatePosition(route,issue,previous,elapsed-before);
        }
        // El reloj de las tomas pertenece a la actividad, también durante el desvío.
        var spec=studio.work;
        if(spec!=null && spec.mode!=0 && !paused && hasClock && finishTime==null){
            var dt=intake.clockStep(ms,info.timerTime);
            intake.advance(spec,wasStopped?0:dt,workKj,stopIndex<0,15000);
        }
        if(estimated || paused || stopIndex>=0 || finishTime!=null){clearTurn();}
        else{nextName=info.nameOfNextPoint;nextDistance=info.distanceToNextPoint;}
    }

    private function navigationIssue(info as Activity.Info,route as RacePlan) as String? {
        var dest=info.nameOfDestination;
        var tagged=dest!=null && dest.length()>=5 && dest.find("TV")==0;
        if(tagged && dest!=null && !(dest.substring(0,5) as String).equals("TV"+route.id)){
            return "TRAYECTO DISTINTO";
        }
        if(started && !hasClock){return "SIN RELOJ";}
        var gps=info.currentLocationAccuracy;
        var location=info.currentLocation;
        if(location==null || gps==null || gps<Position.QUALITY_USABLE){
            return started?"SIN GPS":"ESPERANDO GPS";
        }
        var left=info.distanceToDestination;
        var deviation=info.offCourseDistance;
        if(left==null || deviation==null){
            var noCourse=left==null && deviation==null && (dest==null || dest.equals(""));
            return !started && noCourse?"ACTIVA EL TRAYECTO":"SIN REFERENCIA";
        }
        var d=route.distance-left;
        if(!(deviation>=0 && deviation<=35 && left>=0 && d>=-150)){return "FUERA DE RUTA";}
        if(d<0){d=0.0;}
        // Vía rápida en salida. Una vez en marcha ya no es la única entrada al plan.
        if(!verified || !started){
            if((!estimated || (measuredMeters!=null && measuredMeters<5 && d<5)) &&
               d<=150 && d<route.distance && nearStart(location,route) &&
               (elapsed<=30 || (measuredMeters!=null && measuredMeters<=150))){return null;}
            if(!started){return "REVISA TRAYECTO";}
        }
        // Un salto del GPS al destino durante una pausa no cierra la sesión.
        if(d>=route.distance && (paused || (lastProgress!=null && anchorMeters!=null &&
           measuredMeters!=null && d-lastProgress>measuredMeters-anchorMeters+25))){return "SIN REFERENCIA";}
        if(!estimated && verified && continuous(d)){return null;}
        if(!plausible(route,d,tagged)){return "SIN REFERENCIA";}
        if(paused || (speedNow!=null && speedNow<=0)){return "SIN REFERENCIA";}
        return stableFix(d)?null:"ENLAZANDO";
    }

    // Los límites ordinarios se refieren al último enlace, no al km 0.
    // Así un atajo no invalida indefinidamente el resto del recorrido.
    private function continuous(d as Float) as Boolean {
        var last=lastProgress;
        var gap=elapsed-lastElapsed;
        if(last==null || gap<0 || d<furthest-50 || d>last+50+gap*25){return false;}
        if(measuredMeters!=null && anchorMeters!=null && d-last>measuredMeters-anchorMeters+150){return false;}
        return true;
    }

    private function plausible(route as RacePlan,d as Float,tagged as Boolean) as Boolean {
        var last=lastProgress;
        if(last==null){last=0.0;}
        var gap=elapsed-lastElapsed;
        if(gap<0){return false;}
        // No enganchar la llegada de un circuito al pasar por el origen.
        if(d>=route.distance && (!verified || last<route.distance-150)){return false;}
        var travel=measuredMeters;
        if(travel!=null && anchorMeters!=null){travel-=anchorMeters;}
        if(travel!=null && travel<0){travel=null;}
        // Sin el ID del FIT, exigir además proximidad con los metros de la actividad.
        if(!tagged && travel==null && !verified){return false;}
        var distance=RaceView.absValue(d-last);
        if(distance>150+gap*25){return false;}
        if(travel!=null && distance>150+travel*(tagged?2.0:1.35)){return false;}
        // Un rodeo puede sumar kilómetros antes del primer enlace. La distancia
        // ya rodada no impone un mínimo de avance sobre el trayecto original.
        return true;
    }

    // Tres lecturas separadas en el tiempo y avance en el sentido de la ruta.
    // Descartar duplicados, cruces aislados, retrocesos y huecos entre muestras.
    private function stableFix(d as Float) as Boolean {
        var dt=elapsed-fixTime;
        if(fixes==0 || dt<0 || dt>5 || elapsed-fixStart>15 || d<fixOrigin-5 || d<fixMeters-5 || d>fixMeters+15+25*dt){
            fixes=1;fixStart=elapsed;fixOrigin=d;fixOdo=measuredMeters;
        }else if(dt>0){
            if(fixes<3){fixes++;}
        }else{return false;}
        fixTime=elapsed;fixMeters=d;
        if(fixOdo!=null && measuredMeters!=null && measuredMeters<fixOdo+2){return false;}
        return fixes>=3 && elapsed-fixStart>=2 && d>=fixOrigin+3;
    }

    private function estimatePosition(route as RacePlan,issue as String,previous as Float?,dt as Float) as Void {
        estimated=true;
        var now=measuredMeters;
        // Los metros de un rodeo cuentan en el odómetro, no en las tomas
        // por distancia. Se reanuda el avance al confirmar el nuevo enlace.
        if(!paused && hasClock && now!=null && dt>0 &&
           !segments.outside && !(verified && issue.equals("FUERA DE RUTA"))){
            // Si el sensor desaparece o se reinicia, conservar el último punto útil.
            var movement=previous!=null?now-previous:(!verified && progress==0?now:0.0);
            if(movement>=0 && movement<=50+dt*25){
                progress=RaceView.minValue(progress+movement,route.distance-1.0).toFloat();
            }
        }
        // No abrir paradas estimadas. Mantener una ya iniciada si seguimos detenidos.
        if(stopIndex>=0 && ((speedNow!=null && speedNow>1.5) || RaceView.absValue(progress-route.rows[stopIndex][0])>25)){
            lastStop=stopIndex;stopIndex=-1;
        }
        alignSchedule(route);
        status=issue;
    }

    private function confirmPosition(info as Activity.Info,route as RacePlan) as Void {
        var left=info.distanceToDestination;
        if(left==null){return;}
        var d=RaceView.maxValue(0.0,route.distance-left).toFloat();
        // Tolerancia acumulada de 50 m, sin permitir kilómetros en sentido contrario.
        if(estimated || !verified || d>furthest){furthest=d;}
        verified=true;estimated=false;fixes=0;
        progress=d;lastProgress=d;lastElapsed=elapsed;anchorMeters=measuredMeters;
        var speed=info.currentSpeed;
        var timer=info.timerState;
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
        alignSchedule(route);
        if(finishTime==null && progress>=route.distance){
            finishTime=Math.floor(elapsed+0.5).toNumber();
            finishDelta=delta;
        }
    }

    private function alignSchedule(route as RacePlan) as Void {
        var d=progress;
        var ref=route.reference(d,stopIndex,elapsed-stopEntered);
        if(stopIndex<0 && lastStop>=0 && d<=route.rows[lastStop][0] && d>=route.rows[lastStop][0]-25){
            var prev=route.rows[lastStop];
            ref=[prev[1]+prev[2],prev[3],route.rows[lastStop+1][0]];
        }
        reference=ref;
        if(hasClock){updateDelta(ref[0]);}else{delta=null;}
    }

    // Los controles de TV1 son referencias horarias. Solo un punto FIT
    // con la etiqueta completa del plan puede indicar una maniobra.
    const LEFT_TURN=1;
    const RIGHT_TURN=2;
    const STRAIGHT=3;
    function turnKind() as Number {
        var route=plan, name=nextName, gap=nextDistance;
        if(route==null || replay!=null || !started || !verified || estimated || paused || stopIndex>=0 ||
           studioInvalid || changed || finishTime!=null || progress>=route.distance ||
           reference==null || delta==null || name==null || gap==null || !(gap>=0 && gap<=200)){return 0;}
        var key="TV"+route.id+"-";
        if(name.equals(key+"IZQ")){return LEFT_TURN;}
        if(name.equals(key+"DER")){return RIGHT_TURN;}
        if(name.equals(key+"RECTO")){return STRAIGHT;}
        return 0;
    }
    function turnLabel(kind as Number) as String {
        return kind==LEFT_TURN?"IZQUIERDA":kind==RIGHT_TURN?"DERECHA":"RECTO";
    }
    // Glifo vectorial: las fuentes del Edge no siempre tienen flechas.
    function turnArrow(dc as Graphics.Dc,kind as Number,x as Numeric,y as Numeric,r as Numeric,c as Number) as Void {
        dc.setColor(c,Graphics.COLOR_TRANSPARENT);
        dc.setPenWidth(RaceView.maxValue(2,Math.floor(r*0.28)).toNumber());
        if(kind==STRAIGHT){
            dc.drawLine(x,y+r,x,y-r);
            dc.drawLine(x-r*0.65,y-r*0.25,x,y-r);
            dc.drawLine(x+r*0.65,y-r*0.25,x,y-r);
        }else{
            var side=kind==LEFT_TURN?-r:r;
            dc.drawLine(x-side*0.65,y+r,x-side*0.65,y-r*0.32);
            dc.drawLine(x-side*0.65,y-r*0.32,x+side,y-r*0.32);
            dc.drawLine(x+side*0.34,y-r,x+side,y-r*0.32);
            dc.drawLine(x+side*0.34,y+r*0.36,x+side,y-r*0.32);
        }
        dc.setPenWidth(1);
    }
    function turnLine(dc as Graphics.Dc,w as Numeric,y as Numeric,h as Numeric,kind as Number,c as Number) as Void {
        var gap=nextDistance;
        if(gap==null || kind==0){return;}
        var r=RaceView.minValue(w*0.08,h*0.37);
        turnArrow(dc,kind,w*0.12,y,r,c);
        var text=turnLabel(kind)+"  "+formatDistance(gap);
        if(dc.getTextWidthInPixels(text,Graphics.FONT_XTINY)+2>w*0.75){text=formatDistance(gap);}
        writeSummary(dc,w*0.60,y,text,c,w*0.75,h);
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
        // Las 571 primeras ventanas equivalen a 10 min continuos. Un corte
        // posterior solo vacía la ventana móvil, nunca la NP de la actividad.
        if(npWindows<571){return "--";}
        return Math.sqrt(Math.sqrt(npFourth/npWindows)).format("%.0f");
    }
    function estimateLabel() as String {
        if(status.equals("FUERA DE RUTA")){return "DESVIO";}
        if(status.equals("SIN REFERENCIA")){return "SIN RUTA";}
        if(status.equals("TRAYECTO DISTINTO")){return "OTRA RUTA";}
        return status;
    }
    function tint() as Number {return delta==null?GRAY:estimated || delta<-10?VOLT:delta>10?AMBER:GRAY;}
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
        if(id==8){return npIncomplete?"kJ PARC.":"TOTAL kJ";}
        var labels=["","PULSO ppm","CAD. rpm","VEL. km/h","ALT. m","REST. km","TIEMPO","T. REST. EST."];
        return labels[id];
    }
    function fieldValue(id as Number) as String {
        if(id==8){return workTotal();}
        if(id==1){return heart==null?"--":heart.format("%d");}
        if(id==2){return cadence==null?"--":cadence.format("%d");}
        if(id==3){return speedNow==null?"--":(speedNow*3.6).format("%.1f");}
        if(id==4){return altitudeNow==null?"--":altitudeNow.format("%.0f");}
        if(id==5){return plan==null||reference==null?"--":(RaceView.maxValue(0,plan.distance-progress)/1000.0).format("%.1f");}
        if(id==6){return started?clock(elapsed.toNumber()):"--";}
        if(id==7){return (!verified && !estimated)||!started||plan==null||reference==null?"--":clock(RaceView.maxValue(0,plan.total-reference[0]).toNumber());}
        return "";
    }
    function pair(dc as Graphics.Dc, x as Numeric, y as Numeric, width as Numeric, height as Numeric, label as String, value as String, color as Number) as Void {
        var labelHeight=RaceView.maxValue(dc.getFontHeight(Graphics.FONT_XTINY),height*0.37);
        var valueHeight=height-labelHeight-2;
        writeSummary(dc,x,y+labelHeight/2.0,label,color,width-8,labelHeight);
        writeValue(dc,x,y+labelHeight+1+valueHeight/2.0,value,color,width-8,valueHeight);
    }
    function strategyMode() as Number {
        if(!started || studioInvalid || (!verified && !estimated) || reference==null || delta==null ||
           paused || stopIndex>=0 || finishTime!=null){return 0;}
        // Sin trayecto activo se conserva el avance por odómetro. Un
        // desvío confirmado o un FIT ajeno no disparan una subida falsa.
        if((!estimated || (status.equals("SIN REFERENCIA") && measuredMeters!=null)) &&
            studio.activeClimb(progress)>=0){return 2;}
        return studio.layout%2;
    }
    function plannedWorkText() as String {
        var spec=studio.work;
        return spec==null?"--":Math.floor(spec.plannedKj(progress)+0.5).toNumber().format("%d");
    }
    function summitWorkText() as String {
        var spec=studio.work;var top=studio.nextTop(progress);
        return spec==null||top==null?"--":Math.floor(RaceView.maxValue(0,spec.plannedKj(top.toFloat())-spec.plannedKj(progress))+0.5).toNumber().format("%d");
    }
    function summitDistanceText() as String {
        var top=studio.nextTop(progress);
        return top==null?"--":((top-progress)/1000.0).format("%.1f");
    }
    function strategyPanel(dc as Graphics.Dc,w as Number,h as Number,mode as Number,ink as Number) as Void {
        var kinds=pendingKinds(),turn=turnKind(),ref=reference;
        rect(dc,0,0,w,h*0.075,NAVY);
        writeSummary(dc,w/2,h*0.0375,(replay!=null?replayTitle()+" ":"")+(estimated?estimateLabel()+" - EST.":mode==2?"SUBIDA":"RACE kJ"),WHITE,w-8,h*0.07);
        rect(dc,0,h*0.08,w/2,h*0.16,tint());
        pair(dc,w/4,h*0.08,w/2,h*0.16,estimated?"VS. T. EST.":"VS. TIEMPO",difference(),NAVY);
        pair(dc,w*3/4,h*0.08,w/2,h*0.16,"VS. PLAN kJ",workDifference(),ink);
        pair(dc,w/4,h*0.245,w/2,h*0.16,mode==2?"CIMA kJ EST.":fieldLabel(8),mode==2?summitWorkText():workTotal(),ink);
        pair(dc,w*3/4,h*0.245,w/2,h*0.16,mode==2?"km A CIMA":"PLAN kJ",mode==2?summitDistanceText():plannedWorkText(),ink);
        pair(dc,w/4,h*0.41,w/2,h*0.15,"POT. 3 s W",actual==null?"--":actual.format("%d"),ink);
        pair(dc,w*3/4,h*0.41,w/2,h*0.15,"OBJETIVO W",ref==null||ref[1]<0?"--":ref[1].format("%d"),ink);
        pair(dc,w/4,h*0.565,w/2,h*0.17,mode==2?fieldLabel(8):"CIMA kJ EST.",mode==2?workTotal():summitWorkText(),ink);
        pair(dc,w*3/4,h*0.565,w/2,h*0.17,mode==2?"PLAN kJ":"km A CIMA",mode==2?plannedWorkText():summitDistanceText(),ink);
        if(turn!=0){
            if(kinds.size()>0){turnLine(dc,w,h*0.79,h*0.10,turn,ink);cueStrip(dc,w,h*0.84,h*0.16,ink,kinds,0);}
            else{turnLine(dc,w,h*0.86,h*0.19,turn,ink);}
        }else{cueStrip(dc,w,h*0.75,h*0.20,ink,kinds,0);}
    }
    function workTotal() as String {
        return workValid?Math.floor(workKj+0.5).toNumber().format("%d"):"--";
    }
    function workDifference() as String {
        var spec=studio.work;
        if(spec==null || !workValid || npIncomplete || studioInvalid || estimated ||
           (finishTime==null && (!verified || reference==null))){return "--";}
        var d=finishTime==null?progress:spec.points[spec.points.size()-2].toFloat();
        var diff=Math.floor(workKj+0.5).toNumber()-Math.floor(spec.plannedKj(d)+0.5).toNumber();
        return (diff>0?"+":"")+diff.format("%d");
    }
    function workSummary(dc as Graphics.Dc,w as Number) as String {
        var total=workTotal()+(npIncomplete?" kJ PARC.":" kJ");
        var text=total+" / "+workDifference()+" VS. PLAN";
        if(dc.getTextWidthInPixels(text,Graphics.FONT_XTINY)+2<=w){return text;}
        return npIncomplete?total:total+" / "+workDifference();
    }
    function workTarget() as String {
        var spec=studio.work;
        if(spec==null || studioInvalid){return "";}
        var amount=spec.budget!=0?spec.budget:spec.points[spec.points.size()-1];
        return amount.format("%d")+" kJ";
    }
    // El GPS puede saltar del metro anterior al siguiente. Mantener la
    // toma fija hasta 50 m después y dar prioridad a otra más reciente.
    function foodFrom(d as Float) as Float {
        if(!started || replay!=null || studio.portions.size()==0){return d;}
        var from=d;
        for(var i=0;i<studio.cues.size();i++){
            var hit=studio.cues[i];
            if(hit[1]>d){break;}
            if(hit[0]==15 && d-hit[1]<=50){from=hit[1].toFloat();}
        }
        return from;
    }
    function cueDistance(typ as Number) as String {
        if((started && reference==null)||studioInvalid){return "--";}
        var spec=studio.work;
        if(typ==15 && spec!=null && spec.mode!=0){return intake.countdown(spec,workKj);}
        if(replay!=null && replay.cueNow(typ)){return "AQUI";}
        var d=studio.nextCue(typ,typ==15?foodFrom(progress):(typ==26 || typ==17)?progress-50:progress);
        if(d!=null && d-progress<=((typ==26 || typ==17)?50:0)){return estimated?"EST.":"AQUI";}
        if(d==null){return "--";}
        return RaceView.formatDistance(d-progress);
    }
    function planAverage(route as RacePlan) as Float {
        // El objetivo total se expresa en segundos e incluye las paradas.
        return route.distance*3.6/route.total;
    }
    // El bloque N conserva el orden de las tomas. Las paradas, los avisos
    // de bidón y los cambios de sentido no consumen productos.
    function foodPortion(d as Float) as Number {
        var items=studio.portions;
        if(items.size()==0 || studioInvalid){return -1;}
        var index=0;
        if(studio.liveFood()){
            // count incluye la toma que todavía se muestra como AHORA.
            index=intake.count-(intake.showMs>0?1:0);
        }else{
            var held=replay!=null && replay.cueNow(15);
            var from=foodFrom(d);
            for(var i=0;i<studio.cues.size();i++){
                var c=studio.cues[i];
                if(c[1]>from || (!held && c[1]==from)){break;}
                if(c[0]==15){index++;}
            }
            if(held){index--;}
        }
        return index>=0 && index<items.size()?items[index]:-1;
    }
    // 15 es también el icono histórico de comida en códigos sin productos.
    function foodPin(portion as Number) as Number {
        var kind=(portion/1296).toNumber();
        return kind==2?16:kind==3?26:kind==4?18:kind==5?19:15;
    }
    function portionLabel(portion as Number, compact as Number) as String {
        var kind=(portion/1296).toNumber();
        var grams=portion%1296;
        var label=kind==1?"GEL":kind==2?"SOLIDO":kind==3?"BEBIDA":kind==4?"MIX":"COMIDA";
        if(compact==1){label=label.substring(0,3) as String;}
        else if(compact==2){label=label.substring(0,1) as String;}
        return grams==1295?label:label+" "+grams.format("%d")+(compact==0?" g":"g");
    }
    // Solo dibuja una estimación. El aviso real sigue en IntakeTracker.advance.
    function profileFood(r as RacePlan,d as Float) as Number? {
        var spec=studio.work;
        if(spec==null || spec.mode==0){
            if(studio.portions.size()>0 && replay!=null && replay.cueNow(15)){return d.toNumber();}
            var from=foodFrom(d);
            return from<d?d.toNumber():studio.nextCue(15,d);
        }
        if(intake.showMs>0){return d.toNumber();}
        if(!intake.pending(spec)){return null;}
        var at=r.afterMoving(d,(intake.limitMs(spec)-intake.ageMs)/1000.0);
        if(spec.mode==1 && !intake.missing){
            var energy=spec.distanceForWork(d,intake.remainingKj(spec,workKj));
            var earliest=r.afterMoving(d,(600000-intake.ageMs)/1000.0);
            if(energy<earliest){energy=earliest;}
            if(energy<at){at=energy;}
        }
        var m=Math.floor(at+0.5).toNumber();
        return m<r.distance?m:null;
    }
    function profileBeverage(r as RacePlan,d as Float,meal as Number?,pin as Number) as Number? {
        var drink=studio.profileDrink(d,r.rows);
        // El marcador de una toma líquida ya es una gota. Conservar su
        // recordatorio de bidón independiente en la banda inferior.
        if(pin==26 && meal!=null && drink!=null && meal<=profileRight && RaceView.absValue(meal-drink)<=50){return null;}
        return drink;
    }

    function pendingKinds() as Array<Number> {
        var out=[] as Array<Number>;
        if(studioInvalid || finishTime!=null || (started && reference==null)){return out;}
        var kinds=studio.splitWater?[15,13,27]:[15,26,17,32];
        for(var i=0;i<kinds.size();i++){
            var kind=kinds[i];
            var spec=studio.work;
            if(kind==15 && spec!=null && spec.mode!=0){
                if(intake.pending(spec)){out.add(kind);}
                continue;
            }
            if((kind==26 || kind==17) && studio.liveFood() && intake.showMs>0){continue;}
            if((replay!=null && replay.cueNow(kind)) || studio.nextCue(kind,kind==15?foodFrom(progress):(kind==26 || kind==17)?progress-50:progress)!=null){out.add(kind);}
        }
        return out;
    }
    function cueTitle(kind as Number) as String {
        if(kind==15){
            var portion=foodPortion(progress);
            if(portion>=0){return portionLabel(portion,0);}
        }
        var spec=studio.work;
        if(kind==15 && spec!=null && spec.mode!=0){return intake.title(spec);}
        return kind==15?"COMIDA":kind==26?"BEBIDA 1/4":kind==17?"BEBIDA 1/2":kind==13?"BEBIDA":kind==27?"RECARGA":"AGUA";
    }
    private function smallProduct(dc as Graphics.Dc,portion as Number,width as Numeric) as String {
        var label=portionLabel(portion,1);
        return dc.getTextWidthInPixels(label,Graphics.FONT_XTINY)<=width?label:portionLabel(portion,2);
    }
    function cueStrip(dc as Graphics.Dc,w as Numeric,y as Numeric,h as Numeric,ink as Number,
                      kinds as Array<Number>,turn as Number) as Void {
        var count=kinds.size();
        if(count>0){
            for(var i=0;i<count;i++){
                var kind=kinds[i];
                var label=cueTitle(kind);
                if(dc.getTextWidthInPixels(label,Graphics.FONT_XTINY)+10>w/count){
                    var product=kind==15?foodPortion(progress):-1;
                    if(product>=0){label=smallProduct(dc,product,w/count-10);}
                    else{label=label.equals("COMIDA RELOJ")?"RELOJ":kind==15?"COM.":kind==26?"1/4":kind==17?"1/2":kind==13?"BEB.":kind==27?"REC.":"AGUA";}
                }
                var now=(kind==15 && studio.liveFood() && intake.showMs>0)||((kind==26 || kind==17) && cueDistance(kind).equals("AQUI"));
                if(now){rect(dc,i*w/count,y,w/count,h,AMBER);}
                pair(dc,w*(2*i+1)/(2*count),y,w/count,h,label,cueDistance(kind),now?NAVY:ink);
            }
            return;
        }
        var route=plan;
        if(turn!=0){turnLine(dc,w,y+h/2,h,turn,ink);}
        else if(studioInvalid){writeSummary(dc,w/2,y+h/2,"REVISA PANTALLA",ink,w-8,h);}
        else if(!started && route!=null){
            var first=route.rows[1];
            pair(dc,w/2,y,w,h,(first[0]==route.distance?"META ":"CONTROL ")+formatDistance(first[0]),clock(first[1]),ink);
        }else if(finishTime!=null){pair(dc,w/2,y,w,h,"TIEMPO FINAL",clock(finishTime),ink);}
        else if(reference==null){pair(dc,w/2,y,w,h,"TIEMPO",fieldValue(6),ink);}
        else{pair(dc,w/2,y,w,h,fieldLabel(7),fieldValue(7),ink);}
    }
    // Banda para el campo de datos junto al mapa nativo de Garmin.
    // El sistema decide el tamaño de la celda, no identifica la página.
    static function fitsBand(w as Numeric,h as Numeric) as Boolean {
        return w>=220 && h>=56 && h<290 && w>h;
    }
    function mapBand(dc as Graphics.Dc,w as Number,h as Number,ink as Number) as Void {
        var alert=studioInvalid?"REVISA PANTALLA":changed?"AJUSTES TRAS RESET":finishTime!=null?"META":
            !started || reference==null || (delta==null && !estimated)?status:paused?"PAUSA":stopIndex>=0?"PARADA":"";
        var sim=replay;
        if(!alert.equals("")){
            rect(dc,0,0,w,h,finishTime!=null || alert.equals("PLAN LISTO")?VOLT:AMBER);
            if(sim!=null){
                writeSummary(dc,w/2,h/4,replayTitle(),NAVY,w-6,h/2);
                writeSummary(dc,w/2,h*0.75,alert,NAVY,w-6,h/2);
            }else{writeSummary(dc,w/2,h/2,alert,NAVY,w-6,h-4);}
            return;
        }
        if(studio.liveFood() && intake.showMs>0 && !usesFitAlerts() && turnKind()==0){
            rect(dc,0,0,w,h,AMBER);
            var reminder=cueTitle(15)+" AHORA";
            if(dc.getTextWidthInPixels(reminder,Graphics.FONT_XTINY)+8>w){
                var product=foodPortion(progress);
                var free=w-8-dc.getTextWidthInPixels(" AHORA",Graphics.FONT_XTINY);
                reminder=product<0?"COMIDA AHORA":smallProduct(dc,product,free)+" AHORA";
            }
            writeSummary(dc,w/2,h/2,reminder,NAVY,w-6,h-4);
            return;
        }
        var span=w*0.40, cell=(w-span)/2;
        var seconds=sim==null?elapsed.toNumber():System.getTimer()/1000;
        var compare=!estimated && studio.work!=null && workValid && !npIncomplete && (seconds/5)%2==1;
        var labels=[estimated?"EST.":"DESFASE","POT. 3 s W",estimated?"km EST.":"REST. km",compare?"kJ VS PLAN":npIncomplete?"kJ PARC.":"TRABAJO kJ","PULSO ppm","CAD. rpm","VEL. km/h","ALT. m"];
        var shortNames=[estimated?"EST.":"PLAN","3 s W",estimated?"EST.":"R. km",compare?"kJ +/-":npIncomplete?"kJ*":"kJ","ppm","rpm","km/h","m"];
        for(var col=0;col<3;col++){
            var id=studio.mapFields[col];
            var left=col==0?0:span+(col-1)*cell;
            var width=col==0?span:cell;
            var label=labels[id];
            if(dc.getTextWidthInPixels(label,Graphics.FONT_XTINY)+10>width){label=shortNames[id];}
            if(sim!=null && col==0){label=(sim.mode>=2?"DEMO ":"SIM ")+shortNames[id];}
            var value=id==0?difference():id==1?(actual==null?"--":actual.format("%d")):
                id==2?fieldValue(5):id==3?(compare?workDifference():fieldValue(8)):fieldValue(id-3);
            if(id==0){rect(dc,left,0,width,h,tint());}
            if(col>0){rect(dc,left,4,1,h-8,ink);}
            pair(dc,left+width/2,0,width,h,label,value,id==0?NAVY:ink);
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
        syncBeforeStart(System.getTimer());
        advanceReplay(System.getTimer());
        drawGeneric(dc);
    }

    // Perfiles con las fuentes del sistema. Una celda de 11 px por símbolo.
    // Los puntos agrupados conservan su muesca en el kilómetro real.
    // Misma transformación para el relieve, el cursor y las tres marcas.
    // Se reutiliza el intervalo y una lista pequeña, incluso en rutas largas.
    var profileLeft as Float = 0.0;
    var profileRight as Float = 0.0;
    var profileFlags as Array<Number> = [];
    var flagCount as Number = 0;

    function setProfileWindow(r as RacePlan,d as Float,pre as Boolean) as Void {
        profileLeft=0.0;
        profileRight=r.distance.toFloat();
        if(pre || d>=r.distance || r.distance<=20000){return;}
        profileLeft=RaceView.maxValue(0.0,RaceView.minValue(d-4000.0,r.distance-20000.0)).toFloat();
        profileRight=profileLeft+20000.0;
    }
    function profileX(at as Numeric,width as Number) as Number {
        return Math.floor((at-profileLeft)*width/(profileRight-profileLeft)+0.5).toNumber();
    }
    function profileHeight(r as RacePlan,at as Float) as Float {
        var last=studio.profile.size()-1;
        var pos=at*last/r.distance;
        if(pos<=0){return studio.profile[0].toFloat();}
        if(pos>=last){return studio.profile[last].toFloat();}
        var i=Math.floor(pos).toNumber();
        return studio.profile[i]+(pos-i)*(studio.profile[i+1]-studio.profile[i]);
    }
    // Fusionar por distancia las paradas con tiempo TV1 y los puntos del plan.
    // P y X de versiones previas son información de Planner, nunca banderas.
    function collectFlags(r as RacePlan,d as Float,pre as Boolean,width as Number) as Void {
        var points=studio.splitWater?studio.cues:studio.stops;
        var i=0,j=0;
        var gap=width==400?(pre?32:17):(pre?20:11);
        var lastX=-gap;
        flagCount=0;
        while(flagCount<(pre?24:4)){
            while(i<r.rows.size() && r.rows[i][2]<=0){i++;}
            while(j<points.size() && points[j][0]!=27 && points[j][0]!=28){j++;}
            var at=i<r.rows.size()?r.rows[i][0]:r.distance;
            if(j<points.size() && points[j][1]<at){at=points[j][1];}
            if(at>=r.distance || at>profileRight){break;}
            if(i<r.rows.size() && r.rows[i][0]==at){i++;}
            if(j<points.size() && points[j][1]==at){j++;}
            if(at<d){continue;}
            var x=profileX(at,width);
            if(x-lastX<gap){continue;}
            if(profileFlags.size()==flagCount){profileFlags.add(at);}
            else{profileFlags[flagCount]=at;}
            flagCount++;
            lastX=x;
        }
    }

    private var miniCells as Array<Number> = [];
    private function miniColor(kind as Number) as Number {
        if(kind==15 || kind==18 || kind==19){return studio.dark?0xFFAF24:0xA64100;}
        if(kind==16){return studio.dark?0xFFE062:0x886100;}
        if(kind==26){return studio.dark?0x31CFFF:0x005AAF;}
        return studio.dark?0xC099FF:0x7129DF;
    }
    private function miniPin(dc as Graphics.Dc,kind as Number,at as Number,y as Number) as Void {
        if(at<profileLeft || at>profileRight){return;}
        var edge=started?12:10;
        var x=edge+profileX(at,dc.getWidth()-2*edge);
        var best=-1;
        var gap=dc.getWidth();
        for(var i=0;i<miniCells.size();i++){
            if(miniCells[i]!=0){continue;}
            var offset=(6+11*i-x).abs();
            if(offset<gap){best=i;gap=offset;}
        }
        if(best>=0){
            miniCells[best]=kind;
            dc.setColor(miniColor(kind),Graphics.COLOR_TRANSPARENT);
            dc.fillRectangle(x-1,y+5,3,2);
            dc.drawLine(6+11*best,y+3,x,y+5);
        }
    }
    private function miniSymbol(dc as Graphics.Dc,kind as Number,x as Number,y as Number) as Void {
        dc.setColor(miniColor(kind),Graphics.COLOR_TRANSPARENT);
        if(kind==28){
            dc.fillRectangle(x-3,y-4,2,9);
            dc.fillRectangle(x-1,y-4,6,5);
        }else if(kind==15){
            dc.fillRectangle(x-3,y-4,7,9);
            dc.setColor(studio.dark?NAVY:WHITE,Graphics.COLOR_TRANSPARENT);
            dc.drawLine(x-2,y+2,x+2,y-2);
        }else if(kind==16){
            dc.fillPolygon([[x,y-5],[x+4,y],[x,y+5],[x-4,y]]);
        }else if(kind==18 || kind==19){
            dc.fillRectangle(x-1,y-4,3,9);
            dc.fillRectangle(x-4,y-1,9,3);
        }else{
            dc.fillPolygon([[x,y-5],[x-3,y+1],[x+3,y+1]]);
            dc.fillCircle(x,y+1,3);
        }
    }
    private function miniPins(dc as Graphics.Dc,r as RacePlan,d as Float) as Boolean {
        if(d>=r.distance){return false;}
        var count=dc.getWidth()/11;
        if(miniCells.size()!=count){
            miniCells=[];
            while(miniCells.size()<count){miniCells.add(0);}
        }
        for(var i=0;i<count;i++){miniCells[i]=0;}
        var y=(dc.getHeight()*(started?0.66:0.48)).toNumber()+4;
        var meal=profileFood(r,d);
        var pin=foodPin(foodPortion(d));
        var drink=profileBeverage(r,d,meal,pin);
        if(meal!=null){miniPin(dc,pin,meal,y);}
        if(drink!=null){miniPin(dc,26,drink,y);}
        collectFlags(r,d,!started,dc.getWidth()-(started?24:20));
        for(var j=0;j<flagCount;j++){miniPin(dc,28,profileFlags[j],y);}
        var shown=false;
        for(var k=0;k<count;k++){
            if(miniCells[k]==0){continue;}
            miniSymbol(dc,miniCells[k],6+11*k,y);
            shown=true;
        }
        return shown;
    }

    private function drawGeneric(dc as Graphics.Dc) as Void {
        var route=plan, ref=reference;
        var w=dc.getWidth();var h=dc.getHeight();
        var bg=studio.dark?NAVY:WHITE;var ink=studio.dark?WHITE:0x000000;
        dc.setColor(ink,bg);dc.clear();
        var sync=edge;
        if(sync!=null && !started && replay==null && (route==null || displayTier(w,h)==0)){
            rect(dc,0,0,w,h,NAVY);
            writeSummary(dc,w/2,h/2,sync.label+(route==null?"":" TV"+route.id),sync.confirmed?VOLT:AMBER,w-6,h-4);
            return;
        }
        // La configuración completa se muestra en una pantalla de un único campo.
        var tier=displayTier(w,h);
        if(tier==0){
            if(fitsBand(w,h) && dc.getFontHeight(Graphics.FONT_XTINY)*2+2<=h){
                mapBand(dc,w,h,ink);return;
            }
            if(studio.liveFood() && intake.showMs>0 && !usesFitAlerts() && reference!=null && finishTime==null &&
               !paused && stopIndex<0 && !changed && turnKind()==0){
                rect(dc,0,0,w,h,AMBER);
                var food=foodPortion(progress);
                var name=food<0?"COMIDA":portionLabel(food,0);
                if(food>=0 && dc.getTextWidthInPixels(name,Graphics.FONT_XTINY)>w-8){name=smallProduct(dc,food,w-8);}
                writeSummary(dc,w/2,h/2,name,NAVY,w-6,h-4);
                return;
            }
            dc.setColor(tint(),Graphics.COLOR_TRANSPARENT);dc.fillRectangle(0,0,w,h);
            var value=studioInvalid?"REVISAR":paused?"PAUSA":estimated?estimateLabel():delta==null?(status.equals("SIN GPS")?"SIN GPS":status.equals("FUERA DE RUTA")?"DESVIO":"SIN REF"):difference();
            if(replay!=null){
                writeSummary(dc,w/2,h*0.23,replayTitle(),NAVY,w-6,h*0.4);
                writeValue(dc,w/2,h*0.69,value,NAVY,w-6,h*0.5);
            }else{writeValue(dc,w/2,h/2,value,NAVY,w-8,h-8);}
            return;
        }
        var selectedView=strategyMode();
        if(selectedView!=0){strategyPanel(dc,w,h,selectedView,ink);return;}
        var kinds=pendingKinds();
        var turn=turnKind();
        var expanded=kinds.size()==0 && turn==0 && !studioInvalid && studio.profile.size()>=2 &&
            (!started || ref!=null) && finishTime==null;
        if(!started && route!=null){
            // Página de salida adaptable para Edge con tipografías de sistema.
            rect(dc,0,0,w,h*0.10,NAVY);
            writeSummary(dc,w/2,h*0.05,(sync==null?"PLAN CARGADO":sync.label)+" TV"+route.id,
                         sync==null || sync.confirmed?VOLT:AMBER,w-8,h*0.09);
            rect(dc,0,h*0.10,w,h*0.21,VOLT);
            pair(dc,w*0.30,h*0.11,w*0.60,h*0.19,"OBJETIVO",clock(route.total),NAVY);
            pair(dc,w*0.80,h*0.11,w*0.40,h*0.19,"MEDIA km/h",planAverage(route).format("%.1f"),NAVY);
            var up=studioInvalid?null:studio.ascentRemaining(0.0,route.distance);
            pair(dc,w/4,h*0.325,w/2,h*0.15,"DISTANCIA",(route.distance/1000.0).format("%.1f")+" km",ink);
            pair(dc,w*3/4,h*0.325,w/2,h*0.15,"DESNIVEL +",up==null?"--":up.format("%d")+" m",ink);
            var extra=expanded?0.16:0.0;
            if(!studioInvalid && studio.profile.size()>=2){
                setProfileWindow(route,0.0,true);
                var rise=miniPins(dc,route,0.0)?0.14-12.0/h:0.125;
                dc.setColor(ink,Graphics.COLOR_TRANSPARENT);
                var last=studio.profile.size()-1;
                for(var j=1;j<=last;j++){
                    dc.drawLine(10+(w-20)*(j-1)/last,h*(0.62+extra-(rise+extra)*studio.profile[j-1]/35.0),
                                10+(w-20)*j/last,h*(0.62+extra-(rise+extra)*studio.profile[j]/35.0));
                }
            }
            if(up!=null || (studio.work!=null && studio.layout!=0)){
                var info=up==null?"":studio.summits.size().format("%d")+" SUBIDAS";
                if(studio.work!=null && studio.layout!=0){info+=(up!=null?" / ":"")+workTarget();}
                writeSummary(dc,w/2,h*(0.662+extra),info,ink,w-12,h*0.07);
            }
            if(!expanded){cueStrip(dc,w,h*0.71,h*0.15,ink,kinds,turn);}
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
            write(dc,w/2,h*0.125,Graphics.FONT_XTINY,estimated?"DIF. ESTIMADA":"DIFERENCIA PLAN",NAVY,w-12);
            writeValue(dc,w/2,h*0.23,difference(),NAVY,w-16,h*0.18);
            write(dc,w/2,h*0.34,Graphics.FONT_XTINY,estimated?estimateLabel():status,NAVY,w-12);
            if(route==null){write(dc,w/2,h*0.60,Graphics.FONT_SMALL,"Ajustes Connect IQ",ink,w-12);return;}
            pair(dc,w/4,h*0.39,w/2,h*0.18,"POTENCIA 3 s",actual==null?"--":actual.format("%d"),ink);
            pair(dc,w*3/4,h*0.39,w/2,h*0.18,"PLAN TRAMO",ref==null||ref[1]<0?"--":ref[1].format("%d"),ink);
            cueStrip(dc,w,h*0.59,h*0.18,ink,kinds,turn);
            if(turn!=0 && kinds.size()>0){turnLine(dc,w,h*0.83,h*0.10,turn,ink);}
            else{writeSummary(dc,w/2,h*0.83,"OBJETIVO "+clock(route.total),ink,w-12,h*0.07);}
            var compactBottom=studioInvalid?"REVISA PANTALLA":changed?"AJUSTES TRAS RESET":finishTime!=null?"META":paused?"PAUSA":stopIndex>=0?"PARADA PLANIFICADA":estimated?"PLAN ESTIMADO":ref==null?"REVISA NAVEGACION":(progress/1000.0).format("%.1f")+" / "+(route.distance/1000.0).format("%.1f")+" km";
            writeSummary(dc,w/2,h*0.95,compactBottom,studioInvalid?(studio.dark?AMBER:0x9B4000):ink,w-12,h*0.09);
            return;
        }
        drawWide(dc,w,h,ink,kinds,turn,expanded);
    }

    private function miniTrace(dc as Graphics.Dc,r as RacePlan,w as Number,base as Numeric,h as Numeric) as Void {
        var last=studio.profile.size()-1;
        var x=12;
        var y=base-h*profileHeight(r,profileLeft)/35.0;
        dc.setPenWidth(3);
        for(var i=Math.floor(profileLeft*last/r.distance).toNumber()+1;i<=last;i++){
            var at=RaceView.minValue(profileRight,r.distance.toFloat()*i/last).toFloat();
            var x2=12+profileX(at,w-24);
            var y2=base-h*profileHeight(r,at)/35.0;
            dc.drawLine(x,y,x2,y2);
            if(at>=profileRight){break;}
            x=x2;y=y2;
        }
        dc.setPenWidth(1);
    }

    private function drawWide(dc as Graphics.Dc,w as Number,h as Number,ink as Number,
                              kinds as Array<Number>,turn as Number,expanded as Boolean) as Void {
        var route=plan, ref=reference;
        var accent=studio.dark?VOLT:0x000000;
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
            writeSummary(dc,w/2,h*0.253,estimated?estimateLabel():status,NAVY,w*0.52-6,h*0.046);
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
        pair(dc,w/4,h*0.42,w/2,h*0.118,npIncomplete?"NP PARC. W":"NP RUTA W",normalizedPower(),ink);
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
        var cueTop=extras?0.846:0.813;
        var shift=expanded?0.937-cueTop:0.0;
        var profileDown=(extras?0.735:0.80)+shift;
        if(studio.profile.size()>=2 && !studioInvalid){
            setProfileWindow(route,progress,finishTime!=null);
            if(ref!=null && finishTime==null && miniPins(dc,route,progress)){profileUp=0.66+18.0/h;}
            dc.setColor(ink,Graphics.COLOR_TRANSPARENT);
            miniTrace(dc,route,w,h*profileDown,h*(profileDown-profileUp));
            if(ref!=null){
                var mark=12+profileX(progress,w-24);
                rect(dc,mark-1,h*profileUp,3,h*(profileDown-profileUp),estimated?AMBER:accent);
            }
        }
        if(extras){
            rect(dc,0,h*(0.747+shift),w,2,border);
            if(a!=0 && b!=0){rect(dc,w/2-1,h*(0.747+shift),2,h*0.093,border);}
            if(a!=0){pair(dc,b==0?w/2:w/4,h*(0.75+shift),b==0?w:w/2,h*0.09,fieldLabel(a),fieldValue(a),ink);}
            if(b!=0){pair(dc,a==0?w/2:w*3/4,h*(0.75+shift),a==0?w:w/2,h*0.09,fieldLabel(b),fieldValue(b),ink);}
        }
        if(!expanded){
            rect(dc,0,h*cueTop,w,2,border);
            var cells=kinds.size();
            for(var cut=1;cut<cells;cut++){
                rect(dc,w*cut/cells-1,h*cueTop,2,h*(0.937-cueTop),border);
            }
            cueStrip(dc,w,h*(cueTop+0.006),h*(0.937-cueTop-0.006),ink,kinds,turn);
        }
        rect(dc,0,h*0.94,w,h*0.06,NAVY);
        if(turn!=0 && kinds.size()>0){turnLine(dc,w,h*0.97,h*0.06,turn,VOLT);return;}
        var bottom=studioInvalid?"REVISA PANTALLA":changed?"AJUSTES TRAS RESET":finishTime!=null?"META":
            estimated?"PLAN ESTIMADO":ref==null?"REVISA NAVEGACION":paused?"PAUSA":stopIndex>=0?"PARADA PLANIFICADA":"";
        if(bottom.equals("") && ref!=null){
            var control=route.reference(ref[2],-1,0);
            bottom=(ref[2]>=route.distance?"META ":"CONTROL ")+formatDistance(ref[2]-progress)+" · "+clock(control[0].toNumber());
        }
        writeSummary(dc,w/2,h*0.97,bottom,studioInvalid?AMBER:WHITE,w-12,h*0.06);
    }
}
