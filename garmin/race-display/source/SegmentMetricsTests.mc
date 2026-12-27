import Toybox.Lang;
import Toybox.Test;
import Toybox.Activity;
import Toybox.Position;

// Rodando a 1000 W antes del pie no se contamina ni una sola ventana de
// la subida. El control intermedio solo reinicia el parcial de tramo.
(:test)
function climbPower66(logger as Test.Logger) as Boolean {
    var p=new RacePlan();
    p.rows=[[0,0,0,200],[200,40,0,300],[1000,200,0,-1]];
    p.distance=1000;p.total=200;
    var v=new RaceView();
    v.plan=p;v.initialLoadPending=false;v.started=true;v.verified=true;v.hasClock=true;
    v.studio.layout=2;v.studio.climbRanges=[100,800];
    var s=v.segments;
    var info=new Activity.Info();
    info.offCourseDistance=0.0;
    for(var i=1;i<=81;i++){
        info.elapsedTime=i*1000;info.timerTime=info.elapsedTime;
        v.elapsed=i.toFloat();v.progress=i*5.0;v.reference=p.reference(v.progress,-1,0);
        v.samplePower(i==51?null:i<=20?1000:i<51?200:300,info.elapsedTime);
        s.sample(v,info);s.sample(v,info);
        if(i==49){Test.assert(s.hillNP().equals("--"));}
        if(i==50){Test.assert(s.hillNP().equals("200") && s.normal().equals("--"));}
        if(i==80){Test.assert(s.hillNP().equals("200") && s.hillPartial);}
    }
    Test.assert(s.hillNP().equals("264") && s.hillTime(v)==61 && s.hillPartial);
    s.reset();s.sample(v,info);
    Test.assert(s.hillTime(v)==null && s.partner(v,true)==null && s.hillNP().equals("--"));
    return true;
}

// Pie y cima dentro de tramos distintos, 60 s de parada entre ambos.
(:test)
function climbPartner66(logger as Test.Logger) as Boolean {
    var p=new RacePlan();
    p.rows=[[0,0,0,200],[500,100,60,250],[1250,250,0,300],[2000,400,0,-1]];
    p.distance=2000;p.total=400;
    var v=new RaceView();
    v.plan=p;v.initialLoadPending=false;
    v.studio.layout=2;v.studio.climbRanges=[250,1500,1750,1900];
    var r=new RaceReplay(2,0,120);
    var s=v.segments;
    v.replay=r;r.begin(v,p);
    Test.assert(s.partner(v,false)==0 && s.partner(v,true)==null);
    r.seek(v,49);Test.assert(s.hill==-1);
    r.seek(v,79);
    Test.assert(s.hill==0 && s.hillPlan==250 && s.hillWatts==250);
    Test.assert(s.hillTime(v)==29 && s.hillNP().equals("--"));
    r.seek(v,80);Test.assert(!s.hillNP().equals("--") && !s.hillPartial);
    r.seek(v,130);
    Test.assert(s.partner(v,false)==500 && s.partner(v,true)==500);
    Test.assert(s.hillTime(v)==80 && s.hillLeft(v)==1000);
    r.seek(v,166);
    Test.assert(s.partner(v,true)==550 && s.partner(v,false)==550);
    Test.assert(!s.hillNP().equals("--") && s.normal().equals("--"));
    r.seek(v,250);
    Test.assert(s.hillTime(v)==200 && s.hillLeft(v)==250 && s.hillPlan==250);
    v.elapsed=325.0;
    Test.assert(s.partner(v,true)==1500 && s.partner(v,false)==1625);
    v.estimated=true;Test.assert(s.partner(v,true)==null && s.partner(v,false)==null);
    v.estimated=false;
    r.seek(v,300);Test.assert(s.hill==-1 && s.hillTime(v)==null);
    r.seek(v,360);Test.assert(s.hill==2 && s.hillTime(v)==10 && s.hillNP().equals("--"));
    r.seek(v,0);Test.assert(s.hill==-1 && s.hillTime(v)==null && s.hillNP().equals("--"));
    // Adelantado al pie. El horario general y el de subida son independientes.
    r=new RaceReplay(2,1,120);v.replay=r;r.begin(v,p);r.seek(v,60);
    Test.assert(s.partner(v,false)==300 && s.partner(v,true)>310 && s.partner(v,true)<315);
    return true;
}

(:test)
function confirmedDetour66(logger as Test.Logger) as Boolean {
    var p=new RacePlan();
    Test.assert(p.load("TV1C0S2SW12KW00000000000000007PS01UO01O000FFK02TO00000X77"));
    var v=new RaceView();
    v.plan=p;v.initialLoadPending=false;
    var info=new Activity.Info();
    info.currentLocation=new Position.Location({:latitude=>41.0,:longitude=>0.0,:format=>:degrees});
    info.currentLocationAccuracy=Position.QUALITY_GOOD;
    info.timerState=Activity.TIMER_STATE_ON;
    info.nameOfDestination="TVX77 Ruta";info.currentPower=220;info.currentSpeed=10.0;
    info.distanceToDestination=20000.0;info.offCourseDistance=0.0;
    info.elapsedDistance=0.0;info.elapsedTime=0;info.timerTime=0;
    var s=v.segments;
    v.compute(info);Test.assert(v.verified);
    // Las lecturas duplicadas, pausas, GPS malo y otros FIT no cuentan.
    info.offCourseDistance=50.0;
    for(var i=1;i<=5;i++){
        info.elapsedTime=i*1000;info.timerTime=i*1000;
        if(i==3){info.timerState=Activity.TIMER_STATE_PAUSED;}
        if(i==4){info.timerState=Activity.TIMER_STATE_ON;info.currentLocationAccuracy=Position.QUALITY_POOR;}
        if(i==5){info.currentLocationAccuracy=Position.QUALITY_GOOD;info.nameOfDestination="TV999 otro";}
        v.compute(info);v.compute(info);
        Test.assert(!s.off && !s.back(v) && s.secondsAway()==0 && s.count==0);
    }
    // Ida y vuelta de 200 m. Los últimos 30 m sí corresponden al plan.
    info.nameOfDestination="TVX77 Ruta";
    for(var j=1;j<=43;j++){
        info.elapsedTime=(j+5)*1000;info.timerTime=info.elapsedTime;
        info.elapsedDistance=j*10.0;
        info.offCourseDistance=j<=20?j*10.0:j<40?(40-j)*10.0:0.0;
        if(j>40){info.distanceToDestination=20000.0-(j-40)*10;}
        if(j==21){info.currentLocationAccuracy=Position.QUALITY_POOR;}
        if(j==22){info.currentLocationAccuracy=Position.QUALITY_GOOD;}
        v.compute(info);v.compute(info);
        if(j<=5 || j==21){Test.assert(!s.off && !s.back(v));}
        if(j==6){Test.assert(s.off && s.offSecs()==2 && s.offMeters==60);}
        if(j==20){Test.assert(s.off && s.offMax==200 && s.offSecs()==16);}
        if(j==24){Test.assert(s.off && s.nearer && s.offSecs()==18);}
    }
    Test.assert(!s.off && s.back(v) && s.offMax==200 && s.offExtra==400);
    Test.assert(s.count==1 && s.offSecs()==31 && s.secondsAway()==31);
    Test.assert(v.verified && !v.estimated && v.progress==30);
    v.elapsed+=6;Test.assert(!s.back(v));
    v.resetMeasures();
    Test.assert(!s.off && !s.back(v) && s.offExtra==-1 && s.offSecs()==0 && s.count==0);
    return true;
}
