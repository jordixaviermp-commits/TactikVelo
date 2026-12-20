import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync,writeFileSync,rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodeRacePlan,raceChecksum } from '../race-plan.js';
import { plannerDisplayCues,encodeSplitDisplay,normalizeDisplay,displayTerrain,displayTerrainAt,encodeTerrainDisplay,displayProfile,displayCues,encodeDisplay,decodeDisplay,nextDisplayCue,DISPLAY_PRESETS } from '../display-studio.js';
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
  const prefs=DISPLAY_PRESETS.endurance;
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

test('TD3 separa bebida, comida y recarga incluso en el mismo metro y respeta los códigos anteriores',()=>{
  const food={food:{kind:'gel'}},drink={food:{kind:'bebida'}};
  const feeds=[{items:[food,drink],d:6000},{items:[drink,drink],d:4000},{items:[food,drink],d:3000},{items:[],d:5500}];
  const {cues,splitCues}=plannerDisplayCues(feeds,[{d:3000.2}],[{d:2999.9},{d:9700},{d:plan.distance}],plan.distance);
  const t=displayTerrain([{d:0,es:0},{d:6200,es:0},{d:6300,es:200},{d:20000,es:200}],true,[{end:6300}]);
  const prefs=DISPLAY_PRESETS.race;
  assert.equal(encodeDisplay(plan,prefs,profile,cues),'TD1X7700D10123456789ABCDEFGHIJKLMNF02BCW02BCW0334F04MOW07HG563');
  assert.equal(encodeTerrainDisplay(plan,prefs,profile,cues,t),'TD2X7700D10123456789ABCDEFGHIJKLMNF02BCW02BCW0334F04MOW07HGB040000000004S8000004V0005K0FFK005KC0104V08YI');
  const simple=encodeSplitDisplay(plan,prefs,profile,splitCues);
  const full=encodeSplitDisplay(plan,prefs,profile,splitCues,t);
  assert.equal(simple,'TD3X7700D10123456789ABCDEFGHIJKLMND02BCF02BCR02BCD0334D04MOF04MOR07HGLBN');
  assert.equal(full,'TD3X7700D10123456789ABCDEFGHIJKLMND02BCF02BCR02BCD0334D04MOF04MOR07HGB040000000004S8000004V0005K0FFK005KC0104V0ILD');
  const decoded=decodeDisplay(full,plan);
  assert.deepEqual(decodeDisplay(simple,plan),{fields:[0,0],profile,theme:'dark',cues:splitCues});
  assert.deepEqual(decoded.cues,splitCues);
  assert.deepEqual(decoded.terrain,t);
  assert.equal(nextDisplayCue(decoded.cues,'D',3001).d,4000);
  assert.equal(nextDisplayCue(decoded.cues,'F',3001).d,6000);
  assert.equal(nextDisplayCue(decoded.cues,'R',3001).d,9700);
  assert.equal(nextDisplayCue(decoded.cues,'R',9701),null);
  assert.equal(encodeSplitDisplay(plan,prefs,profile,[...splitCues.reverse(),{type:'F',d:3000}]),simple);
});

test('TD3 sin marcas y sin altimetría conserva la selección. Los bidones no generan tomas',()=>{
  const {splitCues}=plannerDisplayCues([],[],[{d:50}],plan.distance);
  assert.deepEqual(splitCues,[{type:'R',d:50}]);
  const text=encodeSplitDisplay(plan,{theme:'light',profile:false,fields:[3,2]},profile,[],null);
  assert.match(text,/^TD3X7732L0/);
  assert.deepEqual(decodeDisplay(text,plan),{fields:[3,2],theme:'light',profile:[],cues:[]});
  assert.throws(()=>decodeDisplay(text,{...plan,id:'ABC'}));
  assert.throws(()=>decodeDisplay(text.slice(0,-1),plan));
  assert.throws(()=>encodeSplitDisplay(plan,DISPLAY_PRESETS.race,profile,marks));
});

test('TD3 rechaza avisos cruzados con TD1/TD2 y terreno incompatible incluso con checksum válido',()=>{
  const header='TD3X7700D0', body=adaptiveTD2.slice(0,-3).replace('TD2','TD3').replace('W02BC','R02BC');
  const sign=value=>value+raceChecksum(value);
  assert.deepEqual(decodeDisplay(sign(header+'R0001D0001F0001'),plan).cues.map(c=>c.type),['R','D','F']);
  for(const bad of [
    ...['W0001','Q0001','DFFF','D0002F0001','D0001R0001D0001','R0FFK','FZZZZ','B00C00','C00'].map(mark=>header+mark),
    'TD1X7700D0D0001','TD1X7700D0R0001','TD2X7700D0F0001',body.replace('TD3','TD2'),
    originalTD2.replace('TD2','TD3'),body.replace('B04','B03'),body.replace('04S8','04V0'),
    body.replace('0FFK005K','0FFK0000'),body.replace('C0104V0','C0204V004V0'),body+'F0002'
  ])assert.throws(()=>decodeDisplay(sign(bad),plan),bad);
});

test('TD3 admite exactamente 160 avisos con perfil y verifica el máximo de 837 caracteres',()=>{
  const marks=Array.from({length:160},(_,i)=>({type:['D','F','R'][i%3],d:i}));
  const full=encodeSplitDisplay(plan,DISPLAY_PRESETS.race,profile,marks);
  assert.equal(full.length,837);
  assert.deepEqual(decodeDisplay(full,plan).cues,marks);
  const tooMany=[...marks,{type:'R',d:160}];
  assert.throws(()=>encodeSplitDisplay(plan,DISPLAY_PRESETS.race,[],tooMany),/160/);
  const noProfile=encodeSplitDisplay(plan,DISPLAY_PRESETS.race,[],marks);
  for(const signed of [full,noProfile]){
    const body=signed.slice(0,-3)+'D004G';
    assert.throws(()=>decodeDisplay(body+raceChecksum(body),plan));
  }
  const t=displayTerrain([{d:0,es:10},{d:20000,es:300}],true,[]);
  assert.throws(()=>encodeSplitDisplay(plan,DISPLAY_PRESETS.race,profile,marks,t),/longitud/);
  const withTerrain=encodeSplitDisplay(plan,DISPLAY_PRESETS.race,[],marks,t);
  assert.equal(withTerrain.length,835);
  assert.deepEqual(decodeDisplay(withTerrain,plan).terrain,t);
});
