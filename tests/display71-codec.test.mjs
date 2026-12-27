import {test} from 'node:test';
import assert from 'node:assert/strict';
import {raceChecksum,decodeRacePlan} from '../race-plan.js';
import {decodeDisplay,encodeDisplay,normalizeDisplay,DEFAULT66,splitSlots,SPLIT71_FIELDS} from '../display-studio.js';
import {edgeTransfer} from '../edge63.js';
import {edgeFingerprint} from '../edge-sync.js';

const tv='TV1C0S2SW12KW00000000000000007PS01UO01O000FFK02TO00000X77';
const plan=decodeRacePlan(tv);
const prefs={v66:true,layout:'kj',autoClimb:true,fields:[1,2],mapFields:[1,3,7],
  race66:[4,0,9,13],climb66:[0,16,17,18,19],xcm66:[9,0]};
const hills=[{start:0,end:500,name:'Subida 1'},{start:3000,end:7500,name:'Collet 20 - Àngel'}];
const terrain={summits:[500,7500],gain:800,samples:[{d:10000,gain:700}]};
const data={fitAlerts:true,relief:0,profile:[],cues:[{type:'F',d:3000}],stops:[],portions:[]};
const profile=Array.from({length:24},(_,i)=>i);
const rich={fitAlerts:false,relief:720,profile,cues:[...data.cues,{type:'Q',d:8500}],
  stops:[{type:'U',d:6000}],portions:[{kind:'gel',grams:30}]};
const simple=pair=>edgeTransfer(plan,{...prefs,split71:pair},data,null,null,hills);
const detailed=pair=>edgeTransfer(plan,{...prefs,layout:'original',split71:pair},rich,terrain,null,hills);

test('Mapa + XCM conserva Y1 mientras se usen los ajustes del dispositivo',async()=>{
  assert.deepEqual(SPLIT71_FIELDS,[0,9,1,5,6,7,8,15]);
  assert.equal('split71' in DEFAULT66,false);
  assert.equal('split71' in normalizeDisplay(prefs),false);
  const pair=splitSlots(prefs);
  assert.deepEqual(pair,[0,9]);
  pair.reverse();
  assert.deepEqual(splitSlots(prefs),[0,9]);
  const old=simple();
  assert.equal(old.code,'TD1X7712D0J1000M137Y1409D0GHIJ900101KCOLLET02Z00ZF0Z7NGELV302000000DW02BC05SCF02BCHSF');
  assert.equal(old.decoded.requiredVersion,66);
  assert.equal('split71' in old.decoded,false);
  assert.equal(simple(null).code,old.code);
  const next=simple([0,9]);
  assert.equal(next.code,'TD1X7712D0J1000M137Y209409D0GHIJ900101KCOLLET02Z00ZF0Z7NGELV302000000DW02BC05SCF02BC1QD');
  assert.notEqual(await edgeFingerprint(tv,old.code),await edgeFingerprint(tv,next.code));
  assert.deepEqual(decodeDisplay(encodeDisplay(plan,{split71:[9,0]},[],[]),plan).split71,[9,0]);
});

test('Las 56 parejas de Y2 funcionan con TD1 y TD2 sin alterar el resto de la estrategia',()=>{
  for(const send of [simple,detailed]){
    const old=send();
    const codes=new Set();
    for(const a of SPLIT71_FIELDS)for(const b of SPLIT71_FIELDS){
      if(a===b)continue;
      const input={...prefs,split71:[a,b]};
      const normalized=normalizeDisplay(input);
      input.split71.reverse();
      const picked=splitSlots(normalized);
      picked.reverse();
      assert.deepEqual(normalized.split71,[a,b]);
      const {code,decoded}=send(normalized.split71);
      codes.add(code);
      const token='Y2'+a.toString(36).toUpperCase()+b.toString(36).toUpperCase();
      assert.equal(code.slice(0,-3),old.code.slice(0,-3).replace('Y1',token));
      assert.deepEqual(decoded,{...old.decoded,requiredVersion:71,split71:[a,b]});
      assert.equal(decoded.view.climbs[1].name,'COLLET 20 - ÀNGEL');
      assert.equal(code,send(decoded.split71).code);
    }
    assert.equal(codes.size,56);
  }
});

test('El decodificador exige una pareja distinta y válida incluso con suma correcta',()=>{
  for(const split71 of [[0,0],[4,0],[3,9],[5,16],['0',9],new Array(2),[0],[],[0,1,2],'09']){
    assert.equal('split71' in normalizeDisplay({...prefs,split71}),false);
    assert.deepEqual(splitSlots({split71}),[0,9]);
    assert.throws(()=>simple(split71),/Mapa/);
  }
  const body=simple([15,6]).code.slice(0,-3);
  for(const token of ['Y266','Y246','Y2G6','Y3F6','Y2','Y2F']){
    const broken=body.replace('Y2F6',token);
    assert.throws(()=>decodeDisplay(broken+raceChecksum(broken),plan));
  }
  const minimal=encodeDisplay(plan,{split71:[15,6]},[],[]).slice(0,-3);
  for(let n=1;n<17;n++){
    const cut=minimal.slice(0,-n);
    assert.throws(()=>decodeDisplay(cut+raceChecksum(cut),plan));
  }
});

test('El límite de 837 caracteres conserva la pareja y los avisos o rechaza el envío',()=>{
  const cues=Array.from({length:160},(_,i)=>({type:i?'Q':'F',d:100*i}));
  const code=encodeDisplay(plan,{...prefs,layout:'original',autoClimb:false,mapFields:null,split71:[7,9]},
    [],cues,null,[],[],rich.portions);
  assert.equal(code.length,837);
  const decoded=decodeDisplay(code,plan);
  assert.deepEqual(decoded.cues,cues);
  assert.deepEqual(decoded.portions,rich.portions);
  assert.deepEqual(decoded.split71,[7,9]);
  const full={...prefs,layout:'original',autoClimb:false,edge63:{relief:0,fitAlerts:true}};
  assert.equal(encodeDisplay(plan,full,[],cues).length,837);
  assert.throws(()=>encodeDisplay(plan,{...full,split71:[7,9]},[],cues),/837/);
});
