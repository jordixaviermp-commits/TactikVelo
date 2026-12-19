import Toybox.Lang;

// TV1: mismas unidades, checksum y validaciones que race-plan.js.
class RacePlan {
    var rows;
    var id;
    var mode;
    var lat;
    var lon;
    var distance;
    var total;

    function initialize() { rows = []; }

    function load(code) {
        if (!(code instanceof Lang.String)) { return false; }
        var len = code.length();
        if (len < 44 || len > 967 || (len - 18) % 13 != 0 || !code.substring(0,3).equals("TV1")) { return false; }
        var alphabet = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
        var sum = 0;
        var chars = code.toUtf8Array();
        for (var i = 0; i < len; i++) {
            if (alphabet.find(code.substring(i,i+1)) == null) { return false; }
            if (i < len - 3) { sum = (sum * 31 + chars[i]) % 46656; }
        }
        id = code.substring(len-3,len);
        if (id.toNumberWithBase(36) != sum) { return false; }
        mode = code.substring(3,4);
        if ((!mode.equals("C") && !mode.equals("S")) || !code.substring(14,15).equals("0")) { return false; }
        lat = value(code,4,5)/10000.0-90;
        lon = value(code,9,5)/10000.0-180;
        if (lat < -90 || lat > 90 || lon < -180 || lon > 180) { return false; }
        var decoded = [];
        for (var k = 15; k < len-3; k += 13) {
            var d = value(code,k,4); var t = value(code,k+4,4);
            var stop = value(code,k+8,3); var watts = value(code,k+11,2)-1;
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
        rows = decoded; distance = end[0]; total = end[1]; return true;
    }

    function value(s,i,n) { return s.substring(i,i+n).toNumberWithBase(36); }

    function index(d) {
        var i=0;
        while(i+1<rows.size() && rows[i+1][0]<=d) { i++; }
        return i;
    }

    function reference(d, stopIndex, consumed) {
        if (stopIndex>=0) {
            var p=rows[stopIndex];
            if(consumed<0){consumed=0;} if(consumed>p[2]){consumed=p[2];}
            return [p[1]+consumed,-1,p[0]];
        }
        var i=index(d); var a=rows[i];
        if(i+1>=rows.size()){return [a[1],-1,a[0]];}
        var b=rows[i+1];
        var time=a[1];
        if(d>a[0]){time=a[1]+a[2]+(b[1]-a[1]-a[2])*(d-a[0]).toFloat()/(b[0]-a[0]);}
        return [time,a[3],b[0]];
    }
}
