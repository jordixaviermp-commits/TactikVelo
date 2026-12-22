import test from 'node:test';
import assert from 'node:assert/strict';
import {smartBottles, bottlesFrom, drinkPlan, fuelPlan, fuelTotals, readProjectBackup, fuelLabel} from '../logic.js';
import {setRouteHabits, routeFoods, habitsSummary} from '../nutrition-habits.js';
import {applyEditor} from '../strategy-editors.js';

const hour = 3600000;
const base = {totalMs: 2 * hour, mlh: 600, ml: 600, holders: 2, gph: 90, naTarget: 400};

test('La carga es por bidón, aunque cambien el volumen, la duración o el clima', () => {
  for (const [ml, hours, tempC, n] of [[500, 1, 10, 2], [600, 1, 20, 1], [750, 3, 35, 2]]) {
    const options = {...base, ml, totalMs: hours * hour, tempC};
    const auto = smartBottles(options);
    const {bottles, why} = smartBottles({...options, bottleHc: 60});
    assert.equal(bottles.length, n);
    assert.deepEqual(bottles, auto.bottles.map(b => ({...b, hc: 60})));
    assert.equal(why.need, hours * base.mlh);
    assert.equal(why.hcL, 60000 / ml);
    assert.equal(why.hcH, 60 * base.mlh / ml);
    assert.equal(why.share, why.hcH / base.gph);
  }
});

test('Cero gramos es una opción explícita. Los ajustes ausentes o inválidos conservan el automático', () => {
  const auto = smartBottles(base);
  assert.ok(auto.bottles[0].hc > 0);
  for (const bottleHc of [null, undefined, '', '60', -1, 1.5, 251, NaN, Infinity]) {
    assert.deepEqual(smartBottles({...base, bottleHc}), auto);
  }
  for (const bottleHc of [0, 250]) {
    const {bottles, why} = smartBottles({...base, bottleHc});
    assert.ok(bottles.every(b => b.hc === bottleHc));
    assert.equal(why.hcH, bottleHc);
  }
});

// Recorrido llano de dos horas, un punto por minuto.
const points = Array.from({length: 121}, (_, i) => ({d: i * 500, es: 100}));
const times = points.map((_, i) => i * 60000);
const gel = {id: 'habitual', kind: 'gel', name: 'Gel de limón', hc: 30, na: 0, caf: 0};
function plan({gph = 60, bottleHc = 60, mlh = 600, holders = 2, refills = [], ...options} = {}) {
  const {bottles} = smartBottles({...base, gph, bottleHc, mlh, holders});
  const drink = drinkPlan(base.totalMs, {mlh, bottles: bottlesFrom(bottles), holders, refills,
    refill: {ml: 600, hc: 0, na: 0}});
  const meals = fuelPlan(points, times, {foods: [gel], drink, gph, ...options});
  const totals = fuelTotals(meals, {[gel.id]: gel}, base.totalMs, {drink, gph});
  return {meals, hc: totals.hc, drinkHc: drink.hcAt(base.totalMs)};
}

test('Se descuenta la bebida prevista sin añadir geles cuando ya cubre el objetivo', () => {
  const covered = plan({fullDrinkCredit: true});
  assert.equal(covered.hc, 120);
  assert.equal(covered.meals.length, 0);
  const mixed = plan({gph: 90, fullDrinkCredit: true});
  assert.equal(mixed.drinkHc, 120);
  assert.equal(mixed.hc, 180);
  assert.deepEqual(mixed.meals.flatMap(m => m.items), [{id: gel.id, n: 1}, {id: gel.id, n: 1}]);
  // El reparto anterior sigue reservando la mitad del objetivo para comida.
  assert.deepEqual(plan(), plan({fullDrinkCredit: false}));
  assert.ok(plan().meals.length > 0);
});

test('Los bidones parciales y el agua de las recargas cuentan únicamente lo bebido', () => {
  const partial = plan({mlh: 500, fullDrinkCredit: true});
  assert.equal(partial.drinkHc, 100);
  assert.equal(partial.hc - partial.drinkHc, gel.hc);
  const refill = plan({holders: 1, refills: [hour], fullDrinkCredit: true});
  assert.equal(refill.drinkHc, 60);
  assert.equal(refill.hc, 120);
  const water = plan({bottleHc: 0, fullDrinkCredit: true});
  assert.equal(water.drinkHc, 0);
  assert.ok(water.meals.length > 0);
  assert.deepEqual(water, plan({bottleHc: 0}));
});

const usual={ml:750,bottleHc:60,gels:[{name:"Gel d'estiu",hc:30},{name:'Limón',hc:25,on:false}]};
test('Los geles sustituyen solo la categoría gel en reparto libre. El perfil queda independiente',()=>{
  const stock=[gel,{id:'sal',kind:'sales',on:true},{id:'bar',kind:'solido',on:true}];
  const f={bottlesMode:'smart'};
  setRouteHabits(f,usual);
  const items=routeFoods(f,stock);
  assert.deepEqual(items.filter(q=>q.on).map(q=>q.id),['habit-0','sal','bar']);
  assert.equal(fuelLabel([{id:'habit-0',n:1,food:items[0]}],{}),'Geldes 30g');
  assert.match(habitsSummary(f),/60 g\/bidón · 750 ml · Gel d'estiu/);
  f.habits.gels[0].hc=45;
  assert.equal(usual.gels[0].hc,30);
  for(const key of ['hourOn','officialOnly','onlyStock'])assert.equal(routeFoods({...f,[key]:true},stock),stock);
  setRouteHabits(f,undefined);
  assert.equal(routeFoods(f,stock),stock);
  assert.equal(f.bottleSize,null);
});

test('Al fijar la cantidad de bidones, solo los nuevos toman los gramos habituales',()=>{
  const pickup={ml:500,hc:0,na:0,pick:{d:12000}};
  const s={fuel:{bottlesMode:'smart',bottles:[{ml:750,hc:30,na:50,auto:false},pickup]}};
  setRouteHabits(s.fuel,usual);
  assert.equal(applyEditor('nutrition',s,new URLSearchParams({gph:80,mode:'off',bottleMode:'fixed',count:2,ml:750})),null);
  assert.deepEqual(s.fuel.bottles.map(b=>b.hc),[30,60,0]);
  assert.deepEqual(s.fuel.bottles[2],pickup);
  setRouteHabits(s.fuel,{...usual,bottleHc:0});
  assert.deepEqual(s.fuel.bottles.map(b=>b.hc),[30,60,0]);
});

test('La copia conserva productos con apóstrofos y rechaza valores de mezcla o geles no válidos',()=>{
  const fuel={bottles:[],avoid:[],refills:[],bottlesMode:'smart'};
  setRouteHabits(fuel,usual);
  const read=()=>readProjectBackup(JSON.stringify({format:'tactikvelo-backup',version:1,
    routes:[{id:'r',name:'Prueba',at:10,pts:[[41,1],[42,1]]}],
    strategies:[{id:'r',start:10,stage:'plan',pace:{},wps:[],fuel}],plans:[],reports:[],calibration:[]}));
  assert.deepEqual(read().strategies[0].fuel.habits,fuel.habits);
  fuel.habits.bottleHc=300;
  assert.throws(read,/estrategia/);
  fuel.habits.bottleHc=60;
  fuel.habits.gels[0].hc=-1;
  assert.throws(read,/estrategia/);
});
