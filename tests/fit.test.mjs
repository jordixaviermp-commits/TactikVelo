import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildCourseFit, fitPlanSchedule, fitCrc, fitName, COURSE_POINT, CAT_ICON, CP_RANK, MAX_COURSE_POINTS, plannerCoursePoints } from '../fit.js';
import { parseFIT, timeline, timeAt } from '../lib/track.js';
import { paceRange, conservativeTimeline, junctionPasses } from '../logic.js';

/** Decodificador mínimo: devuelve los mensajes [{ g (número global), v: [valores por campo en orden de definición] , f: {num: valor}}]. */
function decode(u8) {
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), hs = u8[0], size = dv.getUint32(4, true), defs = {}, out = [];
  let p = hs;
  while (p < hs + size) {
    const h = u8[p++], local = h & 0x0f;
    if (h & 0x40) { const g = dv.getUint16(p + 2, true), n = u8[p + 4]; p += 5; const fields = []; for (let i = 0; i < n; i++, p += 3) fields.push({ num: u8[p], size: u8[p + 1], type: u8[p + 2] }); defs[local] = { g, fields }; continue; }
    const d = defs[local], f = {};
    for (const x of d.fields) {
      if (x.type === 0x07) f[x.num] = new TextDecoder().decode(u8.subarray(p, p + x.size)).replace(/\0+$/, '');
      else if (x.size === 1) f[x.num] = u8[p];
      else if (x.size === 2) f[x.num] = dv.getUint16(p, true);
      else f[x.num] = x.type === 0x85 ? dv.getInt32(p, true) : dv.getUint32(p, true);
      p += x.size;
    }
    out.push({ g: d.g, f });
  }
  return out;
}
const pts = Array.from({ length: 50 }, (_, i) => ({ lat: 41.9 + i * 0.001, lon: 0.19 + i * 0.0015, d: i * 120, es: 400 + i * 3 }));

test('FIT curso: cabecera, CRC y mensajes obligatorios', () => {
  const u8 = buildCourseFit({ name: 'Ejemplo: Monzón – Alquézar', points: pts, cps: [{ d: 1200, name: 'Fuente del Pino', type: 'water' }] });
  assert.equal(String.fromCharCode(...u8.slice(8, 12)), '.FIT'); assert.equal(u8[0], 14);
  const dv = new DataView(u8.buffer), size = dv.getUint32(4, true);
  assert.equal(u8.length, 14 + size + 2, 'tamaño de datos = cabecera + datos + CRC');
  assert.equal(dv.getUint16(12, true), fitCrc(u8, 0, 0, 12), 'CRC de la cabecera');
  assert.equal(dv.getUint16(14 + size, true), fitCrc(u8, 0, 0, 14 + size), 'CRC del archivo');
  const m = decode(u8), by = (g) => m.filter((x) => x.g === g);
  assert.equal(by(0)[0].f[0], 6, 'file_id.type = course (6)');
  assert.equal(by(31)[0].f[5], 'Ejemplo: Monzon', 'nombre sin acentos y de 15 caracteres como mucho');
  assert.equal(by(31)[0].f[4], 2, 'deporte: ciclismo');
  assert.ok(by(19).length === 1 && by(20).length === 50 && by(21).length === 2, 'lap, un record por punto y dos eventos (inicio y fin)');
  assert.equal(by(19)[0].f[9], Math.round(pts[49].d * 100), 'distancia total del lap');
});

test('FIT curso: los records llevan posición, altitud y distancia, y el lector de la app los entiende', () => {
  const u8 = buildCourseFit({ name: 'Ruta', points: pts });
  const rec = decode(u8).filter((x) => x.g === 20);
  assert.equal(rec[10].f[0], Math.round(pts[10].lat * 2 ** 31 / 180)); assert.equal(rec[10].f[5], 10 * 120 * 100);
  assert.equal(rec[10].f[2] / 5 - 500, pts[10].es);
  for (let i = 1; i < rec.length; i++) assert.ok(rec[i].f[253] >= rec[i - 1].f[253], 'marcas de tiempo sin ir hacia atrás');
  const back = parseFIT(u8);
  assert.equal(back.points.length, 50); assert.equal(back.name, 'Ruta');
  assert.ok(Math.abs(back.points[7].lat - pts[7].lat) < 1e-6 && Math.abs(back.points[7].ele - pts[7].es) < 0.2);
});

