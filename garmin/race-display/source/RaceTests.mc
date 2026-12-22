import Toybox.Activity;
import Toybox.Application;
import Toybox.Graphics;
import Toybox.Lang;
import Toybox.Position;
import Toybox.Test;

// Pruebas del campo para el simulador Connect IQ. Las funciones (:test)
// quedan excluidas de la aplicación que se copia en el Edge.
(:test)
function racePlanTV1(logger as Test.Logger) as Boolean {
    var p=new RacePlan();
    // Generado por buildRacePlan: 20 km, parada de 60 s al km 10.
    var code="TV1C0S2SW12KW00000000000000007PS01UO01O000FFK02TO00000X77";
    Test.assert(p.load(code));
    Test.assertEqual("X77",p.id);
    Test.assertEqual(20000,p.distance);
    Test.assertEqual(3660,p.total);
    Test.assertEqual(2400,p.reference(10000,-1,0)[0]);
    Test.assertEqual(2460,p.reference(10000,1,90)[0]);
    Test.assert(!p.load("TV1C0S2SW12KW00000000000000007PS01UO01O000FFK02TO00000X78"));
    Test.assert(!p.load("TV1C0S2SW12KW00000000000000007PS01UO01O000FFK02TO00000X7ñ"));
    return true;
}

(:test)
function raceNavigation(logger as Test.Logger) as Boolean {
    var v=new RaceView();
    v.initialLoadPending=false; // fixture: controla el estado sin leer las propiedades del simulador
    var p=new RacePlan();
    Test.assert(p.load("TV1C0S2SW12KW00000000000000007PS01UO01O000FFK02TO00000X77"));
    v.plan=p;
    var info=new Activity.Info();
    info.currentLocation=new Position.Location({:latitude=>41.0,:longitude=>0.0,:format=>:degrees});
    info.currentLocationAccuracy=Position.QUALITY_GOOD;
    info.timerState=Activity.TIMER_STATE_OFF;
    info.elapsedTime=0;
    info.elapsedDistance=0.0;
    info.distanceToDestination=20000.0;
    info.offCourseDistance=0.0;
    info.nameOfDestination="TVBAD Ruta";
    v.compute(info);
    Test.assertEqual("TRAYECTO DISTINTO",v.status);
    info.nameOfDestination="TVX77 Ruta";
    v.compute(info);
    Test.assertEqual("PLAN LISTO",v.status);
    Test.assert(!v.verified);
    v.onTimerStart();
    info.timerState=Activity.TIMER_STATE_ON;
    info.currentLocation=new Position.Location({:latitude=>42.0,:longitude=>0.0,:format=>:degrees});
    v.compute(info);
    Test.assert(v.estimated && !v.verified && v.reference!=null);
    info.currentLocation=new Position.Location({:latitude=>41.0,:longitude=>0.0,:format=>:degrees});
    info.elapsedTime=45000;
    v.compute(info);
    Test.assert(v.verified);
    info.currentLocationAccuracy=Position.QUALITY_POOR;
    v.compute(info);
    Test.assert(v.estimated && v.delta!=null && v.reference!=null && v.lastProgress==0);
    info.currentLocationAccuracy=Position.QUALITY_GOOD;
    info.currentSpeed=5.0;
    for(var i=0;i<3;i++){
        info.elapsedTime=2355000+i*1000;
        info.elapsedDistance=9985.0+5*i;
        info.distanceToDestination=10015.0-5*i;
        v.compute(info);
    }
    Test.assert(!v.estimated && v.lastProgress==9995);
    info.elapsedTime=2358000;
    info.elapsedDistance=10000.0;
    info.distanceToDestination=10000.0;
    info.currentSpeed=0.0;
    v.compute(info);
    Test.assertEqual(-42,v.delta);
    info.elapsedTime=2448000;
    v.compute(info);
    Test.assertEqual(-12,v.delta);
    info.currentSpeed=2.0;
    v.compute(info);
    Test.assertEqual(-12,v.delta);
    v.reload();
    Test.assert(v.changed && v.plan==p);
    v.onTimerReset();
    Test.assert(!v.changed && !v.started && !v.verified && v.delta==null);
    return true;
}

(:test)
function racePower(logger as Test.Logger) as Boolean {
    var v=new RaceView();
    v.initialLoadPending=false; // fixture: controla el estado sin leer las propiedades del simulador
    v.samplePower(200,0);
    Test.assert(v.actual==null);
    v.onTimerStart();
    v.samplePower(0,1000);
    v.samplePower(90,2000);
    Test.assert(v.actual==null);
    v.samplePower(180,3000);
    Test.assertEqual(90,v.actual);
    v.samplePower(90,4000);
    Test.assertEqual(120,v.actual);
    v.onTimerPause();
    Test.assert(v.actual==null);
    v.onTimerResume();
    v.samplePower(80,5000);
    v.samplePower(80,6000);
    v.samplePower(80,12000);
    Test.assert(v.actual==null);
    v.samplePower(null,13000);
    Test.assertEqual(0,v.powerCount);
    return true;
}

(:test)
function displayStudioTD1(logger as Test.Logger) as Boolean {
    var p=new RacePlan();
    Test.assert(p.load("TV1C0S2SW12KW00000000000000007PS01UO01O000FFK02TO00000X77"));
    var settings=new DisplaySettings();
    Test.assert(settings.load("TD1X7712D10123456789ABCDEFGHIJKLMNF02BCW07PSS95",p));
    Test.assertEqual(1,settings.fields[0]);
    Test.assertEqual(2,settings.fields[1]);
    Test.assertEqual(24,settings.profile.size());
    Test.assertEqual(3000,settings.nextCue(15,1000.0));
    Test.assert(settings.nextCue(15,3001.0)==null);
    Test.assertEqual(10000,settings.nextCue(32,1000.0));
    Test.assert(!settings.load("TD1ABC12D0123",p));
    Test.assert(settings.load("TD1X7712D0M013KEH",p));
    Test.assertEqual(3,settings.mapFields[2]);
    Test.assert(!settings.load("TD1X7712D0M033KG7",p));
    Test.assert(settings.load("TD1X7780D06YJ",p));
    Test.assertEqual(8,settings.fields[0]);
    Test.assertEqual(2,settings.mapFields[2]);
    Test.assert(settings.load("TD1X7708D0M013GTS",p));
    Test.assertEqual(8,settings.fields[1]);
    Test.assertEqual(3,settings.mapFields[2]);
    Test.assert(!settings.load("TD1X7790D0TY2",p));
    return true;
}

