import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {raceChecksum,decodeRacePlan} from '../race-plan.js';
import {decodeDisplay,encodeTerrainDisplay,normalizeDisplay,DEFAULT66} from '../display-studio.js';
import {edgeFingerprint} from '../edge-sync.js';
import {createEdge850} from '../lib/edge850-v50.js';

const tv='TV1C0S2SW12KW00000000000000007PS01UO01O000FFK02TO00000X77';
const plan=decodeRacePlan(tv);
const prefs={v66:true,layout:'kj',autoClimb:true,fields:[1,2],mapFields:[1,3,7],race66:[4,0,9,13],climb66:[0,16,17,18,19],xcm66:[9,0],edge63:{relief:0,fitAlerts:true}};
const hills=[{start:0,end:500,name:'Subida 1'},{start:3000,end:7500,name:'Collet 20 - Àngel'}];
const td=encodeTerrainDisplay(plan,prefs,[],[{type:'F',d:3000}],null,null,hills);
const patched=(a,b)=>{const src=td.slice(0,-3).replace(a,b);return src+raceChecksum(src);};
test('v66 comparte el vector de prueba del Edge. El mismo plan acepta TD antiguo y nuevo',async()=>{
  const monkey=readFileSync(new URL('../garmin/race-display/source/Display66Tests.mc',import.meta.url),'utf8');
  assert.ok(monkey.includes(td));
  const read=decodeDisplay(td,plan);
  for(const key of ['fields','race66','climb66','xcm66','mapFields','edge63'])assert.deepEqual(read[key],prefs[key]);
  assert.equal(read.requiredVersion,66);
  assert.deepEqual(read.view.climbs,[{start:0,end:500},{start:3000,end:7500,name:'COLLET 20 - ÀNGEL'}]);
  assert.equal((await edgeFingerprint(tv,td)).length,64);
  const old=encodeTerrainDisplay(plan,{...prefs,v66:false},[],[],null,null,hills);
  assert.equal(decodeDisplay(old,plan).requiredVersion,63);
  assert.equal(decodeDisplay(old,plan).v66,undefined);
  assert.notEqual(await edgeFingerprint(tv,old),await edgeFingerprint(tv,td));
  assert.deepEqual(normalizeDisplay({v66:true,race66:[1,1,1,1]}).race66,DEFAULT66.race66);
});
test('v66 rechaza versiones, campos, referencias de subida y nombres dañados incluso con suma válida',()=>{
  for(const [a,b] of [['Y1','Y2'],['Y140','Y144'],['Y140','Y1L0'],['01KCOL','09KCOL'],['Z7N','ZYN'],['01KCOL','010COL']]){
    const bad=patched(a,b);assert.notEqual(bad,td);
    assert.throws(()=>decodeDisplay(bad,plan));
  }
});
test('Los puertos automáticos no desplazan los nombres editados ni las tomas de una ruta larga',()=>{
  const ranges=Array.from({length:80},(_,i)=>({start:200*i,end:200*i+160,name:'Coll de la Serra '+i,autoName:true}));
  ranges[78].name='Coll de Zújar 10';ranges[78].autoName=false;
  const cues=Array.from({length:60},(_,i)=>({type:i%2?'Q':'F',d:i*300+30}));
  const code=encodeTerrainDisplay(plan,prefs,Array(192).fill(3),cues,null,null,ranges);
  const data=decodeDisplay(code,plan);
  assert.ok(code.length<=837);
  assert.deepEqual(data.cues,cues);
  assert.equal(data.view.climbs.length,80);
  assert.equal(data.view.climbs[78].name,'COLL DE ZÚJAR 10');
});

globalThis.Image=class { async decode() {} };
globalThis.document={createElement:()=>({getContext:()=>({getImageData:()=>({data:[]}),drawImage(){},putImageData(){},fillRect(){}})})};
function device(){
  const ink=new Set(),ctx={beginPath(){},closePath(){},stroke(){},fillRect(){},fill(){ink.add(this.fillStyle);},
    arc(){ink.add(this.fillStyle);},moveTo(){},lineTo(){},drawImage(){}};
  return {ink,getContext:()=>ctx,setAttribute(name,value){if(name==='aria-label')this.label=value;}};
}
test('El simulador comparte el reloj, mantiene tomas con FIT y reinicia el parcial y NP en el pie',async()=>{
  const canvas=device(),code=encodeTerrainDisplay(plan,{...prefs,fields:[0,0]},Array.from({length:96},(_,i)=>i%36),[{type:'F',d:6000},{type:'H',d:6500}],null,null,hills);
  const edge=await createEdge850(canvas,{planCode:tv,displayCode:code,effort:'fixed',watts:225,scenario:2});
  const foot=edge.arrivalAt(3000);
  assert.equal(edge.render(foot+12,{layout:'climb'}).climb.np,null);
  const state=edge.render(foot+44,{layout:'climb'});
  assert.equal(state.climb.np,225);
  assert.equal(state.climb.elapsed,44);
  assert.equal(state.editableSlots.length,5);
  assert.ok(state.partner>state.progress);
  assert.ok(canvas.ink.has('#259dff')&&canvas.ink.has('#c2ff19'));
  assert.match(canvas.label,/GENERAL.*COLLET 20.*NP SUBIDA 225 W.*PARCIAL.*PLAN TOTAL.*COMIDA.*BEBIDA 1\/2/);
  const original=edge.render(foot+44,{layout:'original'});
  assert.equal(original.editableSlots.length,6);
  assert.ok(original.partner>state.partner);
  const xcm=edge.render(foot+44,{layout:'kj'});
  assert.equal(xcm.editableSlots.length,2);
  assert.equal(xcm.partner,original.partner);
  edge.render(foot+45,{signal:'off'});
  assert.doesNotMatch(canvas.label,/FUERA DE RUTA/);
  assert.equal(edge.render(foot+49,{signal:'off'}).partner,null);
  assert.match(canvas.label,/FUERA DE RUTA/);
  edge.render(foot+51);assert.match(canvas.label,/RUTA RECUPERADA/);
  const back=edge.render(foot+8,{layout:'climb'});
  assert.equal(back.climb.np,null);
  assert.equal(back.detourSeconds,0);
});
