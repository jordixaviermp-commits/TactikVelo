import Toybox.Lang;
import Toybox.Test;

(:test)
function displayRoundTrip66(logger as Test.Logger) as Boolean {
    var p=new RacePlan();
    Test.assert(p.load("TV1C0S2SW12KW00000000000000007PS01UO01O000FFK02TO00000X77"));
    var s=new DisplaySettings();
    Test.assert(s.load("TD1X7712D0J1000M137Y1409D0GHIJ900101KCOLLET02Z00ZF0Z7NGELV302000000DW02BC05SCF02BCHSF",p));
    Test.assert(s.fitAlerts && s.mapFields[2]==7 && s.layout==3 && s.fields[0]==1);
    Test.assert(s.race66[3]==13 && s.climb66[4]==19 && s.xcm66[0]==9);
    Test.assert(s.climbName(0).equals("") && s.climbName(2).equals("COLLET 20 - ÀNGEL"));
    Test.assert(s.activeClimb(3500.0)==2 && s.cues[0][1]==3000);
    // CRC correcto con un campo repetido. No sustituir el plan válido.
    Test.assert(!s.load("TD1X7712D0J1000M137Y1449D0GHIJ900101KCOLLET02Z00ZF0Z7NGELV302000000DW02BC05SCF02BCJD7",p));
    Test.assert(s.race66[1]==0 && s.climbName(2).equals("COLLET 20 - ÀNGEL"));
    Test.assert(s.load("TD1X7700D20P0123456789ABCDEFGHIJKLMNOQ04MOS07PSQ1W",p));
    Test.assert(s.race66.size()==0 && s.climbName(2).equals(""));
    return true;
}