// Verifica la selección con resoluciones de los perfiles del manifiesto.
// La métrica real de fuentes y el dibujo se deben verificar en el simulador oficial.
(:test)
function raceDisplayTiers(logger as Test.Logger) as Boolean {
    Test.assertEqual(0,RaceView.displayTier(100,80));
    Test.assertEqual(0,RaceView.displayTier(239,158));
    Test.assertEqual(0,RaceView.displayTier(246,161));
    Test.assertEqual(1,RaceView.displayTier(240,320));
    Test.assertEqual(1,RaceView.displayTier(246,322));
    Test.assertEqual(1,RaceView.displayTier(240,400));
    Test.assertEqual(2,RaceView.displayTier(282,470));
    Test.assertEqual(2,RaceView.displayTier(360,640));
    Test.assertEqual(2,RaceView.displayTier(420,600));
    Test.assertEqual(2,RaceView.displayTier(480,800));
    Test.assertEqual(0,RaceView.displayTier(220,289));
    Test.assertEqual(1,RaceView.displayTier(220,290));
    Test.assertEqual(1,RaceView.displayTier(250,379));
    Test.assertEqual(2,RaceView.displayTier(250,380));
    return true;
}

// El tiempo activo excluye la pausa. El contador de NP sí conserva
// las ventanas válidas y las muestras anteriores a una pausa real.
(:test)
function racePowerWindows(logger as Test.Logger) as Boolean {
    var v=new RaceView();
    v.initialLoadPending=false; // fixture: controla el estado sin leer las propiedades del simulador
    v.onTimerStart();
    for(var i=1;i<=29;i++){v.sampleTimedPower(200,60000+i*1000,i*1000);}
    Test.assertEqual(0,v.npWindows);
    v.onTimerPause();
    v.sampleTimedPower(null,100000,29000);
    v.onTimerResume();
    v.sampleTimedPower(200,101000,30000);
    Test.assertEqual(1,v.npWindows);
    Test.assert(v.actual==null && !v.npIncomplete);
    for(var j=31;j<=599;j++){v.sampleTimedPower(200,71000+j*1000,j*1000);}
    Test.assertEqual(570,v.npWindows);
    Test.assertEqual("--",v.normalizedPower());
    v.sampleTimedPower(200,671000,600000);
    Test.assertEqual("200",v.normalizedPower());
    // Un callback duplicado no añade una muestra extra.
    v.sampleTimedPower(400,671010,600000);
    v.sampleTimedPower(null,671015,600000);
    Test.assertEqual(571,v.npWindows);
    Test.assert(!v.npIncomplete && v.actual==200);
    v.sampleTimedPower(null,672000,601000);
    Test.assert(v.npIncomplete && v.actual==null);
    Test.assertEqual("200",v.normalizedPower());
    for(var k=602;k<=630;k++){v.sampleTimedPower(200,71000+k*1000,k*1000);}
    Test.assertEqual(571,v.npWindows);
    Test.assertEqual("200",v.normalizedPower());
    v.sampleTimedPower(200,702000,631000);
    Test.assertEqual(572,v.npWindows);
    Test.assertEqual("200",v.normalizedPower());
    Test.assert(v.npIncomplete);
    v.onTimerReset();
    Test.assert(!v.npIncomplete && v.npWindows==0 && v.npSize==0);
    return true;
}

(:test)
function raceNpDescent61(logger as Test.Logger) as Boolean {
    var v=new RaceView();
    v.initialLoadPending=false;
    v.onTimerStart();
    for(var i=1;i<=600;i++){v.samplePower(240,i*1000);}
    Test.assertEqual("240",v.normalizedPower());
    // Dos minutos de bajada a rueda libre. 691 ventanas en toda la salida.
    for(var j=601;j<=720;j++){v.samplePower(0,j*1000);}
    Test.assertEqual(0,v.actual);
    Test.assertEqual(691,v.npWindows);
    Test.assertEqual("229",v.normalizedPower());
    v.onTimerPause();
    v.samplePower(null,745000);
    Test.assert(!v.npIncomplete && v.normalizedPower().equals("229"));
    v.onTimerResume();
    v.samplePower(0,746000);
    Test.assertEqual(692,v.npWindows);
    v.samplePower(null,747000);
    Test.assert(v.npIncomplete && v.normalizedPower().equals("229"));
    v.resetMeasures();
    Test.assert(v.normalizedPower().equals("--") && !v.npIncomplete);
    return true;
}

(:test)
function raceZeroAndGap(logger as Test.Logger) as Boolean {
    var v=new RaceView();
    v.initialLoadPending=false; // fixture: controla el estado sin leer las propiedades del simulador
    v.onTimerStart();
    for(var i=1;i<=600;i++){v.samplePower(0,i*1000);}
    Test.assertEqual("0",v.normalizedPower());
    Test.assert(!v.npIncomplete);
    v.samplePower(100,604000);
    Test.assert(v.npIncomplete && v.npSize==1 && v.actual==null);
    Test.assertEqual("0",v.normalizedPower());
    v.onTimerReset();
    v.onTimerStart();
    v.samplePower(100,10000);
    Test.assert(v.npIncomplete && v.npSize==1);
    return true;
}

(:test)
function raceDistanceAndFonts(logger as Test.Logger) as Boolean {
    Test.assertEqual("0 m",RaceView.formatDistance(-1));
    Test.assertEqual("1 m",RaceView.formatDistance(1.0));
    Test.assertEqual("999 m",RaceView.formatDistance(999));
    Test.assertEqual("1.0 km",RaceView.formatDistance(1000));
    Test.assertEqual("8.6 km",RaceView.formatDistance(8600.0));
    Test.assert(RaceView.numericText("-00:42"));
    Test.assert(RaceView.numericText("+1:00:24"));
    Test.assert(!RaceView.numericText("SIN REFERENCIA"));
    Test.assert(!RaceView.numericText("850 m"));
    Test.assert(!RaceView.numericText("8.6 km"));
    return true;
}

(:test)
function displayStudioTD2(logger as Test.Logger) as Boolean {
    var p=new RacePlan();
    Test.assert(p.load("TV1C0S2SW12KW00000000000000007PS01UO01O000FFK02TO00000X77"));
    var settings=new DisplaySettings();
    Test.assert(settings.load("TD2X7770L0W02BCB040000000004S8000004V0005K0FFK005KC0104V0MK5",p));
    Test.assertEqual(7,settings.fields[0]);
    Test.assertEqual(3000,settings.nextCue(32,0.0));
    Test.assertEqual(200,settings.ascentRemaining(6200.0,p.distance));
    Test.assertEqual(100,settings.ascentRemaining(6250.0,p.distance));
    Test.assertEqual(0,settings.ascentRemaining(6300.0,p.distance));
    Test.assertEqual(1,settings.climbsRemaining(6250.0));
    Test.assertEqual(0,settings.climbsRemaining(6300.0));
    Test.assert(settings.load("TD1X7712D10123456789ABCDEFGHIJKLMNF02BCW07PSS95",p));
    Test.assert(settings.ascentRemaining(0.0,p.distance)==null);
    Test.assert(settings.climbsRemaining(0.0)==null);
    return true;
}

