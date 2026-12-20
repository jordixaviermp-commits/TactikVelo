import Toybox.Lang;

// TD1 independently checks the visual preferences and route-specific point locations.
class DisplaySettings {
    var fields as Array<Number> = [1,2];
    var dark as Boolean = true;
    var profile as Array<Number> = [];
    var cues as Array<Array<Number>> = [];
    function load(code as String, route as RacePlan) as Boolean {
        var n=code.length();
        if(n<13 || n>837 || code.find("TD1")!=0 || !(code.substring(3,6) as String).equals(route.id)){return false;}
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
        if(value(chars,n-3,3)!=sum || chars[6]>6 || chars[7]>6 ||
            (chars[6]!=0 && chars[6]==chars[7]) || (chars[8]!=13 && chars[8]!=21) || chars[9]>1){return false;}
        var start=chars[9]==1?34:10;
        if(n-3<start || (n-3-start)%5!=0 || (n-3-start)/5>160){return false;}
        var p=[] as Array<Number>;
        for(var j=10;j<start;j++){p.add(chars[j]);}
        var decoded=[] as Array<Array<Number>>;
        var last=-1;var lastF=-1;var lastW=-1;
        for(var k=start;k<n-3;k+=5){
            var typ=chars[k];var d=value(chars,k+1,4);
            if((typ!=15 && typ!=32)||d<last||d>=route.distance||
                (typ==15 && d==lastF)||(typ==32 && d==lastW)){return false;}
            if(typ==15){lastF=d;}else{lastW=d;}
            decoded.add([typ,d]);last=d;
        }
        fields=[chars[6],chars[7]];dark=chars[8]==13;profile=p;cues=decoded;
        return true;
    }
    private function value(chars as Array<Number>,i as Number,n as Number) as Number {
        var out=0;for(var j=i;j<i+n;j++){out=out*36+chars[j];}return out;
    }
    function nextCue(typ as Number, d as Float) as Number? {
        for(var i=0;i<cues.size();i++){var c=cues[i];if(c[0]==typ && c[1]>=d){return c[1];}}
        return null;
    }
}
