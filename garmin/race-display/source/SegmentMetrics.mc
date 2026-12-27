import Toybox.Lang;
import Toybox.Math;
import Toybox.Activity;
import Toybox.Application;

// Cada parcial conserva su propia suma, pero comparte las 30 muestras
// de la ruta. Ninguna ventana puede incluir vatios anteriores al inicio.
class SplitPower {
    private var valid as Number = 0;
    private var windows as Number = 0;
    private var fourth as Float = 0.0;
    private var errorSum as Float = 0.0;
    private var powerStamp as Number?;
    var partial as Boolean = false;

    function reset() as Void {
        windows=0;valid=0;fourth=0.0;errorSum=0.0;
        powerStamp=null;partial=false;
    }
    function sample(v as RaceView) as Void {
        var stamp=v.powerTimer!=null?v.powerTimer:v.powerTime;
        if(stamp==null || v.npSize==0){
            if(valid>0 || windows>0){partial=true;}
            valid=0;powerStamp=null;return;
        }
        if(stamp==powerStamp){return;}
        powerStamp=stamp;
        if(v.npSize==1 && valid>0){partial=true;valid=0;}
        if(valid<30){valid++;}
        if(valid<30 || v.npSize<30){return;}
        var avg=v.npSum/30.0;
        var sq=avg*avg;
        var term=sq*sq-errorSum;
        var sum=fourth+term;
        errorSum=(sum-fourth)-term;
        fourth=sum;windows++;
    }
    function normal() as String {
        if(windows<1){return "--";}
        return Math.sqrt(Math.sqrt(fourth/windows)).format("%.0f");
    }
}

// La referencia de tiempo de RaceView no se modifica. El descuento es
// una segunda lectura opcional y nunca adelanta giros, tomas ni meta.
class SegmentMetrics {
    var cells as Array<Number> = [0,1,2,3];
    var subtract as Boolean = false;
    var awayMs as Number = 0;
    var count as Number = 0;
    private var seen as Number = 0;
    private var tentative as Number = 0;
    private var awayClock as Number?;
    private var viaTimer as Boolean = false;
    private var segment as Number = -1;
    private var section as SplitPower = new SplitPower();
    var partial as Boolean = false;

    var off as Boolean = false;
    var offMeters as Number = -1;
    var offMax as Number = 0;
    var offExtra as Number = -1;
    var nearer as Boolean = false;
    // El episodio persiste si hay un corte de GPS. Solo se muestra off
    // con lecturas válidas, sin avanzar el recorrido durante ese corte.
    var outside as Boolean = false;
    private var priorAway as Number = 0;
    private var leftOdo as Float?;
    private var leftTrack as Float?;
    private var returned as Float = -10.0;

    var hill as Number = -1;
    var hillWatts as Number = -1;
    var hillPlan as Number = 0;
    var hillPartial as Boolean = false;
    private var hillPower as SplitPower = new SplitPower();
    private var footClock as Float?;
    private var footPlan as Float = 0.0;
    private var previousD as Float?;
    private var previousT as Float = 0.0;

    function options() as Void {
        subtract=Application.Properties.getValue("subtractDetours")==true;
        for(var i=0;i<4;i++){
            var setting=Application.Properties.getValue("meter"+i.format("%d"));
            cells[i]=setting instanceof Number && setting>=0 && setting<=15?setting:i;
        }
    }
    function reset() as Void {
        awayMs=0;count=0;viaTimer=false;clearAway();
        outside=false;priorAway=0;leftOdo=null;leftTrack=null;returned=-10.0;
        offMeters=-1;offMax=0;offExtra=-1;nearer=false;
        segment=-1;section.reset();partial=false;
        previousD=null;previousT=0.0;newHill(-1);
    }
    function clearAway() as Void {
        awayClock=null;seen=0;tentative=0;off=false;
    }
    function secondsAway() as Number {return awayMs/1000;}
    function offSecs() as Number {return (awayMs-priorAway)/1000;}
    function back(v as RaceView) as Boolean {
        return !outside && !v.estimated && v.verified && v.started && !v.paused &&
            v.hasClock && v.elapsed>=returned && v.elapsed-returned<6;
    }