(:test)
function raceCompatibleMath(logger as Test.Logger) as Boolean {
    Test.assertEqual(0,RaceView.maxValue(0,-1));
    Test.assertEqual(21,RaceView.maxValue(21,17.5));
    Test.assertEqual(26.5,RaceView.maxValue(21,26.5));
    Test.assertEqual(22,RaceView.minValue(22,23));
    Test.assertEqual(0.5,RaceView.minValue(1.0,0.5));
    Test.assertEqual(25.5,RaceView.absValue(-25.5));
    Test.assertEqual(0,RaceView.absValue(0));
    return true;
}

(:test)
function raceReplayClock(logger as Test.Logger) as Boolean {
    var v=new RaceView();
    v.initialLoadPending=false; // fixture: controla el estado sin leer las propiedades del simulador
    v.resetMeasures();
    var sim=new RaceReplay(2,0,60);
    var p=new RacePlan();
    Test.assert(p.load(sim.demoPlan()));
    v.plan=p;
    v.studio=new DisplaySettings();
    Test.assert(v.studio.load(sim.demoDisplay(),p));
    v.replay=sim;
    sim.begin(v,p);
    Test.assertEqual(2160,sim.duration);
    Test.assertEqual(3,v.studio.climbsRemaining(v.progress));
    Test.assertEqual(670,v.studio.ascentRemaining(v.progress,p.distance));
    sim.tick(v,1000);
    sim.tick(v,1500);
    sim.tick(v,1500);
    Test.assertEqual(30,sim.second);
    Test.assertEqual(1,v.npWindows);
    sim.tick(v,9500);
    Test.assertEqual(30,sim.second);
    sim.seek(v,599);
    Test.assertEqual("--",v.normalizedPower());
    sim.seek(v,600);
    Test.assert(!v.normalizedPower().equals("--") && !v.npIncomplete);
    Test.assertEqual(2,v.studio.climbsRemaining(v.progress));
    sim.seek(v,1094);
    Test.assert(v.stopIndex>=0 && v.progress==8200 && v.speedNow==0);
    Test.assertEqual("AQUI",v.cueDistance(15));
    Test.assertEqual("AQUI",v.cueDistance(13));
    Test.assertEqual("AQUI",v.cueDistance(27));
    Test.assert(!sim.cueNow(32));
    sim.seek(v,1120);
    Test.assert(v.delta==0 && v.progress==8200 && v.actual==0);
    sim.seek(v,1154);
    Test.assert(v.stopIndex<0 && v.delta==0);
    sim.seek(v,1155);
    Test.assert(v.progress>8200);
    sim.seek(v,1274);
    Test.assert(!sim.cueNow(15) && !sim.cueNow(13) && !sim.cueNow(27));
    sim.seek(v,2300);
    Test.assert(v.finishTime==2160 && v.finishDelta==0 && v.progress==18000);
    Test.assertEqual(0,v.studio.climbsRemaining(v.progress));
    sim.seek(v,0);
    Test.assert(v.npWindows==0 && v.finishTime==null && v.progress==0 && v.actual==null);
    return true;
}

(:test)
function raceReplayScenarios(logger as Test.Logger) as Boolean {
    var v=new RaceView();
    v.initialLoadPending=false; // fixture: controla el estado sin leer las propiedades del simulador
    var p=new RacePlan();
    Test.assert(p.load("TV1C0S2SW12KW00000000000000007PS01UO01O000FFK02TO00000X77"));
    v.plan=p;
    v.studio=new DisplaySettings();
    Test.assert(v.studio.load("TD1X7712D10123456789ABCDEFGHIJKLMNF02BCW07PSS95",p));
    for(var i=1;i<=2;i++){
        var sim=new RaceReplay(1,i,120);
        v.replay=sim;
        sim.begin(v,p);
        var sign=i==1?-1:1;
        Test.assertEqual(3660+180*sign,sim.duration);
        sim.seek(v,2400+120*sign+20);
        Test.assert(v.progress==10000 && v.delta==120*sign && v.stopIndex==1);
        Test.assert(sim.cueNow(32));
        sim.seek(v,sim.duration);
        Test.assertEqual(180*sign,v.finishDelta);
        Test.assertEqual(i==1?"ADELANTADO":"RETRASADO",v.status);
    }
    v.onTimerStart();
    Test.assert(v.replay==null && v.started && !v.verified && !v.paused);
    Test.assert(v.finishTime==null && v.progress==0 && v.delta==null);
    Test.assert(!v.npStarted && v.npWindows==0 && v.actual==null);
    v.reload();
    Test.assert(v.changed && v.replay==null);
    return true;
}

(:test)
function raceBeforeStart(logger as Test.Logger) as Boolean {
    var v=new RaceView();
    v.initialLoadPending=false; // fixture: controla el estado sin leer las propiedades del simulador
    v.replay=null;
    v.resetMeasures();
    var p=new RacePlan();
    Test.assert(p.load("TV1C0S2SW12KW00000000000000007PS01UO01O000FFK02TO00000X77"));
    v.plan=p;
    Test.assert(v.planAverage(p)>19.66 && v.planAverage(p)<19.68);
    var info=new Activity.Info();
    info.timerState=Activity.TIMER_STATE_OFF;
    info.elapsedTime=0;
    info.elapsedDistance=0.0;
    v.compute(info);
    Test.assertEqual("ESPERANDO GPS",v.status);
    info.currentLocation=new Position.Location({:latitude=>41.0,:longitude=>0.0,:format=>:degrees});
    info.currentLocationAccuracy=Position.QUALITY_GOOD;
    v.compute(info);
    Test.assertEqual("ACTIVA EL TRAYECTO",v.status);
    info.nameOfDestination="TVX77 Ruta";
    info.distanceToDestination=20000.0;
    v.compute(info);
    Test.assertEqual("SIN REFERENCIA",v.status);
    info.offCourseDistance=0.0;
    v.compute(info);
    Test.assertEqual("PLAN LISTO",v.status);
    Test.assert(!v.started && !v.verified);
    return true;
}

(:test)
function raceDisplayTD3(logger as Test.Logger) as Boolean {
    var sim=new RaceReplay(2,0,60);
    var p=new RacePlan();
    Test.assert(p.load(sim.demoPlan()));
    var prefs=new DisplaySettings();
    Test.assert(prefs.load(sim.demoDisplay(),p));
    Test.assert(prefs.splitWater && prefs.cues.size()==9);
    Test.assertEqual(1800,prefs.nextCue(13,0.0));
    Test.assertEqual(3200,prefs.nextCue(15,0.0));
    Test.assertEqual(8200,prefs.nextCue(27,0.0));
    Test.assert(prefs.nextCue(32,0.0)==null);
    Test.assert(prefs.load("TD21O700D1247EKNB79GOSHA59EMWZNE87W01E0F02GWW04H4F06BSW06BSW09KGF0AQ4W0CQCB0A00000000015O001802S00055040G0055058W007306BS00BB08PW00BB0A1400D40B9K00IM0DW000IMC0302S006BS0B9KFC5",p));
    Test.assert(!prefs.splitWater && prefs.nextCue(13,0.0)==null);
    Test.assertEqual(1800,prefs.nextCue(32,0.0));
    return true;
}

