import Toybox.Graphics;
import Toybox.Lang;
import Toybox.WatchUi;

// El cambio de página del campo existe también cuando el ciclista ha
// desactivado las alertas de Connect IQ en el perfil de actividad.
class ClimbNotice {
    private var last as Number = -1;
    function reset() as Void {last=-1;}

    // Si hay otro aviso mantenemos disponible la entrada mientras la
    // subida siga activa. Una cima rebasada nunca dispara avisos atrasados.
    function reserve(v as RaceView) as Number {
        if(v.replay!=null || v.changed || v.strategyMode()!=2){return -1;}
        var idx=v.studio.activeClimb(v.progress);
        if(idx<=last || v.turnKind()!=0 || v.alertActive()){return -1;}
        var next=v.nextDistance;
        if(v.usesFitAlerts() && ((next!=null && next>=0 && next<=100) || v.intake.showMs>0)){
            return -1;
        }
        // El índice crece de dos en dos. Un reenganche, una pausa o una
        // pérdida de cobertura nunca rearman una subida ya anunciada.
        last=idx;
        return idx;
    }
    function check(v as RaceView) as Void {
        if(!(WatchUi has :DataFieldAlert) || !(v has :showAlert)){return;}
        var idx=reserve(v);
        if(idx<0){return;}
        var ref=v.reference;
        var target=ref==null || ref[1]<0?"--":ref[1].format("%d");
        var remain=v.studio.climbRanges[idx+1]-v.progress;
        try {
            v.showAlert(new ClimbPopup(idx/2+1,v.estimated,RaceView.formatDistance(remain),target));
        } catch(e) {
            // Si el dispositivo no admite esta vista, sigue la página de
            // subida de RaceView. No volver a solicitarla en cada muestra.
        }
    }
}

// La duración y la forma de descartar la alerta pertenecen al firmware.
// No guardamos el campo ni el plan completo en la vista nativa.
class ClimbPopup extends WatchUi.DataFieldAlert {
    private var title as String;
    private var distance as String;
    private var power as String;

    function initialize(n as Number,estimated as Boolean,gap as String,watts as String){
        DataFieldAlert.initialize();
        title="SUBIDA "+n.format("%d")+(estimated?" ESTIMADA":"");
        distance=gap;
        power=watts+" W";
    }
    private function line(dc as Graphics.Dc,y as Number,h as Number,label as String,ink as Number) as Void {
        var w=dc.getWidth()-14;
        var f=Graphics.FONT_LARGE;
        if(dc.getFontHeight(f)>h || dc.getTextWidthInPixels(label,f)>w){f=Graphics.FONT_MEDIUM;}
        if(dc.getFontHeight(f)>h || dc.getTextWidthInPixels(label,f)>w){f=Graphics.FONT_SMALL;}
        if(dc.getFontHeight(f)>h || dc.getTextWidthInPixels(label,f)>w){f=Graphics.FONT_TINY;}
        if(dc.getFontHeight(f)>h || dc.getTextWidthInPixels(label,f)>w){f=Graphics.FONT_XTINY;}
        dc.setColor(ink,Graphics.COLOR_TRANSPARENT);
        dc.drawText(dc.getWidth()/2,y,f,label,Graphics.TEXT_JUSTIFY_CENTER|Graphics.TEXT_JUSTIFY_VCENTER);
    }
    function onUpdate(dc as Graphics.Dc) as Void {
        var w=dc.getWidth(),h=dc.getHeight();
        var navy=0x0B111E,lime=0xC2FF19;
        dc.setColor(Graphics.COLOR_WHITE,navy);
        dc.clear();
        dc.setColor(lime,Graphics.COLOR_TRANSPARENT);
        dc.fillRectangle(0,0,w,h/4);
        line(dc,h/8,h/5,title,navy);
        if(h<190){
            line(dc,h*43/100,h/3,"CIMA "+distance,Graphics.COLOR_WHITE);
            line(dc,h*78/100,h/3,"OBJ. "+power,lime);
            return;
        }
        line(dc,h*34/100,h/8,"HASTA LA CIMA",0xC7D5E4);
        line(dc,h*49/100,h/6,distance,Graphics.COLOR_WHITE);
        dc.setColor(0x536478,Graphics.COLOR_TRANSPARENT);
        dc.fillRectangle(15,h*61/100,w-30,2);
        line(dc,h*70/100,h/8,"OBJETIVO",0xC7D5E4);
        line(dc,h*86/100,h/6,power,lime);
    }
}
