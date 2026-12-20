import Toybox.Activity;
import Toybox.Graphics;
import Toybox.Lang;
import Toybox.Math;
import Toybox.WatchUi;
import Toybox.System;

// Edge 850, página de datos 1A. El cálculo TV1 sigue en RaceView.
class DeviceRaceView extends RaceView {
    const NIGHT = 0x0A111D;
    const BLACK = 0x060A10;
    const LIME = 0xC2FF19;
    const SKY = 0x45D5FF;
    const GOLD = 0xFFAD24;
    var lab as Graphics.FontType = Graphics.FONT_XTINY;
    var strong as Graphics.FontType = Graphics.FONT_SMALL;
    var marks as Graphics.FontType = Graphics.FONT_TINY;
    var n64 as Graphics.FontType = Graphics.FONT_NUMBER_MILD;
    var n45 as Graphics.FontType = Graphics.FONT_LARGE;
    var n35 as Graphics.FontType = Graphics.FONT_MEDIUM;
    var n29 as Graphics.FontType = Graphics.FONT_SMALL;
    var n21 as Graphics.FontType = Graphics.FONT_TINY;
    var loaded as Boolean = false;
    var dark as Boolean = true;
    var bg as Number = 0;
    var ink as Number = 0;
    var muted as Number = 0;
    var rule as Number = 0;
    var terrain as Number = 0;
    var blue as Number = 0;
    var purple as Number = 0;
    var green as Number = 0;
    function initialize() { RaceView.initialize(); }
    function compute(info as Activity.Info) as Void {
        RaceView.compute(info);
        var r=plan;
        if(finishTime==null && started && verified && r!=null && reference!=null &&
           delta!=null && progress>=r.distance){
            finishTime=Math.floor(elapsed+0.5).toNumber();
            finishDelta=delta;
        }
    }

    function prepareFonts() as Void {
        if(loaded){return;}
        lab=WatchUi.loadResource($.Rez.Fonts.Labels) as WatchUi.FontResource;
        strong=WatchUi.loadResource($.Rez.Fonts.Strong) as WatchUi.FontResource;
        marks=WatchUi.loadResource($.Rez.Fonts.Marks) as WatchUi.FontResource;
        n64=WatchUi.loadResource($.Rez.Fonts.Digits64) as WatchUi.FontResource;
        n45=WatchUi.loadResource($.Rez.Fonts.Digits45) as WatchUi.FontResource;
        n35=WatchUi.loadResource($.Rez.Fonts.Digits35) as WatchUi.FontResource;
        n29=WatchUi.loadResource($.Rez.Fonts.Digits29) as WatchUi.FontResource;
        n21=WatchUi.loadResource($.Rez.Fonts.Digits21) as WatchUi.FontResource;
        loaded=true;
    }
    function paintTheme() as Void {
        dark=studio.dark;
        bg=dark?BLACK:WHITE;
        ink=dark?WHITE:BLACK;
        muted=dark?0xE2EAF5:0x101D2D;
        rule=dark?0x586981:0x29384A;
        terrain=dark?0x101A27:0xE6EFF7;
        blue=dark?0x39D5FF:0x0062CB;
        purple=dark?0xBA8BFF:0x7129DF;
        green=dark?LIME:0x2C7200;
    }