(:test)
function raceFitTurns(logger as Test.Logger) as Boolean {
    var p=new RacePlan();
    Test.assert(p.load("TV1C0S2SW12KW00000000000000007PS01UO01O000FFK02TO00000X77"));
    var v=new RaceView();
    v.initialLoadPending=false; // fixture: controla el estado sin leer las propiedades del simulador
    v.replay=null;v.resetMeasures();v.plan=p;v.studioInvalid=false;
    var info=new Activity.Info();
    info.currentLocation=new Position.Location({:latitude=>41.0,:longitude=>0.0,:format=>:degrees});
    info.currentLocationAccuracy=Position.QUALITY_GOOD;
    info.timerState=Activity.TIMER_STATE_OFF;
    info.elapsedTime=0;
    info.elapsedDistance=0.0;
    info.distanceToDestination=20000.0;
    info.offCourseDistance=0.0;
    info.nameOfDestination="TVX77 Ruta";
    info.nameOfNextPoint="TVX77-IZQ";
    info.distanceToNextPoint=200.0;
    v.compute(info);
    Test.assertEqual(0,v.turnKind());
    info.timerState=Activity.TIMER_STATE_ON;
    v.compute(info);
    Test.assertEqual(1,v.turnKind());
    info.nameOfNextPoint="TVX77-DER";
    info.distanceToNextPoint=0.0;
    v.compute(info);
    Test.assertEqual(2,v.turnKind());
    info.nameOfNextPoint="TVX77-RECTO";
    info.distanceToNextPoint=64.7;
    v.compute(info);
    Test.assertEqual(3,v.turnKind());
    var labels=["CONTROL","TVX77-CONTROL","TVX77-DER ","TVX77-izq","TVBAD-IZQ","IZQ"];
    for(var i=0;i<labels.size();i++){
        info.nameOfNextPoint=labels[i];
        v.compute(info);
        Test.assertEqual(0,v.turnKind());
    }
    info.nameOfNextPoint=null;
    v.compute(info);
    Test.assertEqual(0,v.turnKind());
    info.nameOfNextPoint="TVX77-IZQ";
    info.distanceToNextPoint=null;
    v.compute(info);
    Test.assertEqual(0,v.turnKind());
    info.distanceToNextPoint=-0.1;
    v.compute(info);
    Test.assertEqual(0,v.turnKind());
    info.distanceToNextPoint=200.1;
    v.compute(info);
    Test.assertEqual(0,v.turnKind());
    info.distanceToNextPoint=25.0;
    info.offCourseDistance=36.0;
    v.compute(info);
    Test.assertEqual("FUERA DE RUTA",v.status);
    Test.assertEqual(0,v.turnKind());
    info.offCourseDistance=0.0;
    info.currentLocationAccuracy=Position.QUALITY_POOR;
    v.compute(info);
    Test.assertEqual("SIN GPS",v.status);
    Test.assertEqual(0,v.turnKind());
    info.currentLocationAccuracy=Position.QUALITY_GOOD;
    info.nameOfDestination="TVBAD Ruta";
    v.compute(info);
    Test.assertEqual("TRAYECTO DISTINTO",v.status);
    Test.assertEqual(0,v.turnKind());
    info.nameOfDestination="TVX77 Ruta";
    info.distanceToDestination=null;
    v.compute(info);
    Test.assertEqual(0,v.turnKind());
    for(var step=1;step<=3;step++){
        info.elapsedTime=step*1000;
        info.elapsedDistance=5.0*step;
        info.distanceToDestination=20000.0-5.0*step;
        v.compute(info);
        Test.assertEqual(step==3?1:0,v.turnKind());
    }
    v.onTimerPause();
    Test.assertEqual(0,v.turnKind());
    v.onTimerResume();
    Test.assertEqual(0,v.turnKind());
    v.compute(info);
    Test.assertEqual(1,v.turnKind());
    v.studioInvalid=true;
    Test.assertEqual(0,v.turnKind());
    v.studioInvalid=false;v.changed=true;
    Test.assertEqual(0,v.turnKind());
    v.changed=false;v.replay=new RaceReplay(1,0,60);
    Test.assertEqual(0,v.turnKind());
    v.replay=null;
    info.elapsedTime=2400000;
    info.elapsedDistance=10000.0;
    info.distanceToDestination=10000.0;
    info.currentSpeed=0.0;
    v.compute(info);
    Test.assert(v.stopIndex==1 && v.turnKind()==0);
    info.elapsedTime=3660000;
    info.elapsedDistance=20000.0;
    info.distanceToDestination=0.0;
    info.currentSpeed=3.0;
    v.compute(info);
    Test.assert(v.finishTime==3660 && v.turnKind()==0);
    return true;
}

(:test)
function racePendingRows(logger as Test.Logger) as Boolean {
    var v=new RaceView();
    v.initialLoadPending=false; // fixture: controla el estado sin leer las propiedades del simulador
    v.replay=null;v.resetMeasures();v.studioInvalid=false;
    v.studio=new DisplaySettings();
    Test.assertEqual(0,v.pendingKinds().size());
    v.studio.splitWater=true;
    v.studio.cues=[[15,100],[13,200],[27,350]];
    var kinds=v.pendingKinds();
    Test.assert(kinds.size()==3 && kinds[0]==15 && kinds[1]==13 && kinds[2]==27);
    v.started=true;v.reference=[0,-1,1000];
    v.progress=100.1;
    kinds=v.pendingKinds();
    Test.assert(kinds.size()==2 && kinds[0]==13 && kinds[1]==27);
    v.progress=350.0;
    kinds=v.pendingKinds();
    Test.assert(kinds.size()==1 && kinds[0]==27);
    v.progress=350.1;
    Test.assertEqual(0,v.pendingKinds().size());
    v.studio.splitWater=false;
    v.studio.cues=[[32,500]];
    kinds=v.pendingKinds();
    Test.assert(kinds.size()==1 && kinds[0]==32);
    v.studioInvalid=true;
    Test.assertEqual(0,v.pendingKinds().size());
    v.studioInvalid=false;
    v.suppress("SIN GPS");
    Test.assertEqual(0,v.pendingKinds().size());
    Test.assert(RaceView.fitsBand(420,85) && RaceView.fitsBand(240,70));
    Test.assert(!RaceView.fitsBand(200,100) && !RaceView.fitsBand(420,45));
    Test.assert(!RaceView.fitsBand(420,600) && !RaceView.fitsBand(220,280));
    return true;
}