    // Tres lecturas distintas para abrir un desvío. Una pausa o un corte
    // de GPS interrumpen el reloj, pero no crean un segundo desvío.
    function detour(ms as Number?,timer as Boolean,away as Boolean) as Void {
        if(ms==null || ms<0){clearAway();return;}
        var old=awayClock;
        if(old==null || timer!=viaTimer || ms<old || ms-old>5000){
            clearAway();awayClock=ms;viaTimer=timer;seen=away?(outside?3:1):0;return;
        }
        var dt=ms-old;
        if(dt==0){return;}
        awayClock=ms;
        if(seen>=3){awayMs+=dt;}
        if(!away){seen=0;tentative=0;return;}
        if(outside){seen=3;return;}
        if(seen<3){
            if(seen>0){tentative+=dt;}
            if(seen==2 && tentative<2000){return;}
            seen++;
            if(seen==3){awayMs+=tentative;tentative=0;count++;}
        }
    }
    private function track(v as RaceView,info as Activity.Info,route as RacePlan) as Void {
        var deviation=info.offCourseDistance;
        var away=v.estimated && v.status.equals("FUERA DE RUTA");
        // Antes del primer enlace solo un FIT identificado por su TV1
        // permite atribuir el desvío al recorrido de este plan.
        var dest=info.nameOfDestination;
        if((!v.verified && (dest==null || dest.find("TV"+route.id)!=0)) ||
           deviation==null || deviation<0 ||
           (v.estimated && !away && !v.status.equals("ENLAZANDO")) ||
           (away && !(deviation>35))){
            clearAway();offMeters=-1;return;
        }
        var timer=info.timerTime;
        var useTimer=timer!=null && timer>=0;
        detour(useTimer?timer:info.elapsedTime,useTimer,away);
        var meters=Math.floor(deviation+0.5).toNumber();
        if(away && seen==1){
            leftTrack=v.lastProgress;leftOdo=v.anchorMeters;
            priorAway=awayMs;offMax=0;offExtra=-1;nearer=false;offMeters=-1;
            returned=-10.0;
        }
        if(offMeters>=0 && RaceView.absValue(meters-offMeters)>=2){nearer=meters<offMeters;}
        offMeters=meters;
        if(away && meters>offMax){offMax=meters;}
        if(away && seen>=3 && !outside){
            outside=true;
            if(v.replay==null){v.cueAlerts.play();}
        }
        // ENLAZANDO detiene la cuenta en el primer punto sobre el track.
        // Esperar al enlace estable antes de anunciar la vuelta y medir.
        if(outside && !v.estimated){
            outside=false;returned=v.elapsed;
            var odo=v.measuredMeters;
            var start=leftOdo;
            var origin=leftTrack;
            if(odo!=null && start!=null && odo>=start && origin!=null){
                var gain=RaceView.maxValue(0,v.progress-origin);
                offExtra=Math.floor(RaceView.maxValue(0.0,odo-start-gain)+0.5).toNumber();
            }
        }
        off=outside;
    }
    function window(v as RaceView,idx as Number) as Void {
        if(idx!=segment){segment=idx;section.reset();}
        section.sample(v);partial=section.partial;
    }
    function normal() as String {return section.normal();}

    function sample(v as RaceView,info as Activity.Info) as Void {
        var route=v.plan;
        if(!v.started || route==null || v.paused || !v.hasClock || v.finishTime!=null){
            clearAway();return;
        }
        track(v,info,route);
        if(v.studio.layout>=2 && v.reference!=null){
            if(!v.estimated || (!outside && v.status.equals("SIN REFERENCIA") && v.measuredMeters!=null)){
                climb(v,v.progress,v.elapsed,v.stopIndex);
            }else if(hill>=0){
                // Mantener el parcial activo al perder el GPS o salir del track.
                // Un avance estimado nunca permite estrenar otra subida.
                hillPower.sample(v);hillPartial=footClock==null || hillPower.partial;
            }
        }
        if(v.stopIndex>=0 || v.reference==null){return;}
        window(v,route.index(v.progress));
    }

    private function newHill(idx as Number) as Void {
        hill=idx;hillWatts=-1;hillPlan=0;footPlan=0.0;footClock=null;
        hillPower.reset();hillPartial=false;
    }

    // Tiempo desde la salida del pie hasta la llegada a cima. Una parada
    // intermedia cuenta en el objetivo, pero no rebaja los W en movimiento.
    private function target(route as RacePlan,foot as Number,top as Number,spec as WorkPlan?) as Void {
        var first=route.index(foot);
        var a=route.rows[first];
        var moving=0.0, joules=0.0, stops=0;
        var complete=true;
        for(var i=first;i+1<route.rows.size() && a[0]<top;i++){
            var b=route.rows[i+1];
            var pace=(b[1]-a[1]-a[2]).toFloat()/(b[0]-a[0]);
            if(i==first){footPlan=a[1]+a[2]+pace*(foot-a[0]);}
            else{stops+=a[2];}
            var length=RaceView.minValue(b[0],top)-RaceView.maxValue(a[0],foot);
            var secs=pace*length;
            if(secs>0 && a[3]<0){complete=false;}
            moving+=secs;joules+=secs*a[3];a=b;
        }
        hillPlan=Math.floor(moving+stops+0.5).toNumber();
        if(moving<=0){return;}
        if(!complete){
            if(spec==null){return;}
            joules=1000.0*(spec.plannedKj(top.toFloat())-spec.plannedKj(foot.toFloat()));
        }
        hillWatts=Math.floor(joules/moving+0.5).toNumber();
    }

