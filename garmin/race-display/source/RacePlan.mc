import Toybox.Lang;

// TV1: mismas unidades, checksum y validaciones que race-plan.js.
class RacePlan {
    var rows as Array<Array<Number>> = [];
    var id as String = "";
    var mode as String = "";
    var lat as Float = 0.0;
    var lon as Float = 0.0;
    var distance as Number = 0;
    var total as Number = 0;

    // La suma usa los bytes ASCII originales. Después se reutiliza el mismo
    // espacio para los dígitos en base 36, sin reservar una cadena por carácter.
    function load(code as String) as Boolean {
        var len = code.length();
        if (len < 44 || len > 967 || (len - 18) % 13 != 0 || code.find("TV1") != 0) { return false; }
        var sum = 0;
        var chars = code.toUtf8Array();
        if (chars.size() != len) { return false; }
        for (var i = 0; i < len; i++) {
            var c = chars[i];
            if (c >= 48 && c <= 57) { chars[i] = c - 48; }
            else if (c >= 65 && c <= 90) { chars[i] = c - 55; }
            else { return false; }
            if (i < len - 3) { sum = (sum * 31 + c) % 46656; }
        }
        if (value(chars,len-3,3) != sum || chars[14] != 0) { return false; }
        var variant = code.substring(3,4) as String;
        if (!variant.equals("C") && !variant.equals("S")) { return false; }
        var y = value(chars,4,5);
        var x = value(chars,9,5);
        if (y > 1800000 || x > 3600000) { return false; }
        var decoded = [] as Array<Array<Number>>;
        for (var k = 15; k < len-3; k += 13) {
            var d = value(chars,k,4); var t = value(chars,k+4,4);
            var stop = value(chars,k+8,3); var watts = value(chars,k+11,2)-1;
            if (watts > 1000) { return false; }
            if (decoded.size() == 0) {
                if (d != 0 || t != 0 || stop != 0) { return false; }
            } else {
                var p = decoded[decoded.size()-1];
                if (d <= p[0] || t < p[1]+p[2]) { return false; }
            }
            decoded.add([d,t,stop,watts]);
        }
        var end = decoded[decoded.size()-1];
        if (end[1] <= 0 || end[2] != 0 || end[3] != -1) { return false; }
        id = code.substring(len-3,len) as String;
        mode = variant;
        lat = (y-900000)/10000.0;
        lon = (x-1800000)/10000.0;
        rows = decoded; distance = end[0]; total = end[1]; return true;
    }

    private function value(chars as Array<Number>,i as Number,n as Number) as Number {
        var result = 0;
        for (var j=i; j<i+n; j++) { result = result*36 + chars[j]; }
        return result;
    }

    function index(d as Float or Number) as Number {
        var i=0;
        while(i+1<rows.size() && rows[i+1][0]<=d) { i++; }
        return i;
    }

    // Distancia tras un intervalo pedaleando. El reloj de las tomas excluye
    // las pausas, igual que los tramos entre salida y llegada de cada control.
    function afterMoving(d as Float,seconds as Float) as Float {
        if(seconds<=0){return d;}
        for(var i=index(d);i+1<rows.size();i++){
            var a=rows[i];var b=rows[i+1];
            var duration=b[1]-a[1]-a[2];
            var left=duration*(b[0]-d)/(b[0]-a[0]);
            if(left>=seconds && duration>0){
                return d+seconds*(b[0]-a[0])/duration;
            }
            seconds-=left;d=b[0].toFloat();
        }
        return distance.toFloat();
    }

    function reference(d as Float or Number, stopIndex as Number, consumed as Float or Number) as Array<Number or Float> {
        if (stopIndex>=0) {
            var p=rows[stopIndex];
            if(consumed<0){consumed=0;} if(consumed>p[2]){consumed=p[2];}
            return [p[1]+consumed,-1,p[0]];
        }
        var i=index(d); var a=rows[i];
        if(i+1>=rows.size()){return [a[1],-1,a[0]];}
        var b=rows[i+1];
        var time=a[1] as Float or Number;
        if(d>a[0]){time=a[1]+a[2]+(b[1]-a[1]-a[2])*(d-a[0]).toFloat()/(b[0]-a[0]);}
        return [time,a[3],b[0]];
    }
}
