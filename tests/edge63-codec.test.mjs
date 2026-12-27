import test from 'node:test';
import assert from 'node:assert/strict';
import {raceChecksum} from '../race-plan.js';
import {
  displayProfile, edgeProfile, displayStops, displayCues, displayTerrain,
  encodeDisplay, encodeTerrainDisplay, decodeDisplay
} from '../display-studio.js';

const plan={id:'XC1',distance:100000};
const prefs={fields:[8,2],theme:'light',mapFields:[1,6,3],autoClimb:true};
const edge={...prefs,edge63:{relief:210,fitAlerts:false}};
const terrain={summits:[10000,30000],gain:1000,samples:[{d:10000,gain:700},{d:20000,gain:700}]};
const climbs=[{start:500,end:10000},{start:20000,end:30000}];
const work={mode:'off',count:0,budget:0,firstKj:130,everyKj:200,firstMin:20,everyMin:35,backupMin:40,
  samples:[{d:0,kj:0},{d:100000,kj:1080}]};
const profile=Array.from({length:24},(_,i)=>i);
const cues=[{type:'F',d:300},{type:'H',d:99000},{type:'W',d:300},{type:'Q',d:1200}];
const stops=[{type:'U',d:300},{type:'R',d:1000},{type:'S',d:3200},{type:'U',d:99500}];
const portions=[{kind:'gel',grams:30}];

test('La exportación clásica conserva cada carácter de los códigos de Planner v177',()=>{
  assert.equal(encodeDisplay(plan,{},[],[]),'TD1XC112D0GPE');
  assert.equal(encodeDisplay(plan,prefs,profile,cues,null,climbs),
    'TD1XC182L10123456789ABCDEFGHIJKLMNM163V20200DW07PS0FFK0N5CF008CW008CQ00XCH24E0M65');
  const legacy=encodeTerrainDisplay(plan,prefs,profile,cues,terrain,work,climbs);
  assert.equal(legacy,'TD2XC182L10123456789ABCDEFGHIJKLMNM163V20200DW07PS0FFK0N5CK1003M05K0K0Z140000000200000000255S00U0F008CW008CQ00XCH24E0B040000000007PS00JG0FFK00JG255S00RSC0207PS0N5CMS8');
  assert.equal(decodeDisplay(legacy,plan).requiredVersion,56);
  const v62=decodeDisplay(encodeDisplay(plan,prefs,profile,cues,null,climbs,stops.slice(1,3),portions),plan);
  assert.equal(v62.requiredVersion,62);
  assert.equal(v62.edge63,undefined);
  assert.deepEqual(v62.portions,portions);
});

test('La demo de 18 km incluida en RaceReplay.mc v63 coincide byte a byte con la web',()=>{
  const sample={id:'1O7',distance:18000};
  const td='TD21O700D22J33444455679BEHJNQUYRLEDCBA9BCDEFGHIKNPRUWZVSOLHDA876543210122345569BEIMQUZTOIFDBA8753211100J005PV203015O02S0058W06BS0A140B9KK1008C08C0U0U140000000B00000000015O000W02S0003D040G003S058W004W06BS006R08PW007F0A14008I0B9K00AS0D4800BJ0DW000C7N04010U21430K11EQ00DWF025SH03E8F04XSQ060OU06BSF07SKH09EWF0BKOU0CCGQ0D9SB0F00000000015O000C01JK000W028K002V02S00052040G005204S80061058W006G06BS009808PW00980A1400A70AHS00BG0AYG00DG0B9K00EX0DW000EXC0302S006BS0B9K7CS';
  const d=decodeDisplay(td,sample);
  assert.deepEqual(d.edge63,{fitAlerts:false,relief:205});
  assert.equal(d.requiredVersion,63);
  assert.equal(d.view.autoClimb,true);
  assert.equal(d.view.climbs.length,3);
  assert.deepEqual(d.stops,[{type:'U',d:8200},{type:'U',d:16000}]);
  assert.deepEqual(d.portions.map(p=>p.grams),[30,40,20,50]);
  assert.equal(encodeTerrainDisplay(sample,{...d,...d.view},d.profile,d.cues,d.terrain,d.work,d.view.climbs,d.stops,d.portions),td);
});

test('La escala de pendiente se mide sobre las mismas 192 alturas y se distingue del ascenso acumulado',()=>{
  const track=[{d:0,es:420},{d:200,es:630},{d:700,es:420},{d:1910,es:630}];
  const p=edgeProfile(track,true);
  assert.equal(p.profile.length,192);
  assert.equal(p.profile[20],35);
  assert.equal(p.profile[70],0);
  assert.equal(p.relief,210);
  assert.equal(displayTerrain(track,true).gain,420);
  assert.equal(displayProfile(track,true).length,24);
  assert.deepEqual(displayProfile(track,true,192),p.profile);
  assert.deepEqual(edgeProfile(track,false),{profile:[],relief:0});
  assert.deepEqual(edgeProfile([{d:0,es:10},{d:40,es:null}],true),{profile:[],relief:0});
  assert.equal(edgeProfile([{d:0,es:20},{d:40,es:20}],true).relief,0);
});