(:test)
function mapWorkKj(logger as Test.Logger) as Boolean {
    var v=new RaceView();
    v.initialLoadPending=false; // fixture: controla el estado sin leer las propiedades del simulador
    v.onTimerStart();
    Test.assertEqual("--",v.fieldValue(8));
    v.samplePower(500,0);
    Test.assert(!v.workValid);
    v.samplePower(500,1000);
    v.samplePower(500,1000);
    v.samplePower(500,2000);
    Test.assertEqual("TOTAL kJ",v.fieldLabel(8));
    Test.assertEqual("1",v.fieldValue(8));
    Test.assertEqual(1.0,v.workKj);
    v.samplePower(null,3000);
    v.samplePower(500,4000);
    Test.assertEqual("kJ PARC.",v.fieldLabel(8));
    Test.assert(v.npIncomplete);
    v.onTimerPause();
    v.onTimerResume();
    v.samplePower(500,6000);
    Test.assertEqual(1.0,v.workKj);
    v.onTimerReset();
    Test.assertEqual("--",v.fieldValue(8));
    Test.assert(!v.workValid);
    return true;
}

// Los vectores se comparten con tests/profile-stops.test.mjs y build-plan.py.
(:test)
function raceProfileStops59(logger as Test.Logger) as Boolean {
    var p=new RacePlan();
    Test.assert(p.load("TV1C0S2SW12KW00000000000000007PS01UO01O000FFK02TO00000X77"));
    var v=new RaceView();
    v.initialLoadPending=false;
    var s=v.studio;
    Test.assert(s.load("TD1X7700D0Q00RSR02BCS02BCW02BCF035WP04MOH0668X0DW082Y",p));
    Test.assert(s.stops.size()==4 && s.cues.size()==4);
    Test.assert(s.stops[0][0]==27 && s.stops[1][0]==28 && s.stops[0][1]==3000);
    Test.assert(s.stops[2][0]==25 && s.stops[3][0]==33);
    Test.assert(s.profileDrink(0.0,p.rows)==1000 && s.profileDrink(1001.0,p.rows)==8000);
    Test.assert(s.nextCue(32,0.0)==3000 && s.nextCue(32,3001.0)==null);
    Test.assert(v.profileFood(p,0.0)==4100 && v.profileFood(p,4101.0)==null);
    Test.assert(s.load("TD2X7700D0Q00RSR02BCS02BCW02BCF035WP04MOH0668X0DW0B030000000003UW008C0FFK008CC0103UWO8N",p));
    Test.assert(!s.load("TD1X7700D0R0001S0001X0001ELX",p));
    Test.assert(!s.load("TD1X7700D0S0001W0001S0001WBX",p));
    Test.assert(!s.load("TD1X7700D0R0002Q0001LVL",p));
    Test.assert(!s.load("TD1X7700D0X0FFK8Y8",p));
    Test.assert(s.stops.size()==4 && s.summits.size()==1);
    Test.assert(s.load("TD1X7700D0M013W02BC0S2",p) && s.stops.size()==0);
    Test.assert(s.profileDrink(0.0,p.rows)==3000);
    return true;
}

(:test)
function raceProfileFood59(logger as Test.Logger) as Boolean {
    var p=new RacePlan();
    p.rows=[[0,0,0,200],[5000,900,120,200],[10000,1920,0,-1]];
    p.distance=10000;
    var v=new RaceView();
    v.initialLoadPending=false;
    var spec=new WorkPlan();
    spec.points=[0,0,5000,300,10000,500];spec.count=3;spec.mode=1;
    spec.firstKj=240;spec.everyKj=300;spec.backupMin=25;spec.firstMin=20;
    v.studio.work=spec;
    Test.assert(v.profileFood(p,0.0)==4000);
    v.workKj=220.0;v.intake.ageMs=480000;
    Test.assert(v.profileFood(p,3000.0)==3667);
    v.intake.missing=true;
    Test.assert(v.profileFood(p,3000.0)==7000);
    Test.assert(v.profileFood(p,9500.0)==null);
    Test.assert(v.intake.count==0 && v.intake.ageMs==480000);
    return true;
}

// El vector TD2 se comparte con el codificador web y el validador Python.
(:test)
function raceWorkK1(logger as Test.Logger) as Boolean {
    var p=new RacePlan();
    Test.assert(p.load("TV1C0S2SW12KW00000000000000007PS01UO01O000FFK02TO00000X77"));
    var s=new DisplaySettings();
    Test.assert(s.load("TD2X7700D0M013K1105K08C0F0K1404015O040000000003UW00DW07PS00DW0FFK0104W02BCB030000000003UW008C0FFK008CC0103UWOW3",p));
    var spec=s.work;
    if(spec==null){return false;}
    Test.assert(s.liveFood() && spec.mode==1 && spec.count==4 && spec.budget==1500);
    Test.assert(spec.firstKj==200 && spec.everyKj==300 && spec.backupMin==40);
    Test.assert(spec.firstMin==15 && spec.everyMin==20);
    Test.assertEqual(0.0,spec.plannedKj(-10.0));
    Test.assertEqual(250.0,spec.plannedKj(2500.0));
    Test.assertEqual(500.0,spec.plannedKj(7500.0));
    Test.assertEqual(900.0,spec.plannedKj(15000.0));
    Test.assertEqual(1300.0,spec.plannedKj(20001.0));
    Test.assert(s.mapFields[2]==3 && s.nextCue(32,0.0)==3000 && s.ascentRemaining(0.0,p.distance)==300);
    // Todos estos códigos tienen checksum correcto pero una estrategia inválida.
    Test.assert(!s.load("TD1X7700D0K2105K08C0F0K1404015O040000000003UW00DW07PS00DW0FFK0104F012CW02BCDU2",p));
    Test.assert(!s.load("TD1X7700D0K1105K08C0F0K1404015O040000000003UW00DW07PS00DW0FFL0104F012CW02BC8H8",p));
    Test.assert(!s.load("TD1X7700D0K1105K08C0F0K1404015O040000000003UW00DX07PS00DW0FFK0104F012CW02BC7L8",p));
    Test.assert(!s.load("TD1X7700D0K1105K08C0F0K1404015O040000000007PS00DW07PS00DW0FFK0104F012CW02BCZWW",p));
    Test.assert(!s.load("TD1X7700D0K1005K08C0F0K1404015O040000000003UW00DW07PS00DW0FFK0104F012CW02BC8BU",p));
    Test.assert(!s.load("TD3X7700D0K1105K08C0F0K1404015O040000000003UW00DW07PS00DW0FFK0104F012CW02BCHYL",p));
    Test.assert(!s.load("TD1X7700D0K1100008C0F0K1404015O040000000003UW00DW07PS00DW0FFK0104F012CW02BC0V5",p));
    Test.assert(s.work==spec && s.mapFields[2]==3);
    Test.assert(s.load("TD1X7700D0K1005K08C0F0K1400015O040000000003UW00DW07PS00DW0FFK0104F012CW02BC17Q",p));
    Test.assert(!s.liveFood() && s.nextCue(15,0.0)==1380);
    Test.assert(s.load("TD1X7700D0M01371K",p));
    Test.assert(s.work==null && s.mapFields[2]==3);
    return true;
}

