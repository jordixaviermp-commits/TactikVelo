import Toybox.Application;
import Toybox.Lang;
import Toybox.System;
import Toybox.WatchUi;

class RaceApp extends Application.AppBase {
    var field as RaceView?;
    function initialize(){ AppBase.initialize(); }
    function getInitialView() as [Views] or [Views, InputDelegates] {
        var view=new DeviceRaceView();
        field=view;
        var device=System.getDeviceSettings();
        if(device.screenWidth==420 && device.screenHeight==600 && device.isTouchScreen){
            return [view,new RoadbookInput(view.book)];
        }
        return [view];
    }
    function onSettingsChanged() as Void { if(field!=null){field.reload(); WatchUi.requestUpdate();} }
}
