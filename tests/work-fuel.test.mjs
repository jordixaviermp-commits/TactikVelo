import test from 'node:test';
import assert from 'node:assert/strict';
import { distAtTime, fuelPlan, fuelTotals, FOODS_DEFAULT, timeline } from '../logic.js';
import { autoCadence, nextFuelAlert, scheduleFuel } from '../work-fuel.js';

const config = Object.freeze({enabled:true, mode:'kj', firstKj:240, everyKj:300,
  firstMin:25, everyMin:30, backupMin:35});
const minute = 60000;
const meals = n => Array.from({length:n}, (_, i) => ({ms:(20 + i * 30) * minute, items:[{id:'gel', n:i + 1}]}));
function route(w = [200,150,300], minutes = 30) {
  const points = Array.from({length:w.length + 1}, (_, i) => ({d:i * minutes * 400, es:200}));
  const t = Float64Array.from(points, (_, i) => i * minutes * minute);
  return {points, tl:{t, total:t.at(-1), seg:{w, dt:w.map(() => minutes * minute)}}};
}

test('kJ sigue cada tramo y arranca el siguiente umbral en la toma anterior', () => {
  const {points, tl} = route();
  const plan = scheduleFuel({points, tl, tomas:meals(3), config});
  assert.equal(plan.dynamic, true);
  assert.equal(plan.mode, 'kj');
  assert.equal(plan.count, 3);
  assert.deepEqual(plan.tomas.map(t => t.activeSec), [1200,3000,4300]);
  assert.deepEqual(plan.tomas.map(t => t.workKj), [240,540,840]);
  assert.deepEqual(plan.tomas.map(t => t.trigger), ['kj','kj','kj']);
  for (const t of plan.tomas) assert.equal(t.d, distAtTime(points, tl.t, t.ms));
  // El último tramo supera el umbral otra vez, aunque faltan menos de 35 min.
  assert.match(plan.reason, /última toma/);
});

test('no comprime avisos por exceso de trabajo ni inventa potencia al rodar a 0 W', () => {
  const plan = scheduleFuel({...route([500,0,0,0,0,200], 10), tomas:meals(2),
    config:{...config,firstKj:10,everyKj:10}});
  assert.deepEqual(plan.tomas.map(t => t.activeSec), [600,2700]);
  assert.deepEqual(plan.tomas.map(t => t.trigger), ['kj','backup']);
  assert.equal(plan.backupCount, 1);
  assert.equal(plan.tomas[1].workKj, 300);
  assert.match(plan.reason, /límite/);
});

test('reloj independiente de los vatios, los kJ, el mínimo y el respaldo', () => {
  const byTime = {...config, mode:'time', firstMin:7, everyMin:40};
  for (const w of [[0,0,0], [300,50,100], [NaN,0,NaN]]) {
    const plan = scheduleFuel({...route(w), tomas:meals(3), config:byTime});
    assert.deepEqual(plan.tomas.map(t => t.activeSec), [420,2820,5220]);
    assert.ok(plan.tomas.every(t => t.trigger === 'time'));
    assert.equal(plan.backupCount, 0);
  }
});

test('sin curva válida usa el reloj de respaldo y lo explica', () => {
  const {points, tl} = route([200,NaN,200]);
  for (const line of [tl, {t:tl.t}]) {
    const plan = scheduleFuel({points, tl:line, tomas:meals(3), config:{...config,backupMin:27}});
    assert.equal(plan.mode, 'time');
    assert.equal(plan.dynamic, true);
    assert.deepEqual(plan.tomas.map(t => t.activeSec), [1500,3120,4740]);
    assert.ok(plan.tomas.every(t => t.trigger === 'partial' && t.workKj === null));
    assert.match(plan.reason, /sin potencia/i);
  }
});

test('el reloj en marcha descuenta paradas concretas y repartidas, la hoja de ruta las incluye', () => {
  const {points} = route();
  for (const stopsMin of [0,9]) {
    const tl = timeline(points,{mode:'speed', flatKmh:24, dwells:[{d:4000,min:10},{d:14000,min:5}], stopsMin});
    const plan = scheduleFuel({points, tl, tomas:meals(2), config:{...config,mode:'time'}});
    assert.deepEqual(plan.tomas.map(t => t.activeSec), [1500,3300]);
    assert.deepEqual(plan.tomas.map(t => Math.round(t.d)), [10000,22000]);
    assert.deepEqual(plan.tomas.map(t => Math.round(t.ms / 1000)), stopsMin ? [2250,4530] : [2100,4200]);
    for (const t of plan.tomas) assert.ok(Math.abs(t.d - distAtTime(points, tl.t, t.ms)) < 0.001);
  }
});

