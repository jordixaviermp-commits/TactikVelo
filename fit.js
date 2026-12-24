// Escritor de archivos FIT de tipo «curso» (course): el track con sus puntos de curso (course_point) nativos,
// que el Garmin Edge o el Wahoo enseñan en «Próximos puntos» (Up Ahead) con su icono y aviso sonoro.
// Módulo puro (sin DOM): recibe puntos y avisos y devuelve los bytes. Perfil FIT 2.0, little-endian.

import { pointAt, timeAt } from './lib/track.js';

const FIT_EPOCH_S = 631065600;            // 1989-12-31T00:00:00Z en segundos Unix
const SEMI = 2 ** 31 / 180;               // grados → semicírculos
const INV8 = 0xff, INV16 = 0xffff, INV32 = 0xffffffff, INVS32 = 0x7fffffff;

/** Iconos de course_point del SDK de FIT (enum course_point). */
export const COURSE_POINT = { generic: 0, summit: 1, valley: 2, water: 3, food: 4, danger: 5, left: 6, right: 7, straight: 8, first_aid: 9, fourth_category: 10, third_category: 11, second_category: 12, first_category: 13, hors_category: 14, sprint: 15 };
/** Icono de una subida según su categoría (la misma escala que el resto de la app); sin categoría, «summit». */
export const CAT_ICON = { 4: 'fourth_category', 3: 'third_category', 2: 'second_category', 1: 'first_category', HC: 'hors_category' };

// CRC-16 de FIT (tabla de 16 entradas, como en el SDK)
const CRC_T = [0x0000, 0xcc01, 0xd801, 0x1400, 0xf001, 0x3c00, 0x2800, 0xe401, 0xa001, 0x6c00, 0x7800, 0xb401, 0x5000, 0x9c01, 0x8801, 0x4400];
export function fitCrc(bytes, crc = 0, from = 0, to = bytes.length) {
  for (let i = from; i < to; i++) {
    const b = bytes[i];
    let t = CRC_T[crc & 0xf]; crc = (crc >> 4) & 0x0fff; crc = crc ^ t ^ CRC_T[b & 0xf];
    t = CRC_T[crc & 0xf]; crc = (crc >> 4) & 0x0fff; crc = crc ^ t ^ CRC_T[(b >> 4) & 0xf];
  }
  return crc;
}

/** Nombre apto para un campo string de 16 bytes: ASCII sin acentos, como mucho 15 caracteres (el último byte es el 0). */
export function fitName(s, max = 15) {
  return String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\x20-\x7E]/g, '').replace(/\s+/g, ' ').trim().slice(0, max).trim();
}

/** Garmin indica 200 puntos de curso como límite habitual en Edge; sus propios giros también cuentan. */
export const MAX_COURSE_POINTS = 200;
/** Orden en que se conservan los avisos si no caben todos: el número más alto se quita antes. */
export const CP_RANK = { giro:0, plan:1, bebida:2, subida:3, muro:4, fuente:5 };

// El mismo orden y límite para el FIT, sus tiempos de paso y el simulador.
function selectCoursePoints(cps, total, maxCps = MAX_COURSE_POINTS) {
  const rank = c => c.rank ?? (confirmedTurn(c) ? CP_RANK.giro : CP_RANK.plan);
  return (cps || []).filter(c => Number.isFinite(c.d) && c.d >= 0 && c.d <= total + 1)
    .sort((a,b) => rank(a) - rank(b) || a.d - b.d).slice(0, maxCps).sort((a,b) => a.d - b.d);
}

const directionTypes = new Map([['IZQ','left'], ['DER','right'], ['RECTO','straight']]);
export function confirmedTurn(w) {
  return w.type === 'cruce' && directionTypes.has(w.turn) ? w.turn : null;
}

/** Solo los cruces confirmados pueden usar los identificadores de giro de Race Display. */
export function plannerCoursePoints(wps, total, raceId = null) {
  const linked = typeof raceId === 'string' && /^[A-Z0-9]{3}$/.test(raceId);
  const counts = new Map();
  for (const w of wps) {
    if (!confirmedTurn(w)) continue;
    const m = Math.round(w.d);
    counts.set(m, (counts.get(m) || 0) + 1);
  }
  const turns = [];
  const cps = selectCoursePoints(wps, total).map(w => {
    const { d, lat, lon } = w;
    const dir = confirmedTurn(w);
    if (dir && d > 0 && d < total && counts.get(Math.round(d)) === 1) {
      if (linked) turns.push({ d, dir });
      const name = linked ? `TV${raceId}-${dir}` : { IZQ:'Izquierda', DER:'Derecha', RECTO:'Recto' }[dir];
      return { d, lat, lon, name, type: directionTypes.get(dir) };
    }
    const name = fitName(w.name);
    const reserved = /^TV[A-Z0-9]{3}-(IZQ|DER|RECTO)/i.test(name);
    return { d, lat, lon, name: reserved ? 'P ' + name : name, type: w.ty || 'generic' };
  });
  return { cps, turns, omitted: wps.length - cps.length };
}

