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
        var color=estimated?GRAY:diff < -10?LIME:diff>10?GOLD:SKY;
        rect(dc,0,43,420,102,color);
        dc.setColor(estimated?0xCFD8E2:diff < -10?0xA8DC11:diff>10?0xDE9020:0x32B7DE,Graphics.COLOR_TRANSPARENT);
        dc.fillPolygon([[233,43],[243,43],[213,145],[203,145]]);
        dc.fillPolygon([[248,43],[252,43],[222,145],[218,145]]);
        digits(dc,110,93,signedTime(diff),"",64,204,BLACK);
        centerText(dc,328,76,lab,done?"EN META":"VS. PLAN",BLACK);
        caption(dc,328,108,estimated?"ESTIMADO":diff < -10?"ADELANTADO":diff>10?"RETRASADO":"EN TIEMPO",BLACK,171);
    }
    function meter(dc as Graphics.Dc,x as Number,y as Number,key as String,title as String,
                   color as Number,v as String,u as String,size as Number) as Void {
        named(dc,x,y,key,title,color);
        digits(dc,x,y+(size==45?40:32),v,u,size,194,ink);
    }
    function liveBlock(dc as Graphics.Dc,done as Boolean) as Void {
        var speed=speedNow==null?"--":decimal(speedNow*3.6);
        var avg=averageSpeed==null?"--":decimal(averageSpeed);
        var ref=reference;
        if(!npStarted && done){
            meter(dc,105,163,"d","VELOCIDAD",blue,speed,"km/h",35);
            meter(dc,315,163,"d","VEL. MEDIA",blue,avg,"km/h",35);
            rect(dc,209,145,3,95,rule);
            rect(dc,0,237,420,3,rule);
            centerText(dc,210,280,lab,"TIEMPO FINAL ABAJO",muted);
            return;
        }
        if(npStarted){
            meter(dc,105,163,"a","POTENCIA 3 s",purple,actual==null?"--":actual.format("%d"),"W",45);
            var np=normalizedPower();
            if(np.equals("--")){
                named(dc,105,257,"c",npIncomplete?"NP PARC.":"NP RUTA",purple);
                centerText(dc,105,291,lab,paused?"PAUSA":powerTime==null && powerTimer==null?"SIN POTENCIA":"CALCULANDO",muted);
            }else{meter(dc,105,257,"c",npIncomplete?"NP PARC.":"NP RUTA",purple,np,"W",35);}
        }else{
            meter(dc,105,163,"d","VELOCIDAD",blue,speed,"km/h",35);
            meter(dc,105,257,"k","TIEMPO",blue,hasClock?clock(elapsed.toNumber()):"--","",29);
        }
        if(done){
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
        if(studioInvalid || studio.profile.size()<2){
            rect(dc,12,yt+14,396,8,rule);
            rect(dc,12,yt+14,(396.0*d/r.distance).toNumber(),8,green);
            return;
        }
        var x=10;
        var h=(yb-yt-(yb-yt<50?12:16))/35.0;
        var base=yb-6;
        var y=base-profileHeight(r,profileLeft)*h;
        var marker=RaceView.maxValue(11,RaceView.minValue(409,10+profileX(d,400))).toNumber();
        var markY=base-profileHeight(r,d)*h;
        var last=studio.profile.size()-1;
        dc.setPenWidth(4);
        for(var i=Math.floor(profileLeft*last/r.distance).toNumber()+1;i<=last;i++){
            var at=RaceView.minValue(profileRight,r.distance.toFloat()*i/last).toFloat();
            var x2=10+profileX(at,400);
            var y2=base-profileHeight(r,at)*h;
            if(!pre && d<r.distance && marker>=x && marker<=x2){
                section(dc,x,y,marker,markY,yb,true);
                section(dc,marker,markY,x2,y2,yb,false);
            }else{
                section(dc,x,y,x2,y2,yb,!pre && (x2<=marker || d>=r.distance));
            }
            if(at>=profileRight){break;}
            x=x2;y=y2;
        }
        dc.setPenWidth(1);
        if(!pre){
            rect(dc,marker-2,yt+3,5,yb-yt,BLACK);
            rect(dc,marker-1,yt+3,3,yb-yt,WHITE);
            dc.setColor(WHITE,Graphics.COLOR_TRANSPARENT);dc.fillCircle(marker,markY,yb-yt<50?7:10);
            dc.setColor(BLACK,Graphics.COLOR_TRANSPARENT);dc.fillCircle(marker,markY,yb-yt<50?5:8);
            dc.setColor(estimated?GOLD:LIME,Graphics.COLOR_TRANSPARENT);dc.fillCircle(marker,markY,yb-yt<50?3:5);
        }
    }

    function startLabel(dc as Graphics.Dc,x as Number,y as Number,text as String,
                        glyph as String,color as Number,fg as Number,w as Number) as Void {
        var font=widthOf(dc,strong,text)+32>w?lab:strong;
        var width=widthOf(dc,font,text);
        centerText(dc,x-width/2-4,y,marks,glyph,color);
        centerText(dc,x+16,y,font,text,fg);
    }
    function cueGlyph(kind as Number) as String {
        return kind==15?"f":kind==27?"g":"e";
    }
    function cueAccent(kind as Number) as Number {
        return kind==15?0xFFAF24:kind==27?0x69E7BD:0x31CFFF;
    }
    function cueInk(kind as Number) as Number {
        return dark?cueAccent(kind):kind==15?0xA64100:kind==27?0x006648:0x005AAF;
    }
    function cuePaper(kind as Number) as Number {
        if(kind==15){return dark?0x21180D:0xFFF2DB;}
        if(kind==27){return dark?0x06251B:0xD4FBEC;}
        return dark?0x051F31:0xDEF3FF;
    }
    function circle(dc as Graphics.Dc,x as Number,y as Number,radius as Number,c as Number) as Void {
        dc.setColor(c,Graphics.COLOR_TRANSPARENT);
        dc.fillCircle(x,y,radius);
    }
    // Los rótulos reservan su anchura real. La línea siempre llega al
    // kilómetro original aunque haya que mover el icono a la celda contigua.
    private var pinTypes as Array<Number> = [];
    private var pinLeft as Number = 0;
    private var pinRight as Number = 420;
    private function pinColor(kind as Number) as Number {
        if(kind==28){return 0xC099FF;}
        if(kind==16){return 0xFFE062;}
        return cueAccent(kind==26?26:15);
    }
    private function pinAnchor(dc as Graphics.Dc,kind as Number,at as Number,cy as Number) as Void {
        if(at<profileLeft || at>profileRight){return;}
        var x=10+profileX(at,400);
        var best=-1;
        var gap=420;
        for(var i=0;i<24;i++){
            var center=14+17*i;
            if(pinTypes[i]!=0 || center<pinLeft || center>pinRight){continue;}
            var delta=(center-x).abs();
            if(delta<gap){best=i;gap=delta;}
        }
        if(best<0){return;}
        pinTypes[best]=kind;
        dc.setColor(pinColor(kind),Graphics.COLOR_TRANSPARENT);
        dc.drawLine(14+17*best,cy+((x<pinLeft || x>pinRight)?11:8),x,cy+12);
        dc.fillRectangle(x-1,cy+11,3,3);
    }
    private function pinSymbol(dc as Graphics.Dc,kind as Number,x as Number,y as Number) as Void {
        circle(dc,x,y,8,NIGHT);
        circle(dc,x,y,7,pinColor(kind));
        dc.setColor(NIGHT,Graphics.COLOR_TRANSPARENT);
        if(kind==28){
            dc.fillRectangle(x-4,y-4,2,10);
            dc.fillRectangle(x-2,y-4,7,5);
        }else if(kind==15){
            // Gel. Un trazo diagonal distingue su envoltorio de la bandera.
            dc.fillRectangle(x-3,y-4,7,9);
            dc.setColor(GOLD,Graphics.COLOR_TRANSPARENT);
            dc.drawLine(x-2,y+2,x+2,y-2);
        }else if(kind==16){
            dc.fillPolygon([[x,y-6],[x+5,y],[x,y+6],[x-5,y]]);
        }else if(kind==18 || kind==19){
            dc.fillRectangle(x-1,y-5,3,11);
            dc.fillRectangle(x-5,y-1,11,3);
        }else{
            dc.fillPolygon([[x,y-6],[x-4,y+1],[x+4,y+1]]);
            dc.fillCircle(x,y+1,4);
        }
    }
    private function profileScale(dc as Graphics.Dc,r as RacePlan,cy as Number) as Void {
        var left=r.distance<1000?"0":decimal(profileLeft/1000.0);
        var right=r.distance<1000?r.distance.format("%d")+" m":decimal(profileRight/1000.0)+" km";
        var w1=widthOf(dc,lab,left),w2=widthOf(dc,lab,right);
        pinLeft=20+w1;pinRight=400-w2;
        centerText(dc,10+w1/2,cy,lab,left,ink);
        centerText(dc,410-w2/2,cy,lab,right,ink);
    }
    private function profilePins(dc as Graphics.Dc,r as RacePlan,d as Float,cy as Number,pre as Boolean) as Boolean {
        setProfileWindow(r,d,pre);
        if(studioInvalid || studio.profile.size()<2 || d>=r.distance){return false;}
        while(pinTypes.size()<24){pinTypes.add(0);}
        for(var i=0;i<24;i++){pinTypes[i]=0;}
        pinLeft=0;pinRight=420;
        if(!pre){profileScale(dc,r,cy);}
        var meal=profileFood(r,d);
        var pin=foodPin(foodPortion(d));
        var drink=profileBeverage(r,d,meal,pin);
        dc.setPenWidth(2);
        if(meal!=null){pinAnchor(dc,pin,meal,cy);}
        if(drink!=null){pinAnchor(dc,26,drink,cy);}
        collectFlags(r,d,pre,400);
        for(var k=0;k<flagCount;k++){pinAnchor(dc,28,profileFlags[k],cy);}
        var any=false;
        for(var slot=0;slot<24;slot++){
            if(pinTypes[slot]==0){continue;}
            pinSymbol(dc,pinTypes[slot],14+17*slot,cy);
            any=true;
        }
        dc.setPenWidth(1);
        return !pre || any;
    }
    // Escala 1/2/5 o 2,5. El último rótulo siempre corresponde a la meta.
    function startGraph(dc as Graphics.Dc,r as RacePlan,extra as Number) as Void {
        if(studioInvalid || studio.profile.size()<2){
            centerText(dc,210,348,strong,studioInvalid?"REVISA LA CONFIGURACION":"PERFIL NO DISPONIBLE",ink);
            centerText(dc,210,387,lab,"DISPLAY STUDIO",blue);
            return;
        }
        var unit=r.distance<1000?1:1000;
        var total=r.distance.toFloat()/unit;
        var scale=0.1;
        while(scale*10<=total/4.0){scale*=10;}
        var chunk=total/(4.0*scale);
        var step=scale*(chunk<=1.12?1.0:chunk<=2.25?2.0:chunk<=2.75?2.5:chunk<=4.5?4.0:chunk<=6.5?5.0:10.0);
        var end=unit==1?r.distance.format("%d"):decimal(total);
        var edge=406-widthOf(dc,lab,end);
        centerText(dc,36,407+extra,lab,unit==1?"0 m":"0 km",ink);
        centerText(dc,edge+widthOf(dc,lab,end)/2,407+extra,lab,end,ink);
        var last=62;
        for(var i=1;i<=6 && i*step<total;i++){
            var n=i*step;
            var x=10+Math.floor(400*n/total+0.5).toNumber();
            var t=Math.floor(n+0.5).toNumber();
            var s=RaceView.absValue(n-t)<0.001?t.format("%d"):decimal(n);
            var width=widthOf(dc,lab,s);
            if(x-width/2<last+7 || x+width/2>edge-8){continue;}
            rect(dc,x,298,1,90+extra,dark?0x38485A:0xBFCCDA);
            rect(dc,x-1,388+extra,2,6,ink);
            centerText(dc,x,407+extra,lab,s,ink);
            last=x+width/2;
        }
        var pins=profilePins(dc,r,0.0,302,true);
        graph(dc,r,0.0,true,pins?315:312,388+extra);
        rect(dc,10,388+extra,400,2,ink);
        rect(dc,10,388+extra,2,6,ink);
        rect(dc,408,388+extra,2,6,ink);
    }
    function startPanel(dc as Graphics.Dc,r as RacePlan) as Void {
        var line=dark?0x40536A:0xA7B7C7;
        rect(dc,0,43,420,113,LIME);
        rect(dc,261,57,2,84,0x719A12);
        centerText(dc,131,63,strong,"OBJETIVO",NIGHT);
        digits(dc,131,114,clock(r.total),"",64,252,NIGHT);
        centerText(dc,312,63,strong,"MEDIA",NIGHT);
        centerText(dc,383,65,lab,"km/h",NIGHT);
        digits(dc,341,110,decimal(planAverage(r)),"",45,149,NIGHT);
        var gain=studioInvalid?null:studio.ascentRemaining(0.0,r.distance);
        var mid=gain==null?210:105;
        startLabel(dc,mid,176,"DISTANCIA","i",blue,ink,199);
        distanceLabel(dc,mid,215,r.distance,45,gain==null?388:195,ink);
        if(gain!=null){
            rect(dc,209,156,2,99,line);
            startLabel(dc,315,176,"DESNIVEL +","j",green,ink,199);
            digits(dc,315,215,gain.format("%d"),"m",45,192,ink);
        }
        rect(dc,0,255,420,2,line);
        var kinds=pendingKinds();
        var extra=kinds.size()==0 && !studioInvalid && studio.profile.size()>=2?100:0;
        rect(dc,0,257,420,167+extra,dark?0x0C1828:0xEFF5FA);
        startLabel(dc,75,278,"PERFIL","h",blue,ink,160);
        if(studio.work!=null && studio.layout!=0){centerText(dc,194,278,lab,workTarget(),ink);}
        if(gain!=null){
            var count=studio.summits.size();
            caption(dc,334,278,count.format("%d")+(count==1?" SUBIDA":" SUBIDAS"),ink,162);
        }
        startGraph(dc,r,extra);
        if(kinds.size()>0){cueRow(dc,0.0,true,kinds);}
        else if(extra==0){
            // Sin un perfil TD disponible el TV1 sigue dando distancia y tiempo.
            var first=r.rows[1];
            rect(dc,0,424,420,100,terrain);
            rect(dc,209,434,2,80,line);
            centerText(dc,105,446,lab,first[0]>=r.distance?"META":"CONTROL",muted);
            distanceLabel(dc,105,485,first[0],35,193,ink);
            centerText(dc,315,446,lab,"PLAN",muted);
            digits(dc,315,485,clock(first[1]),"",35,193,ink);
        }
        startStatus(dc);
    }
    function startStatus(dc as Graphics.Dc) as Void {
        rect(dc,0,524,420,76,NIGHT);
        circle(dc,28,544,11,LIME);
        dc.setColor(NIGHT,Graphics.COLOR_TRANSPARENT);
        dc.setPenWidth(3);
        dc.drawLine(22,544,26,548);
        dc.drawLine(26,548,34,539);
        dc.setPenWidth(1);
        centerText(dc,51+widthOf(dc,strong,"PLAN CARGADO")/2,544,strong,"PLAN CARGADO",LIME);
        var ready=status.equals("PLAN LISTO") && !studioInvalid;
        var hint=studioInvalid?"REVISA CONFIG. PANTALLA":ready?"LISTO PARA SALIR - START":
            status.equals("SIN REFERENCIA")?"REVISA TRAYECTO Y GPS":status;
        var font=widthOf(dc,strong,hint)<=360?strong:lab;
        centerText(dc,28,579,marks,ready?"m":studioInvalid?"n":"l",ready?LIME:GOLD);
        centerText(dc,51+widthOf(dc,font,hint)/2,579,font,hint,ready?LIME:WHITE);
    }
    function option(dc as Graphics.Dc,cx as Number,id as Number,extra as Number) as Void {
        if(id<=0){return;}
        var s=fieldValue(id);
        if(id==3 && speedNow!=null){s=decimal(speedNow*3.6);}
        var text=fieldLabel(id)+" "+s;
        if(widthOf(dc,lab,text)>199){text=(id==8?(npIncomplete?"PARC. kJ ":"kJ "):id==7?"REST. ":"T. ")+s;}
        centerText(dc,cx,452+extra,lab,text,ink);
    }
    function terrainPanel(dc as Graphics.Dc,r as RacePlan,done as Boolean,extra as Number) as Void {
        var d=done?r.distance.toFloat():progress;
        var gain=studioInvalid?null:studio.ascentRemaining(done?0.0:d,r.distance);
        rect(dc,0,325,420,151+extra,terrain);
        var pins=profilePins(dc,r,d,393,false);
        var x=gain==null?105:82;
        centerText(dc,x,pins?339:342,lab,done?"DISTANCIA":"RESTANTE",muted);
        distanceLabel(dc,x,pins?367:371,done?r.distance:r.distance-d,29,gain==null?193:153,ink);
        if(gain!=null){
            var tops=studio.climbsRemaining(done?0.0:d);
            rect(dc,164,pins?331:335,2,51,rule);rect(dc,303,pins?331:335,2,51,rule);
            centerText(dc,235,pins?339:342,lab,done?"D+ PLAN":"D+ REST.",muted);
            digits(dc,235,pins?367:371,gain.format("%d"),"m",29,132,ink);
            centerText(dc,360,pins?339:342,lab,"SUBIDAS",muted);
            digits(dc,360,pins?367:371,tops==null?"--":tops.format("%d"),"",29,104,ink);
        }else{
            rect(dc,209,pins?331:335,2,51,rule);
            centerText(dc,315,pins?339:342,lab,done?"TIEMPO":"RECORRIDO",muted);
            if(done && finishTime!=null){digits(dc,315,370,clock(finishTime),"",29,193,ink);}
            else{distanceLabel(dc,315,pins?367:371,d,29,193,ink);}
        }
        var a=studio.fields[0], b=studio.fields[1];
        if(a==5){a=0;}if(b==5){b=0;}
        var extras=!done && !studioInvalid && (a>0 || b>0);
        graph(dc,r,d,false,pins?406:393,(extras?(pins?438:430):466)+extra);
        if(extras){
            rect(dc,0,(pins?444:435)+extra,420,2,rule);
            if(a>0 && b>0){rect(dc,209,(pins?445:436)+extra,2,pins?28:37,rule);}
            option(dc,b>0?105:210,a,extra+(pins?6:0));
            option(dc,a>0?315:210,b,extra+(pins?6:0));
        }
    }
    // Labels y Strong no contienen la g de gramos. Reservar 11 px para
    // dibujarla evita perder la unidad o confundir gramos con otra medida.
    private function foodCaption(dc as Graphics.Dc,x as Number,y as Number,product as Number,
                                 color as Number,w as Number) as Void {
        var unit=product%1296==1295?0:11;
        var text="";
        var size=0;
        for(var level=0;level<3;level++){
            text=portionLabel(product,level);
            if(unit>0){text=text.substring(0,text.length()-1) as String;}
            size=widthOf(dc,lab,text)+unit;
            if(size<=w-8){break;}
        }
        centerText(dc,x-unit/2,y,lab,text,color);
        if(unit==0){return;}
        var left=x-size/2+size-unit;
        dc.fillRectangle(left+2,y-4,7,3);
        dc.fillRectangle(left,y-3,3,9);
        dc.fillRectangle(left+1,y+4,7,3);
        dc.fillRectangle(left+6,y-4,3,14);
        dc.fillRectangle(left,y+9,8,2);
    }
    // En salida mostramos km absolutos. En carrera, la distancia pendiente.
    function cueCell(dc as Graphics.Dc,kind as Number,d as Float,pre as Boolean,x as Number,w as Number) as Void {
        var product=kind==15?foodPortion(d):-1;
        var tintKind=product>=0 && foodPin(product)==26?26:kind;
        if(kind==15 && studio.liveFood()){
            var now=intake.showMs>0;
            var tone=now?NIGHT:cueInk(tintKind);
            rect(dc,x-w/2,pre?424:476,w,pre?100:82,now?GOLD:cuePaper(tintKind));
            if(pre){rect(dc,x-w/2,424,w,4,cueAccent(tintKind));}
            if(product>=0){foodCaption(dc,x,pre?446:495,product,tone,w);}
            else if(now){caption(dc,x,495,cueTitle(kind),NIGHT,w-12);}
            else{named(dc,x,pre?446:495,cueGlyph(kind),cueTitle(kind),tone);}
            var value=cueDistance(kind);
            var space=value.find(" ");
            if(space==null || value.equals("AL SALIR")){
                caption(dc,x,pre?485:528,value,now?NIGHT:ink,w-12);
            }else{
                digits(dc,x,pre?485:527,value.substring(0,space) as String,
                    value.substring(space+1,value.length()) as String,pre?45:35,w-10,ink);
            }
            return;
        }
        var portion=kind==26 || kind==17;
        var at=studioInvalid?null:studio.nextCue(kind,kind==15?foodFrom(d):!pre && portion?d-50:d);
        if(!pre && replay!=null && replay.cueNow(kind)){at=d.toNumber();}
        if(at==null){return;}
        var color=cueInk(tintKind);
        rect(dc,x-w/2,pre?424:476,w,pre?100:82,cuePaper(tintKind));
        if(pre){rect(dc,x-w/2,424,w,4,cueAccent(tintKind));}
        if(product>=0){
            foodCaption(dc,x,pre?446:495,product,color,w);
        }else if(portion && studio.portions.size()>0){
            // Con tres o cuatro avisos no cabe la gota junto al rótulo completo.
            var drinkTitle=cueTitle(kind);
            if(widthOf(dc,lab,drinkTitle)>w-8){drinkTitle=kind==26?"BEB. 1/4":"BEB. 1/2";}
            caption(dc,x,pre?446:495,drinkTitle,color,w-8);
        }else if(pre){
            startLabel(dc,x,446,cueTitle(kind),cueGlyph(kind),color,color,w-6);
        }else{
            var title=cueTitle(kind);
            var label=at>d && w>140 && !portion?title+" EN":title;
            if(portion){caption(dc,x,495,label,color,w-12);}
            else{named(dc,x,495,cueGlyph(kind),label,color);}
        }
        if(!pre && at<=d+(portion?50:0)){
            centerText(dc,x,528,strong,estimated?"EST.":"AQUI",ink);
        }else if(pre){
            var unit=at<1000?"m":"km";
            var value=at<1000?at.format("%d"):decimal(at/1000.0);
            var space=w-12-widthOf(dc,lab,unit)-5;
            var font=widthOf(dc,n45,value)<=space?n45:widthOf(dc,n35,value)<=space?n35:
                widthOf(dc,n29,value)<=space?n29:n21;
            var whole=widthOf(dc,font,value);
            var uw=widthOf(dc,lab,unit);
            centerText(dc,x-whole/2-3,485+(font==n45?11:6),lab,unit,ink);
            centerText(dc,x+uw/2+3,485,font,value,ink);
        }else{
            distanceLabel(dc,x,527,at-d,35,w-10,ink);
        }
    }
    function cueRow(dc as Graphics.Dc,d as Float,pre as Boolean,kinds as Array<Number>) as Void {
        if(kinds.size()==0){return;}
        var w=420/kinds.size();
        var line=pre?(dark?0x40536A:0xA7B7C7):rule;
        for(var i=0;i<kinds.size();i++){
            cueCell(dc,kinds[i],d,pre,i*w+w/2,w);
            if(i>0){rect(dc,i*w-1,pre?428:476,2,pre?96:82,line);}
        }
    }
    function turnPanel(dc as Graphics.Dc,kind as Number,compact as Boolean) as Void {
        var gap=nextDistance;
        if(kind==0 || gap==null){return;}
        var y=compact?579:517;
        rect(dc,0,compact?558:476,420,compact?42:82,SKY);
        turnArrow(dc,kind,compact?48:54,y,compact?14:25,BLACK);
        caption(dc,195,y,turnLabel(kind),BLACK,185);
        distanceLabel(dc,344,y,gap,compact?29:45,134,BLACK);
    }
    function infoBar(dc as Graphics.Dc,s as String,key as String,c as Number) as Void {
        centerText(dc,26,579,marks,key,c);
        caption(dc,229,579,s,WHITE,364);
    }
    function footer(dc as Graphics.Dc,r as RacePlan,done as Boolean,turn as Number) as Void {
        rect(dc,0,558,420,42,NIGHT);
        if(studioInvalid){infoBar(dc,"REVISA CONFIG. PANTALLA","n",GOLD);return;}
        if(changed){infoBar(dc,"AJUSTES TRAS REINICIO","n",GOLD);return;}
        if(done){infoBar(dc,"TRAYECTO COMPLETADO","g",LIME);return;}
        if(paused){infoBar(dc,"ACTIVIDAD EN PAUSA","k",GOLD);return;}
        if(estimated){infoBar(dc,estimateLabel()+" - PLAN ESTIMADO","n",GOLD);return;}
        if(stopIndex>=0){infoBar(dc,"PARADA PLANIFICADA","k",SKY);return;}
        var ref=reference;
        if(ref==null){return;}
        if(turn!=0){turnPanel(dc,turn,true);return;}
        var point=r.reference(ref[2],-1,0);
        centerText(dc,18,579,marks,"g",LIME);
        centerText(dc,79,579,lab,ref[2]>=r.distance?"META":"CONTROL",WHITE);
        distanceLabel(dc,171,579,ref[2]-progress,21,89,LIME);
        rect(dc,221,567,2,24,0x637084);
        centerText(dc,260,579,lab,"PLAN",0xD6DEEB);
        digits(dc,353,579,clock(point[0].toNumber()),"",21,123,WHITE);
    }
    function emptyPanel(dc as Graphics.Dc) as Void {
        rect(dc,0,43,420,114,status.equals("CODIGO INVALIDO")?GOLD:LIME);
        centerText(dc,210,98,strong,status,BLACK);
        centerText(dc,210,205,lab,"1   EN TACTIKVELO",blue);
        centerText(dc,210,244,strong,"COPIA EL PLAN TV1",ink);
        centerText(dc,210,313,lab,"2   EN CONNECT IQ",blue);
        centerText(dc,210,352,strong,"PEGA TV1 EN EL PLAN",ink);
        centerText(dc,210,421,lab,"3   EN CONFIGURACION",blue);
        centerText(dc,210,460,strong,"PEGA TD1 / TD2 / TD3",ink);
        rect(dc,0,558,420,42,NIGHT);
        infoBar(dc,changed?"AJUSTES TRAS REINICIO":"GUARDA Y SINCRONIZA","l",LIME);
    }
    function energyCell(dc as Graphics.Dc,x as Number,y as Number,label as String,value as String,color as Number,small as Boolean) as Void {
        centerText(dc,x,y+14,lab,label,color);
        digits(dc,x,y+48,value,"",small?35:45,196,color);
    }
    function energyView(dc as Graphics.Dc,r as RacePlan,mode as Number,kinds as Array<Number>,turn as Number) as Void {
        var diff=delta;if(diff==null){return;}
        var ref=reference;
        rect(dc,0,43,210,90,tint());rect(dc,210,43,210,90,terrain);
        energyCell(dc,105,47,estimated?"VS. T. EST.":"VS. TIEMPO",signedTime(diff),BLACK,true);
        energyCell(dc,315,47,"VS. PLAN kJ",workDifference(),ink,false);
        rect(dc,0,133,420,2,rule);
        energyCell(dc,105,137,mode==2?"CIMA kJ EST.":fieldLabel(8),mode==2?summitWorkText():workTotal(),ink,false);
        energyCell(dc,315,137,mode==2?"km A CIMA":"PLAN kJ",mode==2?summitDistanceText():plannedWorkText(),ink,false);
        rect(dc,0,226,420,2,rule);
        energyCell(dc,105,230,"POT. 3 s W",actual==null?"--":actual.format("%d"),ink,false);
        energyCell(dc,315,230,"OBJETIVO W",ref==null||ref[1]<0?"--":ref[1].format("%d"),ink,false);
        rect(dc,0,319,420,2,rule);
        energyCell(dc,105,323,mode==2?fieldLabel(8):"CIMA kJ EST.",mode==2?workTotal():summitWorkText(),blue,true);
        energyCell(dc,315,323,mode==2?"PLAN kJ":"km A CIMA",mode==2?plannedWorkText():summitDistanceText(),ink,true);
        var pins=profilePins(dc,r,progress,421,false);
        rect(dc,209,135,2,pins?257:274,rule);
        rect(dc,0,pins?393:410,420,2,rule);
        centerText(dc,210,pins?403:421,lab,mode==2?"SUBIDA AUTOMATICA":"RACE kJ",muted);
        graph(dc,r,progress,false,pins?434:430,pins?469:472);
        rect(dc,0,473,420,3,rule);
        if(turn!=0 && kinds.size()>0){cueRow(dc,progress,false,kinds);}
        else if(turn!=0){turnPanel(dc,turn,false);}
        else if(kinds.size()>0){cueRow(dc,progress,false,kinds);}
        else{
            centerText(dc,210,499,lab,"TRABAJO PREVISTO HASTA META",muted);
            var spec=studio.work;
            var remaining=spec==null?"--":Math.floor(RaceView.maxValue(0,spec.points[spec.points.size()-1]-spec.plannedKj(progress))+0.5).toNumber().format("%d");
            digits(dc,210,538,remaining," kJ",35,392,ink);
        }
        footer(dc,r,false,kinds.size()>0?turn:0);
    }
    function onUpdate(dc as Graphics.Dc) as Void {
        if(dc.getWidth()!=420 || dc.getHeight()!=600){
            RaceView.onUpdate(dc);
            return;
        }
        advanceReplay(System.getTimer());
        draw850(dc);
    }
    private function draw850(dc as Graphics.Dc) as Void {
        prepareFonts();
        paintTheme();
        var r=plan;
        rect(dc,0,0,420,600,bg);
        topBar(dc,r);
        if(r==null){emptyPanel(dc);return;}
        var done=finishTime!=null && finishDelta!=null;
        if(!started){startPanel(dc,r);return;}
        var kinds=pendingKinds();
        var turn=turnKind();
        var mode=strategyMode();
        if(mode!=0){energyView(dc,r,mode,kinds,turn);return;}
        var grow=!done && !studioInvalid && kinds.size()==0 && turn==0 && studio.profile.size()>=2;
        var diff=done?finishDelta:delta;
        if(diff!=null){banner(dc,diff,done);}
        else{
            rect(dc,0,43,420,102,GRAY);
            caption(dc,210,94,hasClock?"ENLAZANDO":"SIN RELOJ",BLACK,390);
        }
        terrainPanel(dc,r,done,grow?82:0);
        liveBlock(dc,done);
        rect(dc,0,322,420,3,rule);
        if(!grow){
            rect(dc,0,473,420,3,rule);
            var arrival=finishTime;
            if(done && arrival!=null){
                named(dc,93,516,"k","TIEMPO FINAL",blue);
                digits(dc,296,516,clock(arrival),"",35,229,ink);
            }else if(kinds.size()>0){
                cueRow(dc,progress,false,kinds);
            }else if(turn!=0){
                turnPanel(dc,turn,false);
            }else{
                named(dc,100,516,"k","T. REST. EST.",blue);
                digits(dc,302,516,fieldValue(7),"",35,216,ink);
            }
        }
        footer(dc,r,done,kinds.size()>0?turn:0);
    }
}
