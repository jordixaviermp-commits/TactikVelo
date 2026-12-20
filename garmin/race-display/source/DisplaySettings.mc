import Toybox.Lang;
import Toybox.Math;

// TD1 y TD2 usan W para agua. TD3 separa bebida (D) y recarga (R).
class DisplaySettings {
    var fields as Array<Number> = [0,0];
    var dark as Boolean = true;
    var splitWater as Boolean = false;
    var profile as Array<Number> = [];
    var cues as Array<Array<Number>> = [];
    var ascent as Array<Number> = [];
    var knots as Array<Number> = [];
    var summits as Array<Number> = [];
    function load(code as String, route as RacePlan) as Boolean {
        var n=code.length();
        var td2=code.find("TD2")==0;
        var td3=code.find("TD3")==0;
        if(n<13 || n>837 || (!td2 && !td3 && code.find("TD1")!=0) ||
            !(code.substring(3,6) as String).equals(route.id)){return false;}
        var chars=code.toUtf8Array();
        if(chars.size()!=n){return false;}
        var sum=0;
        for(var i=0;i<n;i++){
            var c=chars[i];
            if(c>=48 && c<=57){chars[i]=c-48;}
            else if(c>=65 && c<=90){chars[i]=c-55;}
            else{return false;}
            if(i<n-3){sum=(sum*31+c)%46656;}
        }
        if(value(chars,n-3,3)!=sum || chars[6]>7 || chars[7]>7 ||
            (chars[6]!=0 && chars[6]==chars[7]) || (chars[8]!=13 && chars[8]!=21) || chars[9]>1){return false;}
        var start=chars[9]==1?34:10;
        var end=n-3;
        if(end<start){return false;}
        var cueEnd=start;
        // TD2 exige terreno A o B. TD3 permite omitirlo y solo admite B.
        while(cueEnd<end){
            var tag=chars[cueEnd];
            if((td2 && tag==10) || ((td2 || td3) && tag==11)){break;}
            cueEnd+=5;
        }
        if(cueEnd>end || (cueEnd-start)/5>160 || (td2 && cueEnd==end)){return false;}
        var asc=[] as Array<Number>;
        var positions=[] as Array<Number>;
        var tops=[] as Array<Number>;
        if(cueEnd<end){
            // A: 24 puntos equidistantes. B: pares distancia/ascenso adaptativos.
            var adaptive=chars[cueEnd]==11;
            if(cueEnd+3>end){return false;}
            var size=adaptive?value(chars,cueEnd+1,2):24;
            var offset=cueEnd+(adaptive?3:1);
            var countAt=offset+size*(adaptive?8:4)+1;
            if(size<2 || size>56 || countAt+2>end || chars[countAt-1]!=12){return false;}
            var lastAscent=-1;
            var previous=-1;
            for(var j=0;j<size;j++){
                if(adaptive){
                    var point=value(chars,offset,4);
                    if(point<=previous || (j==0 && point!=0) || (j==size-1 && point!=route.distance)){return false;}
                    positions.add(point);
                    previous=point;
                    offset+=4;
                }
                var meters=value(chars,offset,4);
                if(meters<lastAscent || (j==0 && meters!=0)){return false;}
                asc.add(meters);
                lastAscent=meters;
                offset+=4;
            }
            var count=value(chars,countAt,2);
            if(count>160 || countAt+2+count*4!=end){return false;}
            var lastTop=0;
            for(var i=countAt+2;i<end;i+=4){
                var summit=value(chars,i,4);
                if(summit<=lastTop || summit>route.distance){return false;}
                tops.add(summit);lastTop=summit;
            }
        }
        var p=[] as Array<Number>;
        for(var j=10;j<start;j++){p.add(chars[j]);}
        var decoded=[] as Array<Array<Number>>;
        var last=-1;var lastF=-1;var lastW=-1;var lastD=-1;var lastR=-1;
        for(var k=start;k<cueEnd;k+=5){
            var typ=chars[k];var d=value(chars,k+1,4);
            if(d<last || d>=route.distance){return false;}
            if(typ==15 && d!=lastF){lastF=d;}
            else if(!td3 && typ==32 && d!=lastW){lastW=d;}
            else if(td3 && typ==13 && d!=lastD){lastD=d;}
            else if(td3 && typ==27 && d!=lastR){lastR=d;}
            else{return false;}
            decoded.add([typ,d]);last=d;
        }
        splitWater=td3;
        fields=[chars[6],chars[7]];dark=chars[8]==13;profile=p;cues=decoded;ascent=asc;knots=positions;summits=tops;
        return true;
    }
    function ascentRemaining(d as Float, distance as Number) as Number? {
        var last=ascent.size()-1;
        if(last<1 || distance<=0){return null;}
        if(d<=0){return ascent[last];}
        if(d>=distance){return 0;}
        var index=0;
        var fraction=0.0;
        if(knots.size()>0){
            while(index+1<last && knots[index+1]<=d){index++;}
            fraction=(d-knots[index])/(knots[index+1]-knots[index]);
        }else{
            var position=23.0*d/distance;
            index=Math.floor(position).toNumber();
            if(index>=last){return 0;}
            fraction=position-index;
        }
        var completed=ascent[index]+fraction*(ascent[index+1]-ascent[index]);
        return Math.floor(ascent[last]-completed+0.5).toNumber();
    }
    function climbsRemaining(d as Float) as Number? {
        if(ascent.size()<2){return null;}
        var count=0;
        for(var i=0;i<summits.size();i++){if(summits[i]>d){count++;}}
        return count;
    }
    private function value(chars as Array<Number>,i as Number,n as Number) as Number {
        var out=0;for(var j=i;j<i+n;j++){out=out*36+chars[j];}return out;
    }
    function nextCue(typ as Number, d as Float) as Number? {
        for(var i=0;i<cues.size();i++){var c=cues[i];if(c[0]==typ && c[1]>=d){return c[1];}}
        return null;
    }
}
