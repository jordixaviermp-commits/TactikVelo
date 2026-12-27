import Toybox.Lang;
import Toybox.Test;

(:test)
function roadbook63(logger as Test.Logger) as Boolean {
    var r=new RacePlan();
    Test.assert(r.load("TV1C0S2SW12KW00000000000000007PS01UO01O000FFK02TO00000X77"));
    var v=new RaceView();
    v.plan=r;v.initialLoadPending=false;
    var book=v.book;
    var set=v.studio;
    Test.assert(set.load("TD1X7700D0N08210U11E01010101F00RSF01JKF02BCF0334F03UWF04MOF05EGF0668KDY",r));
    book.collect(v,r);
    Test.assert(book.keys[0]==0 && book.keys[5]==5 && !book.marked(0));
    v.started=true;v.progress=6050.0;
    book.collect(v,r);
    Test.assert(book.keys[0]==2 && book.keys[5]==7 && !book.marked(5));
    book.compact();Test.assert(!book.tap(208,390,20));
    book.reset();
    set.cues=[[26,1400],[17,3900],[32,10000],[13,18000],[27,19000]];
    var spec=new WorkPlan();
    spec.mode=2;spec.count=2;spec.firstMin=5;spec.everyMin=15;
    set.work=spec;v.progress=0.0;
    Test.assert(Roadbook.project(v,r,spec,0.0,true)==1250.0);
    book.collect(v,r);
    Test.assert(book.keys[0]==160 && book.keys[1]==0 && book.keys[2]==1 && book.keys[3]==161);
    Test.assert(book.keys[4]==3 && book.keys[5]==-1);
    v.progress=4500.0;v.intake.count=1;v.estimated=true;
    book.sample(v);book.sample(v);
    v.progress=500.0;v.estimated=false;
    book.collect(v,r);
    Test.assert(book.keys[0]==160 && book.keys[1]==0 && book.keys[2]==1 && book.keys[3]==161);
    Test.assert(!book.marked(160));
    return true;
}
