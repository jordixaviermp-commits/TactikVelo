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
 assert.deepEqual(originalSlots,[{index:0,x:0,y:526,w:210,h:30},{index:1,x:210,y:526,w:210,h:30}]);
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
 assert.deepEqual((await at(1500)).editableSlots,[{index:1,x:0,y:526,w:420,h:30}]);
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
 // Comprobar el dibujo real en la zona del perfil. Las cimas conservan sus
 // cifras, pero una lista de cimas distinta no añade triángulos al gráfico.
 const ride=[{d:0,es:0,lat:41,lon:2},{d:300000,es:100,lat:42,lon:2}];
 const ultra=buildRacePlan(ride,{t:Object.assign([0,54000000],{dw:[]})});
 const heights=Array.from({length:192},(_,i)=>(i*11)%36);
 const info={gain:2400,samples:[{d:0,gain:0},{d:300000,gain:2400}],summits:[41500,46500]};
 const events=[{type:'F',d:40500},{type:'F',d:51000},{type:'W',d:42000},
   {type:'W',d:42500},{type:'W',d:43000},{type:'W',d:44000},{type:'Q',d:45000},{type:'H',d:56001},{type:'W',d:110000}];
 const stations=[{type:'S',d:42000},{type:'R',d:42000},{type:'P',d:42500},{type:'X',d:43000},
   ...[44000,46000,49000,52000,55000,59000,92000,120000,172000,226000,295000].map(d=>({type:'S',d}))];
 const ultraCode=(terrain=info,profile=heights)=>encodeTerrainDisplay(ultra,{fields:[6,8]},profile,events,terrain,null,[],stations);
 const prepare=displayCode=>load({},'plan',{planCode:ultra.code,displayCode,navigation:{points:ride,turns:[]}});
 const strip=()=>canvas.evaluate(c=>Array.from(c.getContext('2d').getImageData(0,385,420,58).data));
 await prepare(ultraCode());
 await at(0,{start:true});
 assert.match(await label(),/Parada km 295,0/);
 for(const layout of ['original','kj','climb']){
   await at(40000,{layout});
   const text=await label();
   assert.match(text,/36,0 56,0 km/);
   assert.match(text,/Comida km 40,5 · Bebida km 45,0 · Parada km 42,0 · Parada km 44,0 · Parada km 46,0 · Parada km 49,0$/);
   assert.doesNotMatch(text,/Parada km (?:42,5|43,0|52,0|55,0|59,0)/);
   if(process.env.STUDIO_SCREENSHOTS)await canvas.screenshot({path:process.env.STUDIO_SCREENSHOTS+'/perfil-300km-'+layout+'.png'});
 }
 await at(40000);
 const before=await strip();
 await prepare(ultraCode({...info,summits:[]}));
 await at(40000);
 assert.ok(Buffer.from(before).equals(Buffer.from(await strip())),'Sin triángulos de cimas');
 await at(40200);
 assert.match(await label(),/36,2 56,2 km/);
 assert.ok(!Buffer.from(before).equals(Buffer.from(await strip())),'El relieve avanza a medida que se pedalea');
 await at(47000);
 assert.match(await label(),/43,0 63,0 km.*Comida km 51,0 · Bebida km 56,0 · Parada km 49,0/);
 // Una W sin parada asociada es una bebida. Entra por el borde de la
 // ventana, sin dibujar un icono pegado al margen antes de tiempo.
 await at(93900);
 assert.doesNotMatch(await label(),/Bebida km/);
 await at(94000);
 assert.match(await label(),/Bebida km 110,0$/);
 await at(120000);
 assert.match(await label(),/116,0 136,0 km.*Parada km 120,0$/);
 await at(298000);
 assert.match(await label(),/280,0 300,0 km/);
 await at(300000);
 assert.match(await label(),/TRAYECTO COMPLETADO/);
 assert.doesNotMatch(await label(),/Parada km|Bebida km|Comida km/);
 await prepare(ultraCode(null,profile));
 await at(40000);
 assert.match(await label(),/36,0 56,0 km.*Bebida km 45,0/);
 await at(94000);
 assert.match(await label(),/Bebida km 110,0$/);
 assert.deepEqual(errors,[]);
 console.log('Race Original, Race kJ, entrada y salida de subida, mapa y sensor verificados');
}finally{await browser.close();}