test('FIT curso: puntos de curso nativos en su sitio, con icono, nombre de ≤15 caracteres y tope de 200', () => {
  const cps = [
    { d: 3000, name: 'Gel+Barr 65g con mucho texto', type: 'food' }, { d: 1200, name: 'Fuente Ñandú', type: 'water' },
    { d: 4500, name: 'Muro 14%', type: 'danger' }, { d: 600, name: 'Waypoint', type: 'generic' }, { d: 2400, name: 'Pto Alquézar', type: CAT_ICON[2] },
    { d: 5000, name: 'Cima', type: 'summit' },
  ];
  const u8 = buildCourseFit({ name: 'R', points: pts, cps });
  const cp = decode(u8).filter((x) => x.g === 32);
  assert.deepEqual(cp.map((x) => x.f[4] / 100), [600, 1200, 2400, 3000, 4500, 5000], 'por orden de distancia');
  assert.deepEqual(cp.map((x) => x.f[5]), [COURSE_POINT.generic, COURSE_POINT.water, COURSE_POINT.second_category, COURSE_POINT.food, COURSE_POINT.danger, COURSE_POINT.summit]);
  assert.deepEqual(cp.map((x) => x.f[254]), [0, 1, 2, 3, 4, 5], 'message_index correlativo');
  assert.ok(cp.every((x) => x.f[6].length <= 15), 'nombres de 15 caracteres como mucho'); assert.equal(cp[1].f[6], 'Fuente Nandu');
  const at = cp[1], p1 = pts[10]; // d = 1200 → punto 10
  assert.equal(at.f[2], Math.round(p1.lat * 2 ** 31 / 180), 'en la coordenada del track');
  const recAt = decode(u8).filter((x) => x.g === 20)[10]; assert.equal(at.f[1], recAt.f[253], 'con la misma marca de tiempo que el punto del track');
  const many = buildCourseFit({ name: 'R', points: pts, cps: Array.from({ length: 300 }, (_, i) => ({ d: i * 10, name: `p${i}`, type: 'generic' })) });
  assert.equal(decode(many).filter((x) => x.g === 32).length, 200);
});

test('FIT curso: ritmo previsto (compañero virtual) y capacidades', () => {
  const t = pts.map((p, i) => i * 40), base = Date.UTC(2020, 0, 1, 9, 0, 0);
  const u8 = buildCourseFit({ name: 'R', points: pts, tSec: t, withTime: true, baseUnixMs: base });
  const m = decode(u8), rec = m.filter((x) => x.g === 20), t0 = Math.round(base / 1000) - 631065600;
  assert.equal(rec[0].f[253], t0); assert.equal(rec[49].f[253] - rec[0].f[253], 49 * 40, 'el ritmo se conserva');
  assert.equal(m.find((x) => x.g === 31).f[6] & 4, 4, 'capacidad «tiempo» activada');
  const sin = buildCourseFit({ name: 'R', points: pts, baseUnixMs: base });
  assert.equal(decode(sin).find((x) => x.g === 31).f[6] & 4, 0, 'sin ritmo previsto, sin capacidad de tiempo');
  assert.ok(decode(sin).filter((x) => x.g === 20)[49].f[253] > t0, 'pero con marcas de tiempo válidas');
  assert.equal(fitName('Ñandú – Muro 14 %'), 'Nandu Muro 14 %'.slice(0, 15).trim());
  assert.throws(() => buildCourseFit({ name: 'R', points: [pts[0]] }), /dos puntos/);
});