    // Centro óptico de la mayúscula. La reserva inferior es para decimales.
    function centerText(dc as Graphics.Dc,x as Numeric,y as Numeric,f as Graphics.FontType,
                        s as String,c as Number) as Void {
        var offset=f==lab?10:f==strong?13:f==marks?13:f==n64?33:f==n45?23:f==n35?18:f==n29?15:11;
        dc.setColor(c,Graphics.COLOR_TRANSPARENT);
        dc.drawText(x,y-offset,f,s,Graphics.TEXT_JUSTIFY_CENTER);
    }
    function widthOf(dc as Graphics.Dc,f as Graphics.FontType,s as String) as Number {
        return dc.getTextWidthInPixels(s,f);
    }
    function caption(dc as Graphics.Dc,x as Numeric,y as Numeric,s as String,c as Number,w as Numeric) as Void {
        var f=widthOf(dc,strong,s)<=w?strong:lab;
        centerText(dc,x,y,f,s,c);
    }
    function named(dc as Graphics.Dc,x as Numeric,y as Numeric,mark as String,
                   s as String,c as Number) as Void {
        var wide=widthOf(dc,lab,s);
        centerText(dc,x-wide/2-3,y,marks,mark,c);
        centerText(dc,x+15,y,lab,s,muted);
    }
    function digits(dc as Graphics.Dc,x as Numeric,y as Numeric,s as String,u as String,
                    size as Number,w as Numeric,c as Number) as Void {
        var unit=u.length()>0?widthOf(dc,lab,u)+4:0;
        var f=size>=64?n64:size>=45?n45:size>=35?n35:size>=29?n29:n21;
        if(f==n64 && widthOf(dc,f,s)+unit>w){f=n45;}
        if(f==n45 && widthOf(dc,f,s)+unit>w){f=n35;}
        if(f==n35 && widthOf(dc,f,s)+unit>w){f=n29;}
        if(f==n29 && widthOf(dc,f,s)+unit>w){f=n21;}
        var numWidth=widthOf(dc,f,s);
        if(numWidth+unit>w){centerText(dc,x,y,lab,s+u,c);return;}
        centerText(dc,x-unit/2,y,f,s,c);
        if(unit>0){
            var rise=f==n64?24:f==n45?15:f==n35?10:f==n29?7:3;
            centerText(dc,x+numWidth/2+2,y+rise,lab,u,c);
        }
    }
    function decimal(v as Numeric) as String {
        var t=Math.floor(v*10+0.5).toNumber();
        return (t/10).format("%d")+","+(t%10).format("%d");
    }
    function distanceLabel(dc as Graphics.Dc,x as Numeric,y as Numeric,gap as Numeric,
                           size as Number,w as Numeric,c as Number) as Void {
        if(gap<1000){
            var m=gap<=0?0:RaceView.maxValue(1,Math.floor(gap+0.5)).toNumber();
            digits(dc,x,y,m.format("%d"),"m",size,w,c);
        }else{digits(dc,x,y,decimal(gap/1000.0),"km",size,w,c);}
    }
    function signedTime(diff as Number) as String {
        var t=diff.abs();
        var body=t>=3600?clock(t):(t/60).format("%d")+":"+(t%60).format("%02d");
        return (diff<0?"-":diff>0?"+":"")+body;
    }
    function topBar(dc as Graphics.Dc,r as RacePlan?) as Void {
        rect(dc,0,0,420,43,NIGHT);
        var w1=widthOf(dc,strong,"TACTIK");
        var w2=widthOf(dc,strong,"VELO");
        centerText(dc,12+w1/2,21,strong,"TACTIK",WHITE);
        centerText(dc,13+w1+w2/2,21,strong,"VELO",LIME);
        if(replay!=null){
            if(r==null){centerText(dc,316,21,strong,replayTitle(),GOLD);return;}
            rect(dc,167,4,112,35,GOLD);
            centerText(dc,223,21,lab,replayTitle(),BLACK);
            digits(dc,350,21,clock(r.total),"",21,133,WHITE);
            return;
        }
        if(r==null){centerText(dc,318,21,lab,"RACE DISPLAY",SKY);return;}
        if(!started){
            centerText(dc,238,21,lab,r.mode.equals("C")?"CENTRAL":"CONSERV.",WHITE);
            centerText(dc,355,21,strong,"TV"+r.id,LIME);
        }else{
            centerText(dc,232,21,lab,"META",WHITE);
            digits(dc,342,21,clock(r.total),"",21,141,WHITE);
        }
    }
    function banner(dc as Graphics.Dc,diff as Number,done as Boolean) as Void {
        var color=diff < -10?LIME:diff>10?GOLD:SKY;
        rect(dc,0,43,420,102,color);
        dc.setColor(diff < -10?0xA8DC11:diff>10?0xDE9020:0x32B7DE,Graphics.COLOR_TRANSPARENT);
        dc.fillPolygon([[233,43],[243,43],[213,145],[203,145]]);
        dc.fillPolygon([[248,43],[252,43],[222,145],[218,145]]);
        digits(dc,110,93,signedTime(diff),"",64,204,BLACK);
        centerText(dc,328,76,lab,done?"EN META":"VS. PLAN",BLACK);
        caption(dc,328,108,diff < -10?"ADELANTADO":diff>10?"RETRASADO":"EN TIEMPO",BLACK,171);
    }
    function meter(dc as Graphics.Dc,x as Number,y as Number,key as String,title as String,
                   color as Number,v as String,u as String,size as Number) as Void {
        named(dc,x,y,key,title,color);
        digits(dc,x,y+(size==45?40:32),v,u,size,194,ink);
    }
    function liveBlock(dc as Graphics.Dc,lost as Boolean,done as Boolean) as Void {
        var speed=speedNow==null?"--":decimal(speedNow*3.6);
        var avg=averageSpeed==null?"--":decimal(averageSpeed);
        var ref=reference;
        if(!npStarted && (lost || done)){
            meter(dc,105,163,"d","VELOCIDAD",blue,speed,"km/h",35);
            meter(dc,315,163,"d","VEL. MEDIA",blue,avg,"km/h",35);
            rect(dc,209,145,3,95,rule);
            rect(dc,0,237,420,3,rule);
            centerText(dc,210,280,lab,done?"TIEMPO FINAL ABAJO":"SIN DATOS DE POTENCIA",muted);
            return;
        }
        if(npStarted){
            meter(dc,105,163,"a","POTENCIA 3 s",purple,actual==null?"--":actual.format("%d"),"W",45);
            var np=normalizedPower();
            if(np.equals("--")){
                named(dc,105,257,"c",npIncomplete?"NP PARCIAL":"NP EST.",purple);
                centerText(dc,105,291,lab,paused?"PAUSA":powerTime==null && powerTimer==null?"SIN POTENCIA":"CALCULANDO",muted);
            }else{meter(dc,105,257,"c",npIncomplete?"NP PARCIAL":"NP EST.",purple,np,"W",35);}
        }else{
            meter(dc,105,163,"d","VELOCIDAD",blue,speed,"km/h",35);
            meter(dc,105,257,"k","TIEMPO",blue,hasClock?clock(elapsed.toNumber()):"--","",29);
        }
        if(lost || done){
            meter(dc,315,163,"d","VELOCIDAD",blue,speed,"km/h",35);
        }else if(ref!=null && ref[1]>=0){
            meter(dc,315,163,"b","PLAN TRAMO",green,ref[1].format("%d"),"W",45);
        }else{
            named(dc,315,163,"b","PLAN TRAMO",green);
            centerText(dc,315,202,strong,stopIndex>=0?"PARADA":"SIN OBJ.",ink);
        }
        meter(dc,315,257,"d","VEL. MEDIA",blue,avg,"km/h",35);
        rect(dc,209,145,3,179,rule);
        rect(dc,0,237,420,3,rule);
    }
    function section(dc as Graphics.Dc,x1 as Numeric,y1 as Numeric,x2 as Numeric,y2 as Numeric,
                     floorY as Number,covered as Boolean) as Void {
        if(x2<=x1){return;}
        var fill=covered?(dark?0x739F00:0x9AD904):(dark?0x1557B8:0x7BB3FF);
        var line=covered?(dark?LIME:0x2E5700):(dark?0x65C7FF:0x004BAA);
        dc.setColor(fill,Graphics.COLOR_TRANSPARENT);
        dc.fillPolygon([[x1,y1],[x2,y2],[x2,floorY],[x1,floorY]]);
        dc.setColor(line,Graphics.COLOR_TRANSPARENT);
        dc.drawLine(x1,y1,x2,y2);
    }
    function graph(dc as Graphics.Dc,r as RacePlan,d as Float,pre as Boolean,yt as Number,yb as Number) as Void {
        if(studioInvalid || studio.profile.size()!=24){
            if(pre){
                centerText(dc,210,367,strong,studioInvalid?"REVISA TD1 / TD2":"PERFIL NO DISPONIBLE",ink);
                centerText(dc,210,410,lab,"DISPLAY STUDIO",blue);
            }else{
                rect(dc,12,yt+14,396,8,rule);
                rect(dc,12,yt+14,(396.0*d/r.distance).toNumber(),8,green);
            }
            return;
        }
        var x=10;
        var h=(yb-yt-20)/35.0;
        var base=yb-4;
        var y=base-studio.profile[0]*h;
        var marker=11+(398.0*d/r.distance).toNumber();
        var markY=y;
        dc.setPenWidth(4);
        for(var i=1;i<24;i++){
            var x2=10+400*i/23;
            var y2=base-studio.profile[i]*h;
            if(!pre && d<r.distance && marker>=x && marker<=x2){
                markY=y+(y2-y)*(marker-x)/(x2-x);
                section(dc,x,y,marker,markY,yb,true);
                section(dc,marker,markY,x2,y2,yb,false);
            }else{
                section(dc,x,y,x2,y2,yb,!pre && (x2<=marker || d>=r.distance));
                if(d>=r.distance){markY=y2;}
            }
            x=x2;y=y2;
        }
        dc.setPenWidth(1);
        var lastX=-20;
        dc.setColor(ink,Graphics.COLOR_TRANSPARENT);
        for(var j=0;j<studio.summits.size();j++){
            var peak=studio.summits[j];
            if(peak<=d){continue;}
            var px=10+(400.0*peak/r.distance).toNumber();
            if(px-lastX<13 || (!pre && px-marker<12)){continue;}
            var pos=23.0*peak/r.distance;
            var k=RaceView.minValue(22,Math.floor(pos)).toNumber();
            var high=studio.profile[k]+(pos-k)*(studio.profile[k+1]-studio.profile[k]);
            var py=base-8-high*h;
            dc.fillPolygon([[px-6,py],[px,py-7],[px+6,py]]);
            lastX=px;
        }
        if(!pre){
            rect(dc,marker-2,yt+3,5,yb-yt,BLACK);
            rect(dc,marker-1,yt+3,3,yb-yt,WHITE);
            dc.setColor(WHITE,Graphics.COLOR_TRANSPARENT);dc.fillCircle(marker,markY,10);
            dc.setColor(BLACK,Graphics.COLOR_TRANSPARENT);dc.fillCircle(marker,markY,8);
            dc.setColor(LIME,Graphics.COLOR_TRANSPARENT);dc.fillCircle(marker,markY,5);
        }
    }