(:test)
function raceLiveIntake(logger as Test.Logger) as Boolean {
    var p=new RacePlan();
    Test.assert(p.load("TV1C0S2SW12KW00000000000000007PS01UO01O000FFK02TO00000X77"));
    var v=new RaceView();
    v.initialLoadPending=false; // fixture: controla el estado sin leer las propiedades del simulador
    v.replay=null;v.resetMeasures();v.plan=p;v.studioInvalid=false;
    Test.assert(v.studio.load("TD1X7700D0K1105K08C0F0K1404015O040000000003UW00DW07PS00DW0FFK0104F012CW02BC0MJ",p));
    var spec=v.studio.work;
    if(spec==null){return false;}
    Test.assertEqual("1500 kJ",v.workTarget());
    Test.assertEqual("200 kJ",v.cueDistance(15));
    Test.assertEqual(2,v.pendingKinds().size());
    v.started=true;v.verified=true;v.reference=[0,200,5000];v.progress=2500.0;
    var tracker=v.intake;
    // 500 W durante 600 s. No hay un segundo aviso en el mismo segundo.
    v.samplePower(500,0);
    for(var i=1;i<=600;i++){
        v.samplePower(500,i*1000);
        tracker.advance(spec,1000,v.workKj,true,15000);
        if(i==500){Test.assert(tracker.count==0 && v.cueDistance(15).equals("2 MIN"));}
    }
    Test.assertEqual("+50",v.workDifference());
    v.progress=5000.0;
    Test.assertEqual("-200",v.workDifference());
    Test.assertEqual("AHORA",v.cueDistance(15));
    tracker.advance(spec,0,v.workKj,true,15000);
    Test.assert(tracker.count==1 && tracker.baseKj==300.0);
    tracker.advance(spec,15000,300.0,true,15000);
    Test.assertEqual("300 kJ",v.cueDistance(15));
    v.samplePower(null,601000);
    Test.assertEqual("--",v.workDifference());
    Test.assertEqual("20 MIN",v.cueDistance(15));
    // Recuperar el sensor no deshace el respaldo a mitad de intervalo.
    tracker.advance(spec,1000000,650.0,true,15000);
    Test.assert(tracker.count==1 && tracker.missing);
    tracker.advance(spec,185000,650.0,true,15000);
    Test.assert(tracker.count==2 && !tracker.missing);
    tracker.advance(spec,600000,950.0,false,15000);
    Test.assertEqual(2,tracker.count);
    tracker.advance(spec,1000,950.0,true,15000);
    Test.assertEqual(3,tracker.count);
    // Cero vatios medidos. Aplica el límite, no el reloj por falta de sensor.
    tracker.advance(spec,2399000,950.0,true,15000);
    Test.assertEqual(3,tracker.count);
    tracker.advance(spec,1000,950.0,true,15000);
    Test.assertEqual(4,tracker.count);
    tracker.advance(spec,5000000,3000.0,true,15000);
    Test.assert(!tracker.pending(spec) && tracker.count==4);
    v.progress=100.0;
    Test.assertEqual(1,v.pendingKinds().size());
    Test.assertEqual(32,v.pendingKinds()[0]);
    v.resetMeasures();
    Test.assert(v.intake.count==0 && !v.workValid);
    return true;
}

(:test)
function raceTimedIntake(logger as Test.Logger) as Boolean {
    var p=new RacePlan();
    Test.assert(p.load("TV1C0S2SW12KW00000000000000007PS01UO01O000FFK02TO00000X77"));
    var v=new RaceView();
    v.initialLoadPending=false; // fixture: controla el estado sin leer las propiedades del simulador
    v.resetMeasures();v.plan=p;v.studioInvalid=false;
    Test.assert(v.studio.load("TD1X7700D0K1205K08C01021403015O040000000003UW00DW07PS00DW0FFK0104F012CW02BCUIL",p));
    var spec=v.studio.work;
    if(spec==null){return false;}
    var tracker=v.intake;
    Test.assertEqual(0,tracker.clockStep(900000,900000));
    Test.assertEqual(0,tracker.clockStep(900000,900000));
    tracker.advance(spec,tracker.clockStep(950000,950000),500.0,true,15000);
    v.onTimerPause();
    v.onTimerResume();
    Test.assertEqual(0,tracker.clockStep(1800000,950000));
    Test.assert(tracker.ageMs==50000 && tracker.count==0);
    tracker.advance(spec,tracker.clockStep(1810000,960000),500.0,true,15000);
    Test.assertEqual(1,tracker.count);
    tracker.advance(spec,119999,900.0,true,15000);
    Test.assertEqual(1,tracker.count);
    tracker.advance(spec,1,900.0,true,15000);
    Test.assertEqual(2,tracker.count);
    // Las tomas dependen del segundo virtual, no del número de repintados.
    var sim=new RaceReplay(1,0,10);
    v.replay=sim;sim.begin(v,p);
    sim.seek(v,59);
    Test.assertEqual(0,v.intake.count);
    sim.seek(v,60);
    Test.assert(v.intake.count==1 && v.cueDistance(15).equals("AHORA"));
    sim.seek(v,180);
    Test.assertEqual(2,v.intake.count);
    Test.assertEqual("75",v.workTotal());
    Test.assertEqual("0",v.workDifference());
    sim.seek(v,0);
    // El control del km 10 ocupa de 2400 a 2460 s. Una toma al
    // llegar queda pendiente hasta reanudar, sin sumar la parada.
    spec.firstMin=40;
    sim.seek(v,2400);
    Test.assert(v.intake.count==0 && v.cueDistance(15).equals("AL SALIR"));
    sim.seek(v,2459);
    Test.assert(v.intake.count==0 && v.intake.ageMs==2400000);
    sim.seek(v,2460);
    Test.assert(v.intake.count==1 && v.intake.ageMs==0);
    sim.seek(v,0);
    Test.assert(v.intake.count==0 && !v.workValid);
    return true;
}

(:test)
function presentationV54(logger as Test.Logger) as Boolean {
    var p=new RacePlan();
    Test.assert(p.load("TV1C0S2SW12KW00000000000000007PS01UO01O000FFK02TO00000X77"));
    var settings=new DisplaySettings();
    Test.assert(settings.load("TD1X7783D0V30200DW015O02BC03UWV2R",p));
    Test.assertEqual(3,settings.layout);
    Test.assertEqual(-1,settings.activeClimb(499.0));
    Test.assertEqual(0,settings.activeClimb(500.0));
    Test.assertEqual(-1,settings.activeClimb(1500.0));
    Test.assertEqual(2,settings.activeClimb(3000.0));
    Test.assertEqual(5000,settings.nextTop(3100.0));
    Test.assert(settings.load("TD1X7780D06YJ",p));
    Test.assertEqual(0,settings.layout);
    Test.assertEqual(-1,settings.activeClimb(510.0));
    return true;
}


