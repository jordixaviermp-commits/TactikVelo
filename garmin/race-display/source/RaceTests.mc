import Toybox.Activity;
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
    Test.assertEqual("REVISA TRAYECTO",v.status);
    info.currentLocation=new Position.Location({:latitude=>41.0,:longitude=>0.0,:format=>:degrees});
    info.elapsedTime=45000;
    v.compute(info);
    Test.assert(v.verified);
    info.currentLocationAccuracy=Position.QUALITY_POOR;
    v.compute(info);
    Test.assert(v.delta==null && v.reference==null);
    info.currentLocationAccuracy=Position.QUALITY_GOOD;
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