// tipos base: [código, tamaño]
const T = { enum: [0x00, 1], u8: [0x02, 1], u16: [0x84, 2], s32: [0x85, 4], u32: [0x86, 4], str16: [0x07, 16], u32z: [0x8c, 4] };

/** Define una clase de mensaje: [número de campo, tipo] por campo. */
const MSG = {
  file_id: { global: 0, fields: [[0, 'enum'], [1, 'u16'], [2, 'u16'], [3, 'u32z'], [4, 'u32']] },
  course: { global: 31, fields: [[4, 'enum'], [5, 'str16'], [6, 'u32z']] },
  lap: { global: 19, fields: [[253, 'u32'], [2, 'u32'], [3, 's32'], [4, 's32'], [5, 's32'], [6, 's32'], [7, 'u32'], [8, 'u32'], [9, 'u32'], [21, 'u16'], [22, 'u16']] },
  event: { global: 21, fields: [[253, 'u32'], [0, 'enum'], [1, 'enum'], [4, 'u8']] },
  record: { global: 20, fields: [[253, 'u32'], [0, 's32'], [1, 's32'], [2, 'u16'], [5, 'u32']] },
  course_point: { global: 32, fields: [[254, 'u16'], [1, 'u32'], [2, 's32'], [3, 's32'], [4, 'u32'], [5, 'enum'], [6, 'str16']] },
};

class Out {
  constructor() { this.a = []; }
  byte(b) { this.a.push(b & 0xff); }
  u16(v) { this.byte(v); this.byte(v >> 8); }
  u32(v) { v >>>= 0; this.byte(v); this.byte(v >> 8); this.byte(v >> 16); this.byte(v >> 24); }
  str(s, n) { for (let i = 0; i < n; i++) this.byte(i < s.length && i < n - 1 ? s.charCodeAt(i) : 0); }
}

/** Escribe la definición de un mensaje y devuelve una función que escribe sus datos con el tipo local indicado. */
function define(out, name, local) {
  const m = MSG[name];
  out.byte(0x40 | local); out.byte(0); out.byte(0); out.u16(m.global); out.byte(m.fields.length);
  for (const [num, ty] of m.fields) { out.byte(num); out.byte(T[ty][1]); out.byte(T[ty][0]); }
  return (vals) => {
    out.byte(local);
    m.fields.forEach(([, ty], i) => {
      const v = vals[i];
      if (ty === 'str16') out.str(v ?? '', 16);
      else if (ty === 'enum' || ty === 'u8') out.byte(v ?? INV8);
      else if (ty === 'u16') out.u16(v ?? INV16);
      else if (ty === 's32') out.u32(v ?? INVS32);
      else out.u32(v ?? INV32); // u32, u32z
    });
  };
}

const semi = (deg) => Math.round(deg * SEMI);

/** Selección del horario FIT. Conserva los tiempos de paso y representa cada parada
 * con dos registros en la misma coordenada (llegada y salida), incluso al simplificar.
 * El FIT sin compañero mantiene el exportador de navegación habitual. */
