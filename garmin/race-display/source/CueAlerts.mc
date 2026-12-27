import Toybox.Attention;
import Toybox.Lang;

// Los puntos del TD llegan ordenados. El índice solo avanza, incluso si al
// recuperar el track se corrige la distancia hacia atrás. La pantalla y el
// historial pueden retroceder sin volver a generar los mismos pitidos.
class CueAlerts {
    private var nextPoint as Number = 0;
    private var notifiedMeals as Number = 0;
    private var lastTime as Float = -1.0;
    private var lastDistance as Float = 0.0;
    private var lastAlert as Float = -1.0;

    function reset() as Void {
        nextPoint=0;notifiedMeals=0;
        lastTime=-1.0;lastDistance=0.0;lastAlert=-1.0;
    }

    function active(now as Float) as Boolean {
        return lastAlert>=0 && now>=lastAlert && now-lastAlert<15.0;
    }

    // W también representa recargas en TD1/TD2. La parada y la fuente
    // elegida pertenecen al FIT. D de TD3 sí es una bebida independiente.
    private function isRefill(studio as DisplaySettings,route as RacePlan,d as Number) as Boolean {
        for(var i=0;i<studio.stops.size();i++){
            var stop=studio.stops[i];
            if(stop[1]>d){break;}
            if(stop[1]==d){return true;}
        }
        for(var j=0;j<route.rows.size();j++){
            var row=route.rows[j];
            if(row[0]>d){break;}
            if(row[0]==d && row[2]>0){return true;}
        }
        return false;
    }

    // Una sola decisión por muestra, aunque coincidan bebida y comida. Un
    // salto normal puede cruzar la toma. Al abrir el campo tarde o avanzar
    // de golpe varios km no se reproducen en cascada los avisos ya vencidos.
    function due(studio as DisplaySettings,route as RacePlan,d as Float,now as Float,meals as Number) as Boolean {
        var fire=meals>notifiedMeals;
        if(fire){notifiedMeals=meals;}
        var localStep=lastTime>=0 && now>lastTime && now-lastTime<=5 && d-lastDistance<=100;
        lastTime=now;lastDistance=d;
        while(nextPoint<studio.cues.size()){
            var cue=studio.cues[nextPoint];
            if(cue[1]>d){break;}
            nextPoint++;
            if(fire || (!localStep && d-cue[1]>50)){continue;}
            var kind=cue[0];
            if(kind==15){fire=!studio.liveFood();}
            else if(kind==32){fire=!isRefill(studio,route,cue[1]);}
            else if(kind==26 || kind==17 || kind==13){fire=true;}
        }
        if(!fire || now<=lastAlert){return false;}
        lastAlert=now;
        return true;
    }

    // Un Edge sin tonos disponibles conserva el aviso en pantalla.
    function play() as Void {
        if(Toybox has :Attention && Attention has :playTone){
            try {
                Attention.playTone(Attention.TONE_LOUD_BEEP);
            } catch(e) {
                // El firmware puede restringir el sonido. No repetir cada segundo.
            }
        }
    }
}