(:test)
function presentationV55Ultra(logger as Test.Logger) as Boolean {
    var p=new RacePlan();
    Test.assert(p.load("TV1C0S2SW12KW00000000000000007PS01UO01O000FFK02TO00000X77"));
    var settings=new DisplaySettings();
    Test.assert(settings.load("TD2X7783D0V6028AKBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBB02000000000FFK00M8GYG0",p));
    Test.assertEqual(3,settings.layout);
    Test.assertEqual(160,settings.climbRanges.size());
    Test.assertEqual(80,settings.summits.size());
    Test.assertEqual(158,settings.activeClimb(18970.0));
    Test.assertEqual(19170,settings.nextTop(18970.0));
    Test.assertEqual(1,settings.climbsRemaining(18970.0));
    Test.assertEqual(-1,settings.activeClimb(19170.0));
    Test.assert(!settings.load("TD2X7783D0V6928AKBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBM2KBB02000000000FFK00M8GBZR",p));
    Test.assertEqual(160,settings.climbRanges.size());
    Test.assert(settings.load("TD2X7783D0V100B02000000000FFK00M8E028UBODODODODODODODODODODODODODODODODODODODODODODODODODODODODODODODODODODODODODODODODODODODODODODODODODODODODODODODODODODODODODODODODODODODODODODODODODODODODODODODSCR",p));
    Test.assertEqual(1,settings.layout);
    Test.assertEqual(0,settings.climbRanges.size());
    Test.assertEqual(80,settings.summits.size());
    Test.assertEqual(19170,settings.nextTop(18970.0));
    return true;
}

(:test)
function raceFractionReminders(logger as Test.Logger) as Boolean {
    var p=new RacePlan();
    Test.assert(p.load("TV1C0S2SW12KW00000000000000007PS01UO01O000FFK02TO00000X77"));
    var s=new DisplaySettings();
    Test.assert(s.load("TD1X7700D0Q00RSH01JKW02BCKFZ",p));
    Test.assertEqual(1000,s.nextCue(26,0.0));
    Test.assertEqual(2000,s.nextCue(17,0.0));
    Test.assertEqual(3000,s.nextCue(32,0.0));
    return true;
}

// El campo recién creado no decodifica propiedades en la cadena de constructores.
(:test)
function raceDeferredInitialLoad(logger as Test.Logger) as Boolean {
    var v=new RaceView();
    Test.assert(v.initialLoadPending && v.plan==null && v.replay==null);
    v.loadMode(false);
    Test.assert(!v.initialLoadPending);
    var reopened=new RaceView();
    Test.assert(reopened.initialLoadPending && reopened.plan==null);
    return true;
}

// Reproducir la reentrada con TV1 y TD2/K1 ya guardados. La vista pequeña
// obliga al Edge 850 a pasar por la ruta genérica de la traza de v57.
(:test)
function raceProfileReentry(logger as Test.Logger) as Boolean {
    var oldPlan=Application.Properties.getValue("planCode");
    var oldDisplay=Application.Properties.getValue("displayCode");
    var oldMode=Application.Properties.getValue("raceMode");
    try {
        Application.Properties.setValue("raceMode",0);
        Application.Properties.setValue("planCode","TV1C0S2SW12KW00000000000000007PS01UO01O000FFK02TO00000X77");
        Application.Properties.setValue("displayCode","TD2X7700D0M013K1105K08C0F0K1404015O040000000003UW00DW07PS00DW0FFK0104W02BCB030000000003UW008C0FFK008CC0103UWOW3");
        var image=Graphics.createBufferedBitmap({:width=>180,:height=>80}).get();
        var dc=image.getDc();
        var info=new Activity.Info();
        info.timerState=Activity.TIMER_STATE_OFF;
        info.elapsedTime=0;
        for(var i=0;i<5;i++){
            var view=new DeviceRaceView();
            Test.assert(view.initialLoadPending);
            if(i%2==1){view.compute(info);}
            view.onLayout(dc);
            view.onUpdate(dc);
            Test.assert(!view.initialLoadPending && !view.studioInvalid && view.plan!=null);
            Test.assert(view.studio.work!=null && view.studio.summits.size()==1);
            var original=view.studio;
            view.onTimerStart();
            view.onLayout(dc);
            Test.assert(view.studio==original && view.started);
            view.reload();
            Test.assert(view.changed && view.studio==original);
            view.onTimerReset();
            Test.assert(!view.started && !view.changed && view.studio.work!=null);
        }
        var active=new DeviceRaceView();
        active.onTimerStart();
        active.onLayout(dc);
        Test.assert(active.started && active.studio.work!=null);
        var pending=new DeviceRaceView();
        Application.Properties.setValue("displayCode","");
        pending.onLayout(dc);
        Test.assert(pending.plan!=null && !pending.studioInvalid && pending.studio.work==null);
        Application.Properties.setValue("displayCode","TD2INVALIDO");
        pending.reload();
        Test.assert(pending.studioInvalid && pending.plan!=null);
        Application.Properties.setValue("displayCode","TD1X7780D06YJ");
        pending.reload();
        Test.assert(!pending.studioInvalid && pending.studio.fields[0]==8);
    } finally {
        Application.Properties.setValue("planCode",oldPlan==null?"":oldPlan);
        Application.Properties.setValue("displayCode",oldDisplay==null?"":oldDisplay);
        Application.Properties.setValue("raceMode",oldMode==null?0:oldMode);
    }
    return true;
}

