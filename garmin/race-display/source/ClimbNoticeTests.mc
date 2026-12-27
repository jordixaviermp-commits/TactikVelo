import Toybox.Lang;
import Toybox.Test;

(:test)
function climbNotice63(logger as Test.Logger) as Boolean {
    var n=new ClimbNotice();
    var v=new RaceView();
    var r=new RacePlan();
    Test.assert(r.load("TV1C0S2SW12KW00000000000000007PS01UO01O000FFK02TO00000X77"));
    v.plan=r;v.initialLoadPending=false;v.started=true;
    v.studio.layout=2;v.studio.climbRanges=[500,900,1200,1800,2200,2700];
    v.verified=true;v.reference=[100,270,500];v.delta=-4;
    v.progress=499.0;
    Test.assert(n.reserve(v)==-1);
    v.progress=500.0;v.nextName="TVX77-IZQ";v.nextDistance=50.0;
    Test.assert(n.reserve(v)==-1);
    v.nextName=null;v.intake.showMs=3000;
    Test.assert(n.reserve(v)==-1);
    v.intake.showMs=0;
    Test.assert(n.reserve(v)==0 && n.reserve(v)==-1);
    v.progress=550.0;v.verified=false;v.estimated=true;
    v.measuredMeters=550.0;v.status="SIN REFERENCIA";
    Test.assert(n.reserve(v)==-1);
    v.progress=1200.0;v.status="SIN GPS";Test.assert(n.reserve(v)==-1);
    v.status="SIN REFERENCIA";v.paused=true;Test.assert(n.reserve(v)==-1);
    v.paused=false;
    Test.assert(n.reserve(v)==2 && n.reserve(v)==-1);
    v.verified=true;v.estimated=false;v.progress=2200.0;
    v.fitOverride=true;Test.assert(n.reserve(v)==-1);
    v.nextDistance=200.0;Test.assert(n.reserve(v)==4);
    v.progress=600.0;Test.assert(n.reserve(v)==-1);
    n.reset();v.replay=new RaceReplay(2,0,10);
    Test.assert(n.reserve(v)==-1);
    v.replay=null;Test.assert(n.reserve(v)==0);
    return true;
}
