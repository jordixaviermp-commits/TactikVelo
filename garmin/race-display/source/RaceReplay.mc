import Toybox.Lang;
import Toybox.Math;

// Un reloj de prueba independiente. El recorrido se interpola entre los
// controles del plan. No se crea una sesión de grabación ni se escribe FIT.
class RaceReplay {
    var mode as Number;
    var scenario as Number;
    var speed as Number;
    var duration as Number = 0;
    var arrivals as Array<Number> = [];
    var lastTick as Number?;
    var remainder as Number = 0;
    var second as Number = 0;
    var segment as Number = 0;
    var cueIndex as Number = 0;
    var foodUntil as Number = -1;
    var waterUntil as Number = -1;
    var drinkUntil as Number = -1;
    var refillUntil as Number = -1;

    function initialize(kind as Number, situation as Number, rate as Number) {
        mode=kind;
        scenario=(situation==1 || situation==2)?situation:0;
        speed=(rate==10 || rate==30 || rate==120)?rate:60;
    }

    // Los dos textos de demostración se validan igual que los de Planner.
    function demoPlan() as String {return "TV1C0JAG012KW00000000000005G015O004L0006X02S000EL0003B040G00HZ00060058W00N60007806BS00UE01O2X08PW012C000620A14017C0007O0B9K01FO0003X0D4801KY000600DW001O0000001O7";}
    function demoDisplay() as String {return "TD31O700D1247EKNB79GOSHA59EMWZNE87D01E0F02GWD04H4F06BSD06BSR06BSD09KGF0AQ4R0CQCB0A00000000015O001802S00055040G0055058W007306BS00BB08PW00BB0A1400D40B9K00IM0DW000IMC0302S006BS0B9KH16";}

    function begin(v as RaceView, route as RacePlan) as Void {
        var stops=0;
        var factor=scenario==1?95:scenario==2?105:100;
        for(var i=0;i<route.rows.size();i++){
            var row=route.rows[i];
            // Redondear el tiempo acumulado de marcha una sola vez por control.
            duration=stops+Math.floor(((row[1]-stops)*factor+50)/100.0).toNumber();
            arrivals.add(duration);
            stops+=row[2];
        }
        seek(v,0);
    }

    // El desfase se congela durante una parada. Los vatios son artificiales,
    // con variación determinista por tramos. Nunca se consultan sensores.
    function watts(target as Number, t as Number) as Number {
        if(target==0){return 0;}
        var nominal=target<0?180:target;
        var wave=(Math.floor(t/15.0).toNumber()%5)-2;
        var pct=100+wave*2+(scenario==1?6:scenario==2?-6:0);
        return Math.floor((nominal*pct+50)/100.0).toNumber();
    }

    function tick(v as RaceView, now as Number) as Void {
        var prior=lastTick;
        lastTick=now;
        if(prior==null || second>=duration){return;}
        var gap=now-prior;
        // Congelar la reproducción al dormir el equipo o cambiar el reloj.
        if(gap<=0 || gap>3000){return;}
        remainder+=gap*speed;
        var steps=Math.floor(remainder/1000.0).toNumber();
        remainder%=1000;
        if(steps>0){seek(v,second+steps);}
    }

    // Avance incremental. En el campo se invoca solo desde begin y tick.
    // Una muestra por segundo VIRTUAL conserva la ventana de 3 s y la NP.
    function seek(v as RaceView, target as Number) as Void {
        var route=v.plan;
        if(route==null){return;}
        if(target>duration){target=duration;}
        if(target<0){target=0;}
        if(target<second || target==0){
            segment=0;second=0;cueIndex=0;foodUntil=-1;waterUntil=-1;
            drinkUntil=-1;refillUntil=-1;
            v.resetMeasures();
        }
        v.started=true;v.verified=true;v.hasClock=true;
        var rows=route.rows;
        var last=rows.size()-1;
        while(second<target){
            while(segment<last && second>=arrivals[segment+1]){segment++;}
            var r=rows[segment];
            var power=(second<arrivals[segment]+r[2])?0:watts(r[3],second);
            second++;
            v.samplePower(power,second*1000);
        }
        while(segment<last && second>=arrivals[segment+1]){segment++;}
        var a=rows[segment];
        var spent=second-arrivals[segment];
        var stop=spent<a[2];
        v.stopIndex=stop?segment:-1;
        v.elapsed=second.toFloat();
        v.progress=a[0].toFloat();
        v.speedNow=0.0;
        var planned=a[1].toFloat();
        if(segment==last){
            v.reference=[route.total,-1,route.distance];
        }else if(stop){
            planned+=spent;
            v.reference=[planned,-1,a[0]];
        }else{
            var b=rows[segment+1];
            var length=arrivals[segment+1]-arrivals[segment]-a[2];
            var fraction=length>0?(spent-a[2]).toFloat()/length:0.0;
            v.progress=a[0]+(b[0]-a[0])*fraction;
            v.speedNow=length>0?(b[0]-a[0]).toFloat()/length:0.0;
            planned=a[1]+a[2]+(b[1]-a[1]-a[2])*fraction;
            v.reference=[planned,a[3],b[0]];
        }
        v.measuredMeters=v.progress;
        v.averageSpeed=second>0?v.progress*3.6/second:0.0;
        v.cadence=stop || segment==last?0:82+(second%11);
        v.heart=stop?110:135+(second%19);
        v.updateDelta(planned);
        if(segment==last){v.finishTime=second;v.finishDelta=v.delta;}
        // Mantener cada aviso cruzado tres segundos de pantalla, aunque la
        // reproducción acelerada haya saltado sobre su distancia exacta.
        var cues=v.studio.cues;
        while(cueIndex<cues.size() && cues[cueIndex][1]<=v.progress){
            var kind=cues[cueIndex][0];
            var until=second+3*speed;
            if(kind==15){foodUntil=until;}
            else if(kind==13){drinkUntil=until;}
            else if(kind==27){refillUntil=until;}
            else if(kind==32){waterUntil=until;}
            cueIndex++;
        }
    }

    function cueNow(kind as Number) as Boolean {
        if(second>=duration){return false;}
        if(kind==15){return second<foodUntil;}
        if(kind==13){return second<drinkUntil;}
        if(kind==27){return second<refillUntil;}
        return kind==32 && second<waterUntil;
    }
}