test('Virtual Partner: central y conservador, paradas y anclas exactas incluso al simplificar', () => {
  const d=1350, a=1700, pts2=pts.map(p=>({...p,ele:p.es}));
  const central=timeline(pts2,{mode:'speed',flatKmh:25,dwells:[{d,min:4},{d,min:2}]}), slow=conservativeTimeline(central,paceRange(central,'gravel'));
  for(const [mode,tl] of [['central',central],['slow',slow]]){
    const schedule=fitPlanSchedule(pts2,central,slow,mode,[0,20,49],[a]);
    const records=decode(buildCourseFit({name:'VP',...schedule,cps:[{d,type:'generic',name:'Punto'}]}));
    const rec=records.filter(x=>x.g===20), stopped=rec.filter(x=>x.f[5]===d*100), t0=rec[0].f[253];
    assert.equal(stopped.length,2);
    assert.equal(stopped[1].f[253]-stopped[0].f[253],360);
    assert.equal(stopped[0].f[253]-t0,Math.round(timeAt(pts2,tl.t,d)/1000));
    assert.equal(rec.find(x=>x.f[5]===a*100).f[253]-t0,Math.round(timeAt(pts2,tl.t,a)/1000));
    assert.equal(rec.at(-1).f[253]-t0,Math.round(tl.total/1000));
    assert.equal(records.find(x=>x.g===32).f[1],stopped[0].f[253]);
    assert.equal(records.find(x=>x.g===31).f[6]&4,4);
  }
  assert.ok(slow.total>central.total);
  const off=fitPlanSchedule(pts2,central,slow,'off',[0,49]);
  assert.equal(off.tSec,null);
  assert.equal(off.points.length,2);
  assert.equal(decode(buildCourseFit({name:'Off',...off})).find(x=>x.g===31).f[6]&4,0);
  assert.throws(()=>fitPlanSchedule(pts2,central,null,'slow'),/no disponible/);
});

test('FIT rechaza un horario corrupto incluso si se simplifica la muestra afectada',()=>{
  const p=pts.slice(0,3), valid={t:[0,15000,30000],total:30000};
  for(const t of [[0,NaN,30000],[0,31000,30000],[10,15000,30000]]){
    assert.throws(()=>fitPlanSchedule(p,{t},null,'central',[0,2]),/Horario/);
    assert.throws(()=>buildCourseFit({points:p,tSec:t,withTime:true}),/Horario/);
  }
  assert.throws(()=>buildCourseFit({points:p,withTime:true}),/Horario/);
  assert.throws(()=>fitPlanSchedule(p,valid,null,'fast'),/Referencia/);
  assert.throws(()=>fitPlanSchedule(p,valid,null,'central',[0,1]),/Simplificación/);
  assert.throws(()=>fitPlanSchedule(p,{...valid,total:45000},null),/duración/);
  const t=[...valid.t]; t.dw=[{d:50,ms:60000,j:0}];
  assert.throws(()=>fitPlanSchedule(p,{t},null),/Horario/);
  t.dw[0].j=1;
  assert.throws(()=>fitPlanSchedule(p,{t},null),/Parada/);
  assert.equal(fitPlanSchedule(p,null,null,'off').withTime,false);
});

const junction = (d,turn) => ({type:'cruce', ty:'generic', name:'Pino', d, turn});
test('MTB · el giro confirmado conserva metros e icono en el FIT y se vincula al plan correcto', () => {
  const wps = [junction(2010,'RECTO'), junction(1237,'IZQ'), junction(1300,'DER'), {ty:'water',d:1290,name:'Fuente'}];
  const {cps,turns} = plannerCoursePoints(wps, pts.at(-1).d, '3P9');
  assert.deepEqual(turns, [{d:1237,dir:'IZQ'},{d:1300,dir:'DER'},{d:2010,dir:'RECTO'}]);
  const records = points => decode(buildCourseFit({points:pts, cps:points})).filter(m=>m.g===32).map(({f})=>[f[4]/100,f[5],f[6]]);
  assert.deepEqual(records(cps), [
    [1237,6,'TV3P9-IZQ'], [1290,3,'Fuente'], [1300,7,'TV3P9-DER'], [2010,8,'TV3P9-RECTO']
  ]);
  const plain=plannerCoursePoints(wps,pts.at(-1).d);
  assert.deepEqual(plain.turns, []);
  assert.deepEqual(records(plain.cps).map(r=>r[2]), ['Izquierda','Fuente','Derecha','Recto']);
});

