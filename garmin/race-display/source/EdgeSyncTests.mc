import Toybox.Application;
import Toybox.Communications;
import Toybox.Lang;
import Toybox.Test;

// El simulador usa el almacenamiento real de Connect IQ. Sólo se sustituye
// el transporte HTTP, para poder reproducir el orden de las respuestas.
(:test)
class TestEdgeSync extends EdgeSync {
    var requests as Number = 0;
    var last as Number = 0;
    var revision as String = "";
    var refuseWrite as Boolean = false;
    function initialize(key as String){EdgeSync.initialize(key);}
    function post(key as String,rev as String,id as Number) as Void {
        requests++;last=id;revision=rev;
    }
    function store(data as Dictionary) as Boolean {
        return !refuseWrite && EdgeSync.store(data);
    }
    function example() as Dictionary {
        var demo=new RaceReplay(3,0,60);
        return {"state"=>"plan","rev"=>"00000000-0000-4000-8000-000000000001",
                "tv"=>demo.demoPlan(),"td"=>demo.demo63()};
    }
}

(:test)
function edgeStoreAndReopen(logger as Test.Logger) as Boolean {
    var key="0123456789abcdef0123456789abcdef";
    var old=Application.Properties.getValue("edgeLink");
    var appMode=Application.Properties.getValue("raceMode");
    try {
        Application.Properties.setValue("edgeLink",key);
        Application.Properties.setValue("raceMode",0);
        var view=new DeviceRaceView();
        view.loadMode(true);
        var sync=new TestEdgeSync(key);
        view.edge=sync;
        var data=sync.example();
        sync.tick(0);sync.tick(1000);
        Test.assertEqual(1,sync.requests);
        Test.assertEqual("",sync.revision);
        sync.receive(200,data,sync.last);
        Test.assert(view.plan==null);
        view.acceptDelivery(sync);
        Test.assert(view.plan!=null && view.plan.id.equals("1O7") && view.studio.alertSourceSet);
        Test.assert(sync.local && !sync.confirmed);
        var slot=Application.Storage.getValue("edgeActive");
        sync.tick(1001);
        Test.assertEqual(data["rev"],sync.revision);
        sync.receive(200,{"state"=>"ok"},sync.last);
        Test.assert(sync.confirmed);
        view.loadMode(true);
        Test.assert(view.plan!=null && view.plan.id.equals("1O7") && view.studio.alertSourceSet);
        Test.assert(view.edge.local && !view.edge.confirmed);
        view.edge.incoming=data;
        view.acceptDelivery(view.edge);
        Test.assertEqual(slot,Application.Storage.getValue("edgeActive"));
        Application.Properties.setValue("raceMode",3);
        view.loadMode(true);
        Test.assert(view.replay!=null && view.edge==null);
        view.onTimerStart();
        Test.assert(view.started && view.replay==null && view.edge.local && view.plan!=null);
        Application.Properties.setValue("raceMode",0);
        Application.Properties.setValue("edgeLink","ffffffffffffffffffffffffffffffff");
        view.loadMode(true);
        Test.assert(view.plan==null && !view.edge.local);
        Application.Properties.setValue("edgeLink","");
        view.loadMode(true);
        Test.assert(view.edge==null && sync.restore()==null);
    } finally {
        Application.Properties.setValue("edgeLink",old==null?"":old);
        Application.Properties.setValue("raceMode",appMode==null?0:appMode);
        EdgeSync.clearCache();
    }
    return true;
}

