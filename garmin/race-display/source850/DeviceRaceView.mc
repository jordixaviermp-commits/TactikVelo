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
    private function splitTime(seconds as Number) as String {
        return seconds>=3600?clock(seconds):(seconds/60).format("%02d")+":"+(seconds%60).format("%02d");
    }
    function signedTime(diff as Number) as String {
        return (diff<0?"-":diff>0?"+":"")+splitTime(diff.abs());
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
            digits(dc,350,21,clock(started?elapsed.toNumber():r.total),"",21,133,WHITE);
            return;
        }
        if(r==null){centerText(dc,318,21,lab,"RACE DISPLAY",SKY);return;}
        if(!started){
            centerText(dc,238,21,lab,r.mode.equals("C")?"CENTRAL":"CONSERV.",WHITE);
            centerText(dc,355,21,strong,"TV"+r.id,LIME);
        }else{
            centerText(dc,226,21,marks,"k",SKY);
            digits(dc,331,21,clock(finishTime==null?elapsed.toNumber():finishTime),"",29,162,WHITE);
        }
    }
    // El desfase de la cabecera sigue midiendo la etapa, incluso en subida.
    private function banner(dc as Graphics.Dc,done as Boolean) as Void {
        var diff=done?finishDelta:delta;
        if(diff==null){
            rect(dc,0,43,420,60,GRAY);
            caption(dc,210,73,hasClock?"ENLAZANDO":"SIN RELOJ",BLACK,390);
            return;
        }
        var adjusted=segments.subtract && segments.secondsAway()>0;
        if(adjusted){diff-=segments.secondsAway();}
        var color=estimated || diff < -10?LIME:diff>10?GOLD:SKY;
        rect(dc,0,43,420,60,color);
        dc.setColor(estimated || diff < -10?0xA8DC11:diff>10?0xDE9020:0x32B7DE,Graphics.COLOR_TRANSPARENT);
        dc.fillPolygon([[216,43],[225,43],[207,103],[198,103]]);
        dc.fillPolygon([[230,43],[234,43],[216,103],[212,103]]);
        digits(dc,103,73,signedTime(diff),"",45,196,BLACK);
        centerText(dc,325,58,lab,adjusted?"SIN DESVIOS":done?"EN META":"GENERAL",BLACK);
        caption(dc,325,85,estimated?"ESTIMADO":diff < -10?"ADELANTADO":diff>10?"RETRASADO":"EN TIEMPO",BLACK,178);
    }
    // Las tres vistas comparten los identificadores de Display Studio. En las
    // tres columnas de la subida se omite el icono para dar espacio al valor.
    private function metric(dc as Graphics.Dc,x as Number,y as Number,id as Number,size as Number) as Void {
        var narrow=x%140==70;
        var width=narrow?130:196;
        var cy=y+(size==64?54:size==45?40:33);
        var label="",v="--",u="",key="i",tint=blue,fg=ink;
        var done=finishTime!=null;
        var note="";
        var gap=null as Numeric?;
        if(id==0){
            label="POTENCIA 3 s";key="a";tint=purple;u="W";
            if(actual!=null){v=actual.format("%d");}
        }else if(id==1){
            var ref=reference;
            label="PLAN TRAMO";key="b";tint=green;u="W";
            if(ref!=null && ref[1]>=0 && !done){v=ref[1].format("%d");}
            else{note=done?"META":stopIndex>=0?"PARADA":"SIN OBJ.";}
        }else if(id==2 || id==5){
            var speed=id==2?averageSpeed:speedNow==null?null:speedNow*3.6;
            label=id==2?"VEL. MEDIA":"VELOCIDAD";key="d";u="km/h";
            if(speed!=null){v=decimal(speed);}
        }else if(id==3 || id==4){
            v=id==3?segments.normal():normalizedPower();
            label=id==3?(segments.partial?"NP TRAMO P.":"NP TRAMO"):(npIncomplete?"NP RUTA P.":"NP RUTA");
            key="c";tint=purple;u="W";
            if(v.equals("--") && !narrow){
                note=paused?"PAUSA":powerTime==null && powerTimer==null?"SIN POTENCIA":id==3?"PRIMEROS 30 s":"CALCULANDO";
            }
        }else if(id==10 || id==11 || id==12){
            var away=segments.secondsAway();
            v=id==10?clock(away):delta==null?"--":signedTime(delta-(id==12?away:0));
            label=id==10?"DESVIOS":id==11?(narrow?"DIF. REAL":"DESFASE REAL"):"SIN DESVIOS";key="k";
        }else if(id==13){
            var feed=segments.nextFeed(self);
            label=narrow?"AVITUALL.":"AVITUALLAMIENTO";key="g";tint=green;
            if(feed!=null){gap=feed-progress;}
            else{note="SIN MARCA";}
        }else if(id==16){
            label=segments.hillPartial?"NP PARCIAL":"NP SUBIDA";key="c";tint=purple;fg=purple;u="W";v=segments.hillNP();
        }else if(id==17){
            label="OBJETIVO";key="b";tint=green;u="W";
            if(segments.hill>=0 && segments.hillWatts>=0){v=segments.hillWatts.format("%d");}
        }else if(id==18){
            label="PARCIAL";key="k";fg=blue;
            var seconds=segments.hillTime(self);
            if(seconds!=null){v=splitTime(seconds);}
        }else if(id==19){
            label="PLAN TOTAL";key="b";tint=green;
            if(segments.hill>=0 && segments.hillPlan>0){v=splitTime(segments.hillPlan);}
        }else if(id==20){
            label="A CIMA";key="j";tint=green;
            if(segments.hill>=0){gap=segments.hillLeft(self);}
        }else{
            var f=id==6?1:id==7?2:id==8?4:id==9?8:id==14?5:6;
            key=f==6?"k":"i";label=fieldLabel(f);v=fieldValue(f);
            if(f==8){tint=cueInk(15);}
        }
        if(narrow || widthOf(dc,lab,label)+34>width){centerText(dc,x,y,lab,label,muted);}
        else{named(dc,x,y,key,label,tint);}
        if(note.length()>0){centerText(dc,x,cy,lab,note,muted);}
        else if(gap!=null){distanceLabel(dc,x,cy,gap,size,width,fg);}
        else{digits(dc,x,cy,v,u,size,width,fg);}
    }
    private function liveBlock(dc as Graphics.Dc) as Void {
        var cells=studio.race66.size()==4?studio.race66:segments.cells;
        metric(dc,105,120,cells[0],45);
        metric(dc,315,120,cells[1],45);
        metric(dc,105,207,cells[2],35);
        metric(dc,315,207,cells[3],35);
        rect(dc,209,103,2,163,rule);
        rect(dc,0,188,420,2,rule);
    }
    // Una sola transformación vertical para relieve, posición y tomas. Los dos
    // extremos visibles se interpolan: si el zoom cae entre muestras siguen
    // contando para la escala. Un llano no debe amplificar un salto de un nivel.
    private var chartBase as Float = 0.0;
    private var chartScale as Float = 0.0;
    private var chartCursor as Number = -50;
    private var chartBottom as Number = 0;
    private var strip as Array<[Numeric,Numeric]> = [[0,0],[0,0],[0,0],[0,0]];

    private function chartRange(r as RacePlan,yt as Number,yb as Number) as Void {
        var last=studio.profile.size()-1;
        var lo=profileHeight(r,profileLeft);
        var hi=profileHeight(r,profileRight);
        if(hi<lo){var swap=lo;lo=hi;hi=swap;}
        var right=profileRight*last/r.distance;
        for(var i=(profileLeft*last/r.distance).toNumber()+1;i<right && i<=last;i++){
            var h=studio.profile[i];
            if(h<lo){lo=h;}else if(h>hi){hi=h;}
        }
        var span=hi-lo;
        if(span<2){span=2.0;}
        if(studio.relief>0 && span*studio.relief<700){span=700.0/studio.relief;}
        chartBottom=yb;
        chartScale=((yb-yt-18)/span).toFloat();
        chartBase=(yt+yb+(hi+lo)*chartScale)*0.5;
    }
    private function chartY(r as RacePlan,at as Float) as Number {
        return (chartBase-profileHeight(r,at)*chartScale+0.5).toNumber();
    }
    // Pendiente media entre muestras, independiente del zoom y de los píxeles.
    // Los perfiles antiguos solo distinguen la subida del llano y la bajada.
    private function slopeBand(change as Number,step as Float) as Number {
        if(change<=0){return 0;}
        var pct=change*step;
        return pct>=10?4:pct>=6?3:pct>=3?2:1;
    }
    private function section(dc as Graphics.Dc,x1 as Number,y1 as Number,x2 as Number,y2 as Number,band as Number) as Void {
        if(x2<=x1){return;}
        var fill=band<0?(dark?0x283342:0xD6DEE5):band==0?(dark?0x46566A:0xB6C7D8):
            band==1?0x299D61:band==2?0xE2B528:band==3?0xEF7924:0xDC3247;
        var line=band<0?(dark?0x6E7F93:0x8597A6):band==0?(dark?0xB8CEDC:0x425469):
            band==1?(dark?0x46E487:0x076534):band==2?(dark?0xFFE055:0x9E7500):
            band==3?(dark?0xFFA846:0xB64900):(dark?0xFF6064:0xA51523);
        strip[0][0]=x1;strip[0][1]=y1;strip[1][0]=x2;strip[1][1]=y2;
        strip[2][0]=x2;strip[2][1]=chartBottom;strip[3][0]=x1;strip[3][1]=chartBottom;
        dc.setColor(fill,Graphics.COLOR_TRANSPARENT);
        dc.fillPolygon(strip);
        dc.setColor(line,Graphics.COLOR_TRANSPARENT);
        dc.drawLine(x1,y1,x2,y2);
    }
    private function trace(dc as Graphics.Dc,r as RacePlan,d as Float,pre as Boolean) as Void {
        var last=studio.profile.size()-1;
        var unit=100.0*studio.relief*last/(35.0*r.distance);
        var x=10;
        var y=chartY(r,profileLeft);
        dc.setPenWidth(3);
        for(var i=(profileLeft*last/r.distance).toNumber()+1;i<=last;i++){
            var at=RaceView.minValue(profileRight,r.distance.toFloat()*i/last).toFloat();
            var x2=10+profileX(at,400);
            var y2=chartY(r,at);
            var band=slopeBand(studio.profile[i]-studio.profile[i-1],unit);
            if(!pre && x<chartCursor && x2>chartCursor){
                var mid=chartY(r,d);
                section(dc,x,y,chartCursor,mid,-1);
                section(dc,chartCursor,mid,x2,y2,band);
            }else{
                section(dc,x,y,x2,y2,!pre && x2<=chartCursor?-1:band);
            }
            if(at>=profileRight){break;}
            x=x2;y=y2;
        }
        dc.setPenWidth(1);
    }
    private var partnerX as Number = -50;
    private const PLAN_BLUE = 0x259DFF;

    private function pointer(dc as Graphics.Dc,x as Number,y as Number,r as Number,color as Number) as Void {
        strip[0][0]=x+r;strip[0][1]=y;
        strip[1][0]=x-r;strip[1][1]=y+r;
        strip[2][0]=x-r/2;strip[2][1]=y;
        strip[3][0]=x-r;strip[3][1]=y-r;
        dc.setColor(color,Graphics.COLOR_TRANSPARENT);
        dc.fillPolygon(strip);
    }
    // La guía se ancla al metro real. Si las dos posiciones caen en el mismo
    // píxel se separa solo la punta hacia el lado de quien va por delante.
    private function rider(dc as Graphics.Dc,r as RacePlan,d as Float,other as Float?,
                           yt as Number,yb as Number) as Void {
        var y=chartY(r,d);
        rect(dc,chartCursor-2,yt+2,5,yb-yt-2,BLACK);
        rect(dc,chartCursor-1,yt+2,3,yb-yt-2,WHITE);
        var tied=other!=null && (other-d).abs()<1.0;
        if(other!=null && !tied){
            var at=RaceView.minValue(profileRight,RaceView.maxValue(profileLeft,other)).toFloat();
            var ay=chartY(r,at);
            var ax=10+profileX(at,400);
            var px=partnerX,py=yt+12;
            if(px!=ax){
                dc.setPenWidth(2);dc.setColor(PLAN_BLUE,Graphics.COLOR_TRANSPARENT);
                dc.drawLine(px,py,ax,py+8);dc.setPenWidth(1);
            }
            for(var line=py+8;line<ay;line+=8){
                var len=ay-line<5?ay-line:5;
                rect(dc,ax-2,line,5,len,NIGHT);
                rect(dc,ax-1,line,3,len,PLAN_BLUE);
            }
            circle(dc,ax,ay,4,NIGHT);
            circle(dc,ax,ay,3,PLAN_BLUE);
            pointer(dc,px,py,12,NIGHT);
            pointer(dc,px,py,10,WHITE);
            pointer(dc,px,py,8,PLAN_BLUE);
        }
        if(tied){
            circle(dc,chartCursor,y,14,NIGHT);
            circle(dc,chartCursor,y,13,PLAN_BLUE);
        }else{circle(dc,chartCursor,y,11,WHITE);}
        circle(dc,chartCursor,y,9,NIGHT);
        circle(dc,chartCursor,y,7,LIME);
    }
    private function graph(dc as Graphics.Dc,r as RacePlan,d as Float,pre as Boolean,climb as Boolean,
                           yt as Number,yb as Number) as Void {
        if(studioInvalid || studio.profile.size()<2){
            centerText(dc,210,(yt+yb)/2-14,lab,studioInvalid?"REVISA LA CONFIGURACION":"PERFIL NO DISPONIBLE",muted);
            rect(dc,10,(yt+yb)/2+10,400,8,rule);
            rect(dc,10,(yt+yb)/2+10,profileX(d,400),8,green);
            return;
        }
        var other=pre || d>=r.distance?null:segments.partner(self,climb);
        chartRange(r,pre?yt:other==null?yt+6:yt+21,pre?yb:yb-6);
        chartBottom=yb;
        chartCursor=pre?-50:10+profileX(d,400);
        partnerX=-50;
        if(other!=null){
            partnerX=10+profileX(other,400);
            if((partnerX-chartCursor).abs()<18){partnerX=chartCursor+(other>d?18:-18);}
            if(partnerX<10){partnerX=10;}
            if(partnerX>410){partnerX=410;}
        }
        trace(dc,r,d,pre);
        if(!climb && !segments.off && d<r.distance){chartPins(dc,r,d);}
        if(!pre){rider(dc,r,d,other,yt,yb);}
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
    // Cada icono se apoya en la cota interpolada de su propio kilómetro.
    // Reutilizar las celdas, incluso al cambiar entre Race y XCM.
    private var pinTypes as Array<Number> = [];
    private var pinXs as Array<Number> = [];
    private var pinYs as Array<Number> = [];
    private var pinCount as Number = 0;
    private var drops as Array<Number> = [];
    private var dropCount as Number = 0;

    private function pinColor(kind as Number) as Number {
        if(kind==30){return LIME;}
        if(kind==28){return 0xC099FF;}
        if(kind==16){return 0xFFE062;}
        return cueAccent(kind==26?26:15);
    }
    private function freeSpot(x as Number,y as Number) as Boolean {
        if(x<9 || x>410 || (x-chartCursor).abs()<20 || (x-partnerX).abs()<21){return false;}
        for(var i=0;i<pinCount;i++){
            if((x-pinXs[i]).abs()<17 && (y-pinYs[i]).abs()<17){return false;}
        }
        return true;
    }
    private function pinAnchor(dc as Graphics.Dc,r as RacePlan,kind as Number,at as Number) as Void {
        if(at<profileLeft || at>profileRight || at>=r.distance){return;}
        var x=10+profileX(at,400);
        var y=chartY(r,at.toFloat());
        if(kind==26){
            for(var i=0;i<dropCount;i++){if((drops[i]-at).abs()<=50){return;}}
            if(dropCount==drops.size()){drops.add(at);}else{drops[dropCount]=at;}
            dropCount++;
        }
        if(pinCount<48){
            for(var j=0;j<5;j++){
                var site=x+(j%2==0?-18:18)*((j+1)/2);
                if(!freeSpot(site,y)){continue;}
                if(pinCount==pinTypes.size()){
                    pinTypes.add(kind);pinXs.add(site);pinYs.add(y);
                }else{
                    pinTypes[pinCount]=kind;pinXs[pinCount]=site;pinYs[pinCount]=y;
                }
                pinCount++;
                if(site!=x){
                    dc.setColor(NIGHT,Graphics.COLOR_TRANSPARENT);dc.setPenWidth(3);
                    dc.drawLine(x,y,site,y);
                    dc.setColor(pinColor(kind),Graphics.COLOR_TRANSPARENT);dc.setPenWidth(1);
                    dc.drawLine(x,y,site,y);dc.fillCircle(x,y,2);
                }
                return;
            }
        }
        // Un grupo más denso de lo que cabe mantiene su marca en la traza.
        // La lista táctil conserva cada elemento, también si comparten metro.
        circle(dc,x,y,4,NIGHT);circle(dc,x,y,3,pinColor(kind));
    }
    private function mealType(i as Number) as Number {
        return i>=0 && i<studio.portions.size()?foodPin(studio.portions[i]):15;
    }
    private function fixedMarks(dc as Graphics.Dc,r as RacePlan,d as Float) as Void {
        var from=foodFrom(d);
        var held=replay!=null && replay.cueNow(15);
        if(held){pinAnchor(dc,r,foodPin(foodPortion(d)),d.toNumber());}
        var index=0;
        for(var i=0;i<studio.cues.size();i++){
            var c=studio.cues[i];
            if(c[1]>profileRight){break;}
            if(c[0]!=15){continue;}
            if(c[1]>=from && (!held || c[1]>d)){
                pinAnchor(dc,r,mealType(index),c[1]<d?d.toNumber():c[1]);
            }
            index++;
        }
    }
    private function liveMarks(dc as Graphics.Dc,r as RacePlan,d as Float,spec as WorkPlan) as Void {
        var at=d;
        if(intake.showMs>0){pinAnchor(dc,r,mealType(intake.count-1),d.toNumber());}
        // Solo una proyección visual. El contador y la alerta los gestiona IntakeTracker.
        for(var i=intake.count;i<spec.count;i++){
            at=Roadbook.project(self,r,spec,at,i==intake.count);
            if(at>profileRight || at>=r.distance){break;}
            pinAnchor(dc,r,mealType(i),(at+0.5).toNumber());
        }
    }
    private function waterMarks(dc as Graphics.Dc,r as RacePlan,d as Float) as Void {
        var j=0,k=0;
        for(var i=0;i<studio.cues.size();i++){
            var c=studio.cues[i];
            var at=c[1];
            if(at>profileRight){break;}
            if(at<d || c[0]==15 || c[0]==27){continue;}
            if(c[0]==32){
                while(j<studio.stops.size() && studio.stops[j][1]<at){j++;}
                if(j<studio.stops.size() && studio.stops[j][1]==at){continue;}
                while(k<r.rows.size() && r.rows[k][0]<at){k++;}
                if(k<r.rows.size() && r.rows[k][0]==at && r.rows[k][2]>0){continue;}
            }
            pinAnchor(dc,r,26,at);
        }
    }
    // Un avituallamiento S y su recarga R en el mismo control TV1 comparten
    // una sola bandera, incluso si hay más de cuatro puestos en la ventana.
    private function stopMarks(dc as Graphics.Dc,r as RacePlan,d as Float) as Void {
        var points=studio.splitWater?studio.cues:studio.stops;
        var i=0,j=0,k=0;
        var last=-1;
        // Los U también viajan como S. Darles prioridad en los grupos densos
        // y conservar la bandera mientras el avituallamiento sigue en la banda.
        for(var f=0;f<studio.feeds.size();f++){
            var station=studio.feeds[f];
            if(station>profileRight){break;}
            if(station+35>=d){pinAnchor(dc,r,30,station);}
        }
        while(i<r.rows.size() || j<points.size()){
            while(i<r.rows.size() && r.rows[i][2]<=0){i++;}
            while(j<points.size() && points[j][0]!=27 && points[j][0]!=28){j++;}
            var at=i<r.rows.size()?r.rows[i][0]:r.distance;
            if(j<points.size() && points[j][1]<at){at=points[j][1];}
            if(at>=r.distance || at>profileRight){break;}
            if(i<r.rows.size() && r.rows[i][0]==at){i++;}
            if(j<points.size() && points[j][1]==at){j++;}
            while(k<studio.feeds.size() && studio.feeds[k]<at){k++;}
            if(at>=d && at!=last && (k==studio.feeds.size() || studio.feeds[k]!=at)){
                pinAnchor(dc,r,28,at);
            }
            last=at;
        }
    }
    private function chartPins(dc as Graphics.Dc,r as RacePlan,d as Float) as Void {
        pinCount=0;dropCount=0;
        stopMarks(dc,r,d);
        var spec=studio.work;
        if(spec!=null && spec.mode!=0){liveMarks(dc,r,d,spec);}
        else{fixedMarks(dc,r,d);}
        waterMarks(dc,r,d);
        for(var i=0;i<pinCount;i++){pinSymbol(dc,pinTypes[i],pinXs[i],pinYs[i]);}
    }
    private function pinSymbol(dc as Graphics.Dc,kind as Number,x as Number,y as Number) as Void {
        circle(dc,x,y,8,NIGHT);
        circle(dc,x,y,7,pinColor(kind));
        dc.setColor(NIGHT,Graphics.COLOR_TRANSPARENT);
        if(kind==28 || kind==30){
            dc.fillRectangle(x-4,y-5,2,11);
            dc.fillRectangle(x-2,y-5,7,6);
        }else if(kind==15){
            // Gel. Un trazo diagonal distingue su envoltorio de la bandera.
            dc.fillRectangle(x-3,y-4,7,9);
            dc.setColor(GOLD,Graphics.COLOR_TRANSPARENT);
            dc.drawLine(x-2,y+2,x+2,y-2);
        }else if(kind==16){
            strip[0][0]=x;strip[0][1]=y-6;strip[1][0]=x+5;strip[1][1]=y;
            strip[2][0]=x;strip[2][1]=y+6;strip[3][0]=x-5;strip[3][1]=y;
            dc.fillPolygon(strip);
        }else if(kind==18 || kind==19){
            dc.fillRectangle(x-1,y-5,3,11);
            dc.fillRectangle(x-5,y-1,11,3);
        }else{
            strip[0][0]=x;strip[0][1]=y-6;strip[1][0]=x-4;strip[1][1]=y+1;
            strip[2][0]=x;strip[2][1]=y+3;strip[3][0]=x+4;strip[3][1]=y+1;
            dc.fillPolygon(strip);
            dc.fillCircle(x,y+1,4);
        }
    }
    private function shortDistance(gap as Numeric) as String {
        return gap<1000?RaceView.formatDistance(gap):decimal(gap/1000.0)+" km";
    }
    private function scaleLine(dc as Graphics.Dc,r as RacePlan,d as Float,cy as Number,climb as Boolean) as Void {
        if(climb){
            centerText(dc,109,cy,lab,decimal((d-profileLeft)/1000.0)+" / "+decimal((profileRight-profileLeft)/1000.0)+" km",ink);
            centerText(dc,316,cy,lab,"A CIMA "+shortDistance(profileRight-d),green);
            return;
        }
        var left=r.distance<1000?"0":decimal(profileLeft/1000.0);
        var right=r.distance<1000?r.distance.format("%d")+" m":decimal(profileRight/1000.0)+" km";
        centerText(dc,10+widthOf(dc,lab,left)/2,cy,lab,left,muted);
        centerText(dc,410-widthOf(dc,lab,right)/2,cy,lab,right,muted);
        centerText(dc,210,cy,lab,"KM "+decimal(d/1000.0),ink);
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
        setProfileWindow(r,0.0,true);
        graph(dc,r,0.0,true,false,296,388+extra);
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
        if(kinds.size()>0 && book.tappable()){
            centerText(dc,71,278,lab,"VER TOMAS",blue);
        }else{startLabel(dc,75,278,"PERFIL","h",blue,ink,160);}
        if(studio.work!=null && studio.layout!=0){centerText(dc,194,278,lab,workTarget(),ink);}
        if(gain!=null){
            var count=studio.summits.size();
            caption(dc,334,278,count.format("%d")+(count==1?" SUBIDA":" SUBIDAS"),ink,162);
        }
        startGraph(dc,r,extra);
        if(kinds.size()>0){startCues(dc,kinds);}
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
        var sync=edge;
        var title=sync==null?"PLAN CARGADO":sync.label;
        var current=sync==null || sync.confirmed;
        if(current){
            circle(dc,28,544,11,LIME);
            dc.setColor(NIGHT,Graphics.COLOR_TRANSPARENT);
            dc.setPenWidth(3);
            dc.drawLine(22,544,26,548);
            dc.drawLine(26,548,34,539);
            dc.setPenWidth(1);
        }else{centerText(dc,28,544,marks,"l",GOLD);}
        var heading=widthOf(dc,strong,title)<=220?strong:lab;
        centerText(dc,51+widthOf(dc,heading,title)/2,544,heading,title,current?LIME:GOLD);
        var n=studio.climbRanges.size()/2;
        var autoText=studio.layout<2?"AUTO OFF":n<1?"SIN TRAMOS":"AUTO "+n.format("%d");
        if(!studioInvalid){centerText(dc,343,544,lab,autoText,n>0 && studio.layout>=2?LIME:WHITE);}
        var ready=status.equals("PLAN LISTO") && !studioInvalid;
        var hint=studioInvalid?"REVISA CONFIG. PANTALLA":ready?"LISTO PARA SALIR - START":
            status.equals("SIN REFERENCIA")?"REVISA TRAYECTO Y GPS":status;
        var font=widthOf(dc,strong,hint)<=360?strong:lab;
        centerText(dc,28,579,marks,ready?"m":studioInvalid?"n":"l",ready?LIME:GOLD);
        centerText(dc,51+widthOf(dc,font,hint)/2,579,font,hint,ready?LIME:WHITE);
    }
    private function option(dc as Graphics.Dc,cx as Number,id as Number,cy as Number) as Void {
        if(id<=0){return;}
        var s=fieldValue(id);
        if(id==3 && speedNow!=null){s=decimal(speedNow*3.6);}
        var text=fieldLabel(id)+" "+s;
        if(widthOf(dc,lab,text)>199){text=(id==8?(npIncomplete?"PARC. kJ ":"kJ "):id==7?"REST. ":"T. ")+s;}
        centerText(dc,cx,cy,lab,text,ink);
    }
    // A y B usan la línea de escala, sin restar altura al gráfico ni a las tomas.
    private function profilePanel(dc as Graphics.Dc,r as RacePlan,d as Float,yt as Number,
                                  bottom as Number,hill as Number) as Void {
        var climb=hill>=0;
        if(climb){
            profileLeft=studio.climbRanges[hill].toFloat();
            profileRight=studio.climbRanges[hill+1].toFloat();
        }else{setProfileWindow(r,d,false);}
        rect(dc,0,yt,420,bottom-yt,terrain);
        graph(dc,r,d,false,climb,yt,bottom-29);
        var a=studio.fields[0], b=studio.fields[1];
        if(!climb && bottom>=488 && finishTime==null && !studioInvalid && (a>0 || b>0)){
            if(a>0 && b>0){rect(dc,209,bottom-27,2,24,rule);}
            option(dc,b>0?105:210,a,bottom-15);
            option(dc,a>0?315:210,b,bottom-15);
        }else{scaleLine(dc,r,d,bottom-15,climb);}
    }
    private function terrainPanel(dc as Graphics.Dc,r as RacePlan,done as Boolean,bottom as Number) as Void {
        var d=done?r.distance.toFloat():progress;
        var gain=studioInvalid?null:studio.ascentRemaining(done?0.0:d,r.distance);
        rect(dc,0,266,420,2,rule);
        rect(dc,0,268,420,58,terrain);
        var x=gain==null?105:82;
        centerText(dc,x,282,lab,done?"DISTANCIA":"RESTANTE",muted);
        distanceLabel(dc,x,309,done?r.distance:r.distance-d,29,gain==null?193:153,ink);
        if(gain!=null){
            var tops=studio.climbsRemaining(done?0.0:d);
            rect(dc,164,275,2,45,rule);rect(dc,303,275,2,45,rule);
            centerText(dc,235,282,lab,done?"D+ PLAN":"DESNIVEL +",muted);
            digits(dc,235,309,gain.format("%d"),"m",29,132,ink);
            centerText(dc,360,282,lab,"SUBIDAS",muted);
            digits(dc,360,309,tops==null?"--":tops.format("%d"),"",29,104,ink);
        }else{
            rect(dc,209,275,2,45,rule);
            centerText(dc,315,282,lab,done?"TIEMPO":"RECORRIDO",muted);
            if(done && finishTime!=null){digits(dc,315,309,clock(finishTime),"",29,193,ink);}
            else{distanceLabel(dc,315,309,d,29,193,ink);}
        }
        profilePanel(dc,r,d,326,bottom,-1);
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
    // En salida se mantiene la vista de todas las clases de aviso, con km absolutos.
    private function startCue(dc as Graphics.Dc,kind as Number,x as Number,w as Number) as Void {
        var product=kind==15?foodPortion(0.0):-1;
        var tone=product>=0 && foodPin(product)==26?26:kind;
        var color=cueInk(tone);
        rect(dc,x-w/2,424,w,100,cuePaper(tone));
        rect(dc,x-w/2,424,w,4,cueAccent(tone));
        if(product>=0){foodCaption(dc,x,446,product,color,w);}
        else{
            var title=cueTitle(kind);
            if(widthOf(dc,lab,title)>w-8){
                title=kind==26?"BEB. 1/4":kind==17?"BEB. 1/2":kind==15?"COMIDA":title;
            }
            if(widthOf(dc,lab,title)+34>w){centerText(dc,x,446,lab,title,color);}
            else{startLabel(dc,x,446,title,cueGlyph(kind),color,color,w-6);}
        }
        if(kind==15 && studio.liveFood()){
            countdownText(dc,x,485,cueDistance(kind),w-10,45,ink);
        }else{
            var at=studio.nextCue(kind,0.0);
            if(at!=null){distanceLabel(dc,x,485,at,45,w-12,ink);}
        }
    }
    private function startCues(dc as Graphics.Dc,kinds as Array<Number>) as Void {
        var w=420/kinds.size();
        for(var i=0;i<kinds.size();i++){
            startCue(dc,kinds[i],i*w+w/2,w);
            if(i>0){rect(dc,i*w-1,428,2,96,dark?0x40536A:0xA7B7C7);}
        }
    }
    private function countdownText(dc as Graphics.Dc,x as Number,y as Number,value as String,w as Number,
                                   size as Number,color as Number) as Void {
        var space=value.find(" ");
        if(space==null || value.equals("AL SALIR")){caption(dc,x,y,value,color,w);return;}
        var amount=value.substring(0,space) as String;
        var dot=amount.find(".");
        if(dot!=null){
            amount=(amount.substring(0,dot) as String)+","+(amount.substring(dot+1,amount.length()) as String);
        }
        digits(dc,x,y,amount,value.substring(space+1,value.length()) as String,size,w,color);
    }
    // El FIT puede encargarse de los avisos sonoros. La previsión visual
    // se sigue leyendo del plan sin disparar ni confirmar ninguna toma.
    private function nextDrink() as Number {
        var sim=replay;
        if(sim!=null){
            if(sim.cueNow(26)){return 26;}
            if(sim.cueNow(17)){return 17;}
            if(sim.cueNow(13)){return 13;}
        }
        var refill=0;
        for(var i=0;i<studio.cues.size();i++){
            var c=studio.cues[i];
            var kind=c[0];
            if(kind==15 || c[1] < progress-(kind==26 || kind==17?50:0)){continue;}
            if(kind==27){refill=27;continue;}
            return kind;
        }
        return refill;
    }
    private function cueCell(dc as Graphics.Dc,r as RacePlan,x as Number,kind as Number) as Void {
        var live=kind==15 && studio.liveFood();
        var immediate=live && intake.showMs>0 && !usesFitAlerts();
        var product=kind==15?foodPortion(progress):-1;
        var tone=product>=0 && foodPin(product)==26?26:kind;
        var color=immediate?NIGHT:cueInk(tone);
        rect(dc,x-105,488,210,70,immediate?GOLD:cuePaper(tone));
        if(product>=0){foodCaption(dc,x,505,product,color,202);}
        else{
            var title=kind==0?"BEBIDA":cueTitle(kind);
            if(widthOf(dc,lab,title)>162){centerText(dc,x,505,lab,title,color);}
            else{startLabel(dc,x,505,title,cueGlyph(kind),color,color,200);}
        }
        var value=kind==0?"--":cueDistance(kind);
        if(live){
            var estimate=profileFood(r,progress);
            if(estimate!=null && estimate>progress && value.find(" ")!=null && !value.equals("AL SALIR")){
                // Distancia aproximada y cuenta real por energía o reloj.
                var w=widthOf(dc,lab,value);
                if(w<=93){
                    distanceLabel(dc,x-(w+9)/2,537,estimate-progress,29,186-w,ink);
                    centerText(dc,x+99-w/2,537,lab,value,color);
                    return;
                }
            }
        }
        countdownText(dc,x,537,value,196,35,immediate?NIGHT:ink);
    }
    private function nutrition(dc as Graphics.Dc,r as RacePlan) as Void {
        cueCell(dc,r,105,15);
        cueCell(dc,r,315,nextDrink());
        rect(dc,209,488,2,70,rule);
        rect(dc,0,486,420,2,rule);
    }
    private function turnPanel(dc as Graphics.Dc,kind as Number) as Void {
        var gap=nextDistance;
        if(kind==0 || gap==null){return;}
        rect(dc,0,558,420,42,SKY);
        turnArrow(dc,kind,45,579,14,BLACK);
        caption(dc,187,579,turnLabel(kind),BLACK,185);
        distanceLabel(dc,344,579,gap,29,134,BLACK);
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
        if(stopIndex>=0){infoBar(dc,"PARADA PLANIFICADA","k",SKY);return;}
        var ref=reference;
        if(ref==null){return;}
        if(turn!=0){turnPanel(dc,turn);return;}
        if(estimated){infoBar(dc,estimateLabel()+" - PLAN ESTIMADO","n",GOLD);return;}
        var point=r.reference(ref[2],-1,0);
        centerText(dc,18,579,marks,"g",LIME);
        centerText(dc,79,579,lab,ref[2]>=r.distance?"META":"CONTROL",WHITE);
        distanceLabel(dc,171,579,ref[2]-progress,21,89,LIME);
        rect(dc,221,567,2,24,0x637084);
        centerText(dc,260,579,lab,"PLAN",0xD6DEEB);
        digits(dc,353,579,clock(point[0].toNumber()),"",21,123,WHITE);
    }
    function emptyPanel(dc as Graphics.Dc) as Void {
        var sync=edge;
        if(sync!=null && replay==null){
            rect(dc,0,43,420,114,GOLD);
            centerText(dc,210,98,strong,started?"SIN PLAN":sync.label,BLACK);
            centerText(dc,210,205,lab,"1   EN TACTIKVELO",blue);
            centerText(dc,210,244,strong,"ENVIAR A GARMIN",ink);
            centerText(dc,210,313,lab,"2   EN EL MOVIL",blue);
            centerText(dc,210,352,strong,"ABRE GARMIN CONNECT",ink);
            centerText(dc,210,421,lab,"3   ANTES DE START",blue);
            centerText(dc,210,460,strong,"ABRE RACE DISPLAY",ink);
            infoBar(dc,started?"AJUSTES TRAS REINICIO":"REVISA EL VINCULO EN IQ","l",GOLD);
            return;
        }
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
    // Los dos atlas deportivos solo contienen A-Z. Los nombres con tildes
    // usan la fuente nativa. En nombres muy largos se conserva la letra base.
    private var lastName as String = "";
    private var plainName as String = "";
    private function nameForAtlas(name as String) as String {
        if(name.equals(lastName)){return plainName;}
        var extra="ÁÉÍÓÚÀÈÒÏÜÑÇ'·",base="AEIOUAEOIUNC-.";
        var text="";
        for(var i=0;i<name.length();i++){
            var c=name.substring(i,i+1) as String;
            var k=extra.find(c);
            text+=k==null?c:base.substring(k,k+1) as String;
        }
        lastName=name;plainName=text;
        return text;
    }
    private function titleLine(dc as Graphics.Dc,x as Number,y as Number,name as String,w as Number) as Void {
        if(widthOf(dc,lab,name)>w){
            var n=name.length();
            while(n>0 && widthOf(dc,lab,(name.substring(0,n) as String)+"..")>w){n--;}
            name=(name.substring(0,n) as String)+"..";
        }
        centerText(dc,x,y,lab,name,ink);
    }
    private function climbTitle(dc as Graphics.Dc,hill as Number) as Void {
        var index=(hill/2+1).format("%d");
        var total=(studio.climbRanges.size()/2).format("%d");
        var name=studio.climbName(hill);
        rect(dc,0,103,420,55,terrain);
        if(name.length()==0 || name.equals("SUBIDA "+index)){
            named(dc,210,130,"j","SUBIDA "+index+" / "+total,green);
            return;
        }
        var badge=index+"/"+total;
        var width=widthOf(dc,lab,badge)+20;
        var x=(420+width)/2;
        var space=400-width;
        rect(dc,6,112,width-4,37,LIME);
        centerText(dc,4+width/2,130,lab,badge,NIGHT);
        var simple=nameForAtlas(name);
        if(!simple.equals(name)){
            var font=Graphics.FONT_XTINY;
            var height=dc.getFontHeight(font);
            if(height<=52 && widthOf(dc,font,name)<=space){
                dc.setColor(ink,Graphics.COLOR_TRANSPARENT);
                dc.drawText(x,130-height/2,font,name,Graphics.TEXT_JUSTIFY_CENTER);
                return;
            }
            name=simple;
        }
        if(widthOf(dc,lab,name)<=space){caption(dc,x,130,name,ink,space);return;}
        var cut=name.length()/2;
        for(var i=1;i<=5;i++){
            var mid=name.length()/2;
            if(mid-i>0 && (name.substring(mid-i,mid-i+1) as String).equals(" ")){cut=mid-i;break;}
            if(mid+i<name.length() && (name.substring(mid+i,mid+i+1) as String).equals(" ")){cut=mid+i;break;}
        }
        var first=name.substring(0,cut) as String;
        var last=name.substring(cut,name.length()) as String;
        if(widthOf(dc,lab,first)>space || widthOf(dc,lab,last)>space){
            first=name.substring(0,name.length()/2) as String;
            last=name.substring(name.length()/2,name.length()) as String;
        }
        titleLine(dc,x,118,first,space);
        titleLine(dc,x,142,last,space);
    }
    private function climbView(dc as Graphics.Dc,r as RacePlan,hill as Number,bottom as Number) as Void {
        banner(dc,false);
        climbTitle(dc,hill);
        var cells=studio.climb66;
        metric(dc,70,178,cells[0],35);
        metric(dc,210,178,cells[1],35);
        metric(dc,350,178,cells[2],35);
        rect(dc,139,158,2,81,rule);rect(dc,279,158,2,81,rule);
        rect(dc,0,239,420,2,rule);
        rect(dc,0,241,420,73,terrain);
        metric(dc,105,257,cells[3],35);
        metric(dc,315,257,cells[4],35);
        rect(dc,209,246,2,62,rule);
        profilePanel(dc,r,progress,314,bottom,hill);
    }
    private function xcmMetrics(dc as Graphics.Dc,y as Number) as Void {
        var cells=studio.xcm66;
        metric(dc,105,y+19,cells[0],64);
        metric(dc,315,y+19,cells[1],64);
        rect(dc,209,y,2,115,rule);
    }
    // Solo se dibuja una maniobra si RaceView la ha identificado en el FIT
    // del plan activo. El mapa y el recálculo de ruta siguen siendo de Garmin.
    private function xcmView(dc as Graphics.Dc,r as RacePlan,turn as Number,bottom as Number) as Void {
        var gap=nextDistance;
        if(turn!=0 && gap!=null){
            rect(dc,0,43,420,106,LIME);
            turnArrow(dc,turn,65,96,31,NIGHT);
            caption(dc,255,66,turnLabel(turn),NIGHT,286);
            distanceLabel(dc,255,113,gap,45,286,NIGHT);
        }else{
            var station=segments.nextFeed(self);
            var stop=segments.nextStop(self);
            var feed=station!=null && (stop==null || station<=stop);
            var at=feed?station:stop;
            rect(dc,0,43,420,106,terrain);
            var label=at==null?"XCM / A META":feed?"AVITUALLAMIENTO":"PARADA";
            startLabel(dc,210,66,label,"g",green,ink,386);
            if(at!=null && at-progress<=35){caption(dc,210,111,estimated?"ESTIMADO":"AQUI",green,390);}
            else{distanceLabel(dc,210,113,(at==null?r.distance:at)-progress,45,390,ink);}
        }
        xcmMetrics(dc,149);
        profilePanel(dc,r,progress,264,bottom,-1);
    }
    private function offBanner(dc as Graphics.Dc) as Void {
        rect(dc,0,0,420,103,0xC61329);
        centerText(dc,26,26,marks,"n",WHITE);
        caption(dc,155,26,"FUERA DE RUTA",WHITE,211);
        digits(dc,339,26,splitTime(segments.offSecs()),"",29,149,WHITE);
        rect(dc,14,51,392,2,0xFD7884);
        var gap=segments.offMeters;
        if(gap<0){centerText(dc,113,78,lab,"SIN DISTANCIA",WHITE);}
        else{centerText(dc,113,78,lab,shortDistance(gap)+" AL TRACK",WHITE);}
        caption(dc,320,78,segments.nearer?"TE ACERCAS":"REVISA MAPA",WHITE,186);
    }
    private function recovered(dc as Graphics.Dc,y as Number) as Void {
        rect(dc,0,y,420,70,LIME);
        centerText(dc,121,y+18,lab,"RUTA RECUPERADA",NIGHT);
        digits(dc,328,y+18,splitTime(segments.offSecs()),"",21,159,NIGHT);
        rect(dc,14,y+35,392,1,0x87B41C);
        var gap=segments.offExtra;
        centerText(dc,111,y+52,lab,gap<0?"EXTRA --":"+"+shortDistance(gap)+" EXTRA",NIGHT);
        centerText(dc,318,y+52,lab,"MAX. "+shortDistance(segments.offMax),NIGHT);
    }
    private function offView(dc as Graphics.Dc,r as RacePlan) as Void {
        offBanner(dc);
        var d=lastProgress==null?progress:lastProgress;
        if(studio.layout%2==1){
            xcmMetrics(dc,103);
            profilePanel(dc,r,d,218,488,-1);
        }else{
            liveBlock(dc);
            profilePanel(dc,r,d,266,488,-1);
        }
        rect(dc,209,496,2,55,rule);
        centerText(dc,105,505,lab,lastProgress==null?"ESTIMADO":"ULTIMO PUNTO",muted);
        distanceLabel(dc,105,537,d,29,195,ink);
        // El cuentakilómetros mide lo rodado desde el último enlace.
        // Solo tras recuperar la ruta se puede descontar el avance válido.
        var odo=measuredMeters,anchor=anchorMeters;
        if(odo!=null && anchor!=null && odo>=anchor){
            centerText(dc,315,505,lab,"RODADO FUERA",muted);
            distanceLabel(dc,315,537,odo-anchor,29,195,ink);
        }else{
            centerText(dc,315,505,lab,"DESVIO MAX.",muted);
            distanceLabel(dc,315,537,segments.offMax,29,195,ink);
        }
        rect(dc,0,558,420,42,NIGHT);
        infoBar(dc,"VUELVE AL TRAYECTO","n",GOLD);
    }
    // Campo de media página junto al mapa nativo. Nunca dibuja un mapa
    // ficticio ni ocupa el área reservada a las indicaciones del Edge.
    private function drawXcmMap(dc as Graphics.Dc,r as RacePlan) as Void {
        prepareFonts();
        paintTheme();
        var h=dc.getHeight();
        rect(dc,0,0,420,h,bg);
        var top=115;
        if(segments.off){offBanner(dc);top=103;}
        else if(segments.back(self)){recovered(dc,0);top=70;}
        else{xcmMetrics(dc,0);}
        var d=segments.off && lastProgress!=null?lastProgress:progress;
        profilePanel(dc,r,d,top,h,-1);
    }
    function onUpdate(dc as Graphics.Dc) as Void {
        var w=dc.getWidth(),h=dc.getHeight();
        if(w!=420 || h!=600){
            book.compact();
            var r=plan;
            if(w==420 && h>=260 && h<=330 && started && r!=null && !studioInvalid &&
               studio.layout%2==1 && !paused && !changed && finishTime==null){
                advanceReplay(System.getTimer());
                drawXcmMap(dc,r);
                return;
            }
            RaceView.onUpdate(dc);
            return;
        }
        syncBeforeStart(System.getTimer());
        advanceReplay(System.getTimer());
        if(segments.off || segments.back(self)){book.compact();}
        else if(book.draw(dc,self)){return;}
        draw850(dc);
    }
    private function draw850(dc as Graphics.Dc) as Void {
        prepareFonts();
        paintTheme();
        var r=plan;
        rect(dc,0,0,420,600,bg);
        if(started && r!=null && segments.off){offView(dc,r);return;}
        topBar(dc,r);
        if(r==null){emptyPanel(dc);return;}
        if(!started){startPanel(dc,r);return;}
        var done=finishTime!=null && finishDelta!=null;
        var turn=turnKind(),mode=strategyMode();
        var back=segments.back(self);
        var cues=!studioInvalid && (studio.liveFood() || studio.cues.size()>0);
        var bottom=done || back || cues?488:558;
        var hill=segments.hill;
        if(mode==2 && hill>=0 && hill+1<studio.climbRanges.size()){
            climbView(dc,r,hill,bottom);
        }else if(mode==1){
            xcmView(dc,r,turn,bottom);
            turn=0;
        }else{
            banner(dc,done);
            liveBlock(dc);
            terrainPanel(dc,r,done,bottom);
        }
        var arrival=finishTime;
        if(done && arrival!=null){
            named(dc,93,522,"k","TIEMPO FINAL",blue);
            digits(dc,296,522,clock(arrival),"",35,229,ink);
        }else if(back){recovered(dc,488);}
        else if(cues){nutrition(dc,r);}
        footer(dc,r,done,turn);
    }
}