test('MTB · ni los nombres reservados ni un cruce genérico o ambiguo activan flechas', () => {
  const total=pts.at(-1).d;
  const wps=[junction(100),junction(500,'INV'), junction(0,'DER'), junction(total,'IZQ'),
    junction(999.8,'IZQ'),junction(1000.2,'RECTO'),{name:' TV3P9-DÉR ', d:1500, ty:'water'},
    {...junction(1600,'DER'), name:'TV3P9-IZQ',type:'oficial'}];
  const {cps,turns} = plannerCoursePoints(wps,total,'3P9');
  assert.deepEqual(turns,[]);
  assert.equal(cps.length,wps.length);
  assert.ok(cps.every(w=>!/^TV3P9-/.test(fitName(w.name)) && ['water','generic'].includes(w.type)));
});

test('MTB · el simulador excluye giros descartados por distancia y límite FIT', () => {
  const wps=Array.from({length:199},(_,d)=>({d,ty:'food',name:'Gel'}));
  const {cps,turns,omitted}=plannerCoursePoints([junction(500,'DER'),junction(-1,'DER'),
    junction(NaN,'IZQ'),junction(6000,'IZQ'),junction(499,'RECTO'),...wps], pts.at(-1).d, 'ABC');
  assert.equal(cps.length,200);
  assert.equal(omitted,4);
  // Los giros se conservan antes que otros avisos, aunque estén más lejos.
  assert.deepEqual(turns,[{d:499,dir:'RECTO'},{d:500,dir:'DER'}]);
  assert.equal(cps.at(-1).name,'TVABC-DER');
});

test('MTB · proyecta un cruce entre vértices y distingue el regreso por el mismo sitio', () => {
  const track=[{lat:41,lon:1,d:0},{lat:41,lon:1.01,d:840},{lat:41,lon:1,d:1680}];
  assert.deepEqual(junctionPasses(track,41,1.0025).sort((a,b)=>a-b), [210,1470]);
  assert.deepEqual(junctionPasses(track,41,1.01),[840]);
  assert.deepEqual(junctionPasses([track[0],...track],41,1.005).sort((a,b)=>a-b),[420,1260]);
});

test('Si no caben todos los avisos se quitan primero los menos importantes, no los del final',()=>{
  const total=pts.at(-1).d, many=(n,rank,name,from)=>Array.from({length:n},(_,i)=>({d:from+i,rank,name,ty:'generic'}));
  const wps=[...many(80,CP_RANK.fuente,'Fuente',0),...many(30,CP_RANK.muro,'Muro',200),...many(30,CP_RANK.subida,'Subida',300),
    ...many(60,CP_RANK.bebida,'Beber',1000),...many(60,CP_RANK.plan,'Gel',4000),junction(total-1,'IZQ')];
  const {cps,omitted,turns}=plannerCoursePoints(wps,total,'ABC'),count=n=>cps.filter(c=>c.name===n).length;
  assert.equal(cps.length,MAX_COURSE_POINTS);
  assert.equal(omitted,wps.length-MAX_COURSE_POINTS);
  assert.deepEqual(['Gel','Beber','Subida','Muro','Fuente'].map(count),[60,60,30,30,19]);
  assert.equal(turns.length,1);
  assert.ok(cps.every((c,i)=>!i||c.d>=cps[i-1].d));
});