    private function climb(v as RaceView,d as Float,t as Float,stop as Number) as Void {
        var route=v.plan;
        if(route==null){return;}
        var ranges=v.studio.climbRanges;
        var idx=hill>=0 && d>=ranges[hill] && d<ranges[hill+1]?hill:v.studio.activeClimb(d);
        if(idx>=0 && stop>=0 && route.rows[stop][0]==ranges[idx]){idx=-1;}
        if(idx!=hill){
            newHill(idx);
            if(idx>=0){
                var foot=ranges[idx];
                target(route,foot,ranges[idx+1],v.studio.work);
                var prev=previousD;
                // Interpolar el cruce solo entre observaciones contiguas.
                // Si se abre el campo a media subida, no inventar el inicio.
                if(foot==0 && t<=5){footClock=0.0;}
                else if(prev!=null && prev<foot && t>=previousT && t-previousT<=5){
                    footClock=previousT+(t-previousT)*(foot-prev)/(d-prev);
                }else if(d-foot<=10){footClock=t;}
            }
        }
        previousD=d;previousT=t;
        if(idx>=0 && (footClock==null || t>footClock)){
            hillPower.sample(v);
            hillPartial=footClock==null || hillPower.partial;
        }
    }

    // El replay puede avanzar 120 s entre dibujos. Alimentar el parcial en
    // cada segundo simulado para no perder el pie ni las ventanas de NP.
    function replayStep(v as RaceView,sim as RaceReplay,a as Array<Number>,b as Array<Number>) as Void {
        var start=sim.arrivals[sim.segment]+a[2];
        var span=sim.arrivals[sim.segment+1]-start;
        var d=a[0].toFloat();
        if(sim.second>start && span>0){d+=(b[0]-a[0])*(sim.second-start).toFloat()/span;}
        climb(v,d,sim.second.toFloat(),sim.second<start?sim.segment:-1);
    }
    function replaySync(v as RaceView) as Void {
        climb(v,v.progress,v.elapsed,v.stopIndex);
    }
    function hillTime(v as RaceView) as Number? {
        var start=footClock;
        if(hill<0 || start==null || v.elapsed<start){return null;}
        return Math.floor(v.elapsed-start+0.5).toNumber();
    }
    function hillNP() as String {return hillPower.normal();}
    function hillLeft(v as RaceView) as Number {
        if(hill<0 || hill+1>=v.studio.climbRanges.size()){return 0;}
        return Math.floor(RaceView.maxValue(0,v.studio.climbRanges[hill+1]-v.progress)+0.5).toNumber();
    }

    // Inversa de RacePlan.reference. Se busca la última llegada y se
    // espera en el control hasta su salida, sin repartir la parada en ruta.
    private function scheduled(route as RacePlan,t as Float) as Float {
        if(t<=0){return 0.0;}
        if(t>=route.total){return route.distance.toFloat();}
        var lo=0,hi=route.rows.size()-1;
        while(hi-lo>1){
            var mid=(lo+hi)/2;
            if(route.rows[mid][1]<=t){lo=mid;}else{hi=mid;}
        }
        var a=route.rows[lo],b=route.rows[hi];
        var start=a[1]+a[2];
        if(t<=start){return a[0].toFloat();}
        return a[0]+(b[0]-a[0])*(t-start)/(b[1]-start);
    }
    function partner(v as RaceView,local as Boolean) as Float? {
        var route=v.plan;
        if(route==null || !v.started || !v.verified || v.estimated || !v.hasClock ||
           v.reference==null || v.paused || v.finishTime!=null){return null;}
        if(!local){return scheduled(route,v.elapsed-(subtract?secondsAway():0));}
        var start=footClock;
        var ranges=v.studio.climbRanges;
        if(hill<0 || hill+1>=ranges.size() || start==null || v.elapsed<start || hillPlan<=0){return null;}
        var d=scheduled(route,footPlan+(v.elapsed-start));
        return RaceView.minValue(ranges[hill+1],RaceView.maxValue(ranges[hill],d)).toFloat();
    }
    // Las estaciones explícitas U de la beta tienen prioridad. Los
    // códigos antiguos solo distinguen paradas S y recargas R.
    function nextFeed(v as RaceView) as Number? {
        var stations=v.studio.feeds;
        for(var i=0;i<stations.size();i++){
            if(stations[i]+35>=v.progress){return stations[i];}
        }
        return null;
    }
    function nextStop(v as RaceView) as Number? {
        var best=null as Number?;
        for(var i=0;i<v.studio.stops.size();i++){
            var item=v.studio.stops[i];
            if((item[0]==27 || item[0]==28) && item[1]+35>=v.progress){best=item[1];break;}
        }
        var r=v.plan;
        if(r!=null){
            for(var k=1;k+1<r.rows.size();k++){
                var row=r.rows[k];
                if(row[2]>0 && row[0]+35>=v.progress){
                    if(best==null || row[0]<best){best=row[0];}
                    break;
                }
            }
        }
        return best;
    }
}
