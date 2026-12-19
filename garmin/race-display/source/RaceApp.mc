import Toybox.Application;
import Toybox.WatchUi;

class RaceApp extends Application.AppBase {
    var field;
    function initialize(){ AppBase.initialize(); }
    function getInitialView(){ field=new RaceView(); return [field]; }
    function onSettingsChanged(){ if(field!=null){field.reload(); WatchUi.requestUpdate();} }
}
