import test from 'node:test';
import assert from 'node:assert/strict';
import {usageSummary} from '../usage-dashboard.js';

const row = (day, channel, metric, total) => ({day, channel, metric, total});
const data = {
  today: '2026-03-31', since: '2026-02-01',
  accounts: 12, linked: 3, pending: 1, saved: 2,
  rows: [
    row('2026-03-01', 'directo', 'visita', 8),
    row('2026-03-02', 'directo', 'visita', 6),
    row('2026-03-24', 'anterior', 'visita', 5),
    row('2026-03-25', 'directo', 'visita', 4),
    row('2026-03-29', 'anterior', 'visita', 3),
    row('2026-03-29', 'anterior', 'vuelta', 2),
    row('2026-03-29', 'directo', 'visita', 1),
    row('2026-03-31', 'garmin', 'visita', 2),
    row('2026-03-31', 'garmin', 'vuelta', 1),
    row('2026-03-31', 'garmin', 'demo', 1),
    row('2026-03-29', 'directo', 'ruta', 4),
    row('2026-03-30', 'anterior', 'estrategia', 1),
    row('2026-03-31', 'directo', 'error_envio', 3),
    row('2026-03-25', 'servicio', 'alta', 6),
    row('2026-03-27', 'servicio', 'vinculo', 5),
    row('2026-03-30', 'servicio', 'envio', 2),
    row('2026-03-31', 'servicio', 'recibido', 1),
    row('2026-04-01', 'garmin', 'visita', 90)
  ]
};

test('Hoy, 7 y 30 días incluyen ambos extremos, con ceros y cambio de hora de Madrid', () => {
  const week = usageSummary(data);
  assert.deepEqual(week.days.map(d => d.visita), [4,0,0,0,4,0,2]);
  assert.deepEqual(week.days.map(d => d.vuelta), [0,0,0,0,2,0,1]);
  assert.deepEqual(week.web, {visita:10,vuelta:3,demo:1,ruta:4,estrategia:1,error_envio:3});
  const month = usageSummary(data,30);
  assert.equal(month.days.length,30);
  assert.equal(month.days[0].day,'2026-03-02');
  assert.equal(month.web.visita,21);
  const today = usageSummary(data,1);
  assert.deepEqual(today.days,[{day:'2026-03-31',visita:2,vuelta:1}]);
  assert.deepEqual(today.service,{alta:0,vinculo:0,envio:0,recibido:1});
  assert.deepEqual(today.current,week.current);
});

test('El origen solo afecta a la web. Las confirmaciones del Edge y las cuentas se mantienen aparte', () => {
  for (const [channel, visita, vuelta, demo, ruta, estrategia, error_envio] of [
    ['garmin',2,1,1,0,0,0], ['anterior',3,2,0,0,1,0], ['directo',5,0,0,4,0,3]
  ]) {
    const report = usageSummary(data,7,channel);
    assert.deepEqual(report.web,{visita,vuelta,demo,ruta,estrategia,error_envio});
    assert.deepEqual(report.service,{alta:6,vinculo:5,envio:2,recibido:1});
    assert.deepEqual(report.current,{accounts:12,linked:3,pending:1,saved:2});
    assert.equal(report.days.reduce((total,d) => total + d.visita,0),visita);
  }
});

test('El periodo empieza el día de activación aunque todavía no haya acciones', () => {
  const report = usageSummary({...data,since:'2026-03-30'},30);
  assert.deepEqual(report.days.map(d => d.day),['2026-03-30','2026-03-31']);
  assert.equal(report.web.ruta,0);
  const empty = usageSummary({...data,since:data.today,rows:[]},7);
  assert.deepEqual(empty.days,[{day:data.today,visita:0,vuelta:0}]);
  assert.equal(empty.current.saved,2);
  assert.equal(empty.service.recibido,0);
});

test('La serie excluye combinaciones de origen y acción inválidas', () => {
  const report = usageSummary({...data,rows:[
    row(data.today,'servicio','visita',11), row(data.today,'garmin','recibido',11),
    row(data.today,'todos','demo',11), row(data.today,'otro','vuelta',11),
    row(data.today,'directo','__proto__',11)
  ]});
  assert.ok(Object.values(report.web).every(n => n === 0));
  assert.ok(Object.values(report.service).every(n => n === 0));
});

test('Los valores desconocidos, texto arbitrario o fechas inválidas no se muestran como cifras', () => {
  for (const invalid of [
    {today:'2026-02-29'}, {since:'2026-04-01'}, {accounts:null}, {pending:-1},
    {linked:'<b>3</b>'}, {saved:1.2}, {rows:[row(data.today,'garmin','demo','1')]},
    {rows:[row('2026-03-31</span>','directo','visita',1)]}
  ]) assert.throws(() => usageSummary({...data,...invalid}));
  assert.throws(() => usageSummary(data,2));
  assert.throws(() => usageSummary(data,7,'servicio'));
});
