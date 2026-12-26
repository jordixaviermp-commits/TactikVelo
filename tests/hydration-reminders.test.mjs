import test from 'node:test';
import assert from 'node:assert/strict';
import { hydrationReminders, reminderCoverage } from '../hydration-reminders.js';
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