test('si el umbral cae en una fuente se aplaza y la parada no acumula trabajo', () => {
  const {points, tl} = route();
  tl.t.dw = [{j:0, d:8000, ms:10 * minute}];
  for (let i=1; i<tl.t.length; i++) tl.t[i] += 10 * minute;
  const plan = scheduleFuel({points, tl, tomas:meals(2), config});
  const [a,b] = plan.tomas;
  assert.equal(a.moved, 'parada');
  assert.ok(a.ms > 30 * minute);
  assert.equal(a.ms - a.activeSec * 1000, 10 * minute);
  assert.ok(Math.abs(a.workKj - a.activeSec * 0.2) < 1e-8);
  assert.ok(Math.abs(b.workKj - a.workKj - 300) < 0.16);
});

test('desplaza la toma tras una bajada y mantiene la separación desde el aviso desplazado', () => {
  const {points, tl} = route(Array(9).fill(200),10);
  points[0].es = points[1].es = 600;
  const plan = scheduleFuel({points, tl, config:{...config, firstKj:180}, tomas:meals(2), terrain:'mtb'});
  const [a,b] = plan.tomas;
  assert.equal(a.moved, 'bajada');
  assert.ok(a.d > 8000);
  assert.equal(b.activeSec - a.activeSec, 1500);
  assert.equal(plan.delayedCount, 1);
});

test('si no cabe la secuencia completa o no hay terreno adecuado se mantiene el plan entero', () => {
  const tomas = meals(3);
  const tooLate = scheduleFuel({...route(), tomas, config:{...config,mode:'time',firstMin:30}});
  assert.equal(tooLate.dynamic, false);
  assert.equal(tooLate.tomas, tomas);
  assert.match(tooLate.reason, /meta/);
  const {points, tl} = route();
  points.forEach((p,i) => {p.es = 4000 - i * 1200;});
  const unsafe = scheduleFuel({points, tl, tomas, config});
  assert.equal(unsafe.dynamic, false);
  assert.equal(unsafe.tomas, tomas);
  assert.match(unsafe.reason, /tramo/);
});

test('no altera tomas manuales, hora tipo, paradas con comida, planes vacíos o desactivados', () => {
  for (const [tomas, settings] of [[meals(1),{enabled:false}], [meals(1),{hourOn:true}], [meals(1),{pattern:{}}],
    [meals(1),{manual:true}], [meals(1),{fixed:true}], [meals(2),{everyKj:0}],
    [[{station:''}],{}], [[{items:[{id:'avit'}]}],{}], [[{manual:true}],{}], [[{fixed:true}],{}], [[],{}]]) {
    const result = scheduleFuel({...route(), tomas, config:{...config,...settings}});
    assert.equal(result.tomas, tomas);
    assert.equal(result.dynamic, false);
    assert.ok(result.reason);
  }
});

test('el inventario automático, las sales, el agua y las cantidades se mantienen intactos', () => {
  const {points, tl} = route([200,200,200,200,200]);
  const foods = FOODS_DEFAULT.filter(f => ['gel','barrita','sales'].includes(f.id));
  const stock = {gel:6,barrita:5,sales:3};
  const drink = {hcAt:ms => ms / 1e6, naAt:ms => ms / 1e5};
  const tomas = fuelPlan(points, tl.t, {foods,stock,drink,autoCadence:false});
  tomas[0].items.push({id:'agua',n:1});
  const before = structuredClone(tomas);
  const plan = scheduleFuel({points, tl, tomas, config});
  assert.equal(plan.dynamic, true);
  assert.equal(plan.tomas.cadence, tomas.cadence);
  assert.deepEqual(tomas, before);
  assert.deepEqual(plan.tomas.map(t => t.items), before.map(t => t.items));
  assert.ok(plan.tomas.some(t => t.items.some(it => it.id === 'sales')));
  const byId = Object.fromEntries(FOODS_DEFAULT.map(f => [f.id,f]));
  const totals = list => fuelTotals(list, byId, tl.total, {drink});
  for (const k of ['hc','na','naSalts','naDrink','caf']) assert.equal(totals(plan.tomas)[k], totals(tomas)[k]);
  const short = scheduleFuel({points, tl, tomas:meals(1), config});
  assert.equal(short.count, 1);
  assert.match(short.reason, /última toma/);
});

