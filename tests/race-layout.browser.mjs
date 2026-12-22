import assert from 'node:assert/strict';
import {resolve, sep} from 'node:path';
import {chromium} from 'playwright';
import {buildRacePlan} from '../race-plan.js';
import {encodeTerrainDisplay} from '../display-studio.js';
const root=resolve(import.meta.dirname,'..');
const base='http://localhost/TactikVelo/';
const points=[0,1000,2000,3000,4000,5000].map((d,i)=>({d,es:[100,100,170,220,220,150][i],lat:41+i*.009,lon:2}));
const t=Object.assign(points.map(p=>p.d*200),{dw:[]});
const plan=buildRacePlan(points,{t,seg:{w:[200,200,200,200,200],dt:[200000,200000,200000,200000,200000]}});
const work={mode:'off',count:0,budget:0,firstKj:200,everyKj:200,firstMin:30,everyMin:30,backupMin:40,samples:points.map(p=>({d:p.d,kj:Math.round(p.d*.04)}))};
const terrain={summits:[3000],gain:120,samples:points.map((p,i)=>({d:p.d,gain:[0,0,70,120,120,120][i]}))};
const profile=Array.from({length:24},(_,i)=>Math.min(35,Math.round(i<14?i*2.5:35-(i-14)*2)));
const ranges=[{start:1000,end:3000}];
const browser=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{channel:'chrome'});
try{
 const page=await browser.newPage({viewport:{width:520,height:700}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>{
  const u=r.request().url();
  if(u===base)return r.fulfill({contentType:'text/html',body:'<!doctype html><canvas width="420" height="600"></canvas>'});
  if(!u.startsWith(base))return r.abort();
  const file=resolve(root,new URL(u).pathname.slice(new URL(base).pathname.length));
  return file.startsWith(root+sep)?r.fulfill({path:file}):r.abort();
 });
 await page.goto(base);
 const canvas=page.locator('canvas');
 const label=()=>canvas.getAttribute('aria-label');
 const code=prefs=>encodeTerrainDisplay(plan,prefs,profile,[],terrain,work,ranges);
 async function load(prefs,effort='plan',options={}){
   await page.evaluate(async opts=>{
     const {createEdge850}=await import('./lib/edge850-v50.js');
     window.edge=await createEdge850(document.querySelector('canvas'),opts);
   },{planCode:plan.code,displayCode:code(prefs),navigation:{points,turns:[]},effort,...options});
 }
 async function at(d,options={}){
   return page.evaluate(({d,options})=>window.edge.render(window.edge.arrivalAt(d),options),{d,options});
 }
 await load({fields:[8,3],mapFields:[0,1,3],theme:'dark'});
 const original=await at(1500);
 assert.match(await label(),/TOTAL kJ/);
 assert.doesNotMatch(await label(),/RACE kJ|SUBIDA AUTOMATICA/);
 if(process.env.STUDIO_SCREENSHOTS)await canvas.screenshot({path:process.env.STUDIO_SCREENSHOTS+'/original.png'});
 await load({layout:'kj',mapFields:[0,1,3],theme:'dark'});
 const energy=await at(1500);
 assert.match(await label(),/RACE kJ/);
 assert.match(await label(),/VS. PLAN kJ/);
 assert.match(await label(),/CIMA kJ EST./);
 assert.equal(energy.workKj,original.workKj);
 if(process.env.STUDIO_SCREENSHOTS)await canvas.screenshot({path:process.env.STUDIO_SCREENSHOTS+'/race-kj.png'});
 await load({autoClimb:true,fields:[8,3],mapFields:[0,1,3],theme:'dark'});
 await at(500);assert.doesNotMatch(await label(),/SUBIDA AUTOMATICA/);
 const climb=await at(1500);assert.match(await label(),/SUBIDA AUTOMATICA/);
 assert.equal(climb.workKj,original.workKj);
 const manualOriginal=await at(1500,{layout:'original'});
 assert.doesNotMatch(await label(),/SUBIDA AUTOMATICA|RACE kJ/);
 assert.equal(manualOriginal.workKj,climb.workKj);
 const manualKj=await at(1500,{layout:'kj'});
 assert.match(await label(),/RACE kJ/);
 const {editableSlots:kjSlots,...kjState}=manualKj;
 const {editableSlots:originalSlots,...originalState}=manualOriginal;
 assert.deepEqual(kjState,originalState);
 assert.deepEqual(kjSlots,[]);
 assert.deepEqual(originalSlots,[{index:0,x:0,y:517,w:210,h:39},{index:1,x:210,y:517,w:210,h:39}]);
 assert.deepEqual(climb.editableSlots,[]);
 await at(1500);assert.match(await label(),/SUBIDA AUTOMATICA/);
 await at(3500,{layout:'climb'});assert.match(await label(),/SUBIDA AUTOMATICA/);
 assert.match(await label(),/CIMA kJ EST. --/);
 await at(1500);
 if(process.env.STUDIO_SCREENSHOTS)await canvas.screenshot({path:process.env.STUDIO_SCREENSHOTS+'/subida.png'});
 const map=await at(1500,{map:true});assert.match(await label(),/ESQUEMA/);
 assert.equal(map.workKj,climb.workKj);
 assert.deepEqual(map.editableSlots,[{index:0,x:0,y:479,w:168,h:121},{index:1,x:168,y:479,w:126,h:121},{index:2,x:294,y:479,w:126,h:121}]);
 assert.doesNotMatch(await label(),/SUBIDA AUTOMATICA/);
 await at(3000);assert.doesNotMatch(await label(),/SUBIDA AUTOMATICA/);
 await at(1500,{signal:'lost'});assert.match(await label(),/SIN GPS/);
 assert.doesNotMatch(await label(),/SUBIDA AUTOMATICA/);
 const detour=await at(1500,{signal:'off'});
 assert.ok(detour.estimated);
 assert.equal(detour.workKj,climb.workKj);
 assert.equal(detour.progress,climb.progress);
 assert.equal(detour.deltaKj,null);
 assert.match(await label(),/VS\. PLAN ESTIMADO.*POTENCIA 3 s.*DESVIO - PLAN ESTIMADO/);
 await at(1500,{signal:'off',layout:'climb'});
 assert.match(await label(),/VS\. T\. EST\..*SUBIDA AUTOMATICA.*DESVIO - PLAN ESTIMADO/);
 const recovered=await at(1500);
 assert.deepEqual(recovered,climb);
 assert.match(await label(),/SUBIDA AUTOMATICA/);
 assert.doesNotMatch(await label(),/PLAN ESTIMADO/);
 await load({layout:'kj',autoClimb:true,theme:'light'},'lost');
 await at(1500);assert.match(await label(),/VS. PLAN kJ --/);
 assert.match(await label(),/kJ PARC. --/);
 await at(3500);assert.match(await label(),/RACE kJ/);
 // La posición del campo único sigue al dibujo real cuando el otro se oculta.
 await load({fields:[0,3]});
 assert.deepEqual((await at(1500)).editableSlots,[{index:1,x:0,y:517,w:420,h:39}]);
 await load({fields:[0,0]});
 assert.deepEqual((await at(1500)).editableSlots,[]);
 // Comparar sin K1 ni rangos en el código no crea una configuración nueva.
 const classic=encodeTerrainDisplay(plan,{fields:[8,3]},profile,[],terrain,null);
 await load({},'plan',{displayCode:classic,route:{points,work,hasEle:true,stops:[{kind:'climb',d:3000}]}});
 await at(1500,{layout:'kj'});
 assert.match(await label(),/PLAN kJ 60/);
 await at(1500,{layout:'climb'});
 assert.match(await label(),/CIMA kJ EST. 60/);
 await at(1500);assert.doesNotMatch(await label(),/RACE kJ|SUBIDA AUTOMATICA/);
 await load({},'plan',{displayCode:classic});
 await at(1500,{layout:'kj'});assert.match(await label(),/VS. PLAN kJ --/);
 await at(1500,{layout:'kj',signal:'lost'});assert.match(await label(),/SIN GPS/);
 // La banda de mapa informa de un subtotal aunque no se haya enviado K1.
 const noCurve=encodeTerrainDisplay(plan,{fields:[8,3],mapFields:[0,1,3]},profile,[],terrain,null);
 await load({},'gap',{displayCode:noCurve});
 const partial=await at(2250,{map:true});
 assert.equal(partial.partial,true);
 assert.match(await label(),/kJ PARC\. /);
 // Un recorrido real-code con 80 intervalos conserva las transiciones
 // más allá de la antigua subida 40, sin cambiar el mapa ni el reloj.
 const longPoints=[{d:0,es:100,lat:41,lon:2},{d:20000,es:900,lat:41.18,lon:2}];
 const longT=Object.assign([0,4000000],{dw:[]});
 const longPlan=buildRacePlan(longPoints,{t:longT,seg:{w:[200],dt:[4000000]}});
 const many=Array.from({length:80},(_,i)=>({start:i*240+10,end:i*240+210}));
 const manyTerrain={summits:many.map(c=>c.end),gain:800,samples:[{d:0,gain:0},{d:20000,gain:800}]};
 const manyCode=encodeTerrainDisplay(longPlan,{layout:'kj',autoClimb:true,fields:[8,3],mapFields:[0,1,3]},profile,[],manyTerrain,null,many);
 await load({},'plan',{planCode:longPlan.code,displayCode:manyCode,navigation:{points:longPoints,turns:[]}});
 await at(18995);assert.match(await label(),/SUBIDA AUTOMATICA/);
 await at(19185);assert.doesNotMatch(await label(),/SUBIDA AUTOMATICA/);assert.match(await label(),/RACE kJ/);
 await at(18995,{map:true});assert.match(await label(),/ESQUEMA/);
 assert.deepEqual(errors,[]);
 console.log('Race Original, Race kJ, entrada y salida de subida, mapa y sensor verificados');
}finally{await browser.close();}
