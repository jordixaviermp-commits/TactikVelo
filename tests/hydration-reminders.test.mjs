import test from 'node:test';
import assert from 'node:assert/strict';
import { hydrationProgress, hydrationReminders, reminderCoverage } from '../hydration-reminders.js';
import { effectiveWorkConfig, nextFuelAlert } from '../work-fuel.js';
import { strategyFor, defaults, workPreference, workForm, bindWorkForm } from '../work-settings.js';
import { drinkPlan } from '../logic.js';
import { encodeDisplay, decodeDisplay } from '../display-studio.js';
import { buildRacePlan } from '../race-plan.js';
const points=Array.from({length:13},(_,i)=>({d:i*1000,lat:41+i*.009,lon:2,es:100}));
const t=points.map((_,i)=>i*300000),tl={t,total:t.at(-1),seg:{w:Array(12).fill(100),dt:Array(12).fill(300000)}};
const config={...defaults,mode:'adaptive',enabled:true,live:true,everyMin:20,backupMin:40,drinkPortion:2};
test('una preferencia anterior conserva la fracción del bidón sin elegir la versión de Garmin',()=>{
 for(const drinkDisplay of [true,false]){
   const saved={...config,drinkDisplay};
   assert.deepEqual(strategyFor(saved),config);
   assert.deepEqual(workPreference(saved),config);
   const html=workForm(saved,'road',1000,false,true);
   assert.doesNotMatch(html,/drinkDisplay|v5[36]|versión del Garmin/);
   assert.match(html,/name="drinkPortion"/);
   const form={elements:{mode:{value:'adaptive'},drinkPortion:{value:'1'},live:{checked:true},remember:{checked:true}},
     querySelectorAll:()=>[],querySelector:()=>({}),checkValidity:()=>true,addEventListener(){}};
   let result;
   bindWorkForm(form,saved,(next,remember)=>{result=next;assert.ok(remember)},()=> '');
   form.onsubmit({preventDefault(){}});
   assert.deepEqual(result,{...config,drinkPortion:1});
   form.elements.drinkPortion.value='0';
   form.onsubmit({preventDefault(){}});
   assert.equal(result.drinkPortion,undefined);
 }
});
test('la modalidad adaptativa conserva preferencias y usa K1 compatible con límite temporal adicional',()=>{
 assert.deepEqual(strategyFor(config),config);
 assert.equal(workPreference(config).drinkPortion,2);
 assert.equal(effectiveWorkConfig(config).mode,'kj');
 assert.equal(effectiveWorkConfig(config).backupMin,20);
 assert.equal(nextFuelAlert({config,count:2,elapsedSec:1200,kj:0}).reason,'backup');
 assert.equal(nextFuelAlert({config:{...config,mode:'kj'},count:2,elapsedSec:1200,kj:0}).due,false);
 assert.match(workForm(config,'road',1000,false,true),/Adaptativa/);
 assert.equal(strategyFor({...config,drinkPortion:9}).drinkPortion,undefined);
});
test('fracciones de un inventario explícito: sin aumentar volumen, sin avisos tras agotarlo',()=>{
 const drink=drinkPlan(tl.total,{mlh:400,bottles:[{ml0:400,ml:400,hc:0,na:0}]});
 const original=structuredClone(drink.legs);
 const quarter=hydrationReminders({points,tl,legs:drink.legs,portion:1});
 const half=hydrationReminders({points,tl,legs:drink.legs,portion:2});
 assert.equal(quarter.length,4);assert.equal(half.length,2);
 assert.ok(quarter.every(q=>q.ms<tl.total&&q.d<points.at(-1).d));
 assert.deepEqual(drink.legs,original);
 assert.equal(hydrationReminders({points,tl,legs:drink.legs,portion:0}).length,0);
 const avoid=hydrationReminders({points,tl,legs:drink.legs,portion:2,meals:[{ms:half[0].ms}]});
 assert.ok(avoid.every(q=>Math.abs(q.ms-half[0].ms)>=60000));
 assert.equal(reminderCoverage(half,[{a:0,b:half[0].d}]),1);
});
test('cambio de bidón, sin líquido y recargas no generan fracciones fantasma',()=>{
 const legs=[{id:1,ml0:400,ml:100,ms0:0,ms1:900000},{id:2,ml0:600,ml:300,ms0:1800000,ms1:2700000}];
 const out=hydrationReminders({points,tl,legs,portion:2});
 assert.equal(out.length,1);assert.ok(out[0].ms>1800000);
 assert.deepEqual(hydrationReminders({points,tl,legs:[],portion:2}),[]);
});
test('Brífing: dos bidones de 600 ml a 350 ml/h durante 2 h 31 min dan cinco cuartos aunque solo se pueda avisar una vez',()=>{
 const points=Array.from({length:152},(_,i)=>({d:i*200,es:2500-18*Math.max(0,i-32)}));
 const tl={t:points.map((_,i)=>i*60000),total:151*60000};
 const drink=drinkPlan(tl.total,{mlh:350,bottles:[1,2].map(()=>({ml0:600,hc:60,na:0})),traceSupply:true});
 const input={points,tl,legs:drink.legs,portion:1};
 const original=structuredClone(drink.legs);
 const {marks,consumedMl,atMs}=hydrationProgress(input);
 assert.equal(hydrationReminders(input).length,1);
 assert.deepEqual(marks.map(m=>[m.bottle,m.quarter,m.ml,m.totalMl,m.capacity]),[
   [1,1,150,150,600],[1,2,300,300,600],[1,3,450,450,600],[1,4,600,600,600],[2,1,150,750,600]
 ]);
 for(const m of marks){
   assert.ok(Math.abs(m.ms-m.totalMl/350*3600000)<1e-6);
   assert.ok(Math.abs(m.d-m.ms/60000*200)<1e-6);
 }
 assert.equal(Math.round(consumedMl),881);
 assert.ok(Math.abs(atMs(144*60000)-840)<1e-6);
 assert.equal(atMs(tl.total),consumedMl);
 assert.ok(Math.abs(consumedMl+drink.supply.finishMl-1200)<1e-6);
 assert.deepEqual(drink.legs,original);
 for(const portion of [undefined,0]){
   const off=hydrationProgress({...input,portion});
   assert.deepEqual(off.marks,[]);
   assert.equal(off.consumedMl,consumedMl);
   assert.ok(Math.abs(off.atMs(144*60000)-840)<1e-6);
 }
});
test('Brífing: conserva medios bidones alcanzados al rellenar y en meta, incluso si hay una toma simultánea',()=>{
 const {legs}=drinkPlan(tl.total,{mlh:400,bottles:[{ml0:400,hc:0,na:0}],refills:[tl.total/2]});
 const plan=hydrationProgress({points,tl,legs,portion:2,meals:[{ms:tl.total/2}],water:[{ms:tl.total/2}]});
 assert.deepEqual(plan.marks,[
   {d:6000,ms:1800000,bottle:1,quarter:2,ml:200,totalMl:200,capacity:400},
   {d:12000,ms:3600000,bottle:2,quarter:2,ml:200,totalMl:400,capacity:400}
 ]);
 assert.equal(plan.consumedMl,400);
 const full=hydrationProgress({points,tl,portion:2,legs:drinkPlan(tl.total,{mlh:400,bottles:[{ml0:400,hc:0,na:0}]}).legs});
 assert.deepEqual(full.marks.map(m=>m.quarter),[2,4]);
 assert.equal(full.marks.at(-1).d,12000);
});
test('Brífing: acumula por carga entre tramos de esfuerzo y reinicia al cambiar de capacidad',()=>{
 const legs=[
   {id:5,ml0:400,ml:60,ms0:0,ms1:300000},
   {id:5,ml0:400,ml:80,ms0:300000,ms1:900000},
   {id:11,ml0:600,ml:150,ms0:1800000,ms1:2400000},
   {id:11,ml0:600,ml:150,ms0:2400000,ms1:3000000}
 ];
 const {marks,consumedMl,atMs}=hydrationProgress({points,tl,legs,portion:1});
 assert.equal(consumedMl,440);
 assert.deepEqual([-1,0,300000,600000,900000,1500000,1800000,2100000,3600000].map(atMs),
   [0,0,60,100,140,140,140,215,440]);
 assert.deepEqual(marks.map(m=>[m.bottle,m.quarter,m.ms,m.ml,m.totalMl]),[
   [1,1,600000,100,100],[2,1,2400000,150,290],[2,2,3000000,300,440]
 ]);
 const empty=hydrationProgress({points,tl,legs:[],portion:1});
 assert.deepEqual(empty.marks,[]);
 assert.equal(empty.consumedMl,0);
 assert.equal(empty.atMs(900000),0);
});
test('Brífing: un residuo por redondeo entre cargas no suma otro bidón',()=>{
 const legs=[
   {id:18,ml0:400,ml:100,ms0:0,ms1:900000},
   {id:19,ml0:400,ml:1e-10,ms0:900000,ms1:900000.000001},
   {id:22,ml0:400,ml:100,ms0:900000.000001,ms1:1800000}
 ];
 const {marks}=hydrationProgress({points,tl,legs,portion:1});
 assert.deepEqual(marks.map(m=>[m.bottle,m.quarter]),[[1,1],[2,1]]);
});
test('Brífing: el consumo termina al agotarse el agua, sin marcas después del último bidón',()=>{
 const {legs}=drinkPlan(tl.total,{mlh:800,bottles:[{ml0:400,hc:0,na:0}]});
 const {marks,consumedMl}=hydrationProgress({points,tl,legs,portion:1});
 assert.equal(consumedMl,400);
 assert.deepEqual(marks.map(m=>m.quarter),[1,2,3,4]);
 assert.equal(marks.at(-1).d,6000);
});
test('la pantalla v63 distingue cuartos, medios bidones y recargas con ambos orígenes de aviso',()=>{
 const plan=buildRacePlan(points,tl);
 const cues=[{type:'Q',d:1000},{type:'H',d:2000},{type:'W',d:3000}];
 for(const fitAlerts of [true,false]){
   const prefs={fields:[0,0],theme:'light',edge63:{fitAlerts,relief:0}};
   const decoded=decodeDisplay(encodeDisplay(plan,prefs,[],cues),plan);
   assert.deepEqual(decoded.cues,cues);
   assert.equal(decoded.requiredVersion,63);
   assert.equal(decoded.edge63.fitAlerts,fitAlerts);
 }
});