    function startPanel(dc as Graphics.Dc,r as RacePlan) as Void {
        rect(dc,0,43,420,126,LIME);
        centerText(dc,210,68,lab,"TIEMPO OBJETIVO",BLACK);
        digits(dc,210,118,clock(r.total),"",64,395,BLACK);
        var gain=studioInvalid?null:studio.ascentRemaining(0.0,r.distance);
        var mid=gain==null?210:105;
        named(dc,mid,195,"i","DISTANCIA",blue);
        distanceLabel(dc,mid,236,r.distance,45,gain==null?388:195,ink);
        if(gain!=null){
            rect(dc,209,169,3,115,rule);
            named(dc,315,195,"j","DESNIVEL +",green);
            digits(dc,315,236,gain.format("%d"),"m",45,192,ink);
        }
        rect(dc,0,282,420,3,rule);
        rect(dc,0,285,420,191,terrain);
        named(dc,73,312,"h","PERFIL",blue);
        if(gain!=null){
            caption(dc,307,312,studio.summits.size().format("%d")+" SUBIDAS",ink,209);
        }
        graph(dc,r,0.0,true,333,461);
    }
    function option(dc as Graphics.Dc,cx as Number,id as Number) as Void {
        if(id<=0){return;}
        var s=fieldValue(id);
        if(id==3 && speedNow!=null){s=decimal(speedNow*3.6);}
        var text=fieldLabel(id)+" "+s;
        if(widthOf(dc,lab,text)>199){text=(id==7?"REST. ":"T. ")+s;}
        centerText(dc,cx,452,lab,text,ink);
    }
    function terrainPanel(dc as Graphics.Dc,r as RacePlan,done as Boolean) as Void {
        var d=done?r.distance.toFloat():progress;
        var gain=studioInvalid?null:studio.ascentRemaining(done?0.0:d,r.distance);
        rect(dc,0,325,420,151,terrain);
        var x=gain==null?105:82;
        centerText(dc,x,342,lab,done?"DISTANCIA":"RESTANTE",muted);
        distanceLabel(dc,x,371,done?r.distance:r.distance-d,29,gain==null?193:153,ink);
        if(gain!=null){
            var tops=studio.climbsRemaining(done?0.0:d);
            rect(dc,164,335,2,51,rule);rect(dc,303,335,2,51,rule);
            centerText(dc,235,342,lab,done?"D+ PLAN":"D+ REST.",muted);
            digits(dc,235,371,gain.format("%d"),"m",29,132,ink);
            centerText(dc,360,342,lab,"SUBIDAS",muted);
            digits(dc,360,371,tops==null?"--":tops.format("%d"),"",29,104,ink);
        }else{
            rect(dc,209,335,2,51,rule);
            centerText(dc,315,342,lab,done?"TIEMPO":"RECORRIDO",muted);
            if(done && finishTime!=null){digits(dc,315,370,clock(finishTime),"",29,193,ink);}
            else{distanceLabel(dc,315,371,d,29,193,ink);}
        }
        var a=studio.fields[0], b=studio.fields[1];
        if(a==5){a=0;}if(b==5){b=0;}
        var extras=!done && !studioInvalid && (a>0 || b>0);
        graph(dc,r,d,false,393,extras?430:466);
        if(extras){
            rect(dc,0,435,420,2,rule);
            if(a>0 && b>0){rect(dc,209,436,2,37,rule);}
            option(dc,b>0?105:210,a);option(dc,a>0?315:210,b);
        }
    }
    function nutrition(dc as Graphics.Dc,kind as Number,d as Float) as Void {
        var food=kind==15;
        var x=food?105:315;
        var at=studioInvalid?null:studio.nextCue(kind,d);
        if(replay!=null && replay.cueNow(kind)){at=d.toNumber();}
        var color=food?(dark?0xFFAB22:0xC75000):blue;
        rect(dc,x-105,476,210,82,food?(dark?0x21180B:0xFFF1D8):(dark?0x051F32:0xE1F4FF));
        var title=food?"COMIDA":"AGUA";
        named(dc,x,495,food?"f":"e",at!=null && at>d?title+" EN":title,color);
        if(at==null){
            centerText(dc,x,528,lab,studioInvalid?"REVISA CONFIG.":studio.cues.size()==0?"SIN PUNTOS":"SIN MAS PUNTOS",muted);
        }else if(at<=d){centerText(dc,x,528,strong,"AQUI",ink);}
        else{distanceLabel(dc,x,527,at-d,35,194,ink);}
    }
    function infoBar(dc as Graphics.Dc,s as String,key as String,c as Number) as Void {
        centerText(dc,26,579,marks,key,c);
        caption(dc,229,579,s,WHITE,364);
    }
    function footer(dc as Graphics.Dc,r as RacePlan,lost as Boolean,done as Boolean) as Void {
        rect(dc,0,558,420,42,NIGHT);
        if(studioInvalid){infoBar(dc,"REVISA CONFIG. TD1 / TD2","n",GOLD);return;}
        if(changed){infoBar(dc,"AJUSTES TRAS REINICIO","n",GOLD);return;}
        if(done){infoBar(dc,"TRAYECTO COMPLETADO","g",LIME);return;}
        if(!started){
            if(status.equals("PLAN LISTO")){infoBar(dc,"EN SALIDA - PULSA START","m",LIME);}
            else if(status.equals("SIN REFERENCIA")){infoBar(dc,"ESPERANDO TRAYECTO","l",SKY);}
            else{infoBar(dc,status,"n",GOLD);}
            return;
        }
        if(lost){infoBar(dc,"REVISA LA NAVEGACION","l",SKY);return;}
        if(paused){infoBar(dc,"ACTIVIDAD EN PAUSA","k",GOLD);return;}
        if(stopIndex>=0){infoBar(dc,"PARADA PLANIFICADA","k",SKY);return;}
        var ref=reference;
        if(ref==null){return;}
        var point=r.reference(ref[2],-1,0);
        centerText(dc,18,579,marks,"g",LIME);
        centerText(dc,79,579,lab,ref[2]>=r.distance?"META":"CONTROL",WHITE);
        distanceLabel(dc,171,579,ref[2]-progress,21,89,LIME);
        rect(dc,221,567,2,24,0x637084);
        centerText(dc,260,579,lab,"PLAN",0xD6DEEB);
        digits(dc,353,579,clock(point[0].toNumber()),"",21,123,WHITE);
    }
    function unlinked(dc as Graphics.Dc) as Void {
        rect(dc,0,43,420,102,GOLD);
        centerText(dc,34,94,marks,"n",BLACK);
        caption(dc,231,94,status,BLACK,360);
        rect(dc,0,325,420,233,terrain);
        named(dc,210,355,"i","DISTANCIA RECORRIDA",blue);
        if(measuredMeters==null){centerText(dc,210,399,strong,"--",ink);}
        else{distanceLabel(dc,210,399,measuredMeters,45,395,ink);}
        rect(dc,0,441,420,3,rule);
        named(dc,210,473,"k","TIEMPO TRANSCURRIDO",blue);
        digits(dc,210,517,hasClock?clock(elapsed.toNumber()):"--","",45,390,ink);
    }
    function emptyPanel(dc as Graphics.Dc) as Void {
        rect(dc,0,43,420,114,status.equals("CODIGO INVALIDO")?GOLD:LIME);
        centerText(dc,210,98,strong,status,BLACK);
        centerText(dc,210,205,lab,"1   EN TACTIKVELO",blue);
        centerText(dc,210,244,strong,"COPIA EL PLAN TV1",ink);
        centerText(dc,210,313,lab,"2   EN CONNECT IQ",blue);
        centerText(dc,210,352,strong,"PEGA TV1 EN EL PLAN",ink);
        centerText(dc,210,421,lab,"3   EN CONFIGURACION",blue);
        centerText(dc,210,460,strong,"PEGA TD1 O TD2",ink);
        rect(dc,0,558,420,42,NIGHT);
        infoBar(dc,changed?"AJUSTES TRAS REINICIO":"GUARDA Y SINCRONIZA","l",LIME);
    }
    function onUpdate(dc as Graphics.Dc) as Void {
        if(dc.getWidth()!=420 || dc.getHeight()!=600){
            RaceView.onUpdate(dc);
            return;
        }
        advanceReplay(System.getTimer());
        prepareFonts();
        paintTheme();
        var r=plan;
        rect(dc,0,0,420,600,bg);
        topBar(dc,r);
        if(r==null){emptyPanel(dc);return;}
        var done=finishTime!=null && finishDelta!=null;
        var lost=started && !done && (!verified || reference==null || delta==null);
        if(!started){
            startPanel(dc,r);
        }else{
            if(lost){unlinked(dc);}
            else{
                var diff=done?finishDelta:delta;
                if(diff!=null){banner(dc,diff,done);}
                terrainPanel(dc,r,done);
            }
            liveBlock(dc,lost,done);
            rect(dc,0,322,420,3,rule);
        }
        if(!lost){
            rect(dc,0,473,420,3,rule);
            var arrival=finishTime;
            if(done && arrival!=null){
                named(dc,93,516,"k","TIEMPO FINAL",blue);
                digits(dc,296,516,clock(arrival),"",35,229,ink);
            }else{
                var d=started?progress:0.0;
                nutrition(dc,15,d);
                nutrition(dc,32,d);
                rect(dc,209,476,3,82,rule);
            }
        }
        footer(dc,r,lost,done);
    }
}