export function fitPlanSchedule(points, central, slow, mode='central', indices=null, anchors=[]) {
  if (!['central','slow','off'].includes(mode)) throw Error('Referencia FIT desconocida');
  if (!points || points.length < 2 || points[0].d !== 0 ||
      points.some((p,i) => !Number.isFinite(p.d) || (i && p.d < points[i-1].d)) ||
      points.at(-1).d <= 0) throw Error('Distancias del trayecto inválidas');
  if (indices && (indices[0] !== 0 || indices.at(-1) !== points.length-1 ||
      indices.some((k,i) => !Number.isInteger(k) || (i && k <= indices[i-1])))) throw Error('Simplificación del trayecto inválida');
  let selected = indices ? indices.map(i => points[i]) : points;
  if (mode === 'off') return { points: selected, tSec: null, withTime: false };
  const tl = mode === 'slow' ? slow : central;
  if (!tl?.t || tl.t.length !== points.length) throw Error('Horario de referencia no disponible');
  // Comprobar antes de simplificar: un punto erróneo podría desaparecer de la
  // selección y acabar convertido en un tiempo aparentemente válido.
  validateSchedule(tl.t, points.length);
  if (tl.total !== undefined && (!Number.isFinite(tl.total) || Math.abs(tl.total-tl.t.at(-1)) > 1)) {
    throw Error('La duración no coincide con el horario de referencia');
  }
  // Un FIT de navegación puede simplificar solo por geometría; uno con
  // compañero virtual también conserva quiebros temporales (error <= 10 s).
  if(indices){
    const keep=new Set(indices), stack=indices.slice(1).map((b,i)=>[indices[i],b]);
    const dw=tl.t.dw||[];
    const moving=points.map(p=>timeAt(points,tl.t,p.d)-dw.reduce((sum,w)=>sum+(w.d<p.d?w.ms:0),0));
    while(stack.length){
      const [a,b]=stack.pop(),span=points[b].d-points[a].d;
      if(span<=0||b-a<2)continue;
      let worst=-1,error=10000;
      for(let i=a+1;i<b;i++){
        const f=(points[i].d-points[a].d)/span;
        const err=Math.abs(moving[i]-moving[a]-(moving[b]-moving[a])*f);
        if(err>error){error=err;worst=i;}
      }
      if(worst>=0){keep.add(worst);stack.push([a,worst],[worst,b]);}
    }
    selected=[...keep].sort((a,b)=>a-b).map(i=>points[i]);
  }
  const end = points.at(-1).d, byD = new Map(selected.map(p => [p.d,p])), stops = new Map();
  for (const w of tl.t.dw || []) {
    if (!(w.d > 0 && w.d < end && w.ms > 0)) continue;
    if (!Number.isFinite(w.ms) || !Number.isFinite(w.d) || !Number.isInteger(w.j) ||
        !(points[w.j]?.d <= w.d && w.d < points[w.j+1]?.d)) throw Error('Parada fuera de su tramo');
    stops.set(w.d,(stops.get(w.d)||0)+w.ms);
    if (!byD.has(w.d)) byD.set(w.d,pointAt(points,w.d));
  }
  for(const d of anchors) if(Number.isFinite(d)&&d>0&&d<end&&!byD.has(d)) byD.set(d,pointAt(points,d));
  const result=[], tSec=[];
  for(const [d,p] of [...byD.entries()].sort((a,b)=>a[0]-b[0])){
    const arrival=timeAt(points,tl.t,d);
    result.push(p);tSec.push(arrival/1000);
    if(stops.has(d)){result.push({...p});tSec.push((arrival+stops.get(d))/1000);}
  }
  validateSchedule(tSec, result.length);
  return {points:result,tSec,withTime:true};
}

// Las horas de salida y llegada se comparten con el código TV1. Aceptamos
// tiempos iguales en puntos consecutivos y el ruido de redondeo de los cálculos.
function validateSchedule(times, n) {
  if (!times || times.length !== n || times[0] !== 0 || !(times[n-1] > 0)) throw Error('Horario de referencia inválido');
  for (let i=1; i<n; i++) {
    if (!Number.isFinite(times[i]) || times[i] < times[i-1] - 1e-8) throw Error('Horario de referencia inválido');
  }
}

/**
 * Curso FIT.
 *  name: nombre de la ruta (se recorta a 15 caracteres).
 *  points: [{ lat, lon, d (m acumulados), ele | es }].
 *  cps: [{ d (m sobre el track), name, type (clave de COURSE_POINT), lat?, lon? }]: los puntos de curso, en su coordenada y distancia
 *       (si no traen lat/lon se toman del track en `d`). Como mucho `maxCps` (200 por defecto); si no caben, se quitan antes los de `rank` más alto.
 *  tSec: segundos desde la salida de cada punto (mismo orden que `points`): el ritmo previsto. Sin él, 25 km/h constantes.
 *  withTime: true si el ritmo previsto es real (activa la capacidad «tiempo»: compañero virtual).
 *  baseUnixMs: instante de la salida en milisegundos Unix (una fecha pasada: Garmin rechaza las futuras).
 */
