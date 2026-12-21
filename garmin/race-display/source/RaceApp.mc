import Toybox.Application;
import Toybox.WatchUi;

class RaceApp extends Application.AppBase {
    var field as RaceView?;
    function initialize(){ AppBase.initialize(); }
    function getInitialView() as [Views] or [Views, InputDelegates] { field=new DeviceRaceView(); return [field]; }
    function onSettingsChanged() as Void { if(field!=null){field.reload(); WatchUi.requestUpdate();} }
}