// Desvío realista al salir, 300 m de rodeo y retorno lejos del origen.
// La pantalla sigue mostrando el plan, incluso al faltar temporalmente el GPS.
(:test)
function raceDetour60(logger as Test.Logger) as Boolean {
    var p=new RacePlan();
    Test.assert(p.load("TV1C0S2SW12KW00000000000000007PS01UO01O000FFK02TO00000X77"));
    var v=new RaceView();
    v.initialLoadPending=false;v.plan=p;
    Test.assert(v.studio.load("TD1X7700D0Q00RSR02BCS02BCW02BCF035WP04MOH0668X0DW082Y",p));
    var info=new Activity.Info();
    info.currentLocation=new Position.Location({:latitude=>41.01,:longitude=>0.0,:format=>:degrees});
    info.currentLocationAccuracy=Position.QUALITY_GOOD;
    info.timerState=Activity.TIMER_STATE_ON;
    info.nameOfDestination="TVX77 Ruta";info.currentPower=250;info.currentSpeed=5.0;
    info.nameOfNextPoint="TVX77-IZQ";info.distanceToNextPoint=60.0;
    info.offCourseDistance=92.0;
    for(var i=0;i<=120;i++){
        info.elapsedTime=i*1000;info.timerTime=i*1000;
        info.elapsedDistance=i*5.0;info.distanceToDestination=20000.0-i*5;
        v.compute(info);
    }
    Test.assert(v.estimated && !v.verified && v.progress==600 && v.lastProgress==null);
    Test.assert(v.reference!=null && v.workKj==30 && v.turnKind()==0);
    Test.assert(v.pendingKinds().size()>0 && v.studio.stops.size()==4);
    info.offCourseDistance=0.0;
    for(var j=1;j<=3;j++){
        info.elapsedTime=120000+j*1000;info.timerTime=info.elapsedTime;
        info.elapsedDistance=600.0+5*j;info.distanceToDestination=19700.0-5*j;
        v.compute(info);v.compute(info);
        Test.assertEqual(j==3?1:0,v.turnKind());
    }
    Test.assert(!v.estimated && v.verified && v.progress==315 && v.workKj==30.75);
    info.elapsedTime=840000;info.timerTime=840000;info.elapsedDistance=4200.0;
    info.distanceToDestination=16100.0;v.compute(info);
    Test.assert(v.progress==3900 && !v.estimated && v.delta==-96);
    info.currentLocationAccuracy=Position.QUALITY_POOR;
    info.elapsedTime=841000;info.timerTime=841000;info.elapsedDistance=4205.0;
    v.compute(info);
    Test.assert(v.progress==3905 && v.lastProgress==3900 && v.turnKind()==0);
    Test.assert(v.estimated && v.studio.stops.size()==4);
    v.resetMeasures();
    Test.assert(!v.estimated && !v.verified && v.lastProgress==null && v.anchorMeters==null);
    return true;
}

(:test)
function raceOffCourseIntake60(logger as Test.Logger) as Boolean {
    var p=new RacePlan();
    Test.assert(p.load("TV1C0S2SW12KW00000000000000007PS01UO01O000FFK02TO00000X77"));
    var v=new RaceView();
    v.initialLoadPending=false;v.plan=p;
    Test.assert(v.studio.load("TD1X7700D0K1105K08C0F0K1404015O040000000003UW00DW07PS00DW0FFK0104F012CW02BC0MJ",p));
    var info=new Activity.Info();
    info.timerState=Activity.TIMER_STATE_ON;
    info.currentPower=400;info.currentSpeed=5.0;
    info.currentLocationAccuracy=Position.QUALITY_POOR;
    for(var i=0;i<=600;i++){
        info.elapsedTime=i*1000;info.timerTime=i*1000;info.elapsedDistance=i*5.0;
        v.compute(info);
    }
    Test.assert(v.estimated && v.finishTime==null && v.stopIndex<0 && v.progress==3000);
    Test.assert(v.workKj==240 && v.intake.count==1 && v.intake.showMs==15000);
    Test.assert(v.normalizedPower().equals("400") && v.workDifference().equals("--"));
    Test.assert(v.cueDistance(15).equals("AHORA") && v.cueDistance(32).equals("EST."));
    v.onTimerPause();info.timerState=Activity.TIMER_STATE_PAUSED;
    info.elapsedTime=800000;v.compute(info);
    Test.assert(v.workKj==240 && v.intake.count==1 && v.intake.showMs==15000);
    info.timerState=Activity.TIMER_STATE_ON;v.onTimerResume();
    info.elapsedTime=5000000;info.timerTime=4800000;info.elapsedDistance=22000.0;v.compute(info);
    Test.assert(v.estimated && v.progress<20000 && v.finishTime==null);
    return true;
}

(:test)
function profile61(logger as Test.Logger) as Boolean {
    var p=new RacePlan();
    Test.assert(p.load("TV1C0S2SW12KW00000000000000007PS01UO01O000FFK02TO00000X77"));
    var v=new RaceView();
    v.initialLoadPending=false;v.plan=p;
    Test.assert(v.studio.load("TD1X7700D20P0123456789ABCDEFGHIJKLMNOQ04MOS07PSQ1W",p));
    Test.assert(!v.studio.load("TD1X7700D20O000000000000000000000000B8K",p));
    Test.assert(!v.studio.load("TD1X7700D25DVCK",p));
    Test.assert(!v.studio.load("TD1X7700D25C00002R7",p));
    Test.assert(!v.studio.load("TD3X7700D20P11111111111111111111111119WU",p));
    Test.assert(v.studio.profile.size()==25 && v.studio.profile[24]==24);
    Test.assert(v.studio.profileDrink(0.0,p.rows)==6000);
    v.setProfileWindow(p,4000.0,false);
    v.collectFlags(p,4000.0,false,400);
    Test.assert(v.flagCount==1 && v.profileFlags[0]==10000);
    Test.assert(v.profileHeight(p,10000.0)==12.0);
    p.distance=230000;
    v.setProfileWindow(p,80000.0,false);
    Test.assert(v.profileLeft==76000.0 && v.profileRight==96000.0);
    Test.assert(v.profileX(80000.0,400)==80);
    v.setProfileWindow(p,228000.0,false);
    Test.assert(v.profileLeft==210000.0 && v.profileRight==230000.0);
    v.setProfileWindow(p,230000.0,false);
    Test.assert(v.profileLeft==0.0 && v.profileRight==230000.0);
    return true;
}

(:test)
function nutrition62(logger as Test.Logger) as Boolean {
    var p=new RacePlan();
    Test.assert(p.load("TV1C0S2SW12KW00000000000000007PS01UO01O000FFK02TO00000X77"));
    var v=new RaceView();
    v.initialLoadPending=false;v.plan=p;
    Test.assert(v.studio.load("TD1X7700D0N04010U21E30U11EF00RSF01JKF02BCF0334XWG",p));
    Test.assert(v.studio.portions.size()==4);
    Test.assertEqual("GEL 30 g",v.cueTitle(15));
    v.started=true;
    v.progress=1005.0;
    Test.assertEqual("GEL 30 g",v.cueTitle(15));
    v.progress=1060.0;
    Test.assertEqual("SOLIDO 50 g",v.cueTitle(15));
    v.progress=2200.0;
    Test.assertEqual("BEBIDA 30 g",v.cueTitle(15));
    Test.assert(v.studio.load("TD1X7700D0N08210U11E01010101F00RSF01JKF02BCF0334F03UWF04MOF05EGF0668KDY",p));
    Test.assert(v.studio.portions.size()==8);
    v.progress=3300.0;
    Test.assertEqual("GEL 50 g",v.cueTitle(15));
    Test.assert(v.studio.load("TD1X7700D0M013W02BC0S2",p));
    Test.assert(v.studio.portions.size()==0);
    return true;
}