export function buildCourseFit({ name = 'Ruta', points, cps = [], tSec = null, withTime = false, baseUnixMs, maxCps = MAX_COURSE_POINTS, ascent = null, descent = null } = {}) {
  if (!points || points.length < 2) throw new Error('El track necesita al menos dos puntos');
  const n = points.length, total = points[n - 1].d;
  if (withTime) validateSchedule(tSec, n);
  const base = Math.round((baseUnixMs ?? Date.UTC(2020, 0, 1, 8)) / 1000) - FIT_EPOCH_S;
  const synth = (d) => (d / (25 / 3.6));
  const tAt = new Array(n);
  for (let i = 0; i < n; i++) tAt[i] = tSec && Number.isFinite(tSec[i]) ? tSec[i] : synth(points[i].d);
  for (let i = 1; i < n; i++) if (tAt[i] < tAt[i - 1]) tAt[i] = tAt[i - 1]; // nunca hacia atrás
  const idx = (d) => { let a = 0, b = n - 1; while (a < b) { const m = (a + b) >> 1; if (points[m].d < d) a = m + 1; else b = m; } return a; };
  const timeAtD = (d) => {
    const i = Math.max(1, idx(d)), p0 = points[i - 1], p1 = points[i], f = p1.d > p0.d ? Math.min(1, Math.max(0, (d - p0.d) / (p1.d - p0.d))) : 0;
    return tAt[i - 1] + (tAt[i] - tAt[i - 1]) * f;
  };
  const ele = (p) => (Number.isFinite(p.ele) ? p.ele : Number.isFinite(p.es) ? p.es : null);
  const alt = (p) => { const e = ele(p); return e === null ? null : Math.max(0, Math.min(0xfffe, Math.round((e + 500) * 5))); };
  const pos = (d) => { const i = idx(d), p0 = points[Math.max(0, i - 1)], p1 = points[i], f = p1.d > p0.d ? Math.min(1, Math.max(0, (d - p0.d) / (p1.d - p0.d))) : 0; return { lat: p0.lat + (p1.lat - p0.lat) * f, lon: p0.lon + (p1.lon - p0.lon) * f }; };

  const out = new Out();
  const tStart = base, tEnd = base + Math.round(tAt[n - 1]);
  // file_id (tipo 6 = course)
  define(out, 'file_id', 0)([6, 255, 0, 1, tStart]);
  const caps = 1 | 2 | 8 | 16 | (withTime ? 4 : 0); // processed | valid | distance | position | time
  define(out, 'course', 1)([2, fitName(name), caps]);
  const first = points[0], last = points[n - 1];
  define(out, 'lap', 2)([tEnd, tStart, semi(first.lat), semi(first.lon), semi(last.lat), semi(last.lon), Math.round(tAt[n - 1] * 1000), Math.round(tAt[n - 1] * 1000), Math.round(total * 100),
    Number.isFinite(ascent) ? Math.min(0xfffe, Math.round(ascent)) : null, Number.isFinite(descent) ? Math.min(0xfffe, Math.round(descent)) : null]);
  const ev = define(out, 'event', 3);
  ev([tStart, 0, 0, 0]);
  const rec = define(out, 'record', 4);
  for (let i = 0; i < n; i++) { const p = points[i]; rec([base + Math.round(tAt[i]), semi(p.lat), semi(p.lon), alt(p), Math.round(p.d * 100)]); }
  // puntos de curso: en su sitio del track, por orden de distancia
  const list = selectCoursePoints(cps, total, maxCps);
  if (list.length) {
    const cp = define(out, 'course_point', 5);
    list.forEach((c, i) => {
      const d = Math.min(c.d, total), p = Number.isFinite(c.lat) && Number.isFinite(c.lon) ? c : pos(d);
      cp([i, base + Math.round(timeAtD(d)), semi(p.lat), semi(p.lon), Math.round(d * 100), COURSE_POINT[c.type] ?? 0, fitName(c.name)]);
    });
  }
  ev([tEnd, 0, 4, 0]);

  // cabecera de 14 bytes (con su CRC) + datos + CRC del archivo
  const data = out.a, size = data.length;
  const head = new Out();
  head.byte(14); head.byte(0x20); head.u16(2132); head.u32(size); for (const ch of '.FIT') head.byte(ch.charCodeAt(0));
  const hb = new Uint8Array(head.a); head.u16(fitCrc(hb, 0, 0, 12));
  const all = new Uint8Array(14 + size + 2);
  all.set(head.a, 0); all.set(data, 14);
  const crc = fitCrc(all, 0, 0, 14 + size);
  all[14 + size] = crc & 0xff; all[15 + size] = crc >> 8;
  return all;
}