(:test)
function edgeRejectInvalidAndLate(logger as Test.Logger) as Boolean {
    var view=new RaceView();
    var sync=new TestEdgeSync("0123456789abcdef0123456789abcdef");
    view.initialLoadPending=false;view.edge=sync;
    var data=sync.example();
    sync.incoming=data;view.acceptDelivery(sync);
    var first=view.plan;
    var saved=sync.restore();
    Test.assert(first!=null && saved!=null);
    var other=sync.example();
    other["rev"]="00000000-0000-4000-8000-000000000002";
    var bad=sync.example();
    bad["rev"]=other["rev"];
    bad["td"]="TD2INCOMPLETO";
    sync.incoming=bad;view.acceptDelivery(sync);
    Test.assertEqual(first,view.plan);
    bad["td"]=data["td"];bad["tv"]="TV1INCORRECTO";
    sync.incoming=bad;view.acceptDelivery(sync);
    Test.assertEqual(first,view.plan);
    bad["tv"]="TV1C0S2SW12KW00000000000000007PS01UO01O000FFK02TO00000X77";
    sync.incoming=bad;view.acceptDelivery(sync);
    Test.assertEqual(first,view.plan);
    bad["tv"]=data["tv"];bad["td"]=new RaceReplay(2,0,60).demoDisplay();
    sync.incoming=bad;view.acceptDelivery(sync);
    Test.assertEqual(first,view.plan);
    sync.refuseWrite=true;
    sync.incoming=other;view.acceptDelivery(sync);
    Test.assertEqual(first,view.plan);
    sync.refuseWrite=false;
    view.onTimerStart();
    sync.incoming=other;view.acceptDelivery(sync);
    Test.assertEqual(first,view.plan);
    view.onTimerPause();
    sync.incoming=other;view.acceptDelivery(sync);
    Test.assertEqual(first,view.plan);
    Test.assertEqual(saved["rev"],sync.restore()["rev"]);
    EdgeSync.clearCache();
    return true;
}

(:test)
function edgeTwoArgumentCallback(logger as Test.Logger) as Boolean {
    var sync=new TestEdgeSync("0123456789abcdef0123456789abcdef");
    sync.tick(0);
    var offline=new EdgeSyncReply(sync,sync.last).method(:onResponse);
    offline.invoke(Communications.BLE_CONNECTION_UNAVAILABLE,null);
    Test.assertEqual("SIN CONEXION",sync.label);
    sync.local=true;
    sync.tick(10000);
    var late=new EdgeSyncReply(sync,sync.last).method(:onResponse);
    sync.reopen();
    sync.tick(15000);
    Test.assertEqual(3,sync.requests);
    late.invoke(200,sync.example());
    Test.assert(sync.incoming==null);
    new EdgeSyncReply(sync,sync.last).method(:onResponse).invoke(Communications.BLE_CONNECTION_UNAVAILABLE,null);
    Test.assertEqual("LOCAL SIN RED",sync.label);
    sync.tick(25000);
    var data=sync.example();
    new EdgeSyncReply(sync,sync.last).method(:onResponse).invoke(200,data);
    Test.assertEqual(data,sync.incoming);
    sync.incoming=null;
    sync.saved(data["rev"]);
    sync.tick(25001);
    Test.assertEqual(data["rev"],sync.revision);
    new EdgeSyncReply(sync,sync.last).method(:onResponse).invoke(Communications.BLE_CONNECTION_UNAVAILABLE,null);
    Test.assertEqual("GUARDADO LOCAL",sync.label);
    Test.assert(sync.local && !sync.confirmed);
    return true;
}

(:test)
function edgeReconnect(logger as Test.Logger) as Boolean {
    var sync=new TestEdgeSync("0123456789abcdef0123456789abcdef");
    sync.local=true;
    sync.tick(0);sync.receive(-1,null,sync.last);
    Test.assertEqual("LOCAL SIN RED",sync.label);
    sync.tick(9999);Test.assertEqual(1,sync.requests);
    sync.tick(10000);Test.assertEqual(2,sync.requests);
    sync.receive(200,sync.example(),sync.last-1);
    Test.assert(sync.incoming==null);
    sync.receive(500,null,sync.last);
    sync.tick(40000);Test.assertEqual(3,sync.requests);
    sync.receive(500,null,sync.last);
    sync.tick(80000);Test.assertEqual(3,sync.requests);
    var view=new RaceView();
    view.edge=sync;
    view.onShow();sync.tick(90000);
    sync.receive(200,{"state"=>"revoked"},sync.last);
    Test.assertEqual("LOCAL SIN VINCULO",sync.label);
    sync.tick(130000);Test.assertEqual(4,sync.requests);
    var bad=new TestEdgeSync("1234");
    bad.tick(0);Test.assertEqual(0,bad.requests);
    Application.Storage.setValue("edgePlanA","incompleto");
    Application.Storage.setValue("edgePlanB","incompleto");
    EdgeSync.clearCache();
    Test.assert(Application.Storage.getValue("edgePlanA")==null);
    Test.assert(Application.Storage.getValue("edgePlanB")==null);
    return true;
}
