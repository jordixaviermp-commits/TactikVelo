import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync,writeFileSync,rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodeRacePlan,raceChecksum } from '../race-plan.js';
import { normalizeDisplay,displayProfile,displayCues,encodeDisplay,decodeDisplay,nextDisplayCue,DISPLAY_PRESETS } from '../display-studio.js';
const code='TV1C0S2SW12KW00000000000000007PS01UO01O000FFK02TO00000X77';
const plan=decodeRacePlan(code);
const profile=Array.from({length:24},(_,i)=>i);
const marks=[{type:'W',d:10000},{type:'F',d:3000},{type:'F',d:3000},{type:'W',d:3000}];
test('TD1 conserva perfil, campos y puntos y no modifica TV1',()=>{
  const text=encodeDisplay(plan,DISPLAY_PRESETS.race,profile,marks);
  assert.deepEqual(decodeDisplay(text,plan),{fields:[1,2],theme:'dark',profile,cues:[{type:'F',d:3000},{type:'W',d:3000},{type:'W',d:10000}]});
  assert.equal(plan.id,'X77');
  assert.equal(nextDisplayCue(marks.filter(c=>c.type==='F'),'F',3000).d,3000);
  assert.equal(nextDisplayCue(marks,'F',3001),null);
});
test('TD1 rechaza códigos corruptos, ajenos, campos repetidos y puntos inválidos',()=>{
  const text=encodeDisplay(plan,DISPLAY_PRESETS.race,profile,marks);
  assert.throws(()=>decodeDisplay(text.slice(0,-1),plan));
  assert.throws(()=>decodeDisplay(text,{...plan,id:'ABC'}));
  const body=text.slice(0,7)+text[6]+text.slice(8,-3);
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
test('Python comprueba el mismo código TD1 junto a TV1', {skip:spawnSync('python3',['--version']).status!==0},t=>{
  const dir=mkdtempSync(join(tmpdir(),'td1-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const cli=fileURLToPath(new URL('../garmin/race-display/build-plan.py',import.meta.url));
  const a=join(dir,'p.txt'),b=join(dir,'d.txt');writeFileSync(a,code);
  const text=encodeDisplay(plan,DISPLAY_PRESETS.race,profile,marks);
  const run=()=>spawnSync('python3',[cli,'--code',a,'--display',b,'--check-only'],{encoding:'utf8'});
  writeFileSync(b,text);assert.equal(run().status,0);
  writeFileSync(b,text.slice(0,-1));assert.equal(run().status,2);
});
