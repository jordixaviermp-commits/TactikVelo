import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync,writeFileSync,rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodeRacePlan,raceChecksum } from '../race-plan.js';
import { normalizeDisplay,displayTerrain,displayTerrainAt,encodeTerrainDisplay,displayProfile,displayCues,encodeDisplay,decodeDisplay,nextDisplayCue,DISPLAY_PRESETS } from '../display-studio.js';
const code='TV1C0S2SW12KW00000000000000007PS01UO01O000FFK02TO00000X77';
const plan=decodeRacePlan(code);
const profile=Array.from({length:24},(_,i)=>i);
const marks=[{type:'W',d:10000},{type:'F',d:3000},{type:'F',d:3000},{type:'W',d:3000}];
test('TD1 conserva perfil, campos y puntos y no modifica TV1',()=>{
  const text=encodeDisplay(plan,DISPLAY_PRESETS.race,profile,marks);
  assert.deepEqual(decodeDisplay(text,plan),{fields:[0,0],theme:'dark',profile,cues:[{type:'F',d:3000},{type:'W',d:3000},{type:'W',d:10000}]});
  assert.equal(plan.id,'X77');
  assert.equal(nextDisplayCue(marks.filter(c=>c.type==='F'),'F',3000).d,3000);
  assert.equal(nextDisplayCue(marks,'F',3001),null);
});
test('TD1 rechaza códigos corruptos, ajenos, campos repetidos y puntos inválidos',()=>{
  const text=encodeDisplay(plan,DISPLAY_PRESETS.race,profile,marks);
  assert.throws(()=>decodeDisplay(text.slice(0,-1),plan));
  assert.throws(()=>decodeDisplay(text,{...plan,id:'ABC'}));
  const body=text.slice(0,6)+'11'+text.slice(8,-3);
  assert.throws(()=>decodeDisplay(body+raceChecksum(body),plan));
  const bad='TD1X7712D0FZZZZ';
  assert.throws(()=>decodeDisplay(bad+raceChecksum(bad),plan));
  assert.throws(()=>encodeDisplay(plan,DISPLAY_PRESETS.race,profile,Array.from({length:161},(_,i)=>({type:'F',d:i}))));
});
test('Preferencias saneadas, campos ocultos, perfil desactivado, datos ausentes',()=>{
  assert.deepEqual(normalizeDisplay({fields:[1,1],theme:'other',profile:false}),{fields:[1,0],profile:false,theme:'dark'});
  const text=encodeDisplay(plan,{fields:[0,0],theme:'light',profile:false},profile,[]);
  assert.deepEqual(decodeDisplay(text,plan),{fields:[0,0],theme:'light',profile:[],cues:[]});
  assert.deepEqual(displayProfile([{d:0,es:120},{d:10,es:100}],false),[]);
  assert.deepEqual(displayProfile([{d:0,es:100},{d:10,es:100}],true),Array(24).fill(0));
  assert.deepEqual(displayCues([{type:'N',d:7},{type:'F',d:-1},{type:'W',d:20000}],20000),[]);
});
test('Python comprueba TD1 y las dos variantes de TD2 junto a TV1', {skip:spawnSync('python3',['--version']).status!==0},t=>{
  const dir=mkdtempSync(join(tmpdir(),'td1-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const cli=fileURLToPath(new URL('../garmin/race-display/build-plan.py',import.meta.url));
  const a=join(dir,'p.txt'),b=join(dir,'d.txt');writeFileSync(a,code);
  const text=encodeDisplay(plan,DISPLAY_PRESETS.race,profile,marks);
  const run=()=>spawnSync('python3',[cli,'--code',a,'--display',b,'--check-only'],{encoding:'utf8'});
  writeFileSync(b,text);assert.equal(run().status,0);
  writeFileSync(b,text.slice(0,-1));assert.equal(run().status,2);
  for(const valid of [originalTD2+raceChecksum(originalTD2),adaptiveTD2]){
    writeFileSync(b,valid);assert.equal(run().status,0);
  }
  const bad=adaptiveTD2.slice(0,-3).replace('04S8','04V0');
  writeFileSync(b,bad+raceChecksum(bad));assert.equal(run().status,2);
});

test('Desnivel y cimas pendientes calculados sobre altimetría real',()=>{
  const points=[{d:0,es:100},{d:100,es:120},{d:200,es:110},{d:300,es:140}];
  const climbs=[{end:100},{end:300}];
  const t=displayTerrain(points,true,climbs);
  assert.deepEqual(displayTerrainAt(t,0),{ascent:50,summits:[100,300]});
  assert.deepEqual(displayTerrainAt(t,50),{ascent:40,summits:[100,300]});
  assert.deepEqual(displayTerrainAt(t,100),{ascent:30,summits:[300]});
  assert.deepEqual(displayTerrainAt(t,300),{ascent:0,summits:[]});
  assert.deepEqual(displayTerrainAt(displayTerrain(points,false,climbs),0),{ascent:null,summits:[]});
});

test('TD2 conserva TD1 y añade terreno absoluto y cimas, con integridad y límite',()=>{
  const t=displayTerrain([{d:0,es:100},{d:plan.distance/2,es:200},{d:plan.distance,es:300}],true,[{end:plan.distance/2},{end:plan.distance}]);
  const extended=encodeTerrainDisplay(plan,DISPLAY_PRESETS.race,profile,marks,t);
  assert.match(extended,/^TD2/);
  const decoded=decodeDisplay(extended,plan);
  assert.equal(decoded.terrain.gain,200);
  assert.equal(decoded.terrain.summits.length,2);
  assert.deepEqual(decoded.cues,decodeDisplay(encodeDisplay(plan,DISPLAY_PRESETS.race,profile,marks),plan).cues);
  assert.equal(displayTerrainAt(decoded.terrain,plan.distance).ascent,0);
  assert.throws(()=>decodeDisplay(extended.slice(0,-1),plan));
  assert.throws(()=>encodeTerrainDisplay(plan,DISPLAY_PRESETS.race,profile,Array.from({length:160},(_,i)=>({type:'F',d:i})),t),/longitud/);
});

test('TD2 conserva la subida corta al final de un llano largo y redondea la meta',()=>{
  const route={id:'X77',distance:156600};
  const points=[{d:0,es:0},{d:62000,es:0},{d:63000,es:200},{d:156600.4,es:200}];
  const terrain=displayTerrain(points,true,[{end:63000},{end:156600.4}]);
  assert.ok(Object.values(DISPLAY_PRESETS).every(p=>p.profile===true));
  const prefs={...DISPLAY_PRESETS.endurance,profile:false};
  const text=encodeTerrainDisplay(route,prefs,profile,marks,terrain);
  const decoded=decodeDisplay(text,route);
  assert.deepEqual(decoded.profile,[]);
  assert.deepEqual(displayTerrainAt(decoded.terrain,62000),{ascent:200,summits:[63000,156600]});
  assert.equal(displayTerrainAt(decoded.terrain,62500).ascent,100);
  assert.deepEqual(displayTerrainAt(decoded.terrain,63000),{ascent:0,summits:[156600]});
  assert.deepEqual(displayTerrainAt(decoded.terrain,156600),{ascent:0,summits:[]});
  assert.equal(encodeTerrainDisplay(route,prefs,profile,marks,displayTerrain(points,false)),encodeDisplay(route,prefs,profile,marks));
  assert.throws(()=>decodeDisplay(text,{...route,id:'ABC'}));
  assert.ok(Object.values(DISPLAY_PRESETS).every(p=>!p.fields.includes(5)));
});

const originalTD2='TD2X7700D0A'+profile.map(x=>x.toString(36).toUpperCase().padStart(4,'0')).join('')+'C00';
const adaptiveTD2='TD2X7770L0W02BCB040000000004S8000004V0005K0FFK005KC0104V0MK5';
test('TD2 sigue leyendo el formato inicial y valida distancias y ganancias con checksum correcto',()=>{
  const legacy=decodeDisplay(originalTD2+raceChecksum(originalTD2),plan);
  assert.equal(legacy.terrain.samples.length,24);
  assert.equal(displayTerrainAt(legacy.terrain,0).ascent,23);
  const terrain=displayTerrain([{d:0,es:0},{d:6200,es:0},{d:6300,es:200},{d:20000,es:200}],true,[{end:6300}]);
  assert.equal(encodeTerrainDisplay(plan,{fields:[7,0],theme:'light',profile:false},profile,[{type:'W',d:3000}],terrain),adaptiveTD2);
  const body=adaptiveTD2.slice(0,-3);
  for(const bad of [body.replace('B04','B03'),body.replace('04S8','04V0'),body.replace('0FFK005K','0FFK0000'),body.replace('C0104V0','C0204V004V0'),body.replace('C0104V0','C01ZZZZ')]){
    assert.throws(()=>decodeDisplay(bad+raceChecksum(bad),plan));
  }
});