test('simulador comparte el umbral, respeta bloqueos, descarta huecos y termina con el inventario', () => {
  const next = args => nextFuelAlert({config,count:2,elapsedSec:600,kj:240,...args});
  assert.equal(next({elapsedSec:599}).remainingSec, 1);
  assert.equal(next({elapsedSec:599}).due, false);
  assert.equal(next({blocked:true}).reason, 'blocked');
  assert.equal(next({blocked:true}).due, false);
  assert.equal(next({}).reason, 'kj');
  assert.equal(next({index:1, lastSec:600, lastKj:240, elapsedSec:1400, kj:400}).remainingKj, 140);
  for (const gap of [{partial:true},{kj:null},{kj:NaN}]) {
    const before = next({...gap,elapsedSec:1499});
    assert.equal(before.remainingKj, null);
    assert.equal(before.remainingSec, 1);
    assert.equal(before.due, false);
    const due = next({...gap,elapsedSec:1500});
    assert.equal(due.reason, 'partial');
    assert.equal(due.due, true);
  }
  assert.equal(next({kj:0,elapsedSec:1500}).due, false);
  assert.equal(next({kj:0,elapsedSec:2100}).reason, 'backup');
  assert.equal(next({index:1,kj:550,lastKj:250,lastSec:1500,elapsedSec:2300}).reason, 'kj');
  assert.equal(next({index:2}).reason, 'complete');
  assert.equal(next({index:2}).due, false);
  assert.equal(next({config:{...config,enabled:false}}).reason, 'off');
});

test('Con solo la modalidad, los intervalos reparten las tomas por toda la ruta', () => {
  const {points, tl} = route([200,150,300,180,220,160], 30);
  for (const mode of ['time','kj','adaptive']) {
    const next = autoCadence({points, tl, tomas:meals(5), config:{...config, mode, auto:true}});
    const plan = scheduleFuel({points, tl, tomas:meals(5), config:next});
    assert.equal(plan.dynamic, true, mode);
    assert.equal(plan.count, 5);
    const rest = 180 - plan.tomas.at(-1).activeSec / 60;
    assert.ok(rest > 5 && rest <= 45, mode + ' ' + rest);
    assert.doesNotMatch(plan.reason, /última toma/, mode);
  }
  const time = autoCadence({points, tl, tomas:meals(5), config:{...config, mode:'time', auto:true}});
  assert.deepEqual([time.firstMin, time.everyMin], [30, 30]);
  assert.equal(autoCadence({points, tl, tomas:meals(5), config}), config);
  assert.equal(autoCadence({points, tl, tomas:[], config:{...config, auto:true}}).everyKj, config.everyKj);
});

test('Sin potencia prevista, la modalidad por kJ se reparte por tiempo', () => {
  const {points, tl} = route([200,150,300,180], 30);
  delete tl.seg.w;
  const next = autoCadence({points, tl, tomas:meals(3), config:{...config, auto:true}});
  assert.equal(scheduleFuel({points, tl, tomas:meals(3), config:next}).mode, 'time');
});

test('Con todo el desnivel al principio, las tomas por kJ se adelantan respecto al reparto por tiempo', () => {
  // Una hora exigente al principio y dos suaves después.
  const {points, tl} = route([260,260,110,110,110,110], 30);
  const [kj, time] = ['kj','time'].map(mode => {
    const next = autoCadence({points, tl, tomas:meals(5), config:{...config, mode, auto:true}});
    return scheduleFuel({points, tl, tomas:meals(5), config:next});
  });
  const early = p => p.tomas.filter(t => t.activeSec <= 3600).length;
  assert.ok(kj.dynamic && time.dynamic);
  assert.ok(early(kj) > early(time), early(kj) + ' / ' + early(time));
  kj.tomas.forEach((t, i) => assert.ok(t.activeSec <= time.tomas[i].activeSec));
  // Nunca dos tomas a menos de 10 minutos.
  kj.tomas.forEach((t, i) => assert.ok(t.activeSec - (kj.tomas[i-1]?.activeSec || 0) >= 600));
});
