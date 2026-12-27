import Toybox.Lang;
import Toybox.Math;
import Toybox.Activity;
import Toybox.Application;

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
    private var valid as Number = 0;
    private var windows as Number = 0;
    private var fourth as Float = 0.0;
    private var errorSum as Float = 0.0;
    private var powerStamp as Number?;
    var partial as Boolean = false;

    function options() as Void {
        subtract=Application.Properties.getValue("subtractDetours")==true;
        for(var i=0;i<4;i++){
            var setting=Application.Properties.getValue("meter"+i.format("%d"));
            cells[i]=setting instanceof Number && setting>=0 && setting<=15?setting:i;
        }
    }
    function reset() as Void {
        awayMs=0;count=0;viaTimer=false;clearAway();
        newSegment(-1);
    }
    function clearAway() as Void {
        awayClock=null;seen=0;tentative=0;
    }
    private function newSegment(idx as Number) as Void {
        segment=idx;windows=0;valid=0;fourth=0.0;errorSum=0.0;
        powerStamp=null;partial=false;
    }
    function secondsAway() as Number {return Math.floor(awayMs/1000.0).toNumber();}

    // Solo se cuentan lecturas de desvío válidas. Las pausas, la pérdida
    // de GPS, un trayecto distinto y los saltos de reloj no suman minutos.
    function detour(ms as Number?,timer as Boolean,off as Boolean) as Void {
        if(ms==null || ms<0){clearAway();return;}
        var old=awayClock;
        if(old==null || timer!=viaTimer || ms<old || ms-old>5000){
            clearAway();awayClock=ms;viaTimer=timer;seen=off?1:0;return;
        }
        var dt=ms-old;
        if(dt==0){return;}
        awayClock=ms;
        if(seen>=3){awayMs+=dt;}
        if(!off){seen=0;tentative=0;return;}
        if(seen<3){
            if(seen>0){tentative+=dt;}
            seen++;
            if(seen==3){awayMs+=tentative;tentative=0;count++;}
        }
    }
    // Se reutiliza la ventana de 30 muestras de NP de ruta pero solo
    // cuando las 30 pertenecen a este tramo. La suma es independiente.
    function window(v as RaceView,idx as Number) as Void {
        if(idx!=segment){newSegment(idx);}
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
    function sample(v as RaceView,info as Activity.Info) as Void {
        var route=v.plan;
        if(!v.started || route==null || v.paused || !v.hasClock || v.finishTime!=null){
            clearAway();return;
        }
        var timer=info.timerTime;
        var useTimer=timer!=null && timer>=0;
        if(v.estimated && !v.status.equals("FUERA DE RUTA") && !v.status.equals("ENLAZANDO")){
            clearAway();
        }else{
            detour(useTimer?timer:info.elapsedTime,useTimer,
                v.estimated && v.status.equals("FUERA DE RUTA") && info.offCourseDistance!=null && info.offCourseDistance>35);
        }
        if(v.stopIndex>=0 || v.reference==null){return;}
        window(v,route.index(v.progress));
    }
    function normal() as String {
        if(windows<1){return "--";}
        return Math.sqrt(Math.sqrt(fourth/windows)).format("%.0f");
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