test('TD1 sin altimetría conserva subida automática, destino de avisos y puestos coincidentes con tomas',()=>{
  for(const fitAlerts of [true,false]){
    const config={...edge,profile:false,edge63:{...edge.edge63,fitAlerts}};
    const code=encodeDisplay(plan,config,profile,cues,null,climbs,stops,portions);
    const d=decodeDisplay(code,plan);
    assert.deepEqual(d.edge63,{fitAlerts,relief:0});
    assert.deepEqual(d.profile,[]);
    assert.deepEqual(d.mapFields,prefs.mapFields);
    assert.deepEqual(d.cues,displayCues(cues,plan.distance));
    assert.deepEqual(d.stops,stops);
    assert.deepEqual(d.view,{layout:'original',autoClimb:true,climbs});
    assert.equal(d.terrain,undefined);
  }
});

test('TD2 con K1 y carga alta ajusta solo el detalle y conserva los avisos hasta el último metro',()=>{
  const profile192=Array.from({length:192},(_,i)=>i%36);
  const many=Array.from({length:120},(_,i)=>({type:i%2?'Q':'H',d:Math.round((i+1)*99999/120)}));
  const code=encodeTerrainDisplay(plan,edge,profile192,many,terrain,work,climbs,stops);
  const d=decodeDisplay(code,plan);
  assert.ok(code.length<=837);
  assert.ok(d.profile.length>=24&&d.profile.length<192);
  assert.equal(d.profile.at(-1),profile192.at(-1));
  assert.deepEqual(d.edge63,edge.edge63);
  assert.deepEqual(d.view.climbs,climbs);
  assert.deepEqual(d.work,work);
  assert.deepEqual(d.terrain.summits,terrain.summits);
  assert.deepEqual(d.cues,many);
  assert.deepEqual(d.stops,stops);
});

test('El código compacto transmite los 60 intervalos, sus cimas, las tomas y el último avituallamiento',()=>{
  const ranges=Array.from({length:60},(_,i)=>({start:i*1500,end:i*1500+730}));
  const tops=ranges.map(c=>c.end);
  const code=encodeTerrainDisplay(plan,edge,profile,cues,{...terrain,summits:tops},work,ranges,stops,portions);
  const d=decodeDisplay(code,plan);
  assert.equal(d.requiredVersion,63);
  assert.equal(d.positionResolution,1);
  assert.deepEqual(d.view.climbs,ranges);
  assert.deepEqual(d.terrain.summits,tops);
  assert.deepEqual(d.stops,stops);
  assert.deepEqual(d.portions,portions);
});

test('Los productos de K1 se comprimen en orden y los avisos dinámicos requieren el campo',()=>{
  const adaptive={...work,mode:'kj',count:12};
  const items=Array.from({length:adaptive.count},(_,i)=>i%3?{kind:'gel',grams:50}:{kind:'mixed',grams:null});
  const code=encodeDisplay(plan,edge,profile,[],adaptive,climbs,stops,items);
  const d=decodeDisplay(code,plan);
  assert.deepEqual(d.portions,items);
  assert.equal(d.work.mode,'kj');
  assert.throws(()=>encodeDisplay(plan,edge,profile,cues,adaptive,climbs,stops,items),/tomas/);
  const fit={...edge,edge63:{fitAlerts:true,relief:100}};
  assert.throws(()=>encodeDisplay(plan,fit,profile,[],adaptive,climbs,stops,items),/tiempo o kJ/);
});

test('No se truncan silenciosamente los avisos cuando faltan caracteres o sobran puntos',()=>{
  const many=Array.from({length:160},(_,i)=>({type:'W',d:i+1}));
  assert.equal(decodeDisplay(encodeDisplay(plan,edge,[],many),plan).cues.length,160);
  assert.throws(()=>encodeDisplay(plan,edge,profile,many),/837/);
  assert.throws(()=>encodeDisplay(plan,edge,[],many,null,[],stops),/160/);
  assert.throws(()=>encodeDisplay(plan,edge,[],[{type:'F',d:plan.distance}]),/fuera/);
  assert.throws(()=>encodeDisplay(plan,edge,[],cues,null,[],[],[...portions,...portions]),/tomas/);
  assert.throws(()=>encodeDisplay(plan,prefs,[],cues,null,[],stops),/Avituallamiento/);
  const p=displayStops([{type:'R',d:1},{type:'P',d:1}],plan.distance);
  assert.throws(()=>encodeDisplay(plan,edge,[],[],null,[],p),/agua/);
});

test('Un checksum válido no basta para aceptar un bloque v63 mal formado',()=>{
  for(const bad of ['U0001','J0001','J100','J2000','J0ZZZ','J0000U0001U0001','J0000N01010U','J0000N01110U1F0001']){
    const body='TD1XC100D0'+bad;
    assert.throws(()=>decodeDisplay(body+raceChecksum(body),plan),bad);
  }
  const code=encodeDisplay(plan,edge,profile,cues);
  assert.throws(()=>decodeDisplay(code,{...plan,id:'BTT'}));
  assert.throws(()=>decodeDisplay(code.slice(0,-1),plan));
});
