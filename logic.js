// Planificador de ruta: reglas puras (sin DOM ni red) para poder probarlas con `node --test`.
// La lectura de tracks, las subidas y el modelo de marcha viven en lib/track.js (copia de shared/track.js del repositorio de origen; una prueba exige que sean iguales).
import { delayEffort, effortAt, effortDemand } from './drink-effort.js';
import { mtbTrailKey, validMtbSnapshot, validMtbComparison, validMtbDynamics } from './mtb-history.js';
import { validMotionSnapshot, validMotionComparison } from './motion-learning.js';
import { validContestSnapshot, validContestResult } from './engine-comparison.js';
import { normalizeHabits } from './rider-profile.js';
import { gearEffect, gearKey, paceGear } from './bike-setup.js';
import { limitLearning, haversine, bearing, parseGPX, parseFIT, buildTrack, cleanElevation, indexAt, pointAt, gradeAt, headingAt, powerFor, speedFor, TERRAIN, timeline, timeAt, findClimbs, decimate, gradeColor, distAtTime } from './lib/track.js';
export { haversine, bearing, parseGPX, parseFIT, buildTrack, cleanElevation, indexAt, pointAt, gradeAt, headingAt, powerFor, speedFor, TERRAIN, timeline, timeAt, findClimbs, decimate, gradeColor, distAtTime } from './lib/track.js';
const rad = (d) => (d * Math.PI) / 180;
const deg = (r) => (r * 180) / Math.PI;

/**
 * Detalle de una subida para organizar: pendiente por tramos (de 1 km, o de 500 m si es corta) y el
 * kilómetro y los 500 m más duros. Devuelve { splits: [{ d0, d1, grade }], hardest1k, hardest500 }.
 */
export function climbDetail(points, c) {
  const len = c.end - c.start, step = len >= 3000 ? 1000 : len >= 1200 ? 500 : Math.max(100, Math.round(len / 4 / 50) * 50);
  const splits = [];
  for (let d = c.start; d < c.end - 1; d += step) {
    const d1 = Math.min(c.end, d + step);
    if (d1 - d < step * 0.3 && splits.length) { const last = splits[splits.length - 1]; last.d1 = d1; last.grade = (pointAt(points, d1).es - pointAt(points, last.d0).es) / (d1 - last.d0); continue; }
    splits.push({ d0: d, d1, grade: (pointAt(points, d1).es - pointAt(points, d).es) / (d1 - d) });
  }
  const hardest = (w) => {
    if (len < w) return null;
    let best = null;
    for (let d = c.start; d + w <= c.end + 1; d += 50) { const g = (pointAt(points, Math.min(c.end, d + w)).es - pointAt(points, d).es) / w; if (!best || g > best.grade) best = { d0: d, d1: d + w, grade: g }; }
    return best;
  };
  return { splits, hardest1k: hardest(1000), hardest500: hardest(500) };
}

/** Puntos donde se consulta el tiempo: uno cada `step` m (como mucho `max`) más la llegada. */
export function samplePoints(points, { max = 40, minStep = 2000 } = {}) {
  const total = points[points.length - 1].d;
  const step = Math.max(minStep, total / (max - 1));
  const ds = [];
  for (let d = 0; d < total - step * 0.3; d += step) ds.push(d);
  ds.push(total);
  return ds.map((d) => ({ ...pointAt(points, d), heading: headingAt(points, d) }));
}

/**
 * Viento respecto a la marcha. `fromDeg`: de dónde viene (convenio meteorológico).
 * head > 0 = de cara, < 0 = a favor; cross = componente lateral.
 */
export function windRelative(headingDeg, fromDeg, speed, calm = 6) {
  const diff = ((fromDeg - headingDeg + 540) % 360) - 180; // -180..180, 0 = viene de frente
  const head = speed * Math.cos(rad(diff));
  const cross = speed * Math.sin(rad(diff));
  // por debajo de `calm` km/h el viento casi no se nota: «poco viento», venga de donde venga
  const kind = speed < calm ? 'poco' : Math.abs(diff) <= 45 ? 'cara' : Math.abs(diff) >= 135 ? 'favor' : 'lateral';
  return { head, cross, diff, kind, side: diff > 0 ? 'derecha' : 'izquierda' };
}

// Las horas de Open-Meteo están en segundos Unix. Las horas de paso, en ms.
// En una hora exacta basta esa muestra, aunque falte la anterior o la siguiente.
function hourlyRange(times, ms, clamp = false) {
  if (!times?.length || !Number.isFinite(ms) || !Number.isFinite(times[0]) || !Number.isFinite(times.at(-1))) return null;
  const s = ms / 1000;
  if (!clamp && (s < times[0] || s > times.at(-1))) return null;
  let hi = times.findIndex(t => t >= s);
  if (hi < 0) hi = times.length - 1;
  const lo = hi === 0 || times[hi] <= s ? hi : hi - 1;
  if (!Number.isFinite(times[lo]) || !Number.isFinite(times[hi])) return null;
  return {lo, hi, f: lo === hi ? 0 : (s - times[lo]) / (times[hi] - times[lo])};
}

function hourlyValue(values, range) {
  if (!range) return null;
  const a = values?.[range.lo], b = values?.[range.hi];
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  return a + (b - a) * range.f;
}

/** Interpolación para el motor de tiempos, que conserva los extremos fuera de la serie. */
export function interpHourly(times, values, ms) {
  return hourlyValue(values, hourlyRange(times, ms, true));
}

/** Racha máxima de la hora que termina en la marca de Open-Meteo: (hora − 1 h, hora]. */
export function gustAt(times, values, ms) {
  const range = hourlyRange(times, ms);
  if (!range || times[range.hi] - ms / 1000 >= 3600) return null;
  const gust = values?.[range.hi];
  return Number.isFinite(gust) && gust >= 0 ? gust : null;
}

/** Componentes de viento interpoladas, sin convertir direcciones ausentes en norte. */
function windVectorAt(times,dirs,speeds,ms,range = hourlyRange(times,ms,true)) {
  if(!range||!dirs||!speeds)return null;
  const {lo,hi,f}=range;
  if(![dirs[lo],dirs[hi],speeds[lo],speeds[hi]].every(Number.isFinite)||speeds[lo]<0||speeds[hi]<0)return null;
  const u=(1-f)*speeds[lo]*Math.sin(rad(dirs[lo]))+f*speeds[hi]*Math.sin(rad(dirs[hi]));
  const v=(1-f)*speeds[lo]*Math.cos(rad(dirs[lo]))+f*speeds[hi]*Math.cos(rad(dirs[hi]));
  return {speed:Math.hypot(u,v),dir:(deg(Math.atan2(u,v))+360)%360};
}

/** Dirección del viento interpolada como vector (evita que entre 350° y 10° salga 180°). */
export function interpDirection(times, dirs, speeds, ms) {
  const vector = windVectorAt(times, dirs, speeds, ms);
  if (!vector) return null;
  return vector.speed < 1e-6 ? interpHourly(times, dirs, ms) : vector.dir;
}


/** Código de tiempo WMO de Open-Meteo → icono y texto corto. */
export function weatherLabel(code) {
  if (code === null || code === undefined) return ['', ''];
  if (code === 0) return ['sun', 'Despejado'];
  if (code <= 2) return ['partly', 'Poco nuboso'];
  if (code === 3) return ['cloud', 'Cubierto'];
  if (code <= 48) return ['fog', 'Niebla'];
  if (code <= 57) return ['rain', 'Llovizna'];
  if (code <= 67) return ['rain', 'Lluvia'];
  if (code <= 77) return ['snow', 'Nieve'];
  if (code <= 82) return ['rain', 'Chubascos'];
  if (code <= 86) return ['snow', 'Chubascos de nieve'];
  return ['storm', 'Tormenta'];
}

/** URL de Open-Meteo para varios puntos a la vez, en hora UTC y con tiempos unix. */
export function forecastUrl(samples, fromMs, toMs, {soil = true} = {}) {
  const day = (ms) => new Date(ms).toISOString().slice(0, 10);
  const q = new URLSearchParams({
    latitude: samples.map((s) => s.lat.toFixed(3)).join(','),
    longitude: samples.map((s) => s.lon.toFixed(3)).join(','),
    hourly: 'temperature_2m,apparent_temperature,precipitation_probability,precipitation,weather_code,wind_speed_10m,wind_direction_10m,wind_gusts_10m,cloud_cover,relative_humidity_2m,dew_point_2m,uv_index,is_day'+(soil?',soil_moisture_0_to_1cm':''),
    temperature_unit: 'celsius', wind_speed_unit: 'kmh', timezone: 'GMT', timeformat: 'unixtime',
    start_date: day(fromMs - 3600000), end_date: day(toMs + 3600000),
  });
  return `https://api.open-meteo.com/v1/forecast?${q}`;
}

// Open-Meteo expresa el agua del primer centímetro en m³/m³ y la
// precipitación en mm de la hora que acaba en cada marca (incluye nieve).
const validSoil = value => Number.isFinite(value) && value >= 0 && value <= 1;
function soilMoisture(h,range){
  const series=h.soil_moisture_0_to_1cm;
  if(!validSoil(series?.[range.lo])||!validSoil(series?.[range.hi]))return null;
  return hourlyValue(series,range);
}
function previousRain(h,last){
  if(last<5)return null;
  let total=0;
  for(let i=last-5;i<=last;i++){
    const mm=h.precipitation?.[i];
    if(!Number.isFinite(mm)||mm<0||!Number.isFinite(h.time[i])||h.time[last]-h.time[i]!==3600*(last-i))return null;
    total+=mm;
  }
  return Math.round(total*100)/100;
}

/** Combina la respuesta de Open-Meteo con las horas de paso: el tiempo que hará en cada punto al pasar. */
export function weatherAlong(samples, etas, response) {
  const list = Array.isArray(response) ? response : [response];
  return samples.map((s, i) => {
    const h = list[i]?.hourly, eta = etas[i];
    const range = hourlyRange(h?.time, eta);
    if (!range) return { ...s, eta, outsideForecast: true };
    // Conservar la posición de cada muestra, sin completar huecos de varias horas.
    const covered = h.time[range.hi] - h.time[range.lo] <= 3600;
    const at = (k) => covered ? hourlyValue(h[k], range) : null;
    const wind = at('wind_speed_10m');
    const windVector = covered ? windVectorAt(h.time,h.wind_direction_10m,h.wind_speed_10m,eta,range) : null;
    const dir = windVector ? windVector.dir : null;
    const near = range.f <= .5 ? range.lo : range.hi;
    return {
      ...s, eta, temp: at('temperature_2m'), feels: at('apparent_temperature'), rainProb: at('precipitation_probability'),
      rain: at('precipitation'), code: covered ? h.weather_code?.[near] : null, outsideForecast: false,
      soil: covered ? soilMoisture(h,range) : null,
      rain6h: covered ? previousRain(h,range.lo) : null,
      wind: Number.isFinite(wind) && wind >= 0 ? wind : undefined, gust: gustAt(h.time,h.wind_gusts_10m,eta), windFrom: dir,
      clouds: at('cloud_cover'), hum: at('relative_humidity_2m'), dew: at('dew_point_2m'), uv: at('uv_index'), isDay: covered && h.is_day ? h.is_day[near] : null,
      rel: windRelative(s.heading, dir ?? 0, windVector?.speed ?? 0),
    };
  });
}

/** Categoría al estilo de las vueltas: longitud (m) × pendiente media (%). */
export function climbCategory(c) {
  const score = c.length * c.avg * 100;
  if (score >= 80000) return 'HC';
  if (score >= 64000) return '1';
  if (score >= 32000) return '2';
  if (score >= 16000) return '3';
  if (score >= 8000) return '4';
  return '';
}

/** Color de cada categoría (la misma escala en el perfil, el mapa y las tarjetas). */
export const CAT_COLOR = { '': '#9ccc65', 4: '#2e9e4f', 3: '#e6c229', 2: '#f08c2a', 1: '#d9342b', HC: '#8b1a1a' };
export const catLabel = (c) => (c === '' ? 'Sin categoría' : c === 'HC' ? 'Especial (HC)' : `${c}ª categoría`);
/** Filtros de la lista: todas; medianas y grandes (con categoría o ≥ 40 m de desnivel); solo grandes (con categoría). */
export function climbFilter(climbs, which) {
  if (which === 'todas') return climbs;
  return climbs.filter((c) => { const k = climbCategory(c); return which === 'grandes' ? k !== '' : k !== '' || c.gain >= 40; });
}


/**
 * Nota de una hora de salida (más baja = mejor): viento de cara, lluvia y salir o llegar de noche.
 * `wx`: resultado de weatherAlong; `dark`: minutos fuera de la luz del día.
 */
export function departureScore(wx, darkMin = 0) {
  if (!wx.length) return Infinity;
  let s = 0;
  for (const w of wx) {
    if (w.wind === undefined) continue;
    s += Math.max(0, w.rel.head) + 0.25 * Math.abs(w.rel.cross) + 0.15 * (w.rainProb ?? 0) + 8 * (w.rain ?? 0);
  }
  return s / wx.length + darkMin * 0.3;
}


/**
 * Terreno de cada minuto de la salida, para colocar tomas: pendiente y velocidad de ese minuto y del siguiente
 * (comer lleva uno o dos; vale el peor), clase y coste. Clases: 'ok' (de −3 % a +5 %), 'regular' (solo gel o bebida: de +5 a +8 %
 * o una bajada suave), 'malo' (bajada rápida o rampa de +8 a +12 %), 'prohibido' (bajada de más del −8 % o de 50 km/h,
 * o rampa de más del 12 %) y 'parada' (no avanzas: el mejor sitio). En gravel y MTB las bajadas se penalizan antes,
 * porque se va con las dos manos al manillar. `before`: en los 5–15 min siguientes empieza una subida larga (> 5 %);
 * 'puerto' si es de ≥150 m (5–30 min antes: llegar alimentado al puerto).
 * Devuelve [{ g, v, cls, cost, before }] indexado por minuto.
 */
export function terrainMinutes(points, t, { terrain = 'road' } = {}) {
  const total = t[t.length - 1], M = Math.max(0, Math.floor(total / 60000));
  const d = Array.from({ length: M + 3 }, (_, m) => distAtTime(points, t, m * 60000));
  const es = (x) => pointAt(points, x).es;
  const ed = d.map(es);
  const strict = terrain === 'gravel' || terrain === 'mtb';
  // carretera: una bajada suave (−3 a −5 %) a ≤45 km/h es buen sitio para comer rodando, con las manos libres; gravel y MTB siguen estrictos
  const downBad = strict ? -0.03 : -0.065, downBanned = strict ? -0.06 : -0.08, downSoft = strict ? -0.015 : -0.05;
  const vSoft = strict ? Infinity : 45, vBad = strict ? 40 : 47;
  // cada minuto se mide por tramos de 1 min: el actual y el siguiente, y vale el peor (comer lleva uno o dos minutos)
  const seg = (m) => {
    const d0 = d[Math.min(m, M + 2)], d1 = d[Math.min(m + 1, M + 2)], run = d1 - d0;
    if (run < 10) return { cls: 'parada', cost: -4, g: 0, v: 0 };
    const g = (es(d1) - es(d0)) / run, v = (run / 60) * 3.6;
    const fast = g < -0.01; // la velocidad solo cuenta en bajada: ir a 42 km/h en llano no es peligroso
    if (g <= downBanned || (fast && v > 50) || g > 0.12) return { cls: 'prohibido', cost: 600, g, v };
    if (g <= downBad || (fast && v > vBad) || g > 0.08) return { cls: 'malo', cost: 200, g, v };
    if (g < downSoft || g > 0.05 || (fast && v > vSoft)) return { cls: 'regular', cost: 32, g, v };
    return { cls: 'ok', cost: Math.abs(g) * 30 + (g < -0.02 ? 3 : 0), g, v };
  };
  const out = [];
  for (let m = 0; m <= M; m++) {
    const s0 = seg(m), s1 = seg(m + 1);
    const w = s0.cls === 'parada' && s1.cls === 'parada' ? s0 : s0.cls === 'parada' ? s1 : s1.cls === 'parada' ? s0 : s1.cost > s0.cost ? s1 : s0;
    let { cls, cost } = w;
    let before = false;
    // llegar alimentado al puerto: en los próximos 5–45 min hay una subida de ≥150 m y >4 % (los minutos premiados quedan de 5 a ~30 min antes de que empiece); comer entonces (en llano o rodando en bajada suave) vale más que esquivar
    if (cls === 'ok' && w.g < 0.02) {
      // se mide la subida desde el punto más bajo de la ventana, para que el llano previo no la diluya
      let lo = Infinity, lod = 0;
      for (let j = m + 5; j <= m + 45; j++) {
        const jj = Math.min(j, M + 2), ej = ed[jj];
        if (ej <= lo) { lo = ej; lod = d[jj]; }
        else if (ej - lo >= 150 && d[jj] - lod > 1500 && (ej - lo) / (d[jj] - lod) > 0.04) { before = 'puerto'; cost -= 20; break; }
      }
    }
    const a0 = d[Math.min(m + 5, M + 2)], a1 = d[Math.min(m + 15, M + 2)];
    if (!before && a1 - a0 > 200 && (es(a1) - es(a0)) / (a1 - a0) > 0.05 && cls === 'ok') { before = true; cost -= 8; }
    out.push({ g: w.g, v: w.v, cls, cost, before });
  }
  return out;
}

/** Terreno en el minuto `ms` (el más cercano) según `terrainMinutes`. */
export const terrainIn = (tm, ms) => tm[Math.max(0, Math.min(tm.length - 1, Math.round(ms / 60000)))];

/** Frase corta de por qué una toma no está donde tocaba. */
function terrainWhy(x) {
  const pc = Math.abs(Math.round(x.g * 100));
  if (x.g < 0 && (x.cls === 'malo' || x.cls === 'prohibido')) return `bajada${x.v > 40 ? ' rápida' : ''} del ${pc} %`;
  if (x.g > 0.05) return `subida del ${pc} %`;
  if (x.g < 0) return `bajada del ${pc} %`;
  return '';
}

/**
 * Horas de las tomas (minutos de la salida) para el reparto inteligente. Parte del reparto ideal (la primera a los
 * `firstMin`, luego cada `everyMin`, hasta `endGapMin` antes de llegar) y elige para cada toma el minuto que cuesta
 * menos (ver terrainMinutes), con los huecos entre tomas entre 0,6 y 1,4 veces `everyMin`. Programación dinámica
 * por tramos: las paradas con comida (`stations` con food mio, suyo o trae) son puntos fijos y cada tramo entre
 * ellas se resuelve por separado. Si un tramo no tiene solución, se queda con el reparto ideal.
 * Devuelve [{ ms, base, why, stuck }] (sin las tomas de las paradas: las añade stationTomas).
 */
export function smartTomaTimes(points, t, { everyMin = 30, firstMin = 25, endGapMin = 20, stations = [], terrain = 'road', tm = null } = {}) {
  const total = t[t.length - 1], E = everyMin, MU = 0.6, LAM = 0.08;
  const bfWhy = (x) => (x.before === 'puerto' ? 'antes del puerto: llegas con energía' : x.before ? 'antes de la subida' : '');
  const ideal = [];
  for (let ms = firstMin * 60000; ms <= total - endGapMin * 60000; ms += E * 60000) ideal.push(ms / 60000);
  // el último tramo no se queda sin comer: si tras la última toma ideal hay sitio hasta la última hora permitida, una más justo ahí
  const endM = total / 60000 - endGapMin;
  if (ideal.length && endM - ideal[ideal.length - 1] >= 0.6 * E) ideal.push(Math.floor(endM));
  if (!ideal.length && total > 45 * 60000) ideal.push(Math.round(total / 2 / 60000));
  if (!ideal.length) return [];
  const T = tm || terrainMinutes(points, t, { terrain });
  const Mmax = Math.max(10, Math.floor(total / 60000 - 10)); // la última, a 10 min de llegar como pronto
  const MG = Math.max(0.6 * E, 16);                          // junto a una parada: más que la ventana con que stationTomas la recoge
  const sts = stations.filter((x) => x.food === 'mio' || x.food === 'suyo' || x.food === 'trae').sort((a, b) => a.ms - b.ms);
  const left = ideal.slice();
  for (const st of sts) {
    let k = -1, best = 15;
    left.forEach((m, i) => { const dt = Math.abs(m - st.ms / 60000); if (dt <= best) { best = dt; k = i; } });
    if (k >= 0) left.splice(k, 1);
  }
  const inStop = (m) => sts.some((s) => m * 60000 > s.ms - 10 * 60000 && m * 60000 < s.ms + Math.max(0, +s.stop || 0) * 60000 + 10 * 60000);
  const bases = left.filter((m) => !inStop(m));
  const segs = [];
  let L = 0, aL = false;
  for (const st of sts) { segs.push({ L, R: st.ms / 60000, aL, aR: true }); L = st.ms / 60000 + Math.max(0, +st.stop || 0); aL = true; }
  segs.push({ L, R: total / 60000, aL, aR: false });
  const placed = [];
  for (const sg of segs) {
    const bs = bases.filter((m) => m > sg.L && m < sg.R);
    if (!bs.length) continue;
    const cand = bs.map((b) => [Math.max(sg.aL ? Math.ceil(sg.L + MG) : 10, Math.ceil(b - 0.7 * E)), Math.min(sg.aR ? Math.floor(sg.R - MG) : Mmax, Math.floor(b + 0.7 * E))]);
    let res = null;
    if (cand.every(([a, z]) => a <= z)) {
      const best = [], from = [];
      cand.forEach(([a, z], k) => {
        best[k] = []; from[k] = [];
        for (let m = a; m <= z; m++) {
          const base = bs[k], own = (T[m]?.cost ?? 0) + MU * Math.abs(m - base);
          if (k === 0) {
            const gap = m - sg.L;
            if (sg.aL && (gap > 1.4 * E || gap < MG)) { best[k].push(Infinity); from[k].push(-1); continue; }
            best[k].push(own + (sg.aL ? LAM * (gap - E) ** 2 : 0)); from[k].push(-1);
          } else {
            let bc = Infinity, bf = -1;
            const [pa] = cand[k - 1];
            for (let mp = pa; mp <= cand[k - 1][1]; mp++) {
              const gap = m - mp; if (gap < 0.6 * E || gap > 1.4 * E) continue;
              const c = best[k - 1][mp - pa] + LAM * (gap - E) ** 2;
              if (c < bc) { bc = c; bf = mp; }
            }
            best[k].push(bc + own); from[k].push(bf);
          }
        }
      });
      const K = cand.length, [la, lz] = cand[K - 1];
      let bm = -1, bc = Infinity;
      for (let m = la; m <= lz; m++) { const c = best[K - 1][m - la]; if (c < bc) { bc = c; bm = m; } }
      if (bm >= 0 && Number.isFinite(bc)) {
        res = []; let m = bm;
        for (let k = K - 1; k >= 0; k--) { res[k] = m; m = from[k][m - cand[k][0]]; }
      }
    }
    bs.forEach((b, k) => {
      const m = res ? res[k] : b, x = T[Math.max(0, Math.min(T.length - 1, m))], x0 = T[Math.max(0, Math.min(T.length - 1, b))];
      const bad = x.cls === 'malo' || x.cls === 'prohibido';
      placed.push({ ms: m * 60000, base: b * 60000, why: m !== b ? (terrainWhy(x0) || bfWhy(x)) : bfWhy(x), stuck: bad ? `sin sitio mejor: ${terrainWhy(x)}` : '', moved: m === b ? '' : x0.g < 0 && (x0.cls === 'malo' || x0.cls === 'prohibido' || x0.cls === 'regular') ? 'bajada' : x0.g > 0.05 ? 'rampa' : '' });
    });
  }
  return placed.sort((a, b) => a.ms - b.ms);
}

/**
 * Cadencia del reparto inteligente ajustada al tamaño de lo que llevas. Con unidades de 44 g a 80 g/h, «cada 30 min»
 * pide 0,9 unidades por toma. Se prueban cadencias de 5 en 5 min (entre 0,75 y 1,5 veces la pedida, 20 a 45 min), con
 * unidades enteras por toma, y gana la que más se acerca al objetivo (techo 45 min; 60 con ≤ 50 g/h de comida); las que no dividen la hora (35, 45…) pierden un
 * poco porque dejan horas con una toma y horas con dos. `foodGph`: g/h que van en comida (sin lo que da la bebida).
 */
export function unitCadence(foodGph, everyMin, unitHc) {
  if (!(foodGph >= 15) || !(unitHc > 0) || !(everyMin > 0)) return everyMin;
  // con poca comida por hora (≤ 50 g/h) una unidad entera cada 45 min ya es demasiado: el techo sube a 60 min
  const poca = foodGph <= 50, lo = Math.max(20, Math.round((0.75 * everyMin) / 5) * 5), hi = Math.min(poca ? 60 : 45, Math.round(((poca ? 2 : 1.5) * everyMin) / 5) * 5);
  if (lo > hi) return everyMin;
  let best = everyMin, bs = Infinity;
  for (let c = lo; c <= hi; c += 5) {
    const n = Math.max(1, Math.round((foodGph * c / 60) / unitHc)), rate = (n * unitHc * 60) / c;
    const score = Math.abs(rate - foodGph) / foodGph + (60 % c === 0 ? 0 : 0.08) + 0.002 * Math.abs(c - everyMin);
    if (score < bs - 1e-9) { bs = score; best = c; }
  }
  return best;
}

/**
 * Tomas de comida. Devuelve [{ ms, d, grams, moved, why?, stuck? }].
 * Manual: una cada `everyMin` (la primera a los `firstMin`), con lo que toca a `gph` g/h en ese intervalo.
 * Inteligente (`smart`): las horas salen de smartTomaTimes (reparto parejo que esquiva bajadas rápidas y rampas duras
 * mirando la pendiente real de cada minuto, y que prefiere comer antes de una subida larga) y los hidratos de toda la
 * salida (redondeados a 10 g) van a partes iguales.
 */
export function feedingPlan(points, t, { gph = 90, everyMin = 30, firstMin = 25, smart = false, endGapMin = 20, stations = [], terrain = 'road' } = {}) {
  const total = t[t.length - 1];
  const at = (ms) => distAtTime(points, t, ms);
  if (!smart) {
    const out = [];
    const each = Math.round((gph * everyMin) / 60);
    for (let ms = firstMin * 60000; ms < total - 10 * 60000; ms += everyMin * 60000) out.push({ ms, d: at(ms), grams: each, moved: '' });
    return out;
  }
  const sm = smartTomaTimes(points, t, { everyMin, firstMin, endGapMin, stations, terrain });
  if (!sm.length) return [];
  const totalGrams = Math.round((gph * total) / 3600000 / 10) * 10;
  const grams = Math.max(5, Math.round(totalGrams / sm.length / 5) * 5);
  return sm.map((x) => ({ ms: x.ms, d: at(x.ms), grams, moved: x.moved, why: x.why, stuck: x.stuck }));
}

const xmlEsc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Fecha fija y pasada para las horas de paso del .gpx: Garmin Connect rechaza las fechas futuras. */
export const GPX_TIME_BASE_DAY = [2020, 0, 1];
/** La misma hora del día de la salida, pero el 1 de enero de 2020 (hora local). */
export function pastStart(startMs) {
  const d = new Date(startMs), [y, m, day] = GPX_TIME_BASE_DAY;
  return new Date(y, m, day, d.getHours(), d.getMinutes(), d.getSeconds()).getTime();
}
/**
 * GPX con el track y los waypoints [{lat, lon, name, desc, sym}]. Si se dan `startMs` y `t`, cada punto lleva
 * su hora de paso en <time> (para el «compañero virtual»), pero con fecha pasada: se conserva la hora del
 * día y el tiempo entre puntos (el ritmo), y Garmin Connect no da error por fecha futura.
 */
export function toGPX(name, points, waypoints = [], { startMs = null, t = null } = {}) {
  const base = startMs !== null && t ? pastStart(startMs) : null;
  const time = (i) => (base !== null ? `<time>${new Date(base + t[i]).toISOString().replace(/\.\d{3}Z$/, 'Z')}</time>` : '');
  return `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="TactikVelo" xmlns="http://www.topografix.com/GPX/1/1">
<metadata><name>${xmlEsc(name)}</name></metadata>
${waypoints.map((w) => `<wpt lat="${w.lat.toFixed(6)}" lon="${w.lon.toFixed(6)}"><name>${xmlEsc(w.name)}</name>${w.desc ? `<desc>${xmlEsc(w.desc)}</desc>` : ''}<sym>${xmlEsc(w.sym || 'Flag, Blue')}</sym></wpt>`).join('\n')}
<trk><name>${xmlEsc(name)}</name><trkseg>
${points.map((p, i) => `<trkpt lat="${p.lat.toFixed(6)}" lon="${p.lon.toFixed(6)}"><ele>${(p.ele ?? p.es).toFixed(1)}</ele>${time(i)}</trkpt>`).join('\n')}
</trkseg></trk>
</gpx>
`;
}

/** Punto del track más cercano a (lat, lon). Devuelve la distancia acumulada en ese punto. */
export function nearestD(points, lat, lon) {
  let best = 0, bd = Infinity;
  const k = Math.cos(rad(lat));
  for (const p of points) {
    const dd = (p.lat - lat) ** 2 + ((p.lon - lon) * k) ** 2;
    if (dd < bd) { bd = dd; best = p.d; }
  }
  return best;
}

/**
 * Proyecta el toque sobre los tramos, también en GPX con pocos vértices.
 * Si dos pasos separados pasan por el mismo cruce, ofrece ambos kilómetros.
 */
export function junctionPasses(points, lat, lon) {
  const scale = 111195, k = Math.cos(rad(lat));
  const options = [];
  let min = Infinity;
  for (let i=1;i<points.length;i++) {
    const a=points[i-1], b=points[i];
    const x=(a.lon-lon)*k*scale, y=(a.lat-lat)*scale;
    const dx=(b.lon-a.lon)*k*scale, dy=(b.lat-a.lat)*scale;
    const len2=dx*dx+dy*dy;
    if (!len2) continue;
    const t=Math.max(0,Math.min(1,-(x*dx+y*dy)/len2));
    const off=Math.hypot(x+t*dx,y+t*dy);
    if(off>min+8) continue;
    min=Math.min(min,off);
    const d=a.d+t*(b.d-a.d);
    const prev=options.at(-1);
    if (!prev || d-prev.d>25) options.push({d,off});
    else if (off<prev.off) { prev.d=d; prev.off=off; }
  }
  if(!options.length) return [nearestD(points,lat,lon)];
  return options.filter(q=>q.off===min || q.off<=Math.min(25,min+8))
    .sort((a,b)=>a.off-b.off).map(q=>Math.round(q.d));
}

// ---------- Altitud del modelo del terreno fuera de España (Open-Meteo, Copernicus DEM 90 m) ----------
/**
 * Puntos donde pedir la altitud del terreno: uno cada `step` m (como mucho `max`).
 * Open-Meteo cuenta cada punto como una llamada y el plan gratuito admite 600 por minuto (que también
 * gasta la previsión), así que no se piden más de 500: hasta 50 km, uno cada 100 m; más allá, más espaciados.
 */
export function demSamples(points, { step = 100, max = 500 } = {}) {
  const total = points[points.length - 1].d;
  const st = Math.max(step, total / (max - 1));
  const out = [];
  for (let d = 0; d < total; d += st) out.push(pointAt(points, d));
  out.push({ ...points[points.length - 1] });
  return out.map((p) => ({ lat: p.lat, lon: p.lon, d: p.d }));
}
/** URLs de Open-Meteo para esas muestras, de 100 en 100 (lo que admite cada petición). */
export function demUrls(samples) {
  const urls = [];
  for (let i = 0; i < samples.length; i += 100) {
    const part = samples.slice(i, i + 100);
    urls.push(`https://api.open-meteo.com/v1/elevation?latitude=${part.map((p) => p.lat.toFixed(5)).join(',')}&longitude=${part.map((p) => p.lon.toFixed(5)).join(',')}`);
  }
  return urls;
}
/** ¿Es el error de Open-Meteo por pasarse del límite de llamadas por minuto? */
export function isMinuteLimit(status, reason) {
  return status === 429 && /minutely/i.test(reason || '');
}
/** Altitud del terreno en cada punto del track, interpolando entre las muestras. */
export function applyDem(points, samples, elevs) {
  let j = 0;
  return points.map((p) => {
    while (j < samples.length - 2 && samples[j + 1].d < p.d) j++;
    const a = samples[j], b = samples[j + 1] || a;
    const f = b.d === a.d ? 0 : Math.max(0, Math.min(1, (p.d - a.d) / (b.d - a.d)));
    return elevs[j] + ((elevs[j + 1] ?? elevs[j]) - elevs[j]) * f;
  });
}

// ---------- Fuentes de agua (OpenStreetMap, Overpass) ----------
/**
 * Consulta de Overpass para las fuentes de agua potable cerca de la ruta: por rectángulos que cubren la
 * ruta en trozos de unos 40 km (más un margen de ~600 m), buscando por etiqueta, que es lo más rápido para
 * el servidor. Las que quedan a más de `radius` m las quita después parseFountains. Incluye fuentes,
 * grifos y manantiales marcados como potables.
 */
export function fountainsQuery(points, { chunk = 40000 } = {}) {
  const total = points[points.length - 1].d, boxes = [];
  for (let d0 = 0; d0 < total; d0 += chunk) {
    let s = 90, w = 180, n = -90, e = -180;
    for (let d = d0; d <= Math.min(total, d0 + chunk); d += 200) {
      const p = pointAt(points, d);
      s = Math.min(s, p.lat); n = Math.max(n, p.lat); w = Math.min(w, p.lon); e = Math.max(e, p.lon);
    }
    const mLat = 0.006, mLon = 0.006 / Math.max(0.2, Math.cos(rad((s + n) / 2)));
    boxes.push(`${(s - mLat).toFixed(4)},${(w - mLon).toFixed(4)},${(n + mLat).toFixed(4)},${(e + mLon).toFixed(4)}`);
  }
  const tags = ['["amenity"="drinking_water"]["access"!="private"]', '["amenity"="fountain"]["drinking_water"="yes"]',
    '["man_made"="water_tap"]["drinking_water"!="no"]', '["natural"="spring"]["drinking_water"="yes"]', '["amenity"="water_point"]',
    // y, en la misma consulta, lo que da nombre a los puertos: collados, picos y pueblos
    '["mountain_pass"="yes"]["name"]', '["natural"="saddle"]["name"]', '["natural"="peak"]["name"]',
    '["place"="village"]["name"]', '["place"="hamlet"]["name"]', '["place"="town"]["name"]', '["place"="city"]["name"]'];
  return `[out:json][timeout:60];(\n${boxes.flatMap((b) => tags.map((t) => `node${t}(${b});`)).join('\n')}\n);out body;`;
}
/** ¿Es un punto de agua potable? (la consulta también trae collados, picos y pueblos para los nombres de los puertos) */
export function isWater(t = {}) {
  if (['no','private'].includes(t.access) || t.drinking_water === 'no' || t.disused === 'yes') return false;
  return t.amenity === 'drinking_water' || (t.amenity === 'fountain' && t.drinking_water === 'yes')
    || (t.man_made === 'water_tap' && t.drinking_water !== 'no') || (t.natural === 'spring' && t.drinking_water === 'yes') || t.amenity === 'water_point';
}
/** Solo proponer puntos próximos, utilizables y anteriores al primer déficit. */
export function refillCandidates(sources, avoid, before = Infinity, used = []) {
  return sources.filter(f => f.d > 0 && f.d < before && f.off <= 150 && !f.unsure &&
    !avoid(f.d) && !used.some(d => Math.abs(f.d-d)<300));
}
/** Fuentes de la respuesta de Overpass que quedan a menos de `radius` m: con su km de ruta y lo que hay que desviarse. */
export function parseFountains(json, points, { radius = 500 } = {}) {
  const seen = new Set();
  const out = [];
  for (const el of json?.elements || []) {
    if (el.type !== 'node' || seen.has(el.id) || !isWater(el.tags)) continue;
    seen.add(el.id);
    const d = nearestD(points, el.lat, el.lon);
    const p = pointAt(points, d);
    const off = haversine(p.lat, p.lon, el.lat, el.lon);
    if (off > radius) continue;
    const t = el.tags || {};
    const kind = t.natural === 'spring' ? 'Manantial' : t.man_made === 'water_tap' ? 'Grifo' : t.amenity === 'water_point' ? 'Punto de agua' : 'Fuente';
    out.push({ id: el.id, lat: el.lat, lon: el.lon, d, off, name: t.name || t['name:es'] || t['name:ca'] || '', kind,
      unsure: (t.drinking_water !== 'yes' && !(t.amenity === 'drinking_water' && !t.drinking_water))
        || (!!t.seasonal && t.seasonal !== 'no') || (!!t.access && !['yes','public','permissive'].includes(t.access)) });
  }
  return out.sort((a, b) => a.d - b.d);
}

/**
 * Dureza de la ruta en puntos: 1 por cada 10 m de desnivel, 1 por cada 2 km y 5 más por cada km de
 * rampa por encima del 8 % (medida en tramos de 100 m). Devuelve { points, label, steepKm }.
 */
export function difficulty(track) {
  const P = track.points, total = track.distance;
  let steep = 0;
  for (let d = 0; d + 100 <= total; d += 100) if ((pointAt(P, d + 100).es - pointAt(P, d).es) / 100 > 0.08) steep += 100;
  const points = Math.round(track.gain / 10 + total / 2000 + (steep / 1000) * 5);
  const label = points < 40 ? 'Muy suave' : points < 80 ? 'Suave' : points < 130 ? 'Moderada' : points < 200 ? 'Exigente' : points < 300 ? 'Muy exigente' : 'Extrema';
  return { points, label, steepKm: steep / 1000 };
}

// ---------- Superficie del camino (OpenStreetMap) ----------
const PAVED = new Set(['asphalt', 'paved', 'concrete', 'concrete:plates', 'concrete:lanes', 'paving_stones', 'sett', 'chipseal', 'metal', 'wood', 'cobblestone']);
const UNPAVED = new Set(['unpaved', 'gravel', 'fine_gravel', 'compacted', 'dirt', 'earth', 'ground', 'grass', 'sand', 'mud', 'pebblestone', 'rock', 'woodchips', 'grass_paver']);
/** Clase de firme de un camino de OpenStreetMap: carretera, pista o sendero. */
export function surfaceClass(tags = {}) {
  const h = tags.highway || '', sf = (tags.surface || '').split(';')[0];
  if (PAVED.has(sf)) return ['path', 'footway', 'bridleway', 'steps'].includes(h) && sf === 'wood' ? 'sendero' : 'carretera';
  if (['path', 'footway', 'bridleway', 'steps'].includes(h)) return 'sendero';
  if (h === 'track') return tags.tracktype === 'grade1' ? 'carretera' : 'pista';
  if (UNPAVED.has(sf)) return 'pista';
  if (h === 'cycleway') return 'carretera';
  return 'carretera';
}
// OSM distingue mtb:scale (llano y bajada, 0–6) de mtb:scale:uphill (subida, 0–5).
// Con varios valores («1;2») cuenta el más difícil. sac_scale es de senderismo.
function mtbScale(raw,max) {
  const grades = String(raw ?? '').split(';').map(v=>/^\s*([0-6])[+-]?\s*$/.exec(v)?.[1]).filter(v=>v!=null&&+v<=max);
  return grades.length ? ['flow','normal','technical'][Math.max(...grades)] || 'veryTechnical' : '';
}
// Hipótesis inicial de rodadura respecto al sendero medio. Variaciones menores
// que entre dos clases de sendero, sin deducir un grado técnico del material.
const TRAIL_ROLLING = Object.freeze({compacted:-.001, fine_gravel:-.0005, gravel:.0003, rock:.0008, mud:.0012});
export function trailRolling(material) {
  return Object.hasOwn(TRAIL_ROLLING,material) ? TRAIL_ROLLING[material] : 0;
}
/** Conserva los dos grados para resolver el sentido con la altitud activa,
 * incluso si se cambia de modelo de terreno después de guardar el mapa. */
export function trailDetails(tags={}) {
  if(surfaceClass(tags)!=='sendero')return null;
  const scale=mtbScale(tags['mtb:scale'],6), up=mtbScale(tags['mtb:scale:uphill'],5), smooth=tags.smoothness;
  const general=['excellent','good','intermediate'].includes(smooth)?'flow':smooth==='horrible'?'technical':
    ['very_horrible','impassable'].includes(smooth)?'veryTechnical':'';
  const material=(tags.surface||'').split(';')[0];
  if(!scale&&!up&&!general&&!trailRolling(material))return null;
  return {q:scale||general, ...(scale||up?{uphill:up||general}:{}), ...(trailRolling(material)?{material}:{})};
}
// Un 2 % deja margen a las pequeñas oscilaciones del perfil en llano.
// En las cachés antiguas faltaba uphill. Un valor vacío en las nuevas
// indica una subida sin grado propio, aunque el descenso esté clasificado.
export function trailLevel(row,grade) {
  return grade>=.02 && row?.uphill!=null ? row.uphill : row?.q || '';
}
/** Dificultad declarada, sin inferirla del material. En pista manda smoothness y después tracktype. */
export function wayDifficulty(tags = {}) {
  const cls = surfaceClass(tags), smooth = tags.smoothness || '';
  if (cls === 'sendero') return trailDetails(tags)?.q || '';
  if (cls !== 'pista') return '';
  if (['horrible', 'very_horrible', 'impassable'].includes(smooth)) return 'broken';
  if (smooth) return smooth === 'very_bad' ? 'rough' : '';
  return { grade4: 'rough', grade5: 'broken' }[tags.tracktype] || '';
}
/** Trozos de la ruta (de unos `size` m) que se consultan por separado. */
export function surfaceChunks(points, size = 30000) {
  const total = points[points.length - 1].d, n = Math.max(1, Math.round(total / size)), out = [];
  for (let k = 0; k < n; k++) out.push([(k / n) * total, ((k + 1) / n) * total]);
  return out;
}
/** Consulta de Overpass: los caminos a menos de 20 m de la ruta entre d0 y d1, con su forma. */
export function surfaceQuery(points, d0, d1, topology=false) {
  // un punto cada ~120 m (como mucho 300): la consulta es más ligera y el margen de 30 m cubre las curvas
  const n = Math.min(300, Math.max(2, Math.ceil((d1 - d0) / 120) + 1)), line = [];
  for (let k = 0; k < n; k++) { const p = pointAt(points, d0 + ((d1 - d0) * k) / (n - 1)); line.push(`${p.lat.toFixed(5)},${p.lon.toFixed(5)}`); }
  return `[out:json][timeout:90];way["highway"](around:30,${line.join(',')});out ${topology?'body':'tags'} geom;`;
}

/**
 * Lee la respuesta de Overpass: devuelve { json } si son datos válidos, o { error, retry } con la causa en
 * palabras (servidor ocupado, consulta demasiado larga o respuesta que no son datos) y si vale la pena
 * volver a intentarlo en unos segundos.
 */
export function readOverpass(status, text) {
  if (status === 429) return { error: 'el servidor está ocupado (demasiadas consultas)', retry: true };
  if (status === 504 || status === 502 || status === 503) return { error: `el servidor no ha podido atender la consulta (${status})`, retry: true };
  if (status >= 400) return { error: `el servidor ha respondido con un error (${status})`, retry: false };
  let json;
  try { json = JSON.parse(text); } catch {
    const t = String(text || '').trim();
    if (/rate_limited|too many requests/i.test(t)) return { error: 'el servidor está ocupado (demasiadas consultas)', retry: true };
    if (/timeout|timed out/i.test(t)) return { error: 'la consulta ha tardado demasiado', retry: true };
    return { error: `la respuesta no son datos (empieza por «${t.slice(0, 40).replace(/\s+/g, ' ')}»)`, retry: false };
  }
  if (json && typeof json.remark === 'string' && /runtime error|timed out|out of memory/i.test(json.remark)) {
    return { error: /timed out/i.test(json.remark) ? 'la consulta ha tardado demasiado' : 'el servidor no ha podido terminar la consulta', retry: true };
  }
  return { json };
}
/**
 * Firme a lo largo de la ruta entre d0 y d1: cada `step` m se busca el camino más cercano (a menos de
 * 25 m) que vaya en la misma dirección que la ruta (así un cruce no se confunde con la carretera).
 * Devuelve tramos [{ d0, d1, cls }] con cls carretera, pista, sendero o '' (desconocido).
 * `quality` (opcional): tramos { d0, d1, q, uphill?, material? }. q vacío indica grado desconocido.
 */
export function matchSurface(points, ways, d0, d1, { step = 50, maxDist = 25, quality = null } = {}) {
  const lat0 = points[0].lat, kx = 111320 * Math.cos(rad(lat0)), ky = 110540;
  const segs = [];
  for (const w of ways || []) {
    const g = w.geometry || [], cls = surfaceClass(w.tags);
    const q = quality && (cls==='sendero' ? trailDetails(w.tags) : {q:wayDifficulty(w.tags)});
    for (let i = 1; i < g.length; i++) {
      const ax = g[i - 1].lon * kx, ay = g[i - 1].lat * ky, bx = g[i].lon * kx, by = g[i].lat * ky;
      segs.push({ ax, ay, bx, by, cls, q, ang: Math.atan2(bx - ax, by - ay), minx: Math.min(ax, bx) - maxDist, maxx: Math.max(ax, bx) + maxDist, miny: Math.min(ay, by) - maxDist, maxy: Math.max(ay, by) + maxDist });
    }
  }
  const out = [];
  const push = (a, b, cls) => { const last = out[out.length - 1]; if (last && last.cls === cls && Math.abs(last.d1 - a) < 1e-6) last.d1 = b; else out.push({ d0: a, d1: b, cls }); };
  for (let d = d0; d < d1; d += step) {
    const dm = Math.min(d1, d + step), mid = (d + dm) / 2;
    const p = pointAt(points, mid), px = p.lon * kx, py = p.lat * ky;
    const q1 = pointAt(points, Math.max(0, mid - 30)), q2 = pointAt(points, Math.min(points[points.length - 1].d, mid + 30));
    const head = Math.atan2((q2.lon - q1.lon) * kx, (q2.lat - q1.lat) * ky);
    let best = '', bestQ = '', bd = Infinity;
    for (const s of segs) {
      if (px < s.minx || px > s.maxx || py < s.miny || py > s.maxy) continue;
      const vx = s.bx - s.ax, vy = s.by - s.ay, L2 = vx * vx + vy * vy || 1;
      const t = Math.max(0, Math.min(1, ((px - s.ax) * vx + (py - s.ay) * vy) / L2));
      let dist = Math.hypot(px - (s.ax + t * vx), py - (s.ay + t * vy));
      const dAng = Math.abs(((s.ang - head + 3 * Math.PI) % (2 * Math.PI)) - Math.PI); // 0 = misma dirección o contraria
      const off = Math.min(dAng, Math.PI - dAng);
      if (off > 0.6) dist += 40; // casi perpendicular: es un cruce
      if (dist < bd) { bd = dist; best = s.cls; bestQ = s.q; }
    }
    push(d, dm, bd <= maxDist ? best : '');
    if (quality && (bestQ?.q || bestQ?.uphill || bestQ?.material) && bd <= maxDist) {
      const last = quality.at(-1);
      if (last && last.q===bestQ.q && last.uphill===bestQ.uphill && last.material===bestQ.material && Math.abs(last.d1 - d) < 1e-6) last.d1 = dm;
      else quality.push({ d0: d, d1: dm, ...bestQ });
    }
  }
  return out;
}
/** Reparto en % de la distancia: { carretera, pista, sendero, '' }. */
export function surfaceShare(segs, total) {
  const r = { carretera: 0, pista: 0, sendero: 0, '': 0 };
  for (const s of segs) r[s.cls] += s.d1 - s.d0;
  for (const k of Object.keys(r)) r[k] = total ? r[k] / total : 0;
  return r;
}

// ---------- Avituallamiento: despensa de alimentos y plan por toma ----------
/**
 * Alimentos por defecto (valores orientativos, cada uno los cambia por los de su marca).
 * kind: gel, solido, bebida (bidón), sales, cafeina. hc g, na mg, caf mg, ml. abbr: nombre corto (≤ 6) para el Garmin.
 */
export const FOODS_DEFAULT = [
  { id: 'gel', name: 'Gel', abbr: 'Gel', icon: '⚡', kind: 'gel', hc: 25, na: 50, caf: 0, ml: 0 },
  { id: 'gelcaf', name: 'Gel con cafeína', abbr: 'GelCaf', icon: '☕', kind: 'gel', hc: 25, na: 50, caf: 75, ml: 0 },
  { id: 'gomi', name: 'Gominolas (bolsita)', abbr: 'Gomi', icon: '🍬', kind: 'gel', hc: 30, na: 20, caf: 0, ml: 0 },
  { id: 'barrita', name: 'Barrita energética', abbr: 'Barr', icon: '🍫', kind: 'solido', hc: 40, na: 60, caf: 0, ml: 0 },
  { id: 'barsal', name: 'Barrita salada', abbr: 'BarSal', icon: '🥨', kind: 'solido', hc: 25, na: 250, caf: 0, ml: 0 },
  { id: 'platano', name: 'Plátano', abbr: 'Platan', icon: '🍌', kind: 'solido', hc: 25, na: 0, caf: 0, ml: 0 },
  { id: 'datil', name: 'Dátiles (2)', abbr: 'Datil', icon: '🌴', kind: 'solido', hc: 32, na: 0, caf: 0, ml: 0 },
  { id: 'orejon', name: 'Orejones (5)', abbr: 'Orejon', icon: '🍑', kind: 'solido', hc: 20, na: 0, caf: 0, ml: 0 },
  { id: 'casero', name: 'Bocadillo o pastel de arroz', abbr: 'Bocata', icon: '🥪', kind: 'solido', hc: 40, na: 300, caf: 0, ml: 0 },
  { id: 'fsecos', name: 'Frutos secos (puñado)', abbr: 'FSecos', icon: '🥜', kind: 'solido', hc: 6, na: 0, caf: 0, ml: 0 },
  { id: 'sales', name: 'Pastilla de sales', abbr: 'Sales', icon: '🧂', kind: 'sales', hc: 0, na: 250, caf: 0, ml: 0 },
  { id: 'cafe', name: 'Pastilla de cafeína', abbr: 'Cafe', icon: '💊', kind: 'cafeina', hc: 0, na: 0, caf: 100, ml: 0 },
  { id: 'agua', name: 'Agua', abbr: 'Agua', icon: '💧', kind: 'bebida', hc: 0, na: 0, caf: 0, ml: 500 },
  { id: 'isot', name: 'Bebida isotónica', abbr: 'Isot', icon: '🥤', kind: 'bebida', hc: 30, na: 300, caf: 0, ml: 500 },
  { id: 'bebener', name: 'Bebida energética', abbr: 'BebEn', icon: '🧃', kind: 'bebida', hc: 60, na: 400, caf: 0, ml: 500 },
];

/** Clave del icono de línea de un alimento (la interfaz ya no pinta emojis): por tipo, y el agua con su gota. */
export function foodGlyph(food) {
  if (!food) return 'fork';
  if (food.id === 'agua') return 'drop';
  switch (food.kind) {
    case 'gel': return 'bolt';
    case 'bebida': return 'bottle';
    case 'sales': case 'cafeina': return 'pill';
    default: return 'fork';
  }
}

/** Lo que se bebe por hora (ml) según la temperatura media: orientativo, cada uno puede poner el suyo. */
export const drinkPerHour = (tempC) => { const r = fluidRange(tempC, 'normal'); return r ? r.mid : 500; };

// Balance opcional de líquido y HC. Observa los cambios de existencias del
// simulador, sin decidir qué bidón se bebe, se rellena o se entrega.
function supplyTrace() {
  const events = [];
  let before = null, refill = null;
  const volume = b => Math.max(0, b?.ml || 0);
  const carbs = b => volume(b) * (b?.kh || 0);
  // Elimina solo el error numérico junto a un entero. No redondear las
  // fracciones de cada bidón antes de hacer el balance.
  const clean = x => Math.abs(x - Math.round(x)) < 1e-8 ? Math.round(x) : x;
  return {
    startRefill(ms, stock) {
      if (before) return; // dos referencias al mismo relleno
      before = stock.slice();
      refill = {ms, kind: 'refill', ml: 0, hc: 0, leftMl: 0, leftHc: 0};
      events.push(refill);
    },
    pick(ms, bottle, old, index) {
      // Si coincide con un relleno, se entrega el bidón tal como llegó.
      // Los bidones nuevos se añaden al final y no forman parte de before.
      const out = old && before ? before.splice(index, 1)[0] || old : old;
      events.push({ms, kind: 'pick', ml: bottle.ml0, hc: bottle.hc || 0,
        leftMl: clean(volume(out)), leftHc: clean(carbs(out))});
    },
    endPoint(stock) {
      if (!before) return;
      before.forEach((old, i) => {
        const full = stock[i];
        const same = Math.abs((old.kh || 0) - (full.kh || 0)) < 1e-10 &&
          Math.abs((old.kn || 0) - (full.kn || 0)) < 1e-10;
        if (!same) {
          refill.leftMl += volume(old);
          refill.leftHc += carbs(old);
        }
        refill.ml += volume(full) - (same ? volume(old) : 0);
        refill.hc += carbs(full) - (same ? carbs(old) : 0);
      });
      for (const key of ['ml', 'hc', 'leftMl', 'leftHc']) refill[key] = clean(refill[key]);
      before = null;
    },
    finish(stock) {
      return {events, finishMl: clean(stock.reduce((n, b) => n + volume(b), 0)),
        finishHc: clean(stock.reduce((n, b) => n + carbs(b), 0))};
    }
  };
}

/**
 * Bebida a lo largo de la salida: se bebe a `mlh` ml/h; los bidones (cada uno con su contenido, por ml)
 * se vacían uno tras otro y en cada relleno (ms) se llenan todos con `refill` (un alimento de tipo bebida).
 * Devuelve { hcAt(ms) (g de HC bebidos hasta ms), naAt(ms), runOut (ms en que se acaba el líquido o null),
 *   carried (ml que caben), need (ml para toda la salida) }.
 * `effort` (drink-effort.js): reparte ese consumo por tramos sin cambiar el total.
 * `traceSupply` añade `supply` con las aportaciones (ml, hc), los restos
 * entregados o sustituidos (leftMl, leftHc) y lo que llega a meta.
 */
export function drinkPlan(total, { mlh = 500, bottles = [], refills = [], refill = null, holders: hold = null, effort = null, traceSupply = false } = {}) {
  const trace = traceSupply ? supplyTrace() : null;
  const mean = mlh / 3600000; // ml por ms
  // bidón fresco: lleno, con lo suyo por ml (así se puede dejar a medias y seguir luego)
  let uid = 0;   // cada llenado es un bidón distinto: así se sabe cuánto dura cada uno
  const fresh = (b) => { const kh = b.ml0 ? b.hc / b.ml0 : 0, kn = b.ml0 ? b.na / b.ml0 : 0; return { id: ++uid, ml: b.ml0, ml0: b.ml0, kh, kn, bkh: kh, bkn: kn, src: 'start' }; };   // bkh/bkn: lo que lleva el hueco «al salir»
  const start = bottles.filter((b) => !(b.pickMs > 0)), picks = bottles.filter((b) => b.pickMs > 0 && b.pickMs < total);
  const holders = Number.isFinite(hold) && hold > 0 ? hold : (start.length || picks.length);          // sitios en la bici: un bidón que coges con todos llenos sustituye al más vacío
  const legs = [];
  let ms = 0, runOut = null, stock = start.map((b) => fresh(b));
  // refrescar los bidones que llevas y coger los de ruta; en el mismo punto, primero se rellena y luego se coge
  const evs = [...refills.filter((r) => r > 0 && r < total).map((t) => ({ ms: t, k: 0 })), ...picks.map((b) => ({ ms: b.pickMs, k: 1, b })),
    ...(effort || []).filter((e) => e.from > 0 && e.from < total).map((e) => ({ ms: e.from, k: 2 }))].sort((x, y) => x.ms - y.ms || x.k - y.k);
  let next = 0;
  while (ms < total) {
    const ev = next < evs.length ? evs[next] : null, left = ev ? ev.ms : total;
    const rate = mean * (effort ? effortAt(effort, (ms + left) / 2) : 1);
    for (const b of stock) {
      if (ms >= left) break;
      const dur = Math.min(left - ms, b.ml / rate);
      if (dur > 0) { const leg = { ms0: ms, ms1: ms + dur, hc: b.kh * rate, na: b.kn * rate, id: b.id, src: b.src, ml0: b.ml0, ml: dur * rate }; legs.push(leg); b.ml -= dur * rate; b.last = leg; leg.empty = b.ml < 0.5; ms += dur; }
    }
    // Una igualdad de volumen puede dejar una fracción de microsegundo por redondeo.
    if (left - ms > (effort ? 1 : 1e-6) && runOut === null) runOut = ms;
    ms = left;
    if (ev) {
      if (ev.k === 0) {
        trace?.startRefill(ms, stock);
        for (const b of stock) if (b.last && !b.last.empty) b.last.ends = 'relleno';
        stock = stock.map((b) => ({ id: ++uid, src: 'refill', ml: b.ml0, ml0: b.ml0, bkh: b.bkh, bkn: b.bkn, kh: refill ? refill.hc / (refill.ml || 500) : b.bkh, kn: refill ? refill.na / (refill.ml || 500) : b.bkn }));
      } else if (ev.k === 1) {
        const nb = fresh(ev.b);
        nb.src = 'pick';
        let k = -1;
        if (stock.length >= holders && stock.length) {
          k = 0;
          stock.forEach((x, i) => { if (x.ml < stock[k].ml) k = i; });
          nb.bkh = stock[k].bkh;
          nb.bkn = stock[k].bkn;
          if (stock[k].last && !stock[k].last.empty) stock[k].last.ends = 'cambio';
        }
        trace?.pick(ms, ev.b, stock[k], k);
        if (k >= 0) stock.splice(k, 1);
        stock.push(nb);
      }
      next++;
      if (trace && evs[next]?.ms !== ms) trace.endPoint(stock);
    }
  }
  const sum = (key, t) => legs.reduce((a, l) => a + l[key] * Math.max(0, Math.min(t, l.ms1) - l.ms0), 0);
  const carried = start.reduce((a, b) => a + b.ml0, 0), picked = picks.reduce((a, b) => a + b.ml0, 0);
  return { hcAt: (t) => sum('hc', t), naAt: (t) => sum('na', t), runOut, carried, picked, capacity: carried + picked, need: mlh * total / 3600000, legs, holders, over: Math.max(0, start.length - holders), ...(trace ? {supply: trace.finish(stock)} : {}) };
}
/** Demanda y déficit previstos por intervalo entre suministros, usando el tiempo de reloj conservador.
 * points: eventos con ms (llegada), d y nombre, incluyendo fuentes, paradas y bidones recogidos.
 */
export function waterLegRequirements(total, mlh, points, drink, bottleMl, effort = null) {
  const events = [...points].filter(p=>p.ms>0 && p.ms<total).sort((a,b)=>a.ms-b.ms);
  events.push({ms:total,name:'Meta'});
  const out=[]; let from=0;
  for (const p of events) {
    if (p.ms<=from) continue;
    const needMl = effortDemand(effort,mlh,from,p.ms);
    const covered = (drink.legs||[]).reduce((a,l)=>a+(l.ms1>l.ms0 ? l.ml*Math.max(0,Math.min(p.ms,l.ms1)-Math.max(from,l.ms0))/(l.ms1-l.ms0):0),0);
    out.push({...p,from,needMl,bottles:Math.ceil(needMl/Math.max(1,bottleMl)),missingMl:Math.max(0,needMl-covered)});
    from=p.ms;
  }
  return out;
}

/** Bidones sueltos [{ ml, hc, na, pick? }] (hc en g y na en mg de todo el bidón) listos para drinkPlan. `msAt(d)` da la hora a la que pasas por el km d: un bidón con `pick: { d }` se coge allí en vez de salir contigo. */
export const bottlesFrom = (list, msAt = null) => (list || []).map((b) => ({ ml: +b.ml || 0, ml0: +b.ml || 0, hc: Math.max(0, +b.hc || 0), na: Math.max(0, +b.na || 0), pickMs: msAt && b.pick && b.pick.d > 0 ? msAt(b.pick.d) : null }));
/** Sodio automático de un bidón: unos 10 mg por gramo de hidratos (como la isotónica de fábrica); 0 si es agua. */
export const autoNa = (hc) => Math.round((+hc || 0) * 10);
/**
 * Pasa el formato antiguo (bottlesN × bottleMl con una bebida `drink`) a la lista de bidones, una sola vez.
 * Conserva el sodio real de la bebida; si la bebida ya no existe, queda en agua. Devuelve F.
 */
export function migrateBottles(F, byId) {
  if (Array.isArray(F.bottles)) return F;
  const n = Math.max(0, Math.min(6, Number.isFinite(+F.bottlesN) ? +F.bottlesN : 2)), ml = +F.bottleMl || 600, f = byId?.[F.drink];
  const k = f ? ml / (f.ml || 500) : 0;
  F.bottles = Array.from({ length: n }, () => { const hc = Math.round((f?.hc || 0) * k), na = Math.round((f?.na || 0) * k); return { ml, hc, na, auto: na === autoNa(hc) }; });
  if (F.refillWith === undefined || F.refillWith === null) F.refillWith = 'igual';
  if (byId && F.refillWith !== 'igual' && !byId[F.refillWith]) F.refillWith = 'igual'; // la bebida de relleno ya no existe
  F.v = 3; delete F.bottlesN; delete F.bottleMl; delete F.drink;
  return F;
}
/** Bidones a partir de cuántos, de cuántos ml y con qué alimento de tipo bebida. */
export const makeBottles = (n, ml, food) => Array.from({ length: n }, () => ({ ml, ml0: ml, hc: (food?.hc || 0) * (ml / (food?.ml || 500)), na: (food?.na || 0) * (ml / (food?.ml || 500)) }));

// ---------- Avituallamientos de la carrera ----------
/** «Alimento» de una toma que se come en el avituallamiento: no sale de lo que llevas; sus gramos van en cada toma (`hc`). */
/** Lo que te traen en un avituallamiento: [{ name, g (peso), hc, na, p (hidratos por 100 g, si salen del peso) }], acotado (viene también de enlaces ajenos). */
export function cleanBring(list) {
  const num = (v, a, b) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(a, Math.min(b, Math.round(v))) : 0);
  return (Array.isArray(list) ? list : []).slice(0, 6).filter((x) => x && typeof x === 'object').map((x) => ({
    name: String(x.name ?? '').replace(/[\u0000-\u001f<>]/g, '').slice(0, 20), g: num(x.g, 0, 2000), hc: num(x.hc, 0, 300), na: num(x.na, 0, 3000),
    ...(typeof x.p === 'number' && Number.isFinite(x.p) && x.p >= 0 && x.p <= 100 ? { p: x.p } : {}) }));
}
/** Hidratos aproximados por 100 g de algunos alimentos cocinados, para calcular lo que te traen a partir del peso (orientativo). */
export const BRING_PRESETS = [
  { id: 'arroz', name: 'Arroz cocido', p: 28 }, { id: 'pasta', name: 'Pasta cocida', p: 25 }, { id: 'patata', name: 'Patata cocida', p: 17 },
  { id: 'pan', name: 'Pan', p: 50 }, { id: 'platano', name: 'Plátano', p: 23 }, { id: 'pollo', name: 'Pollo, huevo o jamón (sin hidratos)', p: 0 },
];
export const AVIT_FOOD = { id: 'avit', name: 'Del avituallamiento', abbr: 'Avit', icon: '🏁', kind: 'solido', hc: 0, na: 0, caf: 0 };
/**
 * Tomas encajadas en los avituallamientos donde se para a comer (`food` 'mio': lo tuyo; 'suyo': lo que dan; 'trae': lo que te traen, en `bring`):
 * la toma más cercana (a menos de `winMin` min) se mueve allí; si no hay ninguna, se añade una. Las demás tomas
 * que quedan a menos de `gapMin` min de un avituallamiento se quitan (ya se come allí).
 * `stations`: [{ ms, d, food, name }]. Devuelve las tomas ordenadas, con `station` en las del avituallamiento.
 */
export function stationTomas(times, stations = [], { winMin = 15, gapMin = 10 } = {}) {
  const out = times.map((x) => ({ ...x }));
  for (const st of [...stations].filter((x) => x.food === 'mio' || x.food === 'suyo' || x.food === 'trae').sort((a, b) => a.ms - b.ms)) {
    let k = -1, best = winMin * 60000;
    out.forEach((x, i) => { const dt = Math.abs(x.ms - st.ms); if (!x.station && dt <= best) { best = dt; k = i; } });
    if (k >= 0) Object.assign(out[k], { ms: st.ms, d: st.d, moved: '', station: st });
    else out.push({ ms: st.ms, d: st.d, grams: 0, moved: '', station: st });
  }
  const at = out.filter((x) => x.station);
  // se quita lo que cae en el rato de la parada y a menos de gapMin minutos antes o después de ella
  const gap = gapMin * 60000;
  const inStop = (x, s) => x.ms > s.ms - gap && x.ms < s.ms + Math.max(0, +s.station.stop || 0) * 60000 + gap;
  // con tu hora tipo, lo que cae junto a una parada «como lo mío» se suma a la toma de la parada en vez de perderse
  for (const x of out) {
    if (x.station || !x.items?.length) continue;
    const s = at.find((y) => y.station.food === 'mio' && inStop(x, y));
    if (!s) continue;
    s.items = s.items || [];
    for (const it of x.items) { const e = s.items.find((z) => z.id === it.id); if (e) e.n = Math.min(6, e.n + it.n); else s.items.push({ id: it.id, n: it.n }); }
  }
  return out.filter((x) => x.station || !at.some((s) => inStop(x, s))).sort((a, b) => a.ms - b.ms);
}
/** ¿Parece un avituallamiento? Por el nombre, el tipo o el símbolo del waypoint (castellano, catalán, francés, inglés). */
const AVIT_RE = /avit|vitual|ravit|refresc|abastec|\baid\b|feed|food|\bagua\b|aigua|\beau\b|water|drink|bebida|beguda/i;
export const isAvitWpt = (w) => AVIT_RE.test(`${w?.name || ''} ${w?.type || ''} ${w?.sym || ''} ${w?.desc || ''}`);
const shortStationName=nm=>(nm.length>15?nm.replace(/avituallamiento|avituallament/i,'Avit.'):nm).slice(0,15).trim();
// La etiqueta del GPX solo se usa en el Brífing. Si se ha editado el nombre,
// manda la elección del ciclista, también en estrategias ya guardadas.
export function briefingStationName(w){
  return w?.file&&typeof w.gpxLabel==='string'&&w.name===shortStationName(w.gpxLabel)?w.gpxLabel:w?.name;
}
/**
 * Avituallamientos de los waypoints del archivo: los que lo parecen y están a menos de `maxOff` m del track,
 * con su km (el más cercano) y sin repetir los que caen a menos de 300 m de otro. Devuelve [{ d, name, gpxLabel? }].
 */
export function stationsFromWpts(wpts, points, { maxOff = 300 } = {}) {
  const out = [];
  for (const w of wpts || []) {
    if (!isAvitWpt(w)) continue;
    const d = nearestD(points, w.lat, w.lon), p = pointAt(points, d);
    if (haversine(p.lat, p.lon, w.lat, w.lon) > maxOff || out.some((o) => Math.abs(o.d - d) < 300)) continue;
    // Se conserva el formato del punto que se envía al Garmin.
    const nm = (w.name || 'Avituallamiento').replace(/\s+/g, ' ').trim();
    const name=shortStationName(nm);
    out.push({d,name,...(name===nm?{}:{gpxLabel:nm})});
  }
  return out.sort((a, b) => a.d - b.d);
}
/** Kilómetros escritos a mano («42, 85,5; 131 170»): en metros, dentro de la ruta, sin repetir y ordenados. */
export function parseKmList(text, total) {
  const out = [];
  for (const m of String(text || '').matchAll(/\d+(?:[.,]\d+)?/g)) {
    const d = parseFloat(m[0].replace(',', '.')) * 1000;
    if (d >= 0 && d <= total && !out.some((x) => Math.abs(x - d) < 100)) out.push(d);
  }
  return out.sort((a, b) => a - b).slice(0, 30);
}

// ---------- Mi hora tipo: lo que tomas cada hora, repetido ----------
/**
 * Limpia las tomas de una hora tipo: minuto entero (0 a every−5, de 5 en 5 no obligatorio), unidades 1–6, solo alimentos
 * que existen (`ids`), dos tomas en el mismo minuto se funden y las vacías se quitan. Devuelve [{ min, items: [{ id, n }] }] ordenado.
 */
export function normalizeHourSlots(slots, { every = 60, ids = null } = {}) {
  const by = new Map();
  for (const sl of Array.isArray(slots) ? slots : []) {
    const min = Math.max(0, Math.min(every - 1, Math.round(+sl?.min)));
    if (!Number.isFinite(min)) continue;
    const cur = by.get(min) || new Map();
    for (const it of Array.isArray(sl?.items) ? sl.items : []) {
      const n = Math.max(1, Math.min(6, Math.round(+it?.n) || 1));
      if (typeof it?.id !== 'string' || (ids && !ids.has(it.id))) continue;
      cur.set(it.id, Math.min(6, (cur.get(it.id) || 0) + n));
    }
    if (cur.size) by.set(min, cur);
  }
  return [...by.entries()].sort((a, b) => a[0] - b[0]).map(([min, m]) => ({ min, items: [...m.entries()].map(([id, n]) => ({ id, n })) }));
}
/** Las tomas de la hora tipo repetidas cada `every` min desde la salida, sin la primera de 10 min ni las de los últimos `endGapMin`. [{ ms, d, moved, items }] */
export function hourPatternTimes(points, t, slots, { every = 60, endGapMin = 10 } = {}) {
  const total = t[t.length - 1], out = [];
  for (let h = 0; h * every * 60000 < total; h++) for (const sl of slots) {
    const ms = (h * every + sl.min) * 60000;
    if (ms < 10 * 60000 || ms > total - endGapMin * 60000) continue;
    out.push({ ms, d: distAtTime(points, t, ms), moved: '', items: sl.items.map((x) => ({ ...x })) });
  }
  return out.sort((a, b) => a.ms - b.ms);
}
/** Mueve cada toma hasta `shiftMin` min para no caer en una bajada ni en una rampa dura (como el modo inteligente), sin juntar dos a menos de `minGapMin`. */
export function shiftForTerrain(points, t, times, { shiftMin = 8, minGapMin = 15 } = {}) {
  const total = t[t.length - 1], terrain = (ms) => gradeAt(points, distAtTime(points, t, ms), 150);
  const cost = (g) => (g < -0.03 ? 100 : 0) + (g > 0.07 ? 50 : 0) + Math.abs(g) * 100;
  const out = [];
  times.forEach((tm, i) => {
    const prev = out.length ? out[out.length - 1].ms : -Infinity, next = i + 1 < times.length ? times[i + 1].ms : Infinity;
    let best = tm.ms, bestC = Infinity;
    for (let dm = -shiftMin; dm <= shiftMin; dm++) {
      const ms = tm.ms + dm * 60000;
      if (ms < 10 * 60000 || ms > total - 5 * 60000 || ms - prev < minGapMin * 60000 || next - ms < minGapMin * 60000) continue;
      const c = cost(terrain(ms)) + Math.abs(dm) * 0.6;
      if (c < bestC) { bestC = c; best = ms; }
    }
    const g0 = terrain(tm.ms);
    out.push({ ...tm, ms: best, d: distAtTime(points, t, best), moved: best === tm.ms ? '' : g0 < -0.03 ? 'bajada' : g0 > 0.07 ? 'rampa' : '' });
  });
  return out;
}

/**
 * Plan de comida por toma. Las horas salen de feedingPlan (modo inteligente o cada `everyMin`); en cada toma
 * se eligen hasta 2 alimentos distintos (y hasta 4 unidades, repitiendo si hace falta) de la despensa para llegar a lo que toca hasta la siguiente toma (g/h × tiempo,
 * menos lo que aportan los bidones), arrastrando lo que falte o sobre a la siguiente. Reglas:
 * sólidos solo en los primeros 2/3 y en llano (ni en rampa > 5 % ni bajando > 3 %) salvo que no haya otra cosa que comer; geles en subidas y al final;
 * cafeína desde la mitad y hasta `cafMax` mg; se evita repetir el mismo alimento en dos tomas seguidas;
 * sales (si están en la despensa) cada 60 min con calor (≥ 22 °C) o cada 90 si no, junto a la toma más cercana.
 * `foods`: alimentos activos (no bebidas); `stock`: { id: unidades } si solo vale lo que se lleva (si no, sin límite).
 * `maxGapMin` (motor MTB): si unos bidones cargados dejan un hueco mayor sin comer, la comida se reparte pareja por toda la
 * salida en vez de esperar a que se acabe la bebida. El objetivo es el mismo. `evenFood` es ese segundo reparto.
 * Devuelve [{ ms, d, moved, items: [{ id, n }] }].
 */
export function fuelPlan(points, t, options = {}) {
  const plan = fuelPlanOnce(points, t, options);
  if (!(options.maxGapMin > 0) || !options.drink || options.pattern) return plan;
  const total = t[t.length - 1];
  const longest = (tomas) => {
    let last = 0, gap = 0;
    for (const x of tomas) if (x.items.some((it) => it.id === AVIT_FOOD.id || options.foods?.some((f) => f.id === it.id && f.hc > 0))) { gap = Math.max(gap, x.ms - last); last = x.ms; }
    return Math.max(gap, total - last);
  };
  if (longest(plan) <= options.maxGapMin * 60000) return plan;
  const even = fuelPlanOnce(points, t, { ...options, evenFood: true });
  return longest(even) < longest(plan) ? even : plan;
}
function fuelPlanOnce(points, t, { gph = 90, everyMin = 30, smart = true, foods = [], stock = null, drink = null, cafMax = 200, tempC = null, stations = [], pattern = null, terrain = 'road', naTarget = null, autoCadence = true, fullDrinkCredit = false, evenFood = false } = {}) {
  const total = t[t.length - 1];
  // con «mi hora tipo» las tomas y sus alimentos son los tuyos, repetidos cada hora: no se elige comida ni se añaden sales o cafeína
  const every = Math.max(20, Math.min(60, Math.round(+pattern?.every) || 60)), ids = new Set(foods.map((f) => f.id));
  const slots = pattern ? normalizeHourSlots(pattern.slots, { every, ids }) : [], usePat = slots.length > 0;
  let patTimes = null;
  if (usePat) {
    patTimes = hourPatternTimes(points, t, slots, { every });
    if (pattern.terrain) { const gaps = slots.map((x, i) => (i ? x.min - slots[i - 1].min : x.min + every - slots[slots.length - 1].min)); patTimes = shiftForTerrain(points, t, patTimes, { minGapMin: Math.max(1, Math.min(15, Math.min(...gaps) - 1)) }); }
  }
  // con unidades grandes la cadencia se ajusta para que cada toma lleve un número entero de unidades
  const eat0 = foods.filter((f) => (f.kind === 'gel' || f.kind === 'solido') && f.hc > 0 && (!stock || (stock[f.id] || 0) > 0));
  const unitHc = eat0.length ? eat0.reduce((a, f) => a + f.hc, 0) / eat0.length : 0;
  // Con la carga fijada, descontar solo los gramos que se prevé beber hasta
  // este instante, incluidos los cambios de mezcla al rellenar. En automático
  // se reserva al menos la mitad del objetivo para repartir comida en ruta.
  const drinkCredit = (ms) => {
    if (!drink) return 0;
    const hc = evenFood ? drink.hcAt(total) * ms / total : drink.hcAt(ms);
    return fullDrinkCredit ? hc : Math.min(hc, (0.5 * gph * ms) / 3600000);
  };
  const drinkGph = total > 0 ? drinkCredit(total) / (total / 3600000) : 0;
  const E = smart && !usePat && autoCadence ? unitCadence(gph - drinkGph, everyMin, unitHc) : everyMin;
  const times = stationTomas(usePat ? patTimes : feedingPlan(points, t, { gph, everyMin: E, smart, stations, terrain }), stations);
  const at = (ms) => distAtTime(points, t, ms);
  const TM = terrainMinutes(points, t, { terrain });
  const left = stock ? { ...stock } : null;
  const eat = foods.filter((f) => f.kind === 'gel' || f.kind === 'solido');
  const caffeine = foods.filter((f) => f.kind === 'cafeina');
  let eaten = 0, caf = 0, prev = new Set();
  const used = {};
  const out = [];
  times.forEach((tm, i) => {
    // objetivo acumulado hasta la mitad del tramo hasta la siguiente toma (comida y bebida en el mismo instante):
    // así el error no pasa de media unidad, no se come de más al principio y no quedan huecos después
    const nextMs = i + 1 < times.length ? times[i + 1].ms : Math.min(total, tm.ms + E * 60000);
    const midMs = tm.ms + (nextMs - tm.ms) / 2;
    const want = (gph * midMs) / 3600000 - drinkCredit(midMs) - eaten;
    // el mismo terreno que usó el reparto de las tomas (minuto a minuto): sólidos solo donde se puede comer cómodo
    const tc = terrainIn(TM, tm.ms), phase = tm.ms / total;
    const easy = tc.cls === 'ok' || tc.cls === 'parada';
    const solidOk = phase < 2 / 3 && easy && tc.g <= 0.05 && tc.g >= -0.04 && tc.v <= 45;
    const preferGel = !easy || tc.g > 0.04 || phase >= 2 / 3;
    const items = [];
    let need = want;
    // en un avituallamiento donde te traen algo: va tal cual (nombre, hidratos y sodio) y el resto del plan se ajusta
    const bring = tm.station?.food === 'trae' ? cleanBring(tm.station.bring).filter((b) => b.name || b.hc || b.g) : [];
    if (bring.length && bring.reduce((a, b) => a + b.hc, 0) > 0) {
      const hc = bring.reduce((a, b) => a + b.hc, 0), na = bring.reduce((a, b) => a + b.na, 0);
      items.push({ id: AVIT_FOOD.id, n: 1, hc, na, name: (bring.map((b) => b.name).filter(Boolean).join(' + ') || 'Te lo traen').slice(0, 40) });
      eaten += hc; prev = new Set();
      out.push({ ms: tm.ms, d: tm.d, moved: '', items, station: tm.station.name || '' });
      return;
    }
    // en un avituallamiento donde se come de lo que dan: lo que toca hasta la siguiente toma, sin tirar de lo que llevas
    if (tm.station?.food === 'suyo') {
      const hc = Math.max(20, Math.min(150, Math.round(want / 5) * 5));
      items.push({ id: AVIT_FOOD.id, n: 1, hc }); eaten += hc; prev = new Set();
      out.push({ ms: tm.ms, d: tm.d, moved: '', items, station: tm.station.name || '' });
      return;
    }
    // toma de tu hora tipo (también la que se ha movido a una parada «como lo mío»)
    if (usePat && (tm.items?.length || tm.station)) {
      const its = (tm.items || []).map((x) => ({ id: x.id, n: x.n })), byF = Object.fromEntries(foods.map((f) => [f.id, f]));
      for (const it of its) { const f = byF[it.id]; if (!f) continue; eaten += (f.hc || 0) * it.n; caf += (f.caf || 0) * it.n; used[f.id] = (used[f.id] || 0) + it.n; if (left) left[f.id] = (left[f.id] || 0) - it.n; }
      prev = new Set(its.map((x) => x.id));
      out.push({ ms: tm.ms, d: tm.d, moved: tm.moved || '', items: its, ...(tm.station ? { station: tm.station.name || '' } : {}) });
      return;
    }
    const avail = (f, relax) => (!left || (left[f.id] || 0) > 0) && f.hc > 0 && (f.kind !== 'solido' || solidOk || relax) && (!f.caf || (phase >= 0.5 && caf + f.caf <= cafMax));
    // hasta 4 unidades y 2 alimentos distintos por toma; un mismo alimento puede repetirse (p. ej. 3 dátiles si solo llevas dátiles)
    // con «solo lo que llevo», no se gasta todo en las primeras tomas: unidades por toma según lo que queda y las tomas que faltan
    const maxUnits = left ? Math.max(1, Math.min(4, Math.ceil(Object.values(left).reduce((a, v) => a + Math.max(0, v), 0) / (times.length - i)))) : 4;
    const fill = (units, strict) => { for (let k = 0; k < units && need > 8; k++) {
      const okItem = (f) => items.length < 2 || items.some((x) => x.id === f.id);
      let cands = eat.filter((f) => avail(f) && okItem(f));
      // si lo único que llevas son sólidos, se comen también en subida o al final: es eso o no comer
      if (!cands.length) cands = eat.filter((f) => avail(f, true) && okItem(f));
      if (!cands.length) break;
      const score = (f) => {
        let s = Math.abs(need - f.hc);
        if (f.hc > need + 15) s += 20;                       // pasarse mucho
        if (preferGel && f.kind === 'solido') s += 25;       // en subida o al final, mejor gel
        if (!preferGel && f.kind === 'gel' && phase < 1 / 3 && solidOk) s += 12; // al principio y en llano, mejor sólido
        if (prev.has(f.id)) s += 18;                         // variar: no repetir la toma anterior
        if (items.some((x) => x.id === f.id)) s += 3;        // y mejor otro alimento que la segunda unidad del mismo                         // variar: no repetir la toma anterior
        s += 4 * (used[f.id] || 0);                          // ni tirar siempre del mismo
        if (f.caf) s += phase < 0.75 ? 6 : -4;               // la cafeína, mejor hacia el final
        return s;
      };
      const f = cands.sort((a, b) => score(a) - score(b) || a.id.localeCompare(b.id))[0];
      if (strict && f.hc >= 2 * need + 4) break;   // redondeo a la unidad más cercana: no pasarse más de media unidad
      const ex = items.find((x) => x.id === f.id);
      if (ex) ex.n++; else items.push({ id: f.id, n: 1 });
      used[f.id] = (used[f.id] || 0) + 1;
      need -= f.hc; eaten += f.hc; caf += f.caf || 0;
      if (left) left[f.id] = (left[f.id] || 0) - 1;
    } };
    fill(maxUnits, true);
    // una toma que el redondeo deja sin nada solo se salta si ya vas por delante del objetivo que toca en la SIGUIENTE; si no, una unidad
    // como mínimo: así no hay horas sin comer, y a pocos g/h tampoco se gasta todo al principio
    if (!items.length && !tm.station && eaten < (gph * nextMs) / 3600000 - drinkCredit(nextMs) - 8) { need = Math.max(need, 9); fill(1, false); }
    prev = new Set(items.map((x) => x.id));
    out.push({ ms: tm.ms, d: tm.d, moved: tm.moved, ...(tm.why ? { why: tm.why } : {}), ...(tm.stuck ? { stuck: tm.stuck } : {}), items, ...(tm.station ? { station: tm.station.name || '' } : {}) });
  });
  if (usePat) return Object.assign(out, { cadence: E });
  // una toma sin alimento (ya cubierto lo que tocaba, o sin unidades que llevar) no es una toma: no se cuenta ni se enseña
  for (let i = out.length - 1; i >= 0; i--) if (!out[i].items.length && !out[i].station) out.splice(i, 1);
  // sales: con objetivo de sodio (mg/h), se añade una pastilla cuando lo que llevas (comida y bebida) va por debajo de lo que toca;
  // sin objetivo, cada 60 min con calor y cada 90 si no. Siempre junto a la toma más cercana y con tope de unidades.
  const salt = foods.find((f) => f.kind === 'sales');
  if (salt && out.length && total > 90 * 60000) {
    const near = (ms) => out.reduce((b, x) => (Math.abs(x.ms - ms) < Math.abs(b.ms - ms) ? x : b), out[0]);
    const lastBefore = (ms) => out.reduce((b, x) => (x.ms <= ms ? x : b), out[0]);   // con objetivo, la pastilla va en una toma que ya cuenta en ese momento
    const addSalt = (ms, byTarget = false) => { const tk = byTarget ? lastBefore(ms) : near(ms), it = tk.items.find((x) => x.id === salt.id); if (it) { if (it.n >= (E > 35 ? 3 : 2)) return false; it.n++; } else tk.items.push({ id: salt.id, n: 1 }); if (left) left[salt.id]--; return true; };
    if (naTarget > 0 && salt.na > 0) {
      const have = (ms) => out.reduce((a, x) => a + (x.ms <= ms ? x.items.reduce((c, it) => { const f = foods.find((q) => q.id === it.id); return c + (f ? (f.na || 0) * it.n : (it.na || 0)); }, 0) : 0), 0) + (drink ? drink.naAt(ms) : 0);
      for (let ms = 45 * 60000; ms < total - 15 * 60000; ms += 30 * 60000) {
        const need = (naTarget * ms) / 3600000 * 0.9;
        while (have(ms) + salt.na / 2 < need && (!left || (left[salt.id] || 0) > 0)) { if (!addSalt(ms, true)) break; }
      }
    } else {
      const every = (tempC !== null && tempC >= 22 ? 60 : 90) * 60000;
      for (let ms = every; ms < total - 15 * 60000; ms += every) {
        if (left && (left[salt.id] || 0) <= 0) break;
        addSalt(ms);
      }
    }
  }
  // pastilla de cafeína: si no se ha llegado a la cafeína prevista con geles, una a 2/3 de la salida
  const pill = caffeine[0];
  if (pill && caf + pill.caf <= cafMax && out.length && total > 120 * 60000 && (!left || (left[pill.id] || 0) > 0)) {
    const tk = out.reduce((b, x) => (Math.abs(x.ms - total * 2 / 3) < Math.abs(b.ms - total * 2 / 3) ? x : b), out[0]);
    tk.items.push({ id: pill.id, n: 1 });
  }
  return Object.assign(out, { cadence: E });
}

/**
 * Totales del plan: HC (comida + bebida), sodio, cafeína y, por cada hora, HC frente al objetivo.
 * `byId`: alimentos por id (o la copia guardada en cada toma). Devuelve { hc, na, caf, hours: [{ h, hc, food, drink, target }], low: [horas] }.
 */
export function fuelTotals(tomas, byId, total, { gph = 90, drink = null } = {}) {
  let hc = 0, na = 0, caf = 0, naFood = 0, naSalts = 0, naDrink = 0;
  const H = Math.max(1, Math.ceil(total / 3600000)), hours = Array.from({ length: H }, (_, h) => ({ h, hc: 0, food: 0, drink: 0, target: gph * Math.min(1, (total - h * 3600000) / 3600000) }));
  for (const tk of tomas) for (const it of tk.items) {
    const f = it.food || byId[it.id];
    if (!f) continue;
    const m = (f.na || 0) * it.n;
    hc += f.hc * it.n; caf += (f.caf || 0) * it.n;
    if (f.kind === 'sales') naSalts += m; else naFood += m;
    const hh = hours[Math.min(H - 1, Math.floor(tk.ms / 3600000))]; hh.hc += f.hc * it.n; hh.food += f.hc * it.n;
  }
  if (drink) {
    hc += drink.hcAt(total); naDrink = drink.naAt(total);
    hours.forEach((x) => { const dh = drink.hcAt(Math.min(total, (x.h + 1) * 3600000)) - drink.hcAt(x.h * 3600000); x.hc += dh; x.drink += dh; });
  }
  na = naFood + naSalts + naDrink;
  // una hora está floja si baja del 80 % de lo previsto Y las dos horas seguidas tampoco llegan al 80 % (con tomas cada 35 min unas horas llevan una toma y otras dos)
  hours.forEach((x, i) => { x.low = x.h > 0 && x.target > 20 && x.hc < 0.8 * x.target && x.hc + hours[i - 1].hc < 0.8 * (x.target + hours[i - 1].target); });
  const low = hours.filter((x) => x.low).map((x) => x.h);
  return { hc, na, naFood, naSalts, naDrink, caf, hours, low };
}

/** Aviso de una toma para el Garmin: abreviaturas sin emojis y los gramos («Gel+Barr 65g»), como mucho 15 caracteres. */
export function fuelLabel(items, byId) {
  const fs = items.map((it) => ({ f: it.food || byId[it.id], n: it.n })).filter((x) => x.f);
  if (!fs.length) return 'Comer';
  const g = Math.round(fs.reduce((a, x) => a + x.f.hc * x.n, 0));
  const main = fs.filter((x) => x.f.hc > 0);
  const names = (main.length ? main : fs).map((x) => (x.n > 1 ? `${x.n}${x.f.abbr}` : x.f.abbr));
  const tail = g ? ` ${g}g` : '';
  // si no cabe, se quitan alimentos del final y se dice cuántos más hay («Barr+Gel+1 97g»)
  let keep = names.length, s = names.join('+');
  while ((s + tail).length > 15 && keep > 1) { keep--; s = `${names.slice(0, keep).join('+')}+${names.length - keep}`; }
  if ((s + tail).length > 15) s = s.slice(0, 15 - tail.length);
  // el Garmin no enseña emojis: fuera; las tildes se quitan (á → a) en vez de perder la letra
  return (s + tail).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\x20-\x7E]/g, '').replace(/\s+/g, ' ').trim().slice(0, 15);
}

// ---------- Nombres de los puertos (OpenStreetMap) ----------
const osmName = (t = {}) => (t['name:es'] || t.name || '').trim();
/**
 * Nombre de cada subida a partir de los nodos de OpenStreetMap (collados, picos y pueblos con nombre):
 * 1) un collado o puerto (mountain_pass, natural=saddle) a ≤ 250 m del track, entre 600 m antes de la cima y
 *    1 km después (la cima detectada puede quedar algo antes de la real); 2) un pico en ese mismo tramo a ≤ 400 m del track y con su altitud a menos de 40 m de la
 *    de la cima (si no, es la montaña de encima, no el puerto); 3) un pueblo a ≤ 800 m del track en la mitad
 *    alta de la subida o justo después: «Subida a <pueblo>». Prefiere el nombre en castellano.
 * Devuelve, por subida, { name, source } o null.
 */
export function climbNames(elements, points, climbs) {
  const named = (elements || []).filter((e) => e.type === 'node' && osmName(e.tags));
  const lat0 = points[0].lat, kx = 111320 * Math.cos(rad(lat0)), ky = 110540;
  return climbs.map((c) => {
    // distancia al track solo en el tramo de esta subida (y 1 km más): en una ida y vuelta no se confunde con la vuelta
    const i0 = indexAt(points, Math.max(0, c.start - 200)), i1 = indexAt(points, c.end + 1000);
    const nodes = named.map((e) => {
      let bd = Infinity, bi = i0;
      for (let i = i0; i <= i1; i++) { const dd = ((points[i].lon - e.lon) * kx) ** 2 + ((points[i].lat - e.lat) * ky) ** 2; if (dd < bd) { bd = dd; bi = i; } }
      return { ...e, d: points[bi].d, off: Math.sqrt(bd), name: osmName(e.tags) };
    });
    const near = (n, before, after) => n.d >= c.end - before && n.d <= c.end + after;
    const best = (list) => list.sort((a, b) => a.off - b.off || Math.abs(a.d - c.end) - Math.abs(b.d - c.end))[0];
    const pass = best(nodes.filter((n) => (n.tags.mountain_pass === 'yes' || n.tags.natural === 'saddle') && n.off <= 250 && near(n, 600, 1000)));
    if (pass) return { name: pass.name, source: 'collado' };
    const peak = best(nodes.filter((n) => n.tags.natural === 'peak' && n.off <= 400 && near(n, 600, 1000)
      && Number.isFinite(parseFloat(n.tags.ele)) && Math.abs(parseFloat(n.tags.ele) - c.top) <= 40));
    if (peak) return { name: peak.name, source: 'pico' };
    const town = best(nodes.filter((n) => /^(village|hamlet|town)$/.test(n.tags.place || '') && n.off <= 800
      && n.d >= c.start + 0.5 * (c.end - c.start) && n.d <= c.end + 1000));
    if (town) return { name: `Subida a ${town.name}`, source: 'pueblo' };
    return null;
  });
}
// ---------- Poblaciones por las que pasa la ruta (para orientarse en el perfil) ----------
const PLACE_RANK = { city: 4, town: 3, village: 2, hamlet: 1 };
/**
 * Poblaciones (de los nodos de OpenStreetMap ya descargados) por las que la ruta pasa a menos de `radius` m,
 * con el punto de la ruta más cercano. Si la ruta pasa dos veces (ida y vuelta), sale dos veces. Ordenadas de
 * más a menos importante: ciudad, villa, pueblo, aldea y, dentro de cada tipo, por habitantes si los hay.
 */
export function townsAlong(elements, points, { radius = 1000, types = ['city', 'town', 'village', 'hamlet'] } = {}) {
  const lat0 = points[0].lat, kx = 111320 * Math.cos(rad(lat0)), ky = 110540, r2 = radius * radius;
  const seen = new Set(), out = [];
  for (const e of elements || []) {
    const place = e?.tags?.place, name = osmName(e?.tags);
    if (e?.type !== 'node' || !name || !types.includes(place) || seen.has(e.id)) continue;
    seen.add(e.id);
    const pop = parseInt(String(e.tags.population || '').replace(/[.\s]/g, ''), 10);
    // tramos seguidos de la ruta a menos de `radius`: uno por cada pasada, con su punto más cercano
    let best = null;
    const flush = () => { if (best) out.push({ name, place, pop: Number.isFinite(pop) ? pop : 0, d: best.d, off: Math.sqrt(best.dd) }); best = null; };
    let lastIn = -Infinity;
    for (let i = 0; i < points.length; i++) {
      const p = points[i], dd = ((p.lon - e.lon) * kx) ** 2 + ((p.lat - e.lat) * ky) ** 2;
      if (dd > r2) { if (best && p.d - lastIn > 2000) flush(); continue; }
      lastIn = p.d;
      if (!best || dd < best.dd) best = { d: p.d, dd };
    }
    flush();
  }
  return out.sort((a, b) => PLACE_RANK[b.place] - PLACE_RANK[a.place] || b.pop - a.pop || a.off - b.off);
}
/**
 * Cuáles caben en el perfil sin pisarse: se colocan de más a menos importante y solo si su etiqueta (de ancho
 * `width(nombre)`) no se solapa con otra ya puesta. `x(d)` da la posición en pantalla. Devuelve [{ ...pueblo, x }].
 */
export function placeTowns(towns, x, width, { gap = 6, x0 = -Infinity, x1 = Infinity } = {}) {
  const put = [];
  for (const t of towns) {
    const w = width(t.name), cx = Math.min(x1 - w / 2, Math.max(x0 + w / 2, x(t.d)));
    if (put.some((o) => Math.abs(o.cx - cx) < (o.w + w) / 2 + gap)) continue;
    put.push({ ...t, x: x(t.d), cx, w });
  }
  return put.sort((a, b) => a.d - b.d);
}
/** Nombre corto para el Garmin: abrevia antes de cortar («Puerto de» → «Pto»), sin tildes, como mucho 15 caracteres. */
export function garminName(name) {
  const ab = [[/^Puerto de (los |las |la |el )?/i, 'Pto '], [/^Port de (la |l')?/i, 'Pt '], [/^Coll de (la |l')?/i, 'Coll '], [/^Collado de (la |el |los |las )?/i, 'Cdo '],
    [/^Alto de (la |el |los |las )?/i, 'Alto '], [/^Subida a /i, 'A '], [/^Coll del /i, 'Coll '], [/^Puerto del /i, 'Pto '], [/^Alto del /i, 'Alto ']];
  let s = String(name || '');
  for (const [re, to] of ab) if (re.test(s)) { s = s.replace(re, to); break; }
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\x20-\x7E]/g, '').replace(/\s+/g, ' ').trim().slice(0, 15).trim();
}
/** Posición de la cima de una subida, para guardar su nombre puesto a mano (vale en los dos sentidos y en cualquier tramo). */
export function summitKey(points, c) {
  const p = pointAt(points, c.end);
  return `${p.lat.toFixed(5)},${p.lon.toFixed(5)}`;
}
/** Nombre puesto a mano para esta cima: el guardado a menos de `tol` m de ella (la cima se mueve un poco según el sentido). */
export function manualName(saved, points, c, tol = 250) {
  const p = pointAt(points, c.end);
  let best = null, bd = Infinity;
  for (const [k, v] of Object.entries(saved || {})) {
    const [la, lo] = k.split(',').map(Number), d = haversine(p.lat, p.lon, la, lo);
    if (d <= tol && d < bd) { bd = d; best = v; }
  }
  return best;
}

/** Lo que vale la pena guardar de la respuesta: agua a ≤ 600 m y nodos con nombre a ≤ 1,2 km del track, con las etiquetas justas. */
export function trimOsm(elements, points) {
  const keep = ['name', 'name:es', 'ele', 'natural', 'mountain_pass', 'place', 'amenity', 'drinking_water', 'man_made', 'access', 'seasonal', 'disused', 'name:ca', 'population'];
  const out = [];
  for (const e of elements || []) {
    if (e.type !== 'node' || !e.tags) continue;
    const water = isWater(e.tags), named = !!osmName(e.tags);
    if (!water && !named) continue;
    const p = pointAt(points, nearestD(points, e.lat, e.lon));
    if (haversine(p.lat, p.lon, e.lat, e.lon) > (water ? 600 : 1200)) continue;
    const tags = {};
    for (const k of keep) if (e.tags[k] !== undefined) tags[k] = e.tags[k];
    out.push({ type: 'node', id: e.id, lat: e.lat, lon: e.lon, tags });
  }
  return out;
}

// ---------- Muros (tramos muy empinados) ----------
/**
 * La altitud del archivo o la malla de 5 m permiten detectar muros con poco ruido.
 * En los modelos de 25 o 90 m y en copias sin fuente se omiten las rampas cortas.
 */
export function wallsUnavailable(track, eleSrc, demFrom) {
  if (!track.hasEle) return 'el archivo no trae altitud';
  if (eleSrc === 'dem' && demFrom !== 'ign5') return 'la altitud del terreno es demasiado suave para ver muros';
  if ((track.quality?.noise ?? 0) > 3) return 'la altitud tiene demasiado ruido para ver muros';
  return '';
}
/**
 * Muros: tramos de ≥ 100 m con una pendiente de ≥ 12 % medida en 200 m (o ≥ 14 % en 100 m), sobre la altitud
 * limpia (sin picos ni saltos de túneles) y con solo ±30 m de suavizado. Los tramos seguidos (a menos de
 * 100 m) se funden en uno. Devuelve [{ start, end, length, avg, max }] (distancias en m).
 */
export function findWalls(points, { win = 200, minLen = 100, maxGap = Infinity } = {}) {
  const n = points.length, total = points[n - 1].d;
  if (n < 5 || total < win) return [];
  const e = cleanElevation(points), sm = new Array(n);
  let lo = 0, hi = 0, sum = 0;
  for (let i = 0; i < n; i++) {
    while (hi < n && points[hi].d <= points[i].d + 30) sum += e[hi++];
    while (points[lo].d < points[i].d - 30) sum -= e[lo++];
    sm[i] = sum / (hi - lo);
  }
  const at = (d) => { const i = indexAt(points, d); if (i === 0) return sm[0]; const a = points[i - 1], b = points[i], f = b.d === a.d ? 0 : (d - a.d) / (b.d - a.d); return sm[i - 1] + (sm[i] - sm[i - 1]) * f; };
  const hot = [];
  for (let d = 0; d + 100 <= total; d += 25) {
    const g200 = d + win <= total ? (at(d + win) - at(d)) / win : 0, g100 = (at(d + 100) - at(d)) / 100;
    if (g200 >= 0.12) hot.push([d, d + win]); else if (g100 >= 0.14) hot.push([d, d + 100]);
  }
  const merged = [];
  for (const [a, b] of hot) { const l = merged[merged.length - 1]; if (l && a <= l[1] + 100) l[1] = Math.max(l[1], b); else merged.push([a, b]); }
  return merged.map(([a0, b0]) => {
    // la ventana de 200 m desborda el muro por los dos lados: se recorta a donde la pendiente a 50 m sigue siendo de muro
    let a = null, b = a0, mx = 0;
    for (let d = a0; d + 50 <= b0; d += 25) {
      const g = (at(d + 50) - at(d)) / 50; mx = Math.max(mx, g);
      if (g >= 0.12) { if (a === null) a = d; b = d + 50; }
    }
    if (a === null) { a = a0; b = b0; }
    return { start: a, end: b, length: b - a, avg: (at(b) - at(a)) / (b - a), max: mx };
  }).filter(w=>{
    if(w.length<minLen)return false;
    // Un track poco denso solo conserva la altura del terreno en sus vértices.
    // Evitar avisos por una pendiente interpolada a través de un hueco.
    if(Number.isFinite(maxGap)){
      const last=indexAt(points,w.end);
      for(let i=Math.max(1,indexAt(points,w.start));i<=last;i++){
        if(points[i].d>w.start&&points[i].d-points[i-1].d>maxGap)return false;
      }
    }
    return true;
  });
}
/** Aviso de un muro para el Garmin: «Muro14%300m» (≤ 15 caracteres, sin espacios por si el Edge lo corta). */
export function wallLabel(w) {
  const len = w.length >= 1000 ? `${(Math.round(w.length / 100) / 10).toFixed(1)}km` : `${Math.round(w.length / 50) * 50}m`;
  return `Muro${Math.round(w.avg * 100)}%${len}`.slice(0, 15);
}

// ---------- Mejor día de los próximos 7 ----------
/** URL de Open-Meteo para varios días seguidos: pocas variables y pocos puntos, para que la petición sea ligera. */
export function weekUrl(samples, fromMs, days = 8) {
  const day = (ms) => new Date(ms).toISOString().slice(0, 10);
  const q = new URLSearchParams({
    latitude: samples.map((s) => s.lat.toFixed(3)).join(','), longitude: samples.map((s) => s.lon.toFixed(3)).join(','),
    hourly: 'temperature_2m,apparent_temperature,precipitation_probability,precipitation,weather_code,wind_speed_10m,wind_direction_10m,wind_gusts_10m',
    daily: 'sunrise,sunset', temperature_unit: 'celsius', wind_speed_unit: 'kmh', timezone: 'GMT', timeformat: 'unixtime',
    start_date: day(fromMs - 86400000), end_date: day(fromMs + (days + 1) * 86400000),
  });
  return `https://api.open-meteo.com/v1/forecast?${q}`;
}
/** Nota de una salida (menor = mejor): viento y lluvia como departureScore, más el frío y el calor. */
export function dayScore(wx, darkMin, tmin, tmax) {
  return departureScore(wx, darkMin) + 3 * Math.max(0, 4 - tmin) + 3 * Math.max(0, tmax - 30);
}
/** Cuánto fiarse de la previsión según los días que faltan. */
export const reliability = (daysAhead) => (daysAhead <= 2 ? 'fiable' : daysAhead <= 4 ? 'orientativa' : 'muy orientativa');
/**
 * Para cada día (`dayStarts`: ms de la medianoche local de cada uno) busca la hora de salida con la mejor
 * nota entre las 0:00 y las 24:00 (cada `step` ms, no antes de `now` + 30 min; la oscuridad ya penaliza las salidas
 * de noche) con la previsión `json` de Open-Meteo para `samples` (puntos de la ruta con su rumbo) y `offsets`
 * (ms desde la salida hasta cada punto). Devuelve por día { day, st, score, tmin, tmax, headShare, meanHead,
 * maxWind, rain, code, reliability } o { day, none: true } si no hay previsión para ese día.
 */
export function bestDays(...args) { return drain(bestDaysSteps(...args)); }
/** Hace de una vez un cálculo que se puede repartir en trozos. */
export function drain(steps) { for (;;) { const r = steps.next(); if (r.done) return r.value; } }
/** Lo mismo que `bestDays`, con una pausa posible tras cada día y cada salida evaluada: así la pantalla no se queda parada. */
export function* bestDaysSteps(json, samples, offsets, total, dayStarts, { now = Date.now(), step = 1800000, evaluate = null } = {}) {
  const list = Array.isArray(json) ? json : [json];
  const h0 = list[0]?.hourly, daily = list[0]?.daily;
  if (!h0?.time?.length) return dayStarts.map((day) => ({ day, none: true }));
  const last = h0.time[h0.time.length - 1] * 1000, first = h0.time[0] * 1000;
  const out = [];
  for (const [k, day] of dayStarts.entries()) {
    const rise = daily?.sunrise?.map((t) => t * 1000).find((t) => t >= day && t < day + 86400000);
    const set = daily?.sunset?.map((t) => t * 1000).find((t) => t >= day && t < day + 86400000);
    let best = null; const candidates=[];
    for (let st = Math.max(day, Math.ceil((now + 1800000) / step) * step); st < day + 86400000; st += step) {
      if (st < first || st + total > last || (evaluate && rise && st<rise)) continue;
      const wx = weatherAlong(samples, offsets.map((o) => st + o), json).filter((w) => w.wind !== undefined);
      if (!wx.length) continue;
      const dark = rise && set ? Math.max(0, rise - st) / 60000 + Math.max(0, st + total - set) / 60000 : 0;
      const temps = wx.map((w) => w.temp), tmin = Math.min(...temps), tmax = Math.max(...temps);
      const score = dayScore(wx, dark, tmin, tmax);
      if(evaluate)candidates.push({st,score});
      else if (!best || score < best.score) best = { st, score, wx, tmin, tmax, dark };
    }
    if(evaluate){
      let accepted=0;
      for(const c of candidates.sort((a,b)=>a.score-b.score)){
        yield;
        const v=evaluate(c.st);
        if(!v?.valid||v.verdict?.level!=='go'||c.st+v.slow>last||!v.wx?.length)continue;
        const wx=v.wx,tmin=Math.min(...wx.map(w=>w.temp)),tmax=Math.max(...wx.map(w=>w.temp)),dark=v.dark;
        const score=dayScore(wx,dark,tmin,tmax);
        if(!best||score<best.score)best={st:c.st,score,wx,tmin,tmax,dark};
        if(++accepted>=3)break;
      }
    }
    out.push(best ? daySummary(day, best.st, best.wx, best.dark, k) : { day, none: true });
    yield;
  }
  return out;
}
/** Resumen de salir a `st` ese día (`wx`: tiempo en cada punto; `dark`: minutos sin luz; `daysAhead`: días que faltan). */
export function daySummary(day, st, wx, dark, daysAhead) {
  const temps = wx.map((w) => w.temp), tmin = Math.min(...temps), tmax = Math.max(...temps);
  return { day, st, score: dayScore(wx, dark, tmin, tmax), tmin, tmax,
    headShare: wx.filter((w) => w.rel.kind === 'cara').length / wx.length, meanHead: wx.reduce((a, w) => a + Math.max(0, w.rel.head), 0) / wx.length,
    darkMin: dark, maxWind: Math.max(...wx.map((w) => w.wind)), rain: Math.max(...wx.map((w) => w.rainProb ?? 0)), code: wx.reduce((c, w) => (w.code > c ? w.code : c), 0), reliability: reliability(daysAhead) };
}

/** Al cambiar de tramo se conservan los puntos que quedan fuera y se recuperan
 * sin sobreescribir las ediciones efectuadas dentro del tramo activo. */
export function moveRangeSettings({wps=[],fuel=null,archive=null}, oldOffset, newOffset, newLength) {
  const hidden=archive||{}, next={};
  const move=(active,outside,allowZero=true)=>{
    const all=[...(outside||[]),...active.map(w=>({...w,d:w.d+oldOffset}))], visible=[], kept=[];
    for(const w of all){
      const d=w.d-newOffset;
      if(d>=0&&(allowZero||d>0)&&d<=newLength+1e-6)visible.push({...w,d:Math.min(d,newLength)});
      else kept.push(w);
    }
    visible.sort((a,b)=>a.d-b.d);return [visible,kept];
  };
  [wps,next.wps]=move(wps,hidden.wps);
  if(fuel){
    let refills,avoid;
    [refills,next.refills]=move((fuel.refills||[]).filter(w=>Number.isFinite(w.d)).map(({ms,...w})=>w),hidden.refills,false);
    [avoid,next.avoid]=move((fuel.avoid||[]).map(d=>({d})),hidden.avoid);
    fuel={...fuel,refills,avoid:avoid.map(w=>w.d),tomas:null,bottles:(fuel.bottles||[]).map(b=>{
      const abs=b.pick?b.pick.d+oldOffset:b.rangePick;
      if(!Number.isFinite(abs))return {...b};
      const {pick,rangePick,...rest}=b,d=abs-newOffset;
      return d>0&&d<=newLength+1e-6?{...rest,pick:{d:Math.min(d,newLength)}}:{...rest,rangePick:abs};
    })};
  }
  return {wps,fuel,archive:next};
}

// ---------- Enlace del plan (sin servidor) ----------
/** Simplifica la ruta a como mucho `max` puntos (Douglas-Peucker en 3D: la altitud pesa ×3 para no perder el perfil). */
export function simplifyRoute(points, max = 250) {
  const n = points.length;
  if (n <= max) return points.map((_, i) => i);
  const lat0 = points[0].lat, kx = 111320 * Math.cos(rad(lat0)), ky = 110540;
  const X = points.map((p) => p.lon * kx), Y = points.map((p) => p.lat * ky), Z = points.map((p) => (p.es ?? p.ele ?? 0) * 3);
  const run = (eps) => {
    const keep = new Uint8Array(n); keep[0] = keep[n - 1] = 1;
    const stack = [[0, n - 1]];
    while (stack.length) {
      const [a, b] = stack.pop();
      const vx = X[b] - X[a], vy = Y[b] - Y[a], vz = Z[b] - Z[a], L2 = vx * vx + vy * vy + vz * vz || 1;
      let md = -1, mi = -1;
      for (let i = a + 1; i < b; i++) {
        const t = Math.max(0, Math.min(1, ((X[i] - X[a]) * vx + (Y[i] - Y[a]) * vy + (Z[i] - Z[a]) * vz) / L2));
        const dx = X[i] - (X[a] + t * vx), dy = Y[i] - (Y[a] + t * vy), dz = Z[i] - (Z[a] + t * vz), d = dx * dx + dy * dy + dz * dz;
        if (d > md) { md = d; mi = i; }
      }
      if (md > eps * eps) { keep[mi] = 1; stack.push([a, mi], [mi, b]); }
    }
    const idx = []; for (let i = 0; i < n; i++) if (keep[i]) idx.push(i);
    return idx;
  };
  let lo = 0.5, hi = 20000, best = run(hi);
  for (let k = 0; k < 18; k++) { const mid = Math.sqrt(lo * hi), r = run(mid); if (r.length > max) lo = mid; else { hi = mid; best = r; } }
  return best;
}
const zz = (v) => (v << 1) ^ (v >> 31), unzz = (u) => (u >>> 1) ^ -(u & 1);
function putVar(out, v) { v >>>= 0; while (v > 0x7f) { out.push((v & 0x7f) | 0x80); v >>>= 7; } out.push(v); }
function getVar(buf, st) { let v = 0, sh = 0, b; do { if (st.p >= buf.length || sh > 28) throw new Error('enlace dañado'); b = buf[st.p++]; v |= (b & 0x7f) << sh; sh += 7; } while (b & 0x80); return v >>> 0; }
const b64u = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unb64u = (str) => { const s = atob(str.replace(/-/g, '+').replace(/_/g, '/')); const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; };
async function pipe(bytes, stream, cap = Infinity) {
  const rd = new Blob([bytes]).stream().pipeThrough(stream).getReader(), parts = [];
  let size = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; size += value.length; if (size > cap) { rd.cancel(); throw new Error('enlace demasiado grande'); } parts.push(value); }
  const out = new Uint8Array(size); let o = 0; for (const c of parts) { out.set(c, o); o += c.length; }
  return out;
}
export const LINK_MAX_CHARS = 12000, LINK_INFLATED_MAX = 200000;
/**
 * Código del plan para ir en el enlace (#p=…): `plan` = { name, start, pace, range, wps, cnames } y `points` (la
 * ruta entera, en el sentido de la marcha). Devuelve el texto (empieza por «z» si va comprimido, «r» si no).
 */
export async function encodePlan(plan, points, { max = 250 } = {}) {
  const idx = simplifyRoute(points, max), head = new TextEncoder().encode(JSON.stringify({ v: 1, ...plan, dist: Math.round(points[points.length - 1].d) })); // dist: la ruta simplificada es más corta; sirve para reescalar el tramo y los avisos
  if(head.length>6000||idx.length>5000)throw new Error('El plan supera el tamaño admitido por el enlace');
  const out = []; putVar(out, head.length); for (const b of head) out.push(b);
  putVar(out, idx.length);
  let pl = 0, po = 0, pe = 0;
  for (const i of idx) {
    const la = Math.round(points[i].lat * 1e5), lo = Math.round(points[i].lon * 1e5), el = Math.round(points[i].es ?? points[i].ele ?? 0);
    putVar(out, zz(la - pl)); putVar(out, zz(lo - po)); putVar(out, zz(el - pe)); pl = la; po = lo; pe = el;
  }
  const raw = Uint8Array.from(out);
  const code = typeof CompressionStream === 'function' ? `z${b64u(await pipe(raw, new CompressionStream('deflate-raw')))}` : `r${b64u(raw)}`;
  if(code.length>LINK_MAX_CHARS)throw new Error('El enlace supera el tamaño admitido; exporta el archivo en su lugar');
  return code;
}
/**
 * Lee el código de un enlace. Todo lo que llega se comprueba y se acota (es de otra persona): como mucho 12.000
 * caracteres, 200 KB ya descomprimido, 5.000 puntos y números en su rango. Lanza un Error con el motivo en palabras.
 */
export async function decodePlan(code) {
  if (typeof code !== 'string' || code.length < 20 || code.length > LINK_MAX_CHARS || !/^[zr][A-Za-z0-9_-]+$/.test(code)) throw new Error('el enlace está cortado o no es de la app');
  let raw;
  try { raw = unb64u(code.slice(1)); } catch { throw new Error('el enlace está cortado o no es de la app'); }
  if (code[0] === 'z') {
    if (typeof DecompressionStream !== 'function') throw new Error('este navegador es demasiado antiguo para abrir el enlace (actualízalo)');
    try { raw = await pipe(raw, new DecompressionStream('deflate-raw'), LINK_INFLATED_MAX); } catch (e) { throw new Error(/grande/.test(e.message) ? e.message : 'el enlace está dañado'); }
  }
  const st = { p: 0 };
  const hl = getVar(raw, st);
  if (hl < 2 || hl > 6000 || st.p + hl > raw.length) throw new Error('enlace dañado');
  let head;
  try { head = JSON.parse(new TextDecoder().decode(raw.subarray(st.p, st.p + hl))); } catch { throw new Error('enlace dañado'); }
  st.p += hl;
  const n = getVar(raw, st);
  if (!head || head.v !== 1 || n < 2 || n > 5000) throw new Error('enlace dañado');
  const pts = []; let la = 0, lo = 0, el = 0;
  for (let i = 0; i < n; i++) {
    la += unzz(getVar(raw, st)); lo += unzz(getVar(raw, st)); el += unzz(getVar(raw, st));
    if (Math.abs(la) > 9000000 || Math.abs(lo) > 18000000 || el < -500 || el > 9000) throw new Error('enlace dañado');
    pts.push([la / 1e5, lo / 1e5, el]);
  }
  const num = (v, a, b, d) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : d);
  const str = (v, m) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f<>]/g, '').slice(0, m) : '');
  const pc = head.pace && typeof head.pace === 'object' ? head.pace : {};
  const pace = migratePace({ ...pc, stopsPH: undefined, ok: undefined });
  pace.ok = paceOk(undefined); // un enlace trae todo como confirmado
  delete pace.migrated; // «tu media» era la de quien creó el enlace, no la de quien lo abre
  let total = 0; for (let i = 1; i < pts.length; i++) total += haversine(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]);
  if (total < 200) throw new Error('enlace dañado');
  const sc = typeof head.dist === 'number' && head.dist >= 200 && head.dist < 3e6 ? total / head.dist : 1; // de la distancia de la ruta real a la de la simplificada
  if (pace.climbs) pace.climbs = pace.climbs.map((c) => ({ ...c, d0: c.d0 * sc, d1: c.d1 * sc }));
  const range = Array.isArray(head.range) && head.range.length === 2 && head.range.every((x) => typeof x === 'number' && Number.isFinite(x)) && head.range[0] >= 0 && head.range[1] > head.range[0] && head.range[1] * sc <= total * 1.05 + 100 ? [head.range[0] * sc, Math.min(head.range[1] * sc, total)] : null;
  const wps = (Array.isArray(head.wps) ? head.wps : []).slice(0, 40).filter((w) => w && typeof w.d === 'number' && Number.isFinite(w.d) && w.d >= 0 && w.d * sc <= total * 1.05 + 100)
    .map((w) => ({ d: Math.min(w.d * sc, total), type: w.poi&&!['water','service'].includes(w.poi.category)?'otro':str(w.type, 12) || 'otro', name: str(w.name, 60) || 'Aviso',
      ...(['no', 'mio', 'suyo', 'trae'].includes(w.food) ? { food: w.food } : {}), ...(w.food === 'trae' ? { bring: cleanBring(w.bring) } : {}), ...(typeof w.stop === 'number' && w.stop > 0 && w.stop <= 180 ? { stop: Math.round(w.stop) } : {}), ...(w.water === false ? { water: false } : {}), ...(w.poi && ['water','service'].includes(w.poi.category) ? {poi:{
        category:w.poi.category,id:str(w.poi.id,40),key:w.poi.category+':'+str(w.poi.id,40),kind:str(w.poi.kind,40),
        lat:num(w.poi.lat,-90,90,null),lon:num(w.poi.lon,-180,180,null),off:num(w.poi.off,0,5000,0),hours:str(w.poi.hours,160),unsure:!!w.poi.unsure
      }} : {}) }));
  const f=head.fuel||{}, officialOnly=f.officialOnly===true;
  const length=range?range[1]-range[0]:total;
  const refills=(Array.isArray(f.refills)?f.refills:[]).slice(0,40).filter(r=>r&&Number.isFinite(r.d)&&r.d>0&&r.d*sc<=length+100).map(r=>({d:Math.min(length,r.d*sc),font:str(r.font,60)}));
  const fuel={officialOnly,refills,drinkMode:f.drinkMode==='manual'||refills.length?'manual':'smart'};
  const cnames = {};
  for (const [k, v] of Object.entries(head.cnames && typeof head.cnames === 'object' ? head.cnames : {}).slice(0, 12)) if (/^-?\d{1,3}\.\d{1,6},-?\d{1,3}\.\d{1,6}$/.test(k) && typeof v === 'string') cnames[k] = str(v, 40);
  return { name: str(head.name, 60) || 'Ruta compartida', start: num(head.start, 0, 4e12, Date.now() + 86400000), pace, range, wps, cnames, fuel, feeding:head.feeding===true||officialOnly, points: pts, km: total / 1000 };
}

// ---------- Comparar lo previsto con lo real ----------
/** Actividad grabada en GPX: puntos con hora (y potencia si el archivo la trae). Los que no tienen hora se descartan. */
export function parseRideGPX(text) {
  // El GPX de Planner puede llevar horas simuladas de paso. Solo sirve como ruta.
  const root = /<(?:\w+:)?gpx\b[^>]*>/i.exec(text)?.[0] || '';
  if (/\screator\s*=\s*(["'])TactikVelo\1/i.test(root)) {
    throw new Error('este GPX es un plan de TactikVelo. Selecciona la actividad grabada por el ciclocomputador');
  }
  const out = [], re = /<(?:\w+:)?trkpt\b([^>]*?)(?:\/>|>([\s\S]*?)<\/(?:\w+:)?trkpt>)/g;
  let m;
  while ((m = re.exec(text))) {
    const lat = parseFloat(/\blat\s*=\s*["']([^"']+)/.exec(m[1])?.[1]), lon = parseFloat(/\blon\s*=\s*["']([^"']+)/.exec(m[1])?.[1]);
    const t = Date.parse(/<(?:\w+:)?time>\s*([^<\s]+)/.exec(m[2] || '')?.[1] ?? '');
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || !Number.isFinite(t)) continue;
    const w = parseFloat(/<(?:\w+:)?power>\s*([^<\s]+)/i.exec(m[2] || '')?.[1]);
    out.push({ lat, lon, t, w: Number.isFinite(w) ? w : null });
  }
  return out;
}
/**
 * Actividad grabada en FIT: puntos «record» con posición, hora y potencia. Entiende las cabeceras de hora
 * comprimida (Wahoo y algunos Garmin) reconstruyéndola con la última hora completa. Es aparte de parseFIT,
 * que es del módulo compartido con Pacing y solo lee el recorrido.
 */
export function parseRideFIT(buf) {
  const u8 = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  if (u8.length < 14) throw new Error('Archivo FIT demasiado corto');
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  if (String.fromCharCode(u8[8], u8[9], u8[10], u8[11]) !== '.FIT') throw new Error('No es un archivo FIT');
  const end = u8[0] + dv.getUint32(4, true), defs = {}, out = [], SEMI = 180 / 2 ** 31, EPOCH = 631065600;
  if (u8[0] < 12 || end > u8.length) throw new Error('Archivo FIT incompleto');
  let p = u8[0], ref = null, sessions = 0, cycling = true;
  const session = {};
  // El límite real es el bloque de datos declarado, nunca el CRC ni bytes sobrantes.
  const requireBytes = (n) => {
    if (p + n > end) throw new Error('Archivo FIT incompleto: mensaje truncado');
  };
  while (p < end) {
    const h = u8[p++];
    let local, isDef = false, cts = null;
    if (h & 0x80) {
      local = (h >> 5) & 3;
      if (ref === null) throw new Error('Archivo FIT dañado: hora comprimida sin referencia');
      const off = h & 0x1f; let ts = (ref & ~0x1f) + off; if (off < (ref & 0x1f)) ts += 32;
      cts = ts; ref = ts;
    } else { local = h & 0x0f; isDef = !!(h & 0x40); }
    if (isDef) {
      requireBytes(5);
      if (u8[p + 1] > 1) throw new Error('Archivo FIT dañado: arquitectura inválida');
      const little = u8[p + 1] === 0, global = dv.getUint16(p + 2, little), n = u8[p + 4];
      p += 5;
      requireBytes(n * 3);
      const fields = []; for (let i = 0; i < n; i++, p += 3) fields.push({ num: u8[p], size: u8[p + 1], type: u8[p + 2] });
      let dev = 0;
      if (h & 0x20) {
        requireBytes(1);
        const nd = u8[p++];
        requireBytes(nd * 3);
        for (let i = 0; i < nd; i++, p += 3) dev += u8[p + 1];
      }
      defs[local] = { global, little, fields, dev };
      continue;
    }
    const d = defs[local];
    if (!d) throw new Error('Archivo FIT dañado');
    const size = d.fields.reduce((a, f) => a + f.size, 0) + d.dev;
    requireBytes(size);
    if (d.global === 31) throw new Error('Es un trayecto FIT, no una actividad grabada');
    if (d.global === 18) sessions++;
    let q = p, lat = null, lon = null, w = null, ts = cts, grit, flow;
    for (const f of d.fields) {
      // Las rutas FIT también contienen registros con hora. Si se declara file_id.type,
      // solo el tipo 4 identifica una actividad. Se admiten grabaciones antiguas sin file_id.
      if (d.global === 0 && f.num === 0 && f.size === 1 && u8[q] !== 4) {
        const reason = u8[q] === 6 ? 'este FIT es un trayecto' : 'este FIT no es de actividad';
        throw new Error(reason + '. Selecciona la actividad grabada por el ciclocomputador');
      }
      // FIT «session» resume la sesión completa. No mezclar deportes ni deducir
      // el resumen de los puntos GPS, que pueden cubrir solo parte de la salida.
      if (d.global === 18 && sessions === 1) {
        if (f.num === 5) { // genérico, ciclismo, bicicleta eléctrica o sin especificar
          cycling = f.size === 1 && f.type === 0 && [0, 2, 21, 0xff].includes(u8[q]);
        } else if (f.num === 34 && f.size === 2 && f.type === 0x84) {
          const np = dv.getUint16(q, d.little);
          if (np <= 3000) session.np = np;
        } else if (f.size === 1 && f.type === 2 && u8[q] !== 0xff) {
          if (f.num === 16 && u8[q] > 0) session.hr = u8[q];
          if (f.num === 18) session.cadence = u8[q];
        }
      }
      if (f.num === 253 && f.size === 4) { const v = dv.getUint32(q, d.little); if (v !== 0xffffffff) { ts = v; ref = v; } }
      else if (d.global === 20 && f.num === 0 && f.size === 4) { const v = dv.getInt32(q, d.little); if (v !== 0x7fffffff) lat = v * SEMI; }
      else if (d.global === 20 && f.num === 1 && f.size === 4) { const v = dv.getInt32(q, d.little); if (v !== 0x7fffffff) lon = v * SEMI; }
      else if (d.global === 20 && f.num === 7 && f.size === 2) { const v = dv.getUint16(q, d.little); if (v !== 0xffff) w = v; }
      // FIT record: muestras de dinámica MTB. El cero es una lectura, el
      // marcador inválido de float32 (todos los bits a 1) se lee como NaN.
      else if (d.global === 20 && (f.num === 114 || f.num === 115) && f.size === 4 && f.type === 0x88) {
        const v = dv.getFloat32(q, d.little);
        if (Number.isFinite(v) && v >= 0) {
          if (f.num === 114) grit = v;
          else flow = v;
        }
      }
      q += f.size;
    }
    if (d.global === 20 && lat !== null && lon !== null && ts !== null) {
      const sample = { lat, lon, t: (ts + EPOCH) * 1000, w };
      if (grit !== undefined) sample.grit = grit;
      if (flow !== undefined) sample.flow = flow;
      out.push(sample);
    }
    p += size;
  }
  if (sessions === 1 && cycling && Object.keys(session).length) {
    Object.defineProperty(out, 'session', { value: session });
  }
  return out;
}

/**
 * Sitúa cada punto de la actividad sobre el recorrido planificado, SIEMPRE hacia delante: cada punto se busca
 * solo desde un poco por detrás hasta lo que se puede haber avanzado en ese tiempo (así, en una ida y vuelta por
 * la misma carretera, la vuelta no salta a la ida). Se descartan los puntos a más de 150 m; tras 8 seguidos
 * fuera se busca en todo lo que queda por delante (atajos). Devuelve { pts: [{ d, t, w, lat, lon }], off, n }.
 * Circulares: si la grabación empieza poco antes de la salida, los primeros puntos caen sobre el final del
 * recorrido y, como no se puede volver atrás, se perdería la salida entera. En ese caso se repite desde el paso
 * por la salida y se conserva la lectura que reconoce más puntos; `n` cuenta entonces desde ese paso.
 */
export function matchRide(points, ride, { maxOff = 150 } = {}) {
  const kx = 111320 * Math.cos(rad(points[0].lat)), ky = 110540, total = points[points.length - 1].d;
  const px = points.map((q) => q.lon * kx), py = points.map((q) => q.lat * ky);
  const project = (x,y,i) => {
    const vx=px[i+1]-px[i], vy=py[i+1]-py[i];
    const f=Math.max(0,Math.min(1,((x-px[i])*vx+(y-py[i])*vy)/(vx*vx+vy*vy||1)));
    return {d:points[i].d+(points[i+1].d-points[i].d)*f, e:Math.hypot(x-px[i]-vx*f,y-py[i]-vy*f)};
  };
  // `maxFirst`: último metro en el que se admite el primer punto reconocido.
  const follow = (from, maxFirst) => {
    const pts = []; let lastD = null, lastT = 0, miss = 0, off = 0;
    for (let k = from; k < ride.length; k++) {
      const r=ride[k], x=r.lon*kx,y=r.lat*ky;
      const dt=Math.min(120,Math.max(1,(r.t-lastT)/1000));
      const a=lastD===null?0:Math.max(0,indexAt(points,Math.max(0,lastD-100))-1);
      const b=lastD===null||miss>=8?points.length-2:Math.min(points.length-2,indexAt(points,Math.min(total,lastD+30*dt+300)));
      let best=null;
      for(let i=a;i<=b;i++){
        const q=project(x,y,i);
        if(q.e>maxOff || (lastD===null ? q.d>maxFirst : q.d<lastD-100 || (miss<8&&q.d>lastD+30*dt+300))) continue;
        // En cruces/ida y vuelta se prefiere el primer tramo si los errores son similares.
        if(!best||q.e<best.e-3)best=q;
      }
      if(!best){
        off++;miss++;
        if(pts.length<3){pts.length=0;lastD=null;}
        continue;
      }
      miss=0;const d=lastD===null?best.d:Math.max(lastD,best.d);
      lastD=d;lastT=r.t;
      pts.push({d,t:r.t,w:r.w,lat:r.lat,lon:r.lon});
    }
    return { pts, off, n: ride.length - from };
  };
  const first = follow(0, Infinity);
  // Margen antes de la salida (hasta 5 km grabados, o un cuarto de las rutas cortas).
  const margin = Math.min(5000, total / 4);
  if (!first.pts.length || first.pts[0].d < total - margin) return first;
  // Máxima aproximación en el primer paso por la salida.
  let from = -1, near = maxOff;
  for (let k = 0, run = 0; k < ride.length && run <= margin; k++) {
    const x=ride[k].lon*kx, y=ride[k].lat*ky;
    if (k) run += Math.hypot(x-ride[k-1].lon*kx, y-ride[k-1].lat*ky);
    const gap = Math.hypot(x-px[0], y-py[0]);
    if (gap <= near) { from = k; near = gap; }
    else if (from >= 0 && gap > maxOff) break;
  }
  if (from < 0) return first;
  const again = follow(from, total / 2);
  return again.pts.length > first.pts.length ? again : first;
}
const lerpAt = (ds, vs, d) => {
  let lo = 0, hi = ds.length;
  while (lo < hi) { const m = (lo + hi) >> 1; if (ds[m] < d) lo = m + 1; else hi = m; }
  if (lo === 0) return vs[0];
  if (lo === ds.length) return vs[ds.length - 1];
  const f = (d - ds[lo - 1]) / ((ds[lo] - ds[lo - 1]) || 1);
  return vs[lo - 1] + (vs[lo] - vs[lo - 1]) * f;
};
/**
 * Compara la actividad con lo previsto. `tl0`: línea de tiempos SIN paradas. Tiempo en movimiento = el que se
 * va a más de 1 m/s (las paradas salen aparte, sea cual sea el intervalo de grabación).
 */
export function compareRide(points, tl0, ride, climbs = []) {
  const m = matchRide(points, ride);
  if (m.pts.length < 10) throw new Error('no se ha reconocido el recorrido: ¿es la misma ruta?');
  const ds = m.pts.map((q) => q.d), ts = m.pts.map((q) => q.t), mov = [0];
  // velocidad en una ventana de ±5 s (el «temblor» de unos metros del GPS a 1 punto por segundo, medido de punto a punto,
  // haría pasar por parado a quien sube despacio); con huecos largos entre puntos, la del propio hueco
  const vw = m.pts.map((q, i) => {
    let a = i, b = i;
    while (a > 0 && q.t - m.pts[a - 1].t <= 5000) a--;
    while (b < m.pts.length - 1 && m.pts[b + 1].t - q.t <= 5000) b++;
    if (a === b) { if (i > 0) a = i - 1; else if (i < m.pts.length - 1) b = i + 1; }
    const dt = (m.pts[b].t - m.pts[a].t) / 1000;
    return dt > 0 ? haversine(m.pts[a].lat, m.pts[a].lon, m.pts[b].lat, m.pts[b].lon) / dt : 0;
  });
  for (let i = 1; i < m.pts.length; i++) {
    const dt = (m.pts[i].t - m.pts[i - 1].t) / 1000;
    // con un hueco largo (pausa automática, café fuera de ruta) los vecinos de la ventana quedan al otro lado: manda la velocidad del hueco
    const v = dt > 10 ? haversine(m.pts[i - 1].lat, m.pts[i - 1].lon, m.pts[i].lat, m.pts[i].lon) / dt : (vw[i] + vw[i - 1]) / 2;
    mov.push(mov[i - 1] + (dt > 0 && v >= 1 ? dt * 1000 : 0));
  }
  const dA = ds[0], dB = ds[ds.length - 1], total = points[points.length - 1].d;
  const realElapsed = ts[ts.length - 1] - ts[0], realMoving = mov[mov.length - 1];
  const planAt = (d) => timeAt(points, tl0.t, d), planMoving = planAt(dB) - planAt(dA);
  const stopsMs = Math.max(0, realElapsed - realMoving);
  const watts = (a, b) => { const v = m.pts.filter((q) => q.d >= a && q.d <= b && q.w !== null).map((q) => q.w); return v.length ? v.reduce((x, y) => x + y, 0) / v.length : null; };
  const rows = climbs.map((c, i) => ({ i, c })).filter(({ c }) => c.start >= dA - 100 && c.end <= dB + 100).map(({ i, c }) => {
    const planMs = planAt(c.end) - planAt(c.start), realMs = lerpAt(ds, mov, c.end) - lerpAt(ds, mov, c.start);
    return { i, planMs, realMs, pct: planMs ? (realMs / planMs - 1) * 100 : 0, watts: watts(c.start, c.end) };
  });
  const warn = [];
  const offFrac = m.off / m.n, coverage = (dB - dA) / total;
  if (offFrac > 0.3) warn.push('Más de un tercio de la actividad queda lejos del recorrido planificado: puede no ser la misma ruta.');
  if (coverage < 0.8) warn.push(`Solo se ha reconocido el ${Math.round(coverage * 100)} % del recorrido: la comparación vale para ese tramo.`);
  return { dA, dB, coverage, offFrac, t0: ts[0], realElapsed, realMoving, planMoving, ratio: planMoving ? realMoving / planMoving : 1, stopsMs,
    stopsPH: realElapsed ? (stopsMs / 60000) / (realElapsed / 3600000) : 0, watts: watts(dA, dB), rows, warn };
}
// ---------- Ritmo en vatios: perfil de bici, intención del día, FTP y fatiga ----------
/** Perfil de bici: aerodinámica (CdA), rodadura (Crr), tope de velocidad bajando y terreno de la tabla de `TERRAIN`.
 *  El tope de carretera es 60 km/h, no 65: en bajadas que no se conocen, una llegada optimista falsea el margen de ocaso. */
export const BIKE_PROFILES = {
  road_aero: { label: 'Carretera aero', cda: 0.28, crr: 0.0040, vmax: 60, terrain: 'road' },
  road_endurance: { label: 'Carretera', cda: 0.32, crr: 0.0045, vmax: 60, terrain: 'road' },
  gravel: { label: 'Gravel', cda: 0.36, crr: 0.0065, vmax: 48, terrain: 'gravel' },
  mtb: { label: 'MTB', cda: 0.42, crr: 0.0090, vmax: 40, terrain: 'mtb' },
};
/** Intención del día: qué fracción del FTP se pedalea en llano, en subida (desde el 3 %) y en bajada (desde el −3 %). */
export const INTENTS = {
  z2: { label: 'Z2 · Fondo', short: 'Z2', flat: 0.62, climb: 0.74, down: 0.25 },
  tempo: { label: 'Tempo · Ritmo', short: 'Tempo', flat: 0.76, climb: 0.84, down: 0.30 },
  sweet: { label: 'Sweet Spot en subidas', short: 'Sweet Spot', flat: 0.72, climb: 0.90, down: 0.25 },
  race: { label: 'Competición', short: 'Competición', flat: 0.80, climb: 0.96, down: 0.35 },
  custom: { label: 'Personalizado', short: 'Personalizado' },
};
// En montaña el llano y las bajadas se pedalean mucho menos que en carretera: medido en 21 salidas de MTB con
// potenciómetro, el llano queda hacia el 61 % de los vatios de subida y la bajada hacia el 12 %. La subida no cambia.
const MTB_SHARES = { z2: [0.45, 0.10], tempo: [0.52, 0.11], sweet: [0.55, 0.11], race: [0.59, 0.12] };
/** «¿A qué vas?», solo en bici de montaña. Rellena la intensidad, cómo bajas en tierra y la fatiga. Las pausas son
 *  una propuesta opcional. Medido en 25 salidas de un solo ciclista: sin competir, las paradas fueron el 12 % del tiempo en
 *  marcha y compitiendo casi cero. Bajadas, comprobadas con 50 salidas: «prudentes» al rodar mejora la predicción;
 *  «rápidas» al competir la empeoraba (en sendero no baja más deprisa). «A ritmo» y la fatiga siguen sin medir. */
export const GOALS = Object.freeze({
  rodar: { label:'A rodar', intent:'z2', dirt:'careful', drift:true, stopsPerHour:7 },
  ritmo: { label:'A ritmo', intent:'tempo', dirt:'', drift:false, stopsPerHour:3.5 },
  competir: { label:'A competir', intent:'race', dirt:'', drift:false, stopsPerHour:0 },
});
/** El ritmo con lo que rellena `key` ('' lo quita). No pisa lo que el ciclista haya cambiado a mano: solo escribe en la
 *  bajada y la fatiga si siguen como las dejó la elección anterior (o sin tocar). Con «Personalizado» no cambia los vatios. */
export function applyGoal(pace, key) {
  const g = Object.hasOwn(GOALS,key) ? GOALS[key] : null, prev = pace.goalFill || {};
  const { goal, goalFill, ...next } = pace, fill = {};
  if (goal !== key || !g?.stopsPerHour) delete next.estimatedPauses;
  const dirt = pace.descent?.dirt || '';
  fill.dirt = prev.dirt || '';
  if (dirt === fill.dirt) {
    fill.dirt = g?.dirt || '';
    const { dirt:_, ...rest } = pace.descent || {}, descent = fill.dirt ? { ...rest, dirt:fill.dirt } : rest;
    if (Object.keys(descent).length) next.descent = descent; else delete next.descent;
  }
  fill.drift = !!prev.drift;
  if (!!pace.drift?.on === fill.drift) { fill.drift = !!g?.drift; next.drift = { ...pace.drift, on:fill.drift }; }
  if (!g) return next;
  if (next.intent !== 'custom') { next.intent = g.intent; delete next.migrated; }
  return { ...next, goal:key, goalFill:fill };
}
/** Propuesta en minutos extra. Mostrarla nunca modifica el plan. */
export function goalPauseMinutes(pace, { movingMs, plannedMin = 0, distance } = {}) {
  const g = pace?.profile === 'mtb' && Object.hasOwn(GOALS,pace.goal) ? GOALS[pace.goal] : null;
  if (!g?.stopsPerHour || ![movingMs,plannedMin,distance].every(Number.isFinite) || movingMs <= 0 || distance <= 0) return 0;
  return Math.max(0, Math.round(g.stopsPerHour * (movingMs / 3600000) - Math.max(0, plannedMin)));
}
/** Solo se reparte el tiempo aceptado. La suma coincide con la propuesta, incluso con fracciones de minuto. */
export function goalStops(pace, options = {}) {
  if (pace?.estimatedPauses !== true) return [];
  const min = goalPauseMinutes(pace, options);
  if (!min) return [];
  const n = Math.max(1, Math.round(options.movingMs / 3600000));
  const cents = i => Math.round(min * 100 * i / n);
  return Array.from({ length:n }, (_, i) => ({ d:options.distance * (i + 1) / (n + 1), min:(cents(i+1) - cents(i)) / 100 }));
}

/** Parte del FTP en llano, subida y bajada de una intención, según la bici. */
export function intentShares(pace, k) {
  const it = INTENTS[k] || INTENTS.custom, mtb = pace?.profile === 'mtb' && MTB_SHARES[k];
  return mtb ? { flat: mtb[0], climb: it.climb, down: mtb[1] } : { flat: it.flat, climb: it.climb, down: it.down };
}
const clampN = (v, a, b, d) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : d);
/** Vatios en llano, subida y bajada del ritmo elegido. Con una intención de FTP salen del FTP; con «Personalizado», de las casillas. */
export function paceWatts(pace) {
  const p = pace || {}, it = INTENTS[p.intent] && p.intent !== 'custom' ? INTENTS[p.intent] : null;
  if (it) { const f = clampN(p.ftp, 80, 600, 250), s = intentShares(p, p.intent); return { flat: Math.round(f * s.flat), climb: Math.round(f * s.climb), down: Math.round(f * s.down) }; }
  return { flat: Math.round(clampN(p.pFlat, 60, 500, 200)), climb: Math.round(clampN(p.pClimb, 60, 600, 220)), down: Math.round(clampN(p.pDown, 20, 400, 100)) };
}
/** Potencia elegida para subidas concretas (`pace.climbs`): `d0`/`d1` en metros de la ruta entera, en el sentido `rev`,
 *  y una zona (`k`, sigue al FTP) o unos vatios (`w`). Lo que no cuadra se descarta. */
export function climbPower(list) {
  return (Array.isArray(list) ? list : []).filter((c) => c && Number.isFinite(c.d0) && Number.isFinite(c.d1) && c.d0 >= 0 && c.d1 > c.d0 &&
    (Object.hasOwn(INTENTS, c.k ?? '') && c.k !== 'custom' || Number.isFinite(c.w))).slice(0, 60)
    .map((c) => ({ d0: c.d0, d1: c.d1, rev: c.rev === true, ...(Object.hasOwn(INTENTS, c.k ?? '') && c.k !== 'custom' ? { k: c.k } : { w: Math.round(clampN(c.w, 60, 600, 200)) }) }));
}
export const zoneWatts = (pace, k) => Math.round(clampN(pace?.ftp, 80, 600, 250) * INTENTS[k].climb);
/** Ritmo listo para el motor: las subidas elegidas, en metros del track que se calcula (tramo y sentido actuales). */
export function resolveClimbs(pace, { off = 0, rev = false } = {}) {
  const own = climbPower(pace?.climbs).filter((c) => c.rev === !!rev && c.d1 > off);
  if (!own.length) return pace;
  return { ...pace, efforts: own.map((c) => ({ d0: c.d0 - off, d1: c.d1 - off, w: c.k ? zoneWatts(pace, c.k) : c.w })) };
}
// El motor pertenece a la estrategia de la ruta. El protocolo de Garmin
// conserva sus dos cabeceras y transporta los tiempos resultantes.
export const STRATEGY_ENGINES = Object.freeze({central:'Central',slow:'Conservador',precision:'Motor GPT-6.3 Astra',mtb:'Motor MTB',mtb2:'MTB 2.0 Opus',astra:'GPT 6.3 Astra Mountain Bike',road:'Motor Road 2.0',motion:'Motor Opus 5.6'});
const roadBike = pace => ['road_aero','road_endurance'].includes(pace?.profile);
export const mtbOnlyEngine = key => key==='mtb' || key==='mtb2' || key==='astra';
const mtbBike = pace => pace?.profile==='mtb' && (!pace.terrain || pace.terrain==='mtb');

// Las dos claves identifican cálculos distintos en los planes históricos.
// En el Planner ocupan una misma posición, según la bici de la estrategia.
export function astraForBike(key,pace) {
  if(key!=='precision'&&key!=='astra')return key;
  return mtbBike(pace)?'astra':'precision';
}
export function selectableEngines(pace) {
  const specific=mtbBike(pace)?['mtb','mtb2']:roadBike(pace)?['road']:[];
  return [astraForBike('precision',pace),...specific,'motion'];
}

/** Física de la bici de un ritmo, con sus neumáticos, postura y forma de bajar. `ride` es `null` si todo es «Normal». */
export function bikePhysics(pace) {
  const bp = BIKE_PROFILES[pace?.profile] || BIKE_PROFILES.road_endurance, ride = gearEffect(pace);
  if (!ride) return { cda: bp.cda, crr: bp.crr, vmax: bp.vmax, terrain: bp.terrain, ride };
  return { cda: bp.cda * ride.cda, crr: Math.max(.002, bp.crr + ride.crr), vmax: bp.vmax, terrain: bp.terrain, ride };
}

/** Opciones de `timeline` para un ritmo (las usa la app, el ajuste con una salida y las pruebas: un solo sitio). */
export function paceTimeline(pace, dwells = [], { envAt, surfaces, shares, timeFactor = 1, terrainFactors } = {}) {
  const p = pace || {}, bp = bikePhysics(p), w = paceWatts(p);
  const d = p.drift && p.drift.on ? p.drift : null;
  return { mode: 'power', pFlat: w.flat, pClimb: w.climb, pDown: w.down, rider: clampN(p.rider, 30, 150, 72), bike: clampN(p.bike, 5, 30, 8),
    timeFactor, smoothPower: true, ...(p.efforts?.length ? { efforts: p.efforts } : {}), terrain: bp.terrain, cda: bp.cda, crr: bp.crr, ...(bp.ride ? { ride: bp.ride } : {}), vmaxKmh: bp.vmax, stopsPerHour: 0, dwells, envAt: envAt || null, ...(surfaces !== undefined || shares ? { routeSurface: { segments: surfaces || [], shares, factors:terrainFactors } } : {}),
    drift: d ? { progressive:true, f: 1 - clampN(d.pct, 1, 30, 5) / 100, afterMs: clampN(d.afterH, 0.5, 24, 4) * 3600000, afterM: clampN(d.afterKm, 10, 1000, 100) * 1000 } : null };
}
/** Horquilla: solo se escala la marcha; las paradas se suman exactamente una vez. */
export function paceRange(tl, terrain = 'road', along = []) {
  const fast = terrain === 'road' ? .04 : .06;
  const weatherExtra = along.some(w => w.gust > 45 || w.rainProb > 40) ? .05 : 0;
  // Margen adicional gradual en terreno sin confirmar, con un máximo de 5 puntos.
  const unknownExtra = terrain !== 'road' && Number.isFinite(tl.surface?.coverage) ? .05*(1-tl.surface.coverage) : 0;
  const slow = (terrain === 'road' ? .06 : terrain === 'gravel' ? .12 : (tl.surface?.senderoShare ?? 0) > .15 ? .18 : .15) + weatherExtra + unknownExtra;
  const stops = Math.max(0, tl.total - tl.moving);
  return { baseTimeSec: tl.moving/1000, fastTimeSec: tl.moving*(1-fast)/1000, slowTimeSec: tl.moving*(1+slow)/1000,
    stopMinutes: stops/60000, centralTotalMs: tl.total, fastTotalMs: tl.moving*(1-fast)+stops,
    slowTotalMs: tl.moving*(1+slow)+stops, slowFactor: 1+slow, weatherExtra, unknownExtra };
}
/** Línea de tiempos conservadora para el agua y la comida. Conserva los saltos de las paradas exactamente
 *  (también si la parada cae entre dos puntos), de modo que timeAt/distAtTime siguen siendo inversas.
 */
export function conservativeTimeline(tl, range) {
  const f = range.slowFactor, dw = tl.t.dw || [], t = new Float64Array(tl.t.length);
  const sorted = [...dw].sort((a,b)=>a.j-b.j);
  // Paradas repartidas por distancia o por hora: conservar también su posición.
  let k=0, stopped=0;
  for (let i=0;i<t.length;i++) {
    while (k<sorted.length && sorted[k].j<i) stopped+=sorted[k++].ms;
    t[i]=tl.t[i]+(f-1)*(tl.movingAt?.[i] ?? (tl.t[i]-stopped));
  }
  if (dw.length) t.dw = dw.map(w=>({...w}));
  return { ...tl, t, moving: tl.moving*f, total: range.slowTotalMs, ...(tl.seg ? {seg:{...tl.seg,dt:tl.seg.dt.map(ms=>ms*f)}} : {}), ...(tl.movingAt ? { movingAt: tl.movingAt.map(ms => ms*f) } : {}) };
}

/**
 * Calcula cada escenario con su propio reloj meteorológico. El conservador
 * mantiene como mínimo el margen de cada tramo central y conserva las paradas.
 */
export function predictScenarios(points, pace, { dwells = [], surfaces, timeFactor = 1, terrainFactors, samples = [], response = null, start = 0 } = {}) {
  const etas = tl => samples.map(q => start + timeAt(points, tl.t, q.d));
  const along = e => response ? weatherAlong(samples, e, response) : null;
  const opts = () => paceTimeline(pace, dwells, { surfaces, timeFactor, terrainFactors, envAt: response ? airEnv(samples, response, start) : null });
  const tl = timeline(points, opts()), e = etas(tl), a = along(e);
  let range = paceRange(tl, pace.terrain, a || []), factor = range.slowFactor;
  const calc = () => response || pace.drift?.on ? timeline(points, { ...opts(), scenarioFactor: factor, minimumSegmentMs: tl.seg.dt.map(ms => ms * factor) }) : conservativeTimeline(tl, range);
  let slow = calc(), se = etas(slow), sa = along(se);
  const extra = paceRange(tl, pace.terrain, [...(a || []), ...(sa || [])]);
  if (extra.weatherExtra > range.weatherExtra) {
    range = extra; factor = range.slowFactor; slow = calc(); se = etas(slow); sa = along(se);
  }
  range = { ...range, slowTotalMs: slow.total, slowTimeSec: slow.moving / 1000, slowFactor: slow.moving / Math.max(1, tl.moving) };
  return { tl, e, a, range, slow, se, sa };
}

/** Densidad del aire (kg/m³) a la altitud `ele` (m) y la temperatura `tempC`; sin temperatura, la de la atmósfera estándar. */
export function airDensity(ele, tempC) {
  const h = Number.isFinite(ele) ? Math.max(-100, Math.min(5000, ele)) : 0;
  const p = 101325 * (1 - 2.25577e-5 * h) ** 5.25588;
  const T = (Number.isFinite(tempC) ? tempC : 15 - 0.0065 * h) + 273.15;
  return p / (287.05 * T);
}
/** El viento a 10 m (el que da la previsión) es más fuerte que el que nota quien va en bici a 1-2 m del suelo.
 *  Medido con potenciómetro en 33 salidas de carretera (docs/NOTAS.md, v144). Lo comparten todos los motores. */
export const WIND_AT_RIDER = 0.45;
/**
 * Entorno de cada tramo para `timeline` (`envAt`): viento de cara (m/s) y densidad del aire a la hora de paso.
 * `samples` (con `d`) y `response` (una respuesta de Open-Meteo por muestra) son los de `weatherAlong`; `startMs`,
 * la hora de salida. Solo cuenta el viento de cara o de cola (el lateral no frena). Cada tramo usa la muestra más cercana.
 * Astra MTB opta por la hora exacta y la misma cobertura de datos que weatherAlong.
 */
export function airEnv(samples, response, startMs, {strict=false}={}) {
  const list = Array.isArray(response) ? response : [response];
  let k = 0;
  const memo = new Map();
  return (d, tMs, heading, ele) => {
    if (!samples.length) return { wind: 0, rho: airDensity(ele) };
    while (k + 1 < samples.length && Math.abs(samples[k + 1].d - d) <= Math.abs(samples[k].d - d)) k++;
    while (k > 0 && Math.abs(samples[k - 1].d - d) < Math.abs(samples[k].d - d)) k--;
    const h = list[k]?.hourly;
    if (!h || !h.time?.length) return { wind: 0, rho: airDensity(ele) };
    if (strict) {
      // Redondear a cinco minutos puede rescatar la última hora fuera de su vigencia
      // o convertir un hueco de la serie en viento aparentemente confirmado.
      const ms = startMs + tMs, range = hourlyRange(h.time, ms);
      if (!range || h.time[range.hi] - h.time[range.lo] > 3600) return {wind:0, rho:airDensity(ele)};
      const vector = windVectorAt(h.time, h.wind_direction_10m, h.wind_speed_10m, ms, range);
      const head = vector ? windRelative(heading, vector.dir, vector.speed).head : 0;
      return {wind:head / 3.6 * WIND_AT_RIDER, rho:airDensity(ele, hourlyValue(h.temperature_2m, range)), validWind:!!vector};
    }
    // el viento no cambia en 5 minutos, 5° de rumbo o 50 m de altitud: se calcula una vez por cada hueco
    const mk = Math.round(tMs / 300000), hk = Math.round(heading / 5), ek = Math.round(ele / 50), key = `${k}|${mk}|${hk}|${ek}`;
    const hit = memo.get(key);
    if (hit) return hit;
    const ms = startMs + mk * 300000, hd = hk * 5;
    const vector = windVectorAt(h.time,h.wind_direction_10m,h.wind_speed_10m,ms);
    const temp = h.temperature_2m ? interpHourly(h.time, h.temperature_2m, ms) : null;
    const head = vector ? windRelative(hd,vector.dir,vector.speed).head : 0;
    const out = { wind: (head / 3.6) * WIND_AT_RIDER, rho: airDensity(ek * 50, temp) };
    memo.set(key, out);
    return out;
  };
}
/**
 * Carga de la salida a partir de `timeline(...).seg` (tiempo en marcha y vatios de pedal por tramo):
 * kJ (≈ kcal gastadas), vatios medios, NP (media móvil de 30 s elevada a la 4.ª; las paradas no cuentan) e IF = NP / FTP.
 * La media móvil se saca de la energía acumulada, no de muestrear tramos que duran menos de un segundo. `null` sin `seg`.
 */
export function rideLoad(seg, ftp = 0) {
  if (!seg?.dt?.length) return null;
  const n = seg.dt.length;
  let kJ = 0, ms = 0;
  for (let i = 0; i < n; i++) { kJ += (seg.w[i] * seg.dt[i]) / 1e6; ms += seg.dt[i]; }
  if (!(ms > 0)) return null;
  const secs = Math.floor(ms / 1000), E = new Float64Array(secs + 1);   // E[k] = julios acumulados al segundo k de marcha
  let ct = 0, ce = 0, k = 1;
  for (let i = 0; i < n && k <= secs; i++) {
    const dt = seg.dt[i], w = seg.w[i];
    while (k <= secs && k * 1000 <= ct + dt) { E[k] = ce + (w * (k * 1000 - ct)) / 1000; k++; }
    ce += (w * dt) / 1000; ct += dt;
  }
  let np = (kJ * 1000) / (ms / 1000);
  if (secs >= 30) {
    let acc = 0;
    for (let j = 30; j <= secs; j++) { const a = (E[j] - E[j - 30]) / 30; acc += a ** 4; }
    np = (acc / (secs - 29)) ** 0.25;
  }
  const avgW = (kJ * 1000) / (ms / 1000);
  const energy = seg.energy > 0 ? seg.energy : 1; // gasto aprendido de tus salidas: solo mueve los kJ
  return { kJ: kJ * energy, avgW, np, if: ftp > 0 ? np / ftp : null, movingMs: ms, ...(energy !== 1 ? { energy } : {}) };
}
/** Hidratos que sugiere cada intención (g/h): z2 50–60, tempo 70–80, sweet spot y competición 85–100+. `mid` es lo que aplica el botón. */
/** Hora de un paso previsto, al minuto más cercano: la misma regla que las duraciones. Así «2 h 43» desde las 9:00 es siempre 11:43. */
// Una única hora de paso a meta. La reserva solo se muestra si aporta otro minuto de reloj.
export function arrivalClocks(start,total,marginTotal){
  if(!Number.isFinite(start)||!Number.isFinite(total))return {at:'',margin:''};
  const departure=new Date(start),format=t=>{
    const d=new Date(t);
    return clockTime(t)+(d.toDateString()===departure.toDateString()?'':' ('+d.toLocaleDateString('es-ES',{day:'numeric',month:'numeric'})+')');
  };
  const end=toMinute(start+total),limit=Number.isFinite(marginTotal)?toMinute(start+marginTotal):null;
  return {at:format(end),margin:limit!==null&&limit>end?format(limit):''};
}
export const toMinute = (ms) => Math.round(ms / 60000) * 60000;
export const clockTime = (ms) => new Date(toMinute(ms)).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });

/**
 * Nutrición del motor MTB. Fuente: Oosthuyse, Muros y Zabala, «Nutrition for Mountain Biking and Cyclocross»
 * (UCI Sports Nutrition Project, doi 10.1123/ijsnem.2025-0036): 60–90 g/h en maratón MTB y salidas de más de 2,5 h, y
 * +0,24 kcal por kg y km fuera de asfalto por el manejo de la bici, que los vatios no miden.
 * `lift` (g/h por intensidad) y `maxGapMin` son criterio propio dentro de ese rango, no cifras del artículo.
 */
export const MTB_FUEL = { minMs: 2.5 * 3600000, kcal: 0.24, maxGapMin: 60, lift: { z2: 15, tempo: 10 } };
/** Parte de la ruta fuera de asfalto (0 a 1) según el firme conocido. Sin datos, el motor MTB la supone entera. */
export function offroadShare(segs) {
  let off = 0, road = 0;
  for (const s of segs || []) { if (s.cls === 'carretera') road += s.d1 - s.d0; else if (s.cls) off += s.d1 - s.d0; }
  return off + road > 0 ? off / (off + road) : 1;
}
function trailBand(key, trail) {
  const b = CARB_BANDS[key];
  if (!trail || !(trail.movingMs >= MTB_FUEL.minMs)) return b;
  const lift = Math.round((MTB_FUEL.lift[key] || 0) * trail.share / 5) * 5;
  return lift ? { ...b, lo: b.lo + lift, hi: b.hi + lift, mid: b.mid + lift, lift } : b;
}
export const CARB_BANDS = { z2: { lo: 50, hi: 60, mid: 55 }, tempo: { lo: 70, hi: 80, mid: 75 }, sweet: { lo: 85, hi: 100, mid: 90, plus: true }, race: { lo: 85, hi: 100, mid: 95, plus: true } };
/**
 * Sugerencia de g/h para un ritmo: por su intención; «Personalizado» solo si hay FTP confirmado, y entonces por el IF
 * (< 0,70 como Z2, < 0,85 como Tempo, si no como Sweet Spot). `null` si no se puede decir (falta el FTP o la carga).
 * `trail` ({ share, movingMs }, solo con el motor MTB): sube la banda fuera de asfalto; ver `trailBand`.
 */
export function carbSuggest(pace, load, trail = null) {
  const p = pace || {};
  if (CARB_BANDS[p.intent]) return { ...trailBand(p.intent, trail), intent: p.intent };
  if (p.intent !== 'custom' || !p.ok?.ftp || !load || !Number.isFinite(load.if)) return null;
  const key = load.if < 0.7 ? 'z2' : load.if < 0.85 ? 'tempo' : 'sweet';
  return { ...trailBand(key, trail), intent: key, byIF: true };
}
/** Vatios medios (de pedal) en un puerto: media de los tramos entre su inicio y su cima, ponderada por el tiempo en marcha. `null` sin `seg`. */
export function climbWatts(points, seg, c) {
  if (!seg?.dt?.length || !points?.length || !c) return null;
  const a = Math.max(0, indexAt(points, c.start) - 1), b = Math.min(seg.dt.length - 1, Math.max(a, indexAt(points, c.end) - 1));
  let e = 0, t = 0;
  for (let i = a; i <= b; i++) { e += seg.w[i] * seg.dt[i]; t += seg.dt[i]; }
  return t > 0 ? e / t : null;
}
/** Ritmo guardado antes (velocidad media o vatios sueltos) o incompleto → ritmo con FTP/perfil. Una media pasa a vatios
 *  en dos puntos (llano y subida del 5 %) para conservar a la vez la velocidad en llano y el tiempo en las subidas de antes;
 *  la bajada usa los vatios de llano. Es el ritmo de la persona: el tiempo casi no cambia hasta que ponga su FTP. */
export function migratePace(old) {
  const o = old && typeof old === 'object' ? old : {};
  const profile = BIKE_PROFILES[o.profile] ? o.profile : o.terrain === 'gravel' ? 'gravel' : o.terrain === 'mtb' ? 'mtb' : 'road_endurance';
  const bp = BIKE_PROFILES[profile], rider = clampN(o.rider, 30, 150, 72), bike = clampN(o.bike, 5, 30, 8);
  const drift = { on: !!o.drift?.on, afterH: clampN(o.drift?.afterH, 0.5, 24, 4), afterKm: clampN(o.drift?.afterKm, 10, 1000, 100), pct: clampN(o.drift?.pct, 1, 30, 5) };
  // Hasta v194 se guardaban 5 y 10 aunque nadie los hubiera elegido. Los minutos de cada punto se guardan aparte.
  const manual = o.manualStopTimes === true;
  const refillMin = !manual && o.refillMin === 5 ? 0 : clampN(o.refillMin, 0, 15, 0);
  const stopMin = !manual && o.stopMin === 10 ? 0 : clampN(o.stopMin, 0, 60, 0);
  const base = { ftp: clampN(o.ftp, 80, 600, 250), rider, bike, profile, drift, terrain: bp.terrain, refillMin, stopMin };
  if (manual) base.manualStopTimes = true;
  const trail = profile === 'mtb' && mtbTrailKey(o);
  if (trail) base.mtbTrail = trail;
  if (profile === 'mtb' && Object.hasOwn(GOALS, o.goal)) {
    base.goal = o.goal;
    if (o.estimatedPauses === true && GOALS[o.goal].stopsPerHour) base.estimatedPauses = true;
    base.goalFill = { dirt: ['careful','fast'].includes(o.goalFill?.dirt) ? o.goalFill.dirt : '', drift: !!o.goalFill?.drift };
  }
  Object.assign(base, paceGear(o));
  if (roadBike({ profile }) && ['group','pack'].includes(o.company)) base.company = o.company;
  const own = climbPower(o.climbs);
  if (own.length) base.climbs = own;
  const oldOk = o.ok && typeof o.ok === 'object' ? o.ok : null;
  const custom = (pFlat, pClimb, pDown, ok, extra = {}) => ({ ...base, intent: 'custom', pFlat, pClimb, pDown, ...extra, ok });
  if (INTENTS[o.intent]) { // ya es del modelo nuevo (el FTP que falte vale 250 y sigue sin confirmar)
    const mg = Number.isFinite(o.migrated?.kmh) && Number.isFinite(o.migrated?.w) ? { migrated: { kmh: o.migrated.kmh, w: o.migrated.w } } : {};
    return { ...base, intent: o.intent, pFlat: clampN(o.pFlat, 60, 500, 200), pClimb: clampN(o.pClimb, 60, 600, 220), pDown: clampN(o.pDown, 20, 400, 100), ...mg, ok: { ...paceOk(oldOk), ...(o.ftp === undefined ? { ftp: false } : {}) } };
  }
  const mode = o.mode === 'power' || o.mode === 'speed' ? o.mode : typeof o.kmh === 'number' ? 'speed' : typeof o.pFlat === 'number' ? 'power' : null;
  if (mode === 'power') {
    return custom(clampN(o.pFlat, 60, 500, 200), clampN(o.pClimb, 60, 600, 220), 100,
      paceOk(oldOk ? { ftp: false, pFlat: oldOk.pFlat, pClimb: oldOk.pClimb, rider: oldOk.rider, bike: oldOk.bike, profile: oldOk.terrain } : undefined));
  }
  if (mode === null) return { ...base, intent: 'z2', pFlat: 200, pClimb: 220, pDown: 100, ok: paceOk({}) }; // nada que migrar: ritmo de fábrica, sin afinar
  const km = clampN(o.kmh, 10, 50, 27), T = TERRAIN[o.terrain] || TERRAIN.road;
  // lo que hacía el modo velocidad: potencia constante (80 kg fijos, rodadura y aire del terreno) que da `km` en llano; con ella, la velocidad en un 5 %
  const oldOpts = { mass: 80, cda: T.cda, crr: T.crr }, P0 = powerFor(km / 3.6, 0, oldOpts), v5 = speedFor(P0, 0.05, oldOpts);
  const newOpts = { mass: rider + bike, cda: bp.cda, crr: bp.crr };
  // los vatios con el peso y la bici nuevos que dan esas dos velocidades (el 3 % de transmisión se descuenta en `timeline`)
  const w = (v, g) => Math.max(60, Math.min(600, powerFor(v, g, newOpts) / 0.97));
  const pFlat = Math.round(Math.min(500, w(km / 3.6, 0))), pClimb = Math.round(Math.max(pFlat, w(v5, 0.05)));
  return custom(pFlat, pClimb, pFlat, paceOk(oldOk ? { ftp: false, pFlat: oldOk.kmh, pClimb: oldOk.kmh, rider: false, bike: false, profile: oldOk.terrain } : undefined), { migrated: { kmh: km, w: pFlat } });
}
/**
 * Paradas de rellenar agua: una por km de relleno, de `min` minutos, sin repetir donde ya hay una parada con su rato
 * (a menos de 300 m) ni entre dos rellenos juntos. Devuelve [{ d, min }] ordenado por km, listo para las `dwells` de `timeline`.
 */
export function refillDwells(ds, base = [], min = 0) {
  const m = Math.max(0, Math.min(15, +min || 0)), out = [];
  if (!m) return out;
  for (const d of [...ds].filter(Number.isFinite).sort((a, b) => a - b)) {
    if (base.some((w) => Math.abs(w.d - d) < 300) || out.some((w) => Math.abs(w.d - d) < 300)) continue;
    out.push({ d, min: m });
  }
  return out;
}
/** Ritmo con todos los vatios multiplicados por `f` (FTP, o llano/subida/bajada en «Personalizado»). */
export function scalePace(pace, f) {
  const cl = (v, a, b) => Math.round(Math.max(a, Math.min(b, v)));
  if (INTENTS[pace.intent] && pace.intent !== 'custom') return { ...pace, ftp: cl(pace.ftp * f, 80, 600) };
  return { ...pace, pFlat: cl(pace.pFlat * f, 60, 500), pClimb: cl(pace.pClimb * f, 60, 600), pDown: cl((pace.pDown ?? 100) * f, 20, 400) };
}
/**
 * Ajusta el ritmo para que el tiempo en movimiento previsto entre dA y dB iguale al real, con el mismo modelo que la app
 * (perfil, deriva y bajada incluidos). Un solo factor sobre el FTP o sobre los tres vatios. Devuelve { pace, factor }.
 */
export function fitPace(points, dA, dB, targetMs, pace, options = {}) {
  const moving = (f) => { const t = timeline(points, paceTimeline(scalePace(pace, f), [], options)).t; return timeAt(points, t, dB) - timeAt(points, t, dA); };
  let lo = 0.4, hi = 2.5;
  for (let k = 0; k < 40; k++) { const mid = (lo + hi) / 2; if (moving(mid) > targetMs) lo = mid; else hi = mid; }
  const f = (lo + hi) / 2;
  return { factor: f, pace: scalePace(pace, f) };
}
/** Mediana de los últimos `n` valores válidos (para no fiarse de una sola salida). */
export function medianOf(vals, n = 5) {
  const v = vals.filter(Number.isFinite).slice(-n).sort((a, b) => a - b);
  return v.length ? (v.length % 2 ? v[v.length >> 1] : (v[v.length / 2 - 1] + v[v.length / 2]) / 2) : null;
}

// ---------- Chuletas: puntos de agua que vas a usar y filas de la chuleta de tubo ----------
/**
 * Los puntos de agua que el corredor ha marcado como suyos: sus rellenos y las paradas con agua. Si dos caen a menos de
 * `tol` m, cuenta uno solo y gana la parada (tiene nombre). `refills`/`stations`: [{ d, ms, name }]. Ordenados por km.
 */
export function usedWater({ refills = [], stations = [], tol = 300 } = {}) {
  const out = [];
  for (const s of [...stations].sort((a, b) => a.d - b.d)) if (!out.some((x) => Math.abs(x.d - s.d) < tol)) out.push({ ...s, src: 'parada' });
  for (const r of [...refills].sort((a, b) => a.d - b.d)) if (!out.some((x) => Math.abs(x.d - r.d) < tol)) out.push({ ...r, src: 'relleno' });
  return out.sort((a, b) => a.d - b.d);
}

/**
 * Filas de la chuleta de tubo, por km: tomas (qué tomar), paradas (con lo que se toma allí, si algo), puntos de agua
 * usados y el inicio de cada puerto. Una toma de una parada es una sola fila con su bandera.
 * tomas: [{ d, ms, text, grams, station? (nombre de la parada) }]; stops: [{ d, ms, name, stop, water }];
 * water: [{ d, ms, name, src }]; puertos: [{ d, ms, n, name, len, avg }].
 */
export function tubeRows({ tomas = [], stops = [], water = [], puertos = [], picks = [] } = {}) {
  const rows = [], taken = new Set();
  for (const t of tomas) {
    const st = t.station !== undefined ? stops.find((s) => !taken.has(s) && s.name === t.station) : null;
    if (st) { taken.add(st); rows.push({ kind: 'parada', d: st.d, ms: st.ms, title: st.name, eat: t.text || '', grams: t.grams || 0, stop: st.stop || 0, water: !!st.water }); }
    else rows.push({ kind: 'toma', d: t.d, ms: t.ms, eat: t.text || '', grams: t.grams || 0 });
  }
  for (const s of stops) if (!taken.has(s)) rows.push({ kind: 'parada', d: s.d, ms: s.ms, title: s.name, eat: '', grams: 0, stop: s.stop || 0, water: !!s.water });
  for (const w of water) if (w.src !== 'parada') rows.push({ kind: 'agua', d: w.d, ms: w.ms, title: w.name || 'Rellenar bidones' });
  for (const b of picks) rows.push({ kind: 'bidon', d: b.d, ms: b.ms, title: b.name || '', ml: b.ml });
  for (const p of puertos) rows.push({ kind: 'puerto', d: p.d, ms: p.ms, title: p.name, n: p.n, len: p.len, avg: p.avg });
  const order = { puerto: 0, agua: 1, bidon: 1, parada: 2, toma: 3 };
  return rows.sort((a, b) => a.d - b.d || order[a.kind] - order[b.kind]);
}

// ---------- Sodio orientativo ----------
/** Referencia general de sodio (mg/h) según la temperatura prevista: puntos [°C, mínimo, máximo] que se interpolan. */
const NA_PTS = [[5, 200, 300], [15, 300, 450], [24, 450, 650], [31.5, 650, 850], [38, 800, 1000]];
const NA_SWEAT = { low: 0.7, normal: 1, high: 1.4 };
const r50 = (x) => Math.round(x / 50) * 50;
/**
 * Rango orientativo de sodio por hora: según la temperatura (interpolada, sin saltos), cuánto de salado es tu sudor
 * (cinco niveles de low a high; cualquier otro valor cuenta como normal) y la duración en minutos.
 * Menos de 90 min: `skip` (no hace falta añadir sal). Entre 90 min y 3 h: solo la parte baja del rango.
 * Sin temperatura válida devuelve null.
 */
/** `sweat`: lo salado que es el sudor. `level`: cuánto se suda (los mismos niveles que `fluidRange`): a más sudor, más sales. */
export function sodiumRange(tempC, sweat = 'normal', durMin = null, level = 'normal') {
  if (typeof tempC !== 'number' || !Number.isFinite(tempC)) return null;
  const m = (NA_SWEAT[sweat] ?? 1) * (Object.hasOwn(FL_SWEAT, level) ? FL_SWEAT[level] : 1);
  const pts = NA_PTS;
  let lo, hi;
  if (tempC <= pts[0][0]) [, lo, hi] = pts[0];
  else if (tempC >= pts[pts.length - 1][0]) [, lo, hi] = pts[pts.length - 1];
  else {
    const i = pts.findIndex((p, k) => tempC >= p[0] && tempC <= pts[k + 1][0]);
    const [t0, l0, h0] = pts[i], [t1, l1, h1] = pts[i + 1], f = (tempC - t0) / (t1 - t0);
    lo = l0 + (l1 - l0) * f; hi = h0 + (h1 - h0) * f;
  }
  lo = r50(lo * m); hi = r50(hi * m);
  const mid = r50((lo + hi) / 2);
  const dur = typeof durMin === 'number' && Number.isFinite(durMin) ? durMin : null;
  if (dur !== null && dur < 90) return { lo, hi, mid, skip: true, part: '' };
  if (dur !== null && dur < 180) return { lo, hi: mid, mid: r50((lo + mid) / 2), skip: false, part: 'baja' };
  return { lo, hi, mid, skip: false, part: '' };
}

// ---------- Agua orientativa ----------
/** Referencia general de líquido (ml/h) según la temperatura prevista: puntos [°C, mínimo, máximo] que se interpolan. */
const FL_PTS = [[5, 300, 450], [15, 400, 600], [24, 550, 800], [31.5, 700, 950], [38, 800, 1000]];
// Dos posiciones intermedias interpoladas. Las tres anteriores conservan sus coeficientes.
const FL_SWEAT = { low: 0.8, mediumLow: 0.9, normal: 1, mediumHigh: 1.125, high: 1.25 };
/**
 * Rango orientativo de líquido por hora según la temperatura (interpolada, sin saltos) y cuánto sudas
 * ('low' | 'normal' | 'high'; cualquier otro valor cuenta como normal). Sin tope máximo: solo un mínimo de 250 ml/h.
 * Sin temperatura válida devuelve null.
 */
export function fluidRange(tempC, sweat = 'normal') {
  if (typeof tempC !== 'number' || !Number.isFinite(tempC)) return null;
  const m = Object.hasOwn(FL_SWEAT,sweat) ? FL_SWEAT[sweat] : 1, pts = FL_PTS;
  let lo, hi;
  if (tempC <= pts[0][0]) [, lo, hi] = pts[0];
  else if (tempC >= pts[pts.length - 1][0]) [, lo, hi] = pts[pts.length - 1];
  else {
    const i = pts.findIndex((p, k) => tempC >= p[0] && tempC <= pts[k + 1][0]);
    const [t0, l0, h0] = pts[i], [t1, l1, h1] = pts[i + 1], f = (tempC - t0) / (t1 - t0);
    lo = l0 + (l1 - l0) * f; hi = h0 + (h1 - h0) * f;
  }
  lo = Math.max(250, r50(lo * m)); hi = Math.max(lo, r50(hi * m));
  return { lo, hi, mid: r50((lo + hi) / 2) };
}


// ---------- Perfil sobre el eje del tiempo (barra de tomas) ----------
export const GRADE_DOWN = -0.03, GRADE_RAMP = 0.07, GRADE_UP = 0.02;   // mismos umbrales que usa el plan para apartar tomas
/** Clase de terreno de una pendiente (fracción): 'bajada', 'llano', 'subida' o 'rampa'. */
export function slopeKind(g) { return g < GRADE_DOWN ? 'bajada' : g > GRADE_RAMP ? 'rampa' : g > GRADE_UP ? 'subida' : 'llano'; }
/**
 * Muestras uniformes en tiempo: { ms, d, es, g, stop }. La pendiente se mide sobre la distancia (no sobre el tiempo),
 * y `stop` marca los instantes en que no se avanza (una parada), para no dividir por cero.
 */
export function profileByTime(points, t, total, n = 160) {
  const out = [];
  if (!points?.length || !(total > 0)) return out;
  for (let i = 0; i <= n; i++) {
    const ms = (total * i) / n, d = distAtTime(points, t, ms);
    out.push({ ms, d, es: pointAt(points, d).es, g: gradeAt(points, d, 300), stop: i > 0 && i < n && d - out[i - 1].d < 1 });
  }
  return out;
}


// ---------- Salida y puesta de sol sin previsión ----------
/**
 * Orto y ocaso del día solar local que contiene `ms` (ecuación del orto de la NOAA, error de pocos minutos).
 * Devuelve { rise, set } en ms (UTC) o null si ese día no sale o no se pone el sol (latitudes polares).
 */
export function solarTimes(lat, lon, ms) {
  const rad = Math.PI / 180, J = ms / 86400000 + 2440587.5;
  const n = Math.floor(J - 2451545.0 + 0.5 + lon / 360), js = n - lon / 360;
  const M = (357.5291 + 0.98560028 * js) % 360, C = 1.9148 * Math.sin(M * rad) + 0.02 * Math.sin(2 * M * rad) + 0.0003 * Math.sin(3 * M * rad);
  const lam = (M + C + 180 + 102.9372) % 360, tr = 2451545.0 + js + 0.0053 * Math.sin(M * rad) - 0.0069 * Math.sin(2 * lam * rad);
  const dec = Math.asin(Math.sin(lam * rad) * Math.sin(23.4397 * rad)), c = (Math.sin(-0.833 * rad) - Math.sin(lat * rad) * Math.sin(dec)) / (Math.cos(lat * rad) * Math.cos(dec));
  if (!(c >= -1 && c <= 1)) return null;
  const w = Math.acos(c) / rad / 360, toMs = (j) => (j - 2440587.5) * 86400000;
  return { rise: toMs(tr - w), set: toMs(tr + w) };
}

export function routeSun(points, wx, start) {
  if (!points?.length) return null;
  const list = Array.isArray(wx) ? wx : [wx];
  function event(p, daily, key, fallback) {
    const day = ms => Math.floor(ms/86400000 + p.lon/360);
    const value = daily?.[key]?.find(t => Number.isFinite(t) && day(t*1000) === day(start));
    return value != null ? value*1000 : solarTimes(p.lat,p.lon,start)?.[fallback];
  }
  const rise = event(points[0],list[0]?.daily,'sunrise','rise');
  const set = event(points.at(-1),list.length > 1 ? list.at(-1)?.daily : null,'sunset','set');
  return Number.isFinite(rise) && Number.isFinite(set) ? {rise,set} : null;
}

// ---------- Hoja de ruta vertical ----------
const HR_ORDER = ['start', 'climb-start', 'climb', 'wall', 'pick', 'refill', 'station', 'toma', 'wp', 'climb-top', 'finish'];
/**
 * Muros para la hoja de ruta, sin ruido: solo los de 12 % o más de media; los que están a menos de 1 km uno de otro se juntan en una fila
 * (largo sumado, pendiente media ponderada); como mucho `max`, los más duros. Un muro dentro de un puerto con categoría no lleva fila propia:
 * se anota en el puerto (`inner`, por posición en `climbs`) con el más duro y cuántos más hay.
 * walls: [{ start, end, length, avg, max }] (lo que da findWalls). Devuelve { rows: [{ d, length, avg, max, n }], inner: Map }.
 */
export function wallRows(walls = [], climbs = [], { max = 8, gap = 1000 } = {}) {
  const ok = (walls || []).filter((w) => Number.isFinite(w?.start) && w.length > 0 && w.avg >= 0.12).sort((a, b) => a.start - b.start);
  const where = (w) => (climbs || []).findIndex((c) => c.cat && w.start >= c.start && w.start <= c.end);
  const free = [], byClimb = new Map();
  for (const w of ok) { const i = where(w); if (i < 0) free.push(w); else byClimb.set(i, [...(byClimb.get(i) || []), w]); }
  const groups = [];
  for (const w of free) {
    const g = groups[groups.length - 1];
    if (g && w.start - g.end < gap) { g.parts.push(w); g.end = Math.max(g.end, w.start + w.length); } else groups.push({ end: w.start + w.length, parts: [w] });
  }
  const rows = groups.map((g) => {
    const len = g.parts.reduce((x, w) => x + w.length, 0);
    return { d: g.parts[0].start, length: len, avg: g.parts.reduce((x, w) => x + w.avg * w.length, 0) / len, max: Math.max(...g.parts.map((w) => w.max ?? w.avg)), n: g.parts.length };
  }).sort((a, b) => b.avg - a.avg || b.length - a.length).slice(0, max).sort((a, b) => a.d - b.d);
  const inner = new Map([...byClimb].map(([i, ws]) => {
    const h = ws.reduce((b, w) => (w.avg > b.avg || (w.avg === b.avg && w.length > b.length) ? w : b), ws[0]);
    return [i, { d: h.start, length: h.length, avg: h.avg, max: h.max ?? h.avg, more: ws.length - 1 }];
  }));
  return { rows, inner };
}

/**
 * Filas de la hoja de ruta, en el orden en que las encuentras en la carretera.
 * Entrada ya aplanada (esta función no conoce la interfaz):
 *  climbs [{ start, end, len, gain, avg, cat, name }] · tomas [{ d, items:[nombre], grams, station }] · refills [{ d, name }]
 *  stations [{ i, d, name, stop, water, food }] · picks [{ d, ml, name }] · wps [{ d, name, type }] · walls (lo de findWalls, ver wallRows) · distance · ele(d)
 * Una toma hecha en una parada (`station` definido y a menos de 300 m) se funde con la fila de la parada, que guarda su `tomaRef`. Una subida con categoría da dos filas (inicio y cima);
 * un repecho, una sola.
 */
export function hojaRutaRows({ distance, climbs = [], tomas = [], refills = [], stations = [], picks = [], wps = [], walls = [], ele = () => null, repechos = false } = {}) {
  const rows = [{ kind: 'start', d: 0 }], wr = wallRows(walls, climbs);
  climbs.forEach((c, i) => {
    const base = { ref: i, cat: c.cat || '', name: c.name || '', len: c.len, gain: c.gain, avg: c.avg, wall: wr.inner.get(i) || null };
    if (c.cat) { rows.push({ ...base, kind: 'climb-start', d: c.start }, { ...base, kind: 'climb-top', d: c.end, ele: ele(c.end) }); }
    else if (repechos) rows.push({ ...base, kind: 'climb', d: c.start });   // los repechos solo si se piden: en la lista de tomas estorban
  });
  const used = new Set();
  for (const s of stations) {
    const free = (t, j) => t.station !== undefined && !used.has(j) && Math.abs(t.d - s.d) < 300;
    let k = tomas.findIndex((t, j) => free(t, j) && s.name && t.station === s.name);   // mismo nombre primero
    if (k < 0) k = tomas.findIndex((t, j) => free(t, j) && !stations.some((o) => o !== s && o.name && o.name === t.station));   // por cercanía, sin quitarle la toma a otra parada con su nombre
    if (k >= 0) used.add(k);
    rows.push({ kind: 'station', d: s.d, ref: s.i, name: s.name, stop: s.stop || 0, water: s.water !== false, items: k >= 0 ? tomas[k].items : [], grams: k >= 0 ? tomas[k].grams : 0, tomaRef: k >= 0 ? k : null });
  }
  tomas.forEach((t, i) => { if (!used.has(i)) rows.push({ kind: 'toma', d: t.d, ref: i, items: t.items, grams: t.grams }); });
  refills.forEach((r, i) => rows.push({ kind: 'refill', d: r.d, ref: i, name: r.name || '' }));
  picks.forEach((p, i) => rows.push({ kind: 'pick', d: p.d, ref: i, ml: p.ml, name: p.name || '' }));
  wps.filter((w) => w.type !== 'oficial').forEach((w, i) => rows.push({ kind: 'wp', d: w.d, ref: i, name: w.name, type: w.type }));
  wr.rows.forEach((w, i) => rows.push({ kind: 'wall', d: w.d, ref: i, length: w.length, avg: w.avg, max: w.max, n: w.n }));
  rows.push({ kind: 'finish', d: distance });
  return rows.filter((r) => Number.isFinite(r.d) && r.d >= 0 && r.d <= distance).sort((a, b) => a.d - b.d || HR_ORDER.indexOf(a.kind) - HR_ORDER.indexOf(b.kind));
}

/** Agrupa las filas de la hoja de ruta por hora de salida (cada fila lleva su `ms`) y les pone los hidratos de esa hora (`hours` viene de fuelTotals). Una hora sin tomas sale igual: así se ve el hueco. */
export function hojaRutaHours(rows, hours) {
  const H = hours.length, g = hours.map((x) => ({ h: x.h, hc: x.hc, food: x.food ?? x.hc, drink: x.drink ?? 0, target: x.target, low: !!x.low, rows: [], tomas: 0 }));
  if (!H) return g;
  for (const r of rows) g[Math.max(0, Math.min(H - 1, Math.floor((r.ms || 0) / 3600000)))].rows.push(r);
  g.forEach((x) => { x.tomas = x.rows.filter((r) => r.kind === 'toma' || (r.kind === 'station' && r.grams > 0)).length; });
  return g;
}

// ---------- Vista rápida ----------
/** Alertas de la salida, de más a menos importante (hasta 3). La usan el resumen de la sección 1 y la vista rápida. */
export function rideAlerts({ start, end, sun = null, along = [] } = {}) {
  const out = [], a = (along || []).filter(covered);
  if (sun && start < sun.rise) out.push('sales de noche');
  if (sun && end > sun.set) out.push(sun.endsDark===false?'tramo nocturno':'llegas de noche');
  if (a.length) {
    const rain = Math.max(...a.map((w) => w.rainProb ?? 0)); if (rain > VERDICT_LIMITS.rainWarn) out.push(`lluvia ${weatherNumber(rain)} %`);
    const wind = Math.max(...a.map((w) => w.wind ?? 0)); if (wind >= 25) out.push('viento fuerte');
    const cold = Math.min(...a.map((w) => w.feels ?? w.temp ?? 99)); if (cold < VERDICT_LIMITS.feelsWarn) out.push(`frío ${weatherNumber(cold)} °C`);
    const hot = Math.max(...a.map((w) => w.feels ?? w.temp ?? -99)); if (hot >= 32) out.push(`calor ${Math.round(hot)} °C`);
  }
  return out.slice(0, 3);
}
/**
 * Alertas de seguridad con gravedad: rachas fuertes y sensación térmica bajo cero.
 * `warn` = ámbar, `bad` = rojo. Solo datos, sin consejos. Las muestras de `along` van separadas
 * varios km, así que el texto dice «hacia el km».
 * Rachas: > 50 km/h aviso, > 75 km/h peligro (los mismos umbrales que el veredicto, `VERDICT_LIMITS`). Frío (sensación <0 °C): peligro en una subida o en los 6 km
 * siguientes a su cima (la bajada, donde más enfría); aviso en el resto.
 */
export function safetyAlerts({ along = [], climbs = [], off = 0 } = {}) {
  const a = (along || []).filter(covered), out = [];
  if (!a.length) return out;
  const g = a.filter((w) => Number.isFinite(w.gust));
  if (g.length) {
    const top = g.reduce((b, w) => (w.gust > b.gust ? w : b), g[0]);
    if (top.gust > VERDICT_LIMITS.gustWarn) out.push({ id: 'rachas', weatherEvent:'gust', sample:top, level: top.gust > VERDICT_LIMITS.gustBad ? 'bad' : 'warn', d: top.d, text: `Rachas ${weatherNumber(top.gust)} km/h hacia el km ${Math.round((top.d + off) / 1000)}` });
  }
  const f = a.filter((w) => Number.isFinite(coldReading(w)));
  const cold = f.filter(w=>coldReading(w)<0);
  if (cold.length) {
    const low = cold.reduce((b, w) => (coldReading(w) < coldReading(b) ? w : b), cold[0]);
    const onClimb = (w) => climbs.some((c) => w.d >= c.start - 500 && w.d <= c.end + 6000);
    const hit = cold.filter(onClimb).sort((a,b)=>coldReading(a)-coldReading(b))[0] || low, hard = onClimb(hit), v = weatherNumber(coldReading(hit));
    const nm = hard ? climbs.find((c) => hit.d >= c.start - 500 && hit.d <= c.end + 6000)?.name : null;
    out.push({ id: 'frio', weatherEvent:'cold', sample:hit, ref: 'ropa', level: hard ? 'bad' : 'warn', d: hit.d, text: `${Number.isFinite(hit.feels) ? 'Sensación' : 'Aire'} ${v} °C hacia el km ${Math.round((hit.d + off) / 1000)}${nm ? ` (${nm})` : ''}` });
  }
  return out.sort((x, y) => (x.level === y.level ? 0 : x.level === 'bad' ? -1 : 1));
}
/**
 * Reglas de riesgo: combinaciones que se pueden ver antes de salir. Solo datos y una acción concreta, sin consejos de salud.
 * Reutiliza lo que ya calculan el plan de agua, los muros y el sodio orientativo (no los recalcula) y no repite
 * lo que ya dice «Qué ponerse» (`ref: 'ropa'` lleva ahí). Devuelve [{ id, level: 'bad'|'warn', d, text, hint?, ref? }],
 * rojos antes que ámbar y por km, como mucho `max`. Sin previsión (`along` vacío) no evalúa nada.
 *  dry: [{ d0, d1, ms }] tramos sin agua (m, ms); fountains: [{ d, off, name }]; walls: [{ start, end, avg }];
 *  mlh: ml/h previstos; na: { perH, sweat, durMin } solo si el plan de comida está activo.
 */
export function riskRules({ along = [], climbs = [], walls = [], dry = [], fountains = [], mlh = null, na = null, off = 0, max = 8, bike = 'road' } = {}) {
  const a = (along || []).filter(covered);
  if (!a.length) return [];
  const K = (d) => Math.round((d + off) / 1000), near = (d, lim) => { const w = a.reduce((b, x) => (Math.abs(x.d - d) < Math.abs(b.d - d) ? x : b), a[0]); return Math.abs(w.d - d) <= lim ? w : null; };
  const out = safetyAlerts({ along, climbs, off });
  // rachas laterales en la cima de un puerto con categoría (el viento cruzado pesa más con ruedas de perfil alto)
  for (const c of climbs || []) {
    if (!climbCategory(c)) continue;
    const w = near(c.end, 3000);
    if (w && w.rel?.kind === 'lateral' && Number.isFinite(w.gust) && w.gust >= 65) {
      out.push({ id: `cima-${Math.round(c.end / 10000)}`, level: w.gust > VERDICT_LIMITS.gustBad ? 'bad' : 'warn', d: c.end, text: `Rachas laterales de ${Math.round(w.gust)} km/h en la cima del km ${K(c.end)}`, hint: bike === 'road' ? 'Con ruedas de perfil alto (más de 45 mm), ojo en la cima' : 'Viento lateral en la cima: agarra bien el manillar' });
      const i = out.findIndex((x) => x.id === 'rachas' && Math.abs(x.d - c.end) < 5000); if (i >= 0) out.splice(i, 1);
    }
  }
  // tramo sin agua con calor
  for (const g of dry || []) {
    const inside = a.filter((w) => w.d >= g.d0 && w.d <= g.d1), t = Math.max(...(inside.length ? inside : [near(g.d0, 1e9)]).map((w) => w.temp ?? -99));
    if (!(t >= 28) || !(g.d1 - g.d0 >= 15000)) continue;
    const need = Number.isFinite(mlh) && g.ms > 0 ? Math.round(((mlh * g.ms) / 3600000) / 50) * 50 : null;
    const f = (fountains || []).filter((x) => x.d >= g.d0 - 2000 && x.d <= g.d1 && (x.off ?? 0) <= 500).sort((x, y) => x.d - y.d)[0];
    const parts = [need ? `Te harían falta unos ${need} ml` : null, f ? `fuente cerca del km ${K(f.d)}${f.off >= 30 ? ` (a ${Math.round(f.off)} m)` : ''}` : 'sin fuentes marcadas en el tramo'].filter(Boolean);
    out.push({ id: `seco-${Math.round(g.d0 / 10000)}`, ref: 'agua', level: t >= 33 || g.ms >= 3 * 3600000 ? 'bad' : 'warn', d: g.d0, text: `Del km ${K(g.d0)} al ${K(g.d1)} no hay agua prevista y harán ${Math.round(t)} °C`, hint: parts.join(' · ') });
  }
  // muro con viento de cara fuerte
  for (const m of walls || []) {
    const w = near(m.start, 3000);
    if (w && w.rel?.kind === 'cara' && w.wind >= 35) out.push({ id: `muro-${Math.round(m.start / 10000)}`, level: 'warn', d: m.start, text: `Muro del km ${K(m.start)} (${Math.round((m.avg ?? 0) * 100)} %) con ${Math.round(w.wind)} km/h de viento de cara` });
  }
  // sodio del plan por debajo del rango orientativo con calor
  if (na && Number.isFinite(na.perH)) {
    const tmax = Math.max(...a.map((w) => w.temp ?? -99)), r = tmax >= 30 ? sodiumRange(tmax, na.sweat, na.durMin, na.level) : null;
    if (r && !r.skip && na.perH < r.lo * 0.7) out.push({ id: 'sodio', ref: 'sodio', level: 'warn', d: 0, text: `Sodio del plan: ${Math.round(na.perH)} mg/h con hasta ${Math.round(tmax)} °C`, hint: `Para ese calor se suele llevar de ${r.lo} a ${r.hi} mg/h` });
  }
  return out.sort((x, y) => (x.level === y.level ? x.d - y.d : x.level === 'bad' ? -1 : 1)).slice(0, max);
}
/**
 * Texto corto para pegar en el grupo de WhatsApp (6 líneas como mucho; lo que falta se omite, nada se inventa).
 * Las horas, el viento y los nombres llegan ya formateados: esta función no depende de la zona horaria.
 *  { name, day, start, end, km, gain, wind: { dir, kmh, head (0–1)|null }, temp: { min, max }|null, rain (% máximo)|null,
 *    ports: { n, best: { name, km, len, avg } }|null, water: [km…], stops: [{ name, km }], risk: texto|null }
 */
export function groupBrief({ name = '', day = '', start = '', end = '', km = null, gain = null, wind = null, temp = null, rain = null, ports = null, water = [], stops = [], risk = null } = {}) {
  const n1 = (x) => String(Math.round(x * 10) / 10).replace('.', ','), l = [];
  l.push([name, day].filter(Boolean).join(' · '));
  const sal = [start ? `Salida ${start}` : null, Number.isFinite(km) ? `${Math.round(km)} km${Number.isFinite(gain) ? ` / +${Math.round(gain)} m` : ''}` : null].filter(Boolean);
  if (sal.length) l.push(sal.join(' · '));
  const w = [];
  if (wind && Number.isFinite(wind.kmh)) w.push(`Viento ${wind.dir ? `${wind.dir} ` : ''}${Math.round(wind.kmh)} km/h${Number.isFinite(wind.head) && wind.head >= 0.05 ? ` (${Math.round(wind.head * 100)} % de cara)` : ''}`);
  if (temp && Number.isFinite(temp.min)) w.push(Math.round(temp.min) === Math.round(temp.max) ? `${Math.round(temp.min)} °C` : `${Math.round(temp.min)} a ${Math.round(temp.max)} °C`);
  if (Number.isFinite(rain) && rain >= 20) w.push(`lluvia ${Math.round(rain)} %`);
  if (w.length) l.push(w.join(' · '));
  if (ports && ports.n > 0) l.push(`${ports.n} puerto${ports.n === 1 ? '' : 's'}${ports.best ? `, el más duro: ${ports.best.name ? `${ports.best.name}, ` : ''}${n1(ports.best.len)} km al ${n1(ports.best.avg * 100)} % (km ${Math.round(ports.best.km)})` : ''}`);
  const par = [];
  const wk = [...new Set((water || []).filter(Number.isFinite).map((x) => Math.round(x)))].sort((a, b) => a - b);
  if (wk.length) par.push(`Agua km ${wk.join(', ')}`);
  const st = (stops || []).filter((x) => Number.isFinite(x.km)).sort((a, b) => a.km - b.km);
  if (st.length) par.push(`Paradas: ${st.map((x) => `${x.name ? `${x.name} ` : ''}km ${Math.round(x.km)}`).join(', ')}`);
  if (par.length) l.push(par.join(' · '));
  if (end) l.push(`Llegada ${end}`);
  if (risk) l.push(`Ojo: ${risk}`);
  return l.filter(Boolean).slice(0, 8).join('\n');
}
/**
 * Viento relativo a lo largo de la ruta para una hora de salida: cada muestra manda sobre el tramo que la rodea
 * (de la mitad con la anterior a la mitad con la siguiente). `ds`: distancia de cada muestra (m); `wx`: weatherAlong de esa salida.
 * Devuelve { head, favor, cross, calm } en metros, `penalty` (km/h: media sobre toda la ruta de la componente de cara, 0 si no hay),
 * `gust` (racha máxima, km/h) y `gustAt` (m donde ocurre). Sin viento en las muestras, todo a 0.
 */
export function windKm(ds, wx, total) {
  const n = Math.min(ds.length, wx.length), out = { head: 0, favor: 0, cross: 0, calm: 0, penalty: 0, gust: 0, gustAt: null };
  if (!n || !(total > 0)) return out;
  let pen = 0;
  for (let k = 0; k < n; k++) {
    const w = wx[k];
    if (!w || w.wind === undefined || !w.rel) continue;
    const a = k === 0 ? 0 : (ds[k - 1] + ds[k]) / 2, b = k === n - 1 ? total : (ds[k] + ds[k + 1]) / 2, len = Math.max(0, b - a);
    const key = w.rel.kind === 'cara' ? 'head' : w.rel.kind === 'favor' ? 'favor' : w.rel.kind === 'poco' ? 'calm' : 'cross';
    out[key] += len; pen += Math.max(0, w.rel.head) * len;
    if (Number.isFinite(w.gust) && w.gust > out.gust) { out.gust = w.gust; out.gustAt = ds[k]; }
  }
  out.penalty = pen / total;
  return out;
}
/** Intensidad del viento de cara por su componente frontal media (km/h). */
export const headLevel = (head) => (head >= 22 ? 'fuerte' : head >= 12 ? 'moderado' : 'suave');
/**
 * Tramos con viento de cara, con la dirección real del recorrido cada `step` m. La previsión de cada celda es la de la
 * muestra más cercana (`rows`: weatherAlong). Une tramos separados por `bridge` m o menos y no lista los de menos de `min` m,
 * aunque sí los suma en `headM`. Lo que no tiene previsión va a `unknownM`: nunca se da por calma.
 * `impact` = componente frontal × distancia; `worst` es el índice del tramo donde más se acumula.
 */
export function headwindStretches(points, rows, { step = 500, bridge = 1000, min = 1000 } = {}) {
  const total = points?.at(-1)?.d;
  const out = { cells: [], stretches: [], headM: 0, unknownM: 0, worst: -1 };
  if (!(total > 0) || !rows?.length) return { ...out, unknownM: total > 0 ? total : 0 };
  const n = Math.max(1, Math.round(total / step)), size = total / n;
  let j = 0;
  for (let i = 0; i < n; i++) {
    const from = i * size, to = i === n - 1 ? total : from + size, mid = (from + to) / 2;
    while (j + 1 < rows.length && Math.abs(rows[j + 1].d - mid) <= Math.abs(rows[j].d - mid)) j++;
    const w = rows[j], speed = w.outsideForecast ? NaN : w.wind;
    const known = Number.isFinite(speed) && (speed < 6 || Number.isFinite(w.windFrom));
    const rel = known ? windRelative(headingAt(points, mid, size / 2), w.windFrom ?? 0, speed) : null;
    const cell = { from, to, kind: rel ? rel.kind : 'sin', head: rel ? rel.head : null, wind: known ? speed : null, gust: known && Number.isFinite(w.gust) ? w.gust : null };
    out.cells.push(cell);
    if (!known) out.unknownM += to - from;
    else if (rel.kind === 'cara') out.headM += to - from;
  }
  const groups = [];
  for (const c of out.cells) {
    if (c.kind !== 'cara') continue;
    const g = groups.at(-1);
    // Una racha a favor o un hueco de previsión separa siempre dos tramos.
    if (g && c.from - g.to <= bridge + 1 && !out.cells.some((x) => x.from >= g.to - 1 && x.to <= c.from + 1 && ['favor', 'sin'].includes(x.kind))) { g.to = c.to; g.cells.push(c); }
    else groups.push({ from: c.from, to: c.to, cells: [c] });
  }
  out.stretches = groups.filter((g) => g.to - g.from >= Math.min(min, total / 4) - 1).map(({ from, to, cells }) => {
    const m = cells.reduce((a, c) => a + c.to - c.from, 0), impact = cells.reduce((a, c) => a + c.head * (c.to - c.from), 0);
    const gusts = cells.map((c) => c.gust).filter((g) => g !== null);
    return { from, to, head: impact / m, wind: Math.max(...cells.map((c) => c.wind)), gust: gusts.length ? Math.max(...gusts) : null, impact, level: headLevel(impact / m) };
  });
  out.stretches.forEach((s, i) => { if (out.worst < 0 || s.impact > out.stretches[out.worst].impact) out.worst = i; });
  return out;
}
/**
 * Compara salidas candidatas por el viento. `cands`: [{ st, head, favor, penalty, gust, ... }]; `base`: la de referencia (la que tienes puesta).
 * Si hay una candidata con >10 km menos de viento de cara (o >5 km/h menos de media) que `base`, devuelve { st, saveKm, savePenalty }; si no, null.
 */
export function windInsight(cands, base) {
  if (!base || !cands?.length) return null;
  const best = cands.filter((c) => c.st !== base.st).reduce((b, c) => (!b || c.head < b.head ? c : b), null);
  if (!best) return null;
  const saveKm = (base.head - best.head) / 1000, savePenalty = base.penalty - best.penalty;
  return saveKm > 10 || savePenalty > 5 ? { st: best.st, saveKm, savePenalty } : null;
}
/** Tiempo por horas: la salida y una fila por hora (cada 2 h si dura más de 8), como mucho `max` filas. */
export function hourlyRows(along, { max = 8 } = {}) {
  const a = (along || []).filter((w) => covered(w) && Number.isFinite(w.eta));
  if (!a.length) return [];
  const H = 3600000, t0 = a[0].eta, t1 = a[a.length - 1].eta, step = (t1 - t0) / H > 8 ? 2 * H : H;
  const near = (t) => a.reduce((b, w, i) => (Math.abs(w.eta - t) < Math.abs(a[b].eta - t) ? i : b), 0);
  const idx = [0];
  for (let t = Math.ceil(t0 / H) * H; t <= t1 + 1; t += step) { const i = near(t); if (!idx.includes(i)) idx.push(i); }
  const pick = idx.sort((x, y) => x - y);
  const keep = pick.length > max ? pick.filter((_, k) => k === 0 || k === pick.length - 1 || k % Math.ceil(pick.length / max) === 0).slice(0, max) : pick;
  return keep.map((i) => ({ eta: a[i].eta, d: a[i].d, temp: a[i].temp, feels: a[i].feels, rainProb: a[i].rainProb, wind: a[i].wind, gust: a[i].gust, kind: a[i].rel?.kind }));
}
const QV_DROP = new Set(['climb']);
const QV_WP = new Set(['avit', 'oficial', 'agua', 'bar', 'reagrupa']);
/**
 * Filas de la vista rápida: la hoja de ruta sin repechos, cimas ni waypoints que no sean de agua o comida.
 * Con la salida en marcha (`now` entre la salida y la llegada) separa lo ya pasado de lo que queda y marca la siguiente.
 * Las filas llevan `ms` (milisegundos desde la salida) puestos por quien llama.
 */
export function quickView({ rows = [], now = null, start = 0, total = 0, posD = null } = {}) {
  const keep = rows.filter((r) => !QV_DROP.has(r.kind) && (r.kind !== 'wp' || QV_WP.has(r.type)));
  const mode0 = now === null || now < start ? 'before' : now > start + total ? 'after' : 'during';
  const elapsed = mode0 === 'during' ? now - start : -1;
  const byPos = posD !== null && Number.isFinite(posD); // con GPS manda dónde estás, no el reloj (ir más lento que el plan es lo normal)
  const done = byPos ? keep.filter((r) => r.d < posD - 100).length : mode0 === 'after' ? keep.length : mode0 === 'during' ? keep.filter((r) => r.ms < elapsed).length : 0;
  const rest = keep.slice(done).map((r, i) => (i === 0 && (mode0 === 'during' || byPos) ? { ...r, next: true } : r));
  const mode = mode0 === 'after' && byPos && rest.length ? 'during' : mode0;
  // `from`: desde dónde cuenta el km parcial de la primera fila que queda (tu posición con GPS; si no, la última fila ya pasada)
  return { mode, done, rest, from: byPos ? posD : done > 0 ? keep[done - 1].d : 0 };
}

/** Kilómetros parciales: cada fila lleva `part`, la distancia desde la fila anterior que se ve (la primera, desde `from`). Se llama con las filas que se van a mostrar. */
export function qvPartial(rows = [], { from = 0 } = {}) {
  let prev = Number.isFinite(from) ? from : 0;
  return rows.map((r) => { const part = Math.max(0, r.d - prev); prev = r.d; return { ...r, part }; });
}
/** Tipo de fila para el color de su barra y su icono: eat (comer), water (agua), danger (muro), climb, start (salida y meta) u other. */
export function qvTone(r) {
  switch (r?.kind) {
    case 'toma': return 'eat';
    case 'station': return (r.items?.length || r.grams > 0) ? 'eat' : r.water ? 'water' : 'other';
    case 'refill': case 'pick': return 'water';
    case 'wp': return r.type === 'agua' ? 'water' : r.type === 'avit' ? 'eat' : 'other';
    case 'wall': return 'danger';
    case 'climb-start': case 'climb-top': case 'climb': return 'climb';
    case 'start': case 'finish': return 'start';
    default: return 'other';
  }
}

/** Reparte las filas por hora de marcha y les pone los hidratos de esa hora (los de fuelTotals, que cuentan también la bebida) frente a su objetivo. */
export function qvHours(rows = [], hours = []) {
  const H = Math.max(1, hours.length || 1), by = [];
  for (const r of rows) { const h = Math.min(H - 1, Math.max(0, Math.floor((r.ms || 0) / 3600000))); (by[h] ||= { h, rows: [] }).rows.push(r); }
  return by.filter(Boolean).map((g) => ({ ...g, hc: hours[g.h]?.hc ?? null, target: hours[g.h]?.target ?? null }));
}
/** Resumen del tiempo de la salida en una línea: temperatura, viento (y % de cara) y lluvia. */
export function wxSummary(along = []) {
  const a = (along || []).filter((w) => w.wind !== undefined);
  if (!a.length) return null;
  const t = a.map((w) => w.temp).filter(Number.isFinite);
  return { tmin: t.length ? Math.min(...t) : null, tmax: t.length ? Math.max(...t) : null, wind: Math.max(...a.map((w) => w.wind)), head: Math.round((a.filter((w) => w.rel?.kind === 'cara').length / a.length) * 100), rain: Math.max(...a.map((w) => w.rainProb ?? 0)) };
}
/** ¿La fila pide hacer algo (comer, beber, rellenar, subir…)? Una toma sin alimentos o una parada sin parada, agua ni comida no. */
export function qvActionable(r) {
  if (!r) return false;
  if (r.kind === 'toma') return (r.items?.length || 0) > 0;
  if (r.kind === 'station') return (r.stop || 0) > 0 || r.water !== false || (r.items?.length || 0) > 0;
  return true;
}
/** Lo próximo que toca: la siguiente toma, el siguiente agua y la siguiente subida, por orden de kilómetro. */
export function nextUp(rest = [], n = 3) {
  const isToma = (r) => (r.kind === 'toma' && r.items?.length) || (r.kind === 'station' && r.items?.length);   // una toma vacía no es nada que comer
  const isWater = (r) => r.kind === 'refill' || r.kind === 'pick' || (r.kind === 'station' && r.water) || (r.kind === 'wp' && r.type === 'agua');
  const isClimb = (r) => r.kind === 'climb-start';
  return [['toma', rest.find(isToma)], ['agua', rest.find(isWater)], ['subida', rest.find(isClimb)]].filter(([, r]) => r).map(([type, row]) => ({ type, row })).sort((a, b) => a.row.d - b.row.d).slice(0, n);
}
/**
 * Dónde estás sobre la ruta a partir de un punto GPS. Devuelve { d, off, outside }.
 * - Solo cuentan los puntos de la ruta a menos de `maxOff` m. Si no hay ninguno, `outside` y la `d` del más cercano.
 * - Con una posición anterior (`prevD`) se busca en una ventana que crece con el tiempo (a 60 km/h como mucho), así
 *   al sacar el móvil del bolsillo 30 min después no se queda «fuera de ruta»; si ahí no hay nada, se busca en toda.
 * - En una ida y vuelta, entre los puntos cercanos manda el que toca según el reloj (`expectD`).
 */
export function routePos(points, lat, lon, { prevD = null, dtMs = 0, expectD = null, maxOff = 300 } = {}) {
  if (!points?.length) return null;
  const k = Math.cos(rad(lat)), M = 111320, off = (p) => Math.hypot((p.lat - lat) * M, (p.lon - lon) * k * M);
  let near = null, nearOff = Infinity; const cand = [];
  for (const p of points) { const o = off(p); if (o < nearOff) { nearOff = o; near = p; } if (o <= maxOff) cand.push({ d: p.d, o }); }
  if (!cand.length) return { d: near.d, off: nearOff, outside: true };
  let pool = cand, win = false;
  if (prevD !== null && Number.isFinite(prevD)) {
    const lo = prevD - 1000, hi = prevD + (Math.max(0, dtMs) / 1000) * 16.7 + 1000, w = cand.filter((c) => c.d >= lo && c.d <= hi);
    if (w.length) { pool = w; win = true; }
  }
  let best = pool[0];
  if (!win && Number.isFinite(expectD)) { for (const c of pool) if (Math.abs(c.d - expectD) < Math.abs(best.d - expectD)) best = c; }
  else for (const c of pool) if (c.o < best.o) best = c;
  return { d: best.d, off: best.o, outside: false };
}

// ---------- Rellenos de agua inteligentes ----------
/**
 * Dónde rellenar los bidones para no quedarse sin agua. Simula `drinkPlan` con lo que ya hay (`fixed`: horas de los rellenos
 * de las paradas; los bidones que se cogen por el camino van dentro de `bottles`) y, mientras se acabe el líquido, añade un
 * relleno en el último punto de agua anterior al momento de quedarse seco (con `reserveMin` minutos de reserva), que es lo
 * que menos paradas pide. Entre los puntos de los últimos 15 min prefiere el que cae justo antes de una subida larga, no el
 * del fondo de una bajada fuerte y no el dudoso. `spots`: [{ ms, d, name, kind, unsure }] (fuentes y paradas con agua).
 * Si no hay ningún punto de agua, propone un kilómetro «en un pueblo o bar» y lo avisa.
 * Devuelve { refills: [{ ms, d?, name, kind: 'fuente' | 'km', unsure }], warnings: [{ kind: 'sin-fuente' | 'no-llega', ms }], plan }.
 */
export function smartRefills(total, { mlh = 500, bottles = [], holders = null, fixed = [], spots = [], tm = null, refill = null, reserveMin = 15, minGapMin = 25, allowVirtual = true, refillDelayMs = 0, climateCheck = null, effort = null } = {}) {
  const out = [], warnings = [];
  const shifted = ms => ms + out.reduce((n,r)=>n+(r.ms<ms ? refillDelayMs : 0),0);
  const run = () => {
    const duration=total+out.length*refillDelayMs;
    const opts={mlh,bottles:bottles.map(b=>({...b,pickMs:b.pickMs>0?shifted(b.pickMs):b.pickMs})),holders,
      refills:[...fixed,...out.map(r=>r.ms)].map(shifted),refill,effort:delayEffort(effort,out.map(r=>r.ms),refillDelayMs)};
    const plan=drinkPlan(duration,opts);
    const climateCut=climateCheck?.(opts,out.map(r=>r.ms));
    const runOut=Number.isFinite(climateCut)&&(plan.runOut===null||climateCut<plan.runOut)?climateCut:plan.runOut;
    return {plan,runOut};
  };
  const cap = Math.ceil(total / (minGapMin * 60000)) + 2;
  for (let it = 0; it < cap; it++) {
    const {plan,runOut}=run();
    if (runOut === null) return { refills: out, warnings, plan, ...(climateCheck?{runOut}:{}) };
    const lastMs = Math.max(0, ...fixed.filter(m=>shifted(m)<runOut), ...out.map(r=>r.ms));
    const limit = runOut - reserveMin * 60000 - out.length*refillDelayMs, from = Math.max(10 * 60000, lastMs + minGapMin * 60000);
    if (limit < from) { warnings.push({ kind: 'no-llega', ms: runOut }); break; }
    const cand = spots.filter((s) => s.ms >= from && s.ms <= limit && s.ms < total - 10 * 60000);
    let pick = null;
    if (cand.length) {
      const latest = Math.max(...cand.map((s) => s.ms));
      const score = (s) => {
        const c = tm ? terrainIn(tm, s.ms) : null;
        let v = ((latest - s.ms) / 60000) * 0.5;
        if (c && (c.cls === 'malo' || c.cls === 'prohibido')) v += 30;
        if (c && c.before) v -= 6;
        if (s.unsure) v += 10;
        return v;
      };
      pick = cand.filter((s) => latest - s.ms <= 15 * 60000).sort((a, b) => score(a) - score(b) || b.ms - a.ms)[0];
    }
    if (!pick) {
      if (!allowVirtual) { warnings.push({ kind: 'sin-fuente', ms: runOut }); break; }
      const ms = Math.round(limit / 60000) * 60000;
      if (ms >= total - 10 * 60000) { warnings.push({ kind: 'no-llega', ms: runOut }); break; }
      pick = { ms, kind: 'km', name: '' };
      warnings.push({ kind: 'sin-fuente', ms });
    }
    out.push({ ms: pick.ms, ...(pick.d != null ? { d: pick.d } : {}), name: pick.name || '', kind: pick.kind || 'fuente', unsure: !!pick.unsure });
    out.sort((a, b) => a.ms - b.ms);
  }
  const last = run();
  if (last.runOut !== null && !warnings.some((w) => w.kind === 'no-llega')) warnings.push({ kind: 'no-llega', ms: last.runOut });
  return { refills: out, warnings, plan: last.plan,...(climateCheck?{runOut:last.runOut}:{}) };
}

// ---------- Qué ponerse (rutas largas) ----------
/**
 * Recomendaciones de ropa para salidas largas (desde `minMin` minutos), a partir de la previsión en cada punto de la ruta:
 * frío al salir (y si luego se calienta, que lo lleves plegable), caídas bruscas de sensación térmica (chaleco antes de bajar),
 * arriba de los puertos, lluvia, viento fuerte, calor, sol (UV) y noche. Orientativas: no sustituyen al criterio de cada uno.
 * `along`: la previsión por punto (weatherAlong). `climbs`: las subidas (para mirar la cima). Devuelve
 * [{ id, level: 'importante' | 'util', title, text, d, ms }], las más importantes primero y como mucho `max`.
 */
export function clothingTips(along = [], { totalMs = 0, climbs = [], minMin = 120, max = 6 } = {}) {
  const a = (along || []).filter((w) => Number.isFinite(w?.temp) && w.wind !== undefined && Number.isFinite(w.eta));
  if (totalMs < minMin * 60000 || a.length < 3) return [];
  const feel = (w) => (Number.isFinite(w.feels) ? w.feels : w.temp), deg = (x) => `${Math.round(x)} °C`, kmTxt = (d) => `${(d / 1000).toFixed(d >= 100000 ? 0 : 1).replace('.', ',')}`;
  const tips = [], t0 = a[0].eta;
  // 1) salida fría
  const first = a.filter((w) => w.eta - t0 <= 60 * 60000), f0 = Math.min(...first.map(feel));
  if (f0 <= 12) {
    const later = a.filter((w) => w.eta - t0 > 60 * 60000 && w.eta - t0 <= 150 * 60000), warm = later.length ? later.reduce((b, w) => (feel(w) > feel(b) ? w : b), later[0]) : null;
    const gear = f0 < 5 ? 'guantes largos, manguitos, chaleco cortavientos y piernitas (o culote largo), con un buff para el cuello' : f0 < 10 ? 'manguitos y chaleco cortavientos; guantes cortos si eres friolero' : 'sin manguitos: un chaleco o cortavientos plegable en el bolsillo';
    const unwind = warm && feel(warm) - f0 >= 6 ? ` Hacia el km ${kmTxt(warm.d)} subirás a ${deg(feel(warm))}: lo que te sobre, plegado en los bolsillos.` : '';
    tips.push({ id: 'frio-salida', level: f0 <= 5 ? 'importante' : 'util', title: 'Salida fría', text: `Al salir la sensación es de ${deg(f0)}: ${gear}.${unwind}`, d: 0, ms: a[0].eta });
  }
  // 2) caída brusca de sensación térmica: arriba de una bajada larga, la hora de la tarde o un valle
  const drops = [];
  for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length && a[j].eta - a[i].eta <= 90 * 60000; j++) {
    const drop = feel(a[i]) - feel(a[j]);
    if (drop >= 6) drops.push({ i, j, drop });
  }
  drops.sort((x, y) => y.drop - x.drop);
  const usedD = [];
  for (const x of drops) {
    if (usedD.some((d) => Math.abs(d - a[x.i].d) < 20000)) continue;
    usedD.push(a[x.i].d);
    const down = (a[x.i].es ?? 0) - (a[x.j].es ?? 0) > 200;
    tips.push({ id: `bajada-${x.i}`, level: feel(a[x.j]) <= 10 ? 'importante' : 'util', title: down ? 'Chaleco antes de bajar' : 'Bajada de temperatura', text: `Del km ${kmTxt(a[x.i].d)} al ${kmTxt(a[x.j].d)} la sensación pasa de ${deg(feel(a[x.i]))} a ${deg(feel(a[x.j]))}${down ? ' al bajar' : ''}: ponte un chaleco o cortavientos en el km ${kmTxt(a[x.i].d)}, antes de empezar${down ? ' el descenso' : ''}, y no esperes a tener frío.`, d: a[x.i].d, ms: a[x.i].eta });
    if (usedD.length >= 2) break;
  }
  // 3) cima de los puertos más fríos que su pie
  const near = (d) => a.reduce((b, w) => (Math.abs(w.d - d) < Math.abs(b.d - d) ? w : b), a[0]);
  for (const c of (climbs || []).filter((x) => x.end - x.start >= 3000 && x.gain >= 250).slice(0, 8)) {
    const bot = near(c.start), top = near(c.end);
    if (bot === top || feel(bot) - feel(top) < 5 || feel(top) > 14 || tips.some((t) => t.id.startsWith('bajada-') && Math.abs(t.d - c.end) < 8000)) continue;
    tips.push({ id: `cima-${Math.round(c.end)}`, level: feel(top) <= 8 ? 'importante' : 'util', title: 'Frío en la cima', text: `Arriba del puerto del km ${kmTxt(c.end)} hará ${deg(feel(top))} de sensación (abajo, ${deg(feel(bot))}): lleva un chaleco a mano para el descenso.`, d: c.end, ms: top.eta });
    break;
  }
  // 4) lluvia
  const rainy = a.filter((w) => (w.rainProb ?? 0) >= 40 || (w.rain ?? 0) >= 0.3);
  if (rainy.length) {
    const pm = Math.max(...rainy.map((w) => w.rainProb ?? 0)), r0 = rainy[0], r1 = rainy[rainy.length - 1], cold = Math.min(...rainy.map(feel)) <= 12;
    tips.push({ id: 'lluvia', level: pm >= 70 ? 'importante' : 'util', title: 'Lluvia', text: `${pm > 0 ? `Hay hasta un ${Math.round(pm)} % de probabilidad de lluvia` : 'Se espera lluvia'} entre el km ${kmTxt(r0.d)} y el ${kmTxt(r1.d)}: impermeable ligero plegable${pm >= 70 ? ', guardabarros y guantes que no se empapen' : ''}${cold ? '; con este frío, mejor chaleco debajo' : ''}.`, d: r0.d, ms: r0.eta });
  }
  // 5) viento fuerte
  const gustMax = Math.max(...a.map((w) => w.gust ?? w.wind ?? 0)), windMax = Math.max(...a.map((w) => w.wind ?? 0));
  if (gustMax >= 45 || windMax >= 30) tips.push({ id: 'viento', level: gustMax >= 60 ? 'importante' : 'util', title: 'Viento fuerte', text: `Rachas de hasta ${Math.round(gustMax)} km/h: un cortavientos ligero pesa poco y se nota mucho, sobre todo en las bajadas y si pasas calor al subir.`, d: 0, ms: t0 });
  // 6) calor y sol
  const tmax = Math.max(...a.map((w) => w.temp)), hot = a.find((w) => w.temp >= 28 || feel(w) >= 30), uv = Math.max(...a.map((w) => w.uv ?? 0));
  if (hot) tips.push({ id: 'calor', level: tmax >= 33 ? 'importante' : 'util', title: 'Calor', text: `Se llega a ${deg(tmax)}${feel(hot) >= tmax + 3 ? ` (sensación de ${deg(feel(hot))})` : ''}: ropa clara y transpirable, casco ventilado, un bidón de más (o un relleno extra) y algo para refrescarte en las fuentes.`, d: hot.d, ms: hot.eta });
  if (uv >= 6) tips.push({ id: 'sol', level: uv >= 8 ? 'importante' : 'util', title: 'Sol fuerte', text: `Índice UV de hasta ${Math.round(uv)}: protección solar antes de salir y a media salida, gafas y, si te molesta el sol en la cara, gorra bajo el casco.`, d: 0, ms: t0 });
  // 7) noche
  const dark = a.find((w) => w.isDay === 0 || w.isDay === false);
  if (dark) tips.push({ id: 'noche', level: 'importante', title: 'Luces', text: dark === a[0] ? 'Sales de noche: luces delante y detrás cargadas y chaleco o prendas reflectantes.' : `Hacia el km ${kmTxt(dark.d)} ya es de noche: luces delante y detrás cargadas y chaleco o prendas reflectantes.`, d: dark.d, ms: dark.eta });
  const order = { importante: 0, util: 1 };
  return tips.sort((x, y) => order[x.level] - order[y.level] || x.d - y.d).slice(0, max);
}


/**
 * Cuánto dura cada bidón y dónde te quedas sin agua, a partir de drinkPlan: [{ ms0, ms1, ml, ends, dry: false }] por bidón
 * (`ends`: 'vacío' si se acaba, 'relleno' si lo rellenas con agua dentro, 'cambio' si lo sustituye el que coges, 'meta')
 * y [{ ms0, ms1, dry: true }] por cada tramo sin agua. Ordenado por hora.
 */
export function bottleSpans(drink, total) {
  const legs = (drink?.legs || []).filter((l) => l.ms1 > l.ms0 && l.id != null).sort((a, b) => a.ms0 - b.ms0);
  const by = new Map();
  for (const l of legs) { const g = by.get(l.id); if (g) { g.ms1 = Math.max(g.ms1, l.ms1); g.last = l; g.used += l.ml || 0; } else by.set(l.id, { ms0: l.ms0, ms1: l.ms1, ml: l.ml0, used: l.ml || 0, last: l }); }
  const out = [...by.values()].filter((g) => g.ms1 - g.ms0 >= 1000).map((g) => ({ ms0: g.ms0, ms1: g.ms1, ml: g.ml, used: g.used, ends: g.last.empty ? 'vacío' : g.last.ends || 'meta', dry: false }));
  let cur = 0;
  for (const l of legs.filter((x) => x.ms1 - x.ms0 >= 1000)) { if (l.ms0 - cur >= 1000) out.push({ ms0: cur, ms1: l.ms0, dry: true }); cur = Math.max(cur, l.ms1); }
  if (total - cur >= 1000 && legs.length) out.push({ ms0: cur, ms1: total, dry: true });
  return out.sort((a, b) => a.ms0 - b.ms0);
}


// ---------- Informe del plan inteligente ----------
/**
 * Resume lo que ha quedado decidido, con los mismos números que ya se muestran (nada se recalcula aparte).
 * hc: objetivo g/h frente a lo que sale (comida + bebida); si la bebida sola ya lo pasa, `state` es 'bebida'.
 */
export function planSummary({ gph, hrs, totHc, drinkHc, tomas = [], need = 0, carried = 0, capacity = 0, over = 0, runOut = null, refills = [], naTarget = null, naTotal = 0 }) {
  const h = Math.max(hrs, 0.01), total = totHc / h, drink = drinkHc / h, food = Math.max(0, total - drink);
  const state = drink > gph * 1.05 ? 'bebida' : total > gph * 1.15 ? 'exceso' : total < gph * 0.85 ? 'falta' : 'ok';
  const station = tomas.filter((x) => x.station !== undefined).length, moved = tomas.filter((x) => x.moved).length;
  return {
    hc: { target: gph, food, drink, total, grams: totHc, state },
    tomas: { n: tomas.length, moved, station, own: tomas.length - station, first: tomas[0] || null, last: tomas.at(-1) || null },
    water: { need, carried, capacity, over, runOut, refills, short: Math.max(0, need - carried) },
    na: { target: naTarget, perH: naTotal / h },
  };
}

// ---------- Bidones que propone el plan ----------
/**
 * Cuántos bidones salen contigo y qué lleva cada uno, según el agua que necesitas, el calor y tus objetivos.
 * Orientativo: parte de un 35 % de los hidratos en bebida (un 50 % con 25 °C o más, que cuesta más comer), con tope
 * de 80 g/L (60 si bebes poco), y de un sodio de hasta 800 mg/L; lo que falte lo ponen las tomas y las pastillas.
 * bottleHc fija los gramos por bidón completo sin cambiar el cálculo de agua ni el de sodio.
 */
export function smartBottles({ totalMs, mlh, gph, naTarget = null, holders = 2, ml = 600, tempC = null, bottleHc = null }) {
  const rate = mlh > 0 ? mlh : 500, size = ml > 0 ? ml : 600, hrs = Math.max(0, totalMs) / 3600000, need = rate * hrs;
  const n = Math.max(1, Math.min(Math.max(1, holders), Math.ceil(need / size)));
  const share = Math.min(0.6, typeof tempC === 'number' && tempC >= 25 ? 0.5 : 0.35), hcRate = (gph > 0 ? gph : 0) * share;
  const fixed = Number.isInteger(bottleHc) && bottleHc >= 0 && bottleHc <= 250;
  const hcPerMl = fixed ? bottleHc / size : Math.min(hcRate / rate, rate < 400 ? 0.06 : 0.08);
  const fraction = fixed ? (gph > 0 ? hcPerMl * rate / gph : 0) : hcRate / (gph || 1);
  const naPerMl = naTarget > 0 ? Math.min(naTarget / rate, 0.8) : 0;
  const hc = Math.round(hcPerMl * size), na = Math.round((naPerMl * size) / 10) * 10;
  return {
    bottles: Array.from({ length: n }, () => ({ ml: size, hc, na, auto: false })),
    why: { n, ml: size, mlh: rate, need, durMin: (size / rate) * 60, hcL: hcPerMl * 1000, naL: naPerMl * 1000, share: fraction, hcH: hcPerMl * rate, naH: naPerMl * rate },
  };
}

// ---------- Equipo: checklist según la ruta y la previsión ----------
const GEAR_BASE = [
  ['multi', 'Multiherramienta'], ['camara', 'Cámara o mechas'], ['bomba', 'Bomba o CO2'], ['dni', 'DNI y licencia'], ['movil', 'Móvil cargado'],
];
export const gearBase = () => GEAR_BASE.map(([id, label]) => ({ id, label, why: '', crit: false, kind: 'base' }));

/**
 * Bajadas largas tras cada puerto: desde su final hasta que la altitud sube 30 m sobre el mínimo, o hasta el puerto siguiente.
 * Devuelve [{ climb, d0, d1, ms, temp, feels }] con la duración según el calendario `t` de la ruta.
 */
export function longDescents(points, t, climbs, along, { minMin = 12 } = {}) {
  const out = [];
  if (!points?.length || !t || !(climbs || []).length) return out;
  const cs = [...climbs].sort((a, b) => a.start - b.start);
  const near = (d) => (along || []).reduce((b, w) => (!b || Math.abs(w.d - d) < Math.abs(b.d - d) ? w : b), null);
  for (let k = 0; k < cs.length; k++) {
    const c = cs[k], lim = k + 1 < cs.length ? cs[k + 1].start : Infinity;
    let i = points.findIndex((p) => p.d >= c.end);
    if (i < 0) continue;
    let min = points[i].es, d1 = points[i].d;
    for (; i < points.length && points[i].d <= lim; i++) {
      min = Math.min(min, points[i].es);
      d1 = points[i].d;
      if (points[i].es - min >= 30) break;
    }
    const ms = timeAt(points, t, d1) - timeAt(points, t, c.end);
    if (ms <= minMin * 60000) continue;
    const w = near(c.end);
    if (!w || Math.abs(w.d - c.end) > 3000) continue;
    out.push({ climb: c, d0: c.end, d1, ms, temp: w.temp, feels: Number.isFinite(w.feels) ? w.feels : w.temp });
  }
  return out;
}

/**
 * Lista de equipo (ids estables) a partir de la ruta y la previsión. Sin previsión solo salen la base y las luces.
 * { along, climbs, points, t, sun: {rise,set}, start, end }.
 */
export function gearList({ along = [], climbs = [], points = [], t = null, sun = null, start = 0, end = 0 } = {}) {
  const items = [];
  const add = (id, label, why, crit = true, ref = null) => items.push({ id, label, why, crit, kind: 'meteo', ...(ref ? { ref } : {}) });
  const a = (along || []).filter((w) => Number.isFinite(w?.temp));
  const feel = (w) => (Number.isFinite(w.feels) ? w.feels : w.temp), km1 = (d) => `${(d / 1000).toFixed(d >= 100000 ? 0 : 1).replace('.', ',')}`;
  const hmm = clockTime;
  if (a.length) {
    const cold = a.reduce((b, w) => (feel(w) < feel(b) ? w : b), a[0]), f = feel(cold);
    if (f < 10) { add('manguitos', 'Manguitos', `MÍN ${Math.round(f)}°C · km ${km1(cold.d)}`); add('chaleco', 'Chaleco cortavientos', `MÍN ${Math.round(f)}°C`); }
    if (f < 5) add('guantes', 'Guantes largos y braga o gorro fino', `MÍN ${Math.round(f)}°C`);
    const desc = longDescents(points, t, climbs, a).filter((x) => x.feels < 12);
    if (desc.length) {
      const x = desc[0];
      add('chaleco-cima', 'Cerrar el chaleco en la cima', `BAJADA ${Math.round(x.ms / 60000)} MIN · ${Math.round(x.feels)}°C${desc.length > 1 ? ` · +${desc.length - 1}` : ''}`, true);
    }
    const rain = a.filter((w) => (w.rainProb ?? 0) >= 40);
    if (rain.length) {
      const pm = Math.round(Math.max(...rain.map((w) => w.rainProb))), r0 = rain[0];
      add('chubasquero', 'Chubasquero', `${pm} % LLUVIA · km ${km1(r0.d)}`); add('bolsa-movil', 'Bolsa estanca para el móvil', `${pm} % LLUVIA`, false);
    }
    const uv = Math.max(0, ...a.map((w) => w.uv ?? 0));
    if (uv >= 7) { add('crema', 'Crema solar', `UV ${Math.round(uv)}`, false); add('gafas', 'Gafas oscuras', `UV ${Math.round(uv)}`, false); }
  }
  if (sun && end > start) {
    const margen = sun.set - end;
    if (margen < 45 * 60000) {
      const why = margen<0&&sun.endsDark===false?'TRAMO NOCTURNO · LLEGADA DE DÍA':
        `OCASO ${hmm(sun.set)} · ${margen >= 0 ? `MARGEN ${Math.round(margen / 60000)} MIN` : 'LLEGAS DE NOCHE'}`;
      add('luz-trasera', 'Luz trasera', why); add('foco', 'Foco delantero', why);
    }
    else if (start < sun.rise) { const why = `AMANECER ${hmm(sun.rise)}`; add('luz-trasera', 'Luz trasera', why); add('foco', 'Foco delantero', why); }
  }
  return items;
}

/**
 * Estado del checklist: marcas por salida (se vacían si cambia el día), ítems base ocultos y manuales.
 * Devuelve el estado nuevo; `prev` = { day, done, manual }.
 */
export function mergeGear(prev, items, day) {
  const p = prev && typeof prev === 'object' ? prev : {};
  const ids = new Set([...(items || []).map((x) => x.id), ...((p.manual || []).map((x) => x.id))]);
  const same = p.day === day;
  const done = {};
  if (same) for (const [k, v] of Object.entries(p.done || {})) if (v && ids.has(k)) done[k] = true;
  return { day, done, manual: Array.isArray(p.manual) ? p.manual.filter((x) => x && x.id && x.label) : [] };
}

// ---------- Inventario de salida (bidones y bolsillos) ----------
/**
 * Traduce el plan a lo que se mete en la bici y en el maillot.
 * { tomas: [{ms, items:[{n, food}]}], bottles: [{n, ml, hc, na}] (los que salen contigo), picks: [{ml, d, ms, name}],
 *   sachets: {n, hc, na}|null, totalMs, gph, firstStopMs }.
 * Los alimentos que te dan en un avituallamiento y las tomas solo de bebida no cuentan: no se llevan en el bolsillo.
 */
export function inventory({ tomas = [], bottles = [], picks = [], sachets = null, totalMs = 0, gph = 0, firstStopMs = null, byPocket = true, drinkBySrc = null } = {}) {
  const H = 3600000, hr = (ms) => Math.floor(ms / H) + 1;
  const all = (tomas || []).filter((tk) => (tk.items || []).length);
  // Al editar una toma a mano los gramos del puesto quedan en la ficha copiada.
  const stopHc = Math.round(all.reduce((a, tk) => a + tk.items.filter((it) => it.id === AVIT_FOOD.id).reduce((b, it) => b + (it.hc ?? it.food?.hc ?? 0) * (it.n ?? 1), 0), 0));
  const skipped = { parada: all.filter((tk) => tk.items.every((it) => it.id === AVIT_FOOD.id)).length, bebida: all.filter((tk) => tk.items.every((it) => it.id !== AVIT_FOOD.id && (it.food?.kind === 'bebida' || !(it.n > 0)))).length };
  // un alimento sin ficha (borrado de la despensa) se cuenta igual, con lo que traía la toma: no se pierde del inventario
  const asFood = (it) => it.food || { id: it.id, name: it.name || 'Alimento', hc: it.hc || 0, na: it.na || 0, kind: 'solido' };
  const solid = (tomas || []).map((tk) => ({ ms: tk.ms, items: (tk.items || []).filter((it) => it.id !== AVIT_FOOD.id && asFood(it).kind !== 'bebida' && it.n > 0).map((it) => ({ ...it, food: asFood(it) })) })).filter((tk) => tk.items.length).sort((a, b) => a.ms - b.ms);
  // corte por la mitad de los gramos, en el hueco más grande que quede cerca de ese punto
  let cut = solid.length;
  if (solid.length >= 2) {
    const g = solid.map((tk) => tk.items.reduce((a, it) => a + it.food.hc * it.n, 0)), tot = g.reduce((a, b) => a + b, 0);
    let acc = 0, best = -1, bestScore = -Infinity;
    for (let i = 0; i < solid.length - 1; i++) {
      acc += g[i];
      const score = (solid[i + 1].ms - solid[i].ms) - Math.abs(acc - tot / 2) * 20000 / Math.max(1, tot / 2);
      if (score > bestScore) { bestScore = score; best = i; }
    }
    cut = best + 1;
  }
  const pack = (list) => {
    const by = new Map();
    for (const tk of list) for (const it of tk.items) { const k = it.food.id || it.id; const e = by.get(k) || { id: k, name: it.food.name, hc: it.food.hc || 0, na: it.food.na || 0, n: 0 }; e.n += it.n; by.set(k, e); }
    return [...by.values()].sort((a, b) => b.n - a.n);
  };
  const mk = (key, name, list) => (list.length ? { key, label: `${name} · horas ${hr(list[0].ms)}${hr(list[list.length - 1].ms) > hr(list[0].ms) ? `–${hr(list[list.length - 1].ms)}` : ''}`, items: pack(list) } : null);
  // sin reparto por bolsillos: una sola lista con las cantidades totales de cada alimento (lo que va en el maillot, sin decir dónde)
  const pockets = byPocket ? [mk('izq', 'Bolsillo izquierdo', solid.slice(0, cut)), mk('der', 'Bolsillo derecho', solid.slice(cut))].filter(Boolean)
    : (solid.length ? [{ key: 'maillot', label: 'En el maillot', items: pack(solid) }] : []);
  const bikeBottles = (bottles || []).filter((b) => b.n > 0).map((b) => ({ ...b, id: `b-${b.ml}-${Math.round(b.hc)}-${Math.round(b.na)}` }));
  const bikeHc = bikeBottles.reduce((a, b) => a + b.n * b.hc, 0), bikeNa = bikeBottles.reduce((a, b) => a + b.n * b.na, 0);
  const pocketHc = pockets.reduce((a, p) => a + p.items.reduce((s, it) => s + it.n * it.hc, 0), 0), pocketNa = pockets.reduce((a, p) => a + p.items.reduce((s, it) => s + it.n * it.na, 0), 0);
  const sach = sachets && sachets.n > 0 ? { n: sachets.n, hc: sachets.hc || 0, na: sachets.na || 0 } : null;
  const hasPart = (firstStopMs ?? 0) > 0 && firstStopMs < totalMs;
  const upTo = hasPart ? firstStopMs : totalMs;
  const objective = Math.round(gph * totalMs / H), objectiveUp = Math.round(gph * upTo / H);
  const loaded = Math.round(bikeHc + pocketHc), loadedNa = Math.round(bikeNa + pocketNa);
  // con el plan de bebida: lo que bebes de cada origen (al salir, recargas y bidones que coges), que es lo que cuenta el plan de ingesta
  const dr = drinkBySrc && typeof drinkBySrc === 'object' ? drinkBySrc : null;
  const dg = (o, k) => Math.max(0, Number(dr?.[o]?.[k]) || 0);
  const bikeUse = dr ? dg('start', 'hc') : bikeHc, refillHc = dr ? dg('refill', 'hc') : 0, pickHc = dr ? dg('pick', 'hc') : 0;
  // una toma que es una bebida (isotónica, energética) también suma: el plan la cuenta aunque no vaya en bolsillo ni en bidón
  const drinkToma = (tomas || []).flatMap((tk) => tk.items || []).filter((it) => it.id !== AVIT_FOOD.id && asFood(it).kind === 'bebida' && it.n > 0);
  const tomaDrinkHc = drinkToma.reduce((a, it) => a + (asFood(it).hc || 0) * it.n, 0), tomaDrinkNa = drinkToma.reduce((a, it) => a + (asFood(it).na || 0) * it.n, 0);
  const allHc = Math.round(bikeUse + refillHc + pickHc + pocketHc + tomaDrinkHc);
  const allNa = Math.round((dr ? dg('start', 'na') + dg('refill', 'na') + dg('pick', 'na') : bikeNa) + pocketNa + tomaDrinkNa);
  const warn = gph > 0 && loaded < objectiveUp * 0.9
    ? `Al salir cargas ${loaded} g de hidratos y hasta ${hasPart ? 'la primera parada o recarga' : 'la meta'} necesitas ${objectiveUp} g.` : '';
  return { bike: { bottles: bikeBottles, picks: picks || [], sachets: sach }, pockets, central: sach ? ['sobres'] : [], plan: { tomas: all.length, carried: solid.length, ...skipped }, byPocket, totals: { hc: allHc, na: allNa, objective, objectiveUp, partial: hasPart, stopHc, bikeHc: Math.round(bikeUse), bikeLoaded: Math.round(bikeHc), tomaDrinkHc: Math.round(tomaDrinkHc), refillHc: Math.round(refillHc), pickHc: Math.round(pickHc), pocketHc: Math.round(pocketHc), rest: Math.max(0, objective - allHc - stopHc), extra: Math.max(0, allHc + stopHc - objective) }, warn };
}

// ---------- Chuleta de tubo: tiras a escala real ----------
/** Reparte las filas de la chuleta en tiras de `per` filas (la última puede llevar menos). No se pierde ninguna. */
export function tubeStrips(rows, { per = 6 } = {}) {
  const list = rows || [], n = Math.max(1, Math.ceil(list.length / Math.max(1, per)));
  const out = [];
  for (let i = 0; i < list.length; i += per) {
    const part = list.slice(i, i + per), k = out.length + 1;
    out.push({ n: k, of: n, kmFrom: part[0].d, kmTo: part[part.length - 1].d, rows: part });
  }
  return out;
}

// ---------- Veredicto de la salida y riesgo de barro ----------
/** Umbrales del veredicto, en un solo sitio. Rachas en km/h, sensación en °C, lluvia en %, margen del ocaso en min. */
export const VERDICT_LIMITS = { gustWarn: 50, gustBad: 75, feelsWarn: 5, rainWarn: 40, sunMarginMin: 45, stormCode: 95 };
const VERDICT_LABEL = { go: 'GO // ÓPTIMO', warn: 'PRECAUCIÓN', bad: 'NO-GO // RIESGO' };
const hmMargin = (min) => (min >= 90 ? `${Math.floor(min / 60)} h ${String(Math.round(min % 60)).padStart(2, '0')} min` : `${Math.round(min)} min`);
// No imputar un cero a los datos que la fuente no entregó. Mantener el lado
// correcto del umbral incluso si el redondeo ocultaría el cruce.
export function weatherNumber(value) {
  if (!Number.isFinite(value)) return '—';
  const rounded = Math.round(value);
  if (value !== rounded && [0,5,40,50,75].includes(rounded)) {
    const n = Math.round(value*10)/10;
    if (n === rounded) return (value < rounded ? '<' : '>') + rounded;
    return String(n).replace('.', ',');
  }
  return String(rounded);
}
const covered = w => w && !w.outsideForecast && Number.isFinite(w.d) &&
  [w.wind,w.gust,w.temp,w.feels,w.code,w.rainProb].some(Number.isFinite);
const coldReading = w => Number.isFinite(w.feels) ? w.feels : w.temp;
export function weatherStats(rows) {
  const a = (rows || []).filter(w => w && !w.outsideForecast);
  const values = key => a.map(w => w[key]).filter(Number.isFinite);
  const t = values('temp'), low = weatherNumber(Math.min(...t)), high = weatherNumber(Math.max(...t));
  return {air: low===high ? low : low+'–'+high, feels:weatherNumber(Math.min(...values('feels'))),
    wind:weatherNumber(Math.max(...values('wind'))), gust:weatherNumber(Math.max(...values('gust')))};
}

/**
 * Veredicto automático de la salida con los datos que ya hay: 'go' | 'warn' | 'bad'.
 *  warn (ámbar): rachas > 50 km/h, sensación < 5 °C, lluvia > 40 %, ocaso a menos de 45 min de la llegada, o salir antes del amanecer.
 *  bad (rojo): rachas > 75 km/h en la cima de un puerto con categoría (zona expuesta), tormenta (96 o 99, o un 95 con lluvia ≥ 50 % o repetido) o llegar de noche.
 * `sun`: { rise, set } en ms; `fmt(ms)` da la hora legible (así esta función no depende de la zona horaria).
 * Devuelve null si no hay ninguna variable meteorológica con cobertura.
 * Devuelve { level, label, reasons: [{ level, text, d }], line }. `line` son las razones y, si se sabe, el margen del ocaso;
 * con todo en orden, los máximos de rachas y lluvia.
 */
export function rideVerdict({ start = 0, end = 0, sun = null, along = [], climbs = [], off = 0, limits = {}, fmt = (ms) => new Date(ms).toISOString().slice(11, 16) } = {}) {
  const L = { ...VERDICT_LIMITS, ...limits }, a = (along || []).filter(covered);
  if (!a.length) return null;
  const km = (d) => Math.round((d + off) / 1000), reasons = [];
  const cats = (climbs || []).filter((c) => climbCategory(c));
  const g = a.filter((w) => Number.isFinite(w.gust));
  let gustTop = null;
  if (g.length) {
    gustTop = g.reduce((b, w) => (w.gust > b.gust ? w : b), g[0]);
    if (gustTop.gust > L.gustWarn) {
      const over = g.filter((w) => w.gust > L.gustWarn), d0 = Math.min(...over.map((w) => w.d)), d1 = Math.max(...over.map((w) => w.d));
      const exposed = g.some((w) => w.gust > L.gustBad && cats.some((c) => Math.abs(w.d - c.end) <= 3000));
      const where = km(d0) === km(d1) ? `hacia el km ${km(gustTop.d)}` : `en km ${km(d0)}–${km(d1)}`;
      reasons.push({ weatherEvent:'gust', sample:gustTop, level: exposed ? 'bad' : 'warn', d: gustTop.d, text: `Rachas máx. ${weatherNumber(gustTop.gust)} km/h ${where}${exposed ? ' (cima expuesta)' : ''}` });
    }
  }
  // tormenta: granizo (96, 99), o un 95 con lluvia probable (≥ 50 %) o en 2 muestras o más; un 95 aislado es solo «posible»
  const storms = a.filter((w) => Number.isFinite(w.code) && w.code >= L.stormCode);
  if (storms.length) {
    const sure = storms.find((w) => w.code >= 96 || (w.rainProb ?? 0) >= 50) || (storms.length >= 2 ? storms[0] : null), st = sure || storms[0];
    reasons.push({ weatherEvent:'storm', sample:st, level: sure ? 'bad' : 'warn', d: st.d, text: `${sure ? 'Tormenta prevista' : 'Posible tormenta'} hacia el km ${km(st.d)}` });
  }
  let margin = null;
  if (sun && Number.isFinite(sun.set) && Number.isFinite(end)) {
    margin = (sun.set - end) / 60000;
    if (margin < 0) reasons.push({ level: 'bad', d: Infinity, text: sun.endsDark===false?'Tramo de noche · Llegas de día':`Llegas de noche: ocaso a las ${fmt(sun.set)}` });
    else if (margin < L.sunMarginMin) reasons.push({ level: 'warn', d: Infinity, text: `Ocaso con ${hmMargin(margin)} de margen` });
  }
  if (sun && Number.isFinite(sun.rise) && start < sun.rise) reasons.push({ level: 'warn', d: -1, text: `Sales antes del amanecer (${fmt(sun.rise)})` });
  const f = a.filter((w) => Number.isFinite(coldReading(w)));
  if (f.length) {
    const low = f.reduce((b, w) => (coldReading(w) < coldReading(b) ? w : b), f[0]), v = coldReading(low);
    if (v < L.feelsWarn) reasons.push({ weatherEvent:'cold', sample:low, level: 'warn', d: low.d, text: `${Number.isFinite(low.feels) ? 'Sensación mín.' : 'Aire'} ${weatherNumber(v)} °C hacia el km ${km(low.d)}` });
  }
  const r = a.filter((w) => Number.isFinite(w.rainProb));
  let rainTop = null;
  if (r.length) {
    rainTop = r.reduce((b, w) => (w.rainProb > b.rainProb ? w : b), r[0]);
    if (rainTop.rainProb > L.rainWarn) reasons.push({ weatherEvent:'rain', sample:rainTop, level: 'warn', d: rainTop.d, text: `Lluvia ${weatherNumber(rainTop.rainProb)} % hacia el km ${km(rainTop.d)}` });
  }
  reasons.sort((x, y) => (x.level === y.level ? x.d - y.d : x.level === 'bad' ? -1 : 1));
  const level = reasons.some((x) => x.level === 'bad') ? 'bad' : reasons.length ? 'warn' : 'go';
  const parts = reasons.slice(0, 3).map((x) => x.text);
  if (level === 'go') {
    if (gustTop) parts.push(`Rachas máx. ${weatherNumber(gustTop.gust)} km/h`);
    if (rainTop) parts.push(rainTop.rainProb >= 10 ? `Lluvia máx. ${weatherNumber(rainTop.rainProb)} %` : 'Sin lluvia prevista');
  }
  if (margin !== null && margin >= 0 && !reasons.some((x) => /^Ocaso/.test(x.text)) && margin < 180) parts.push(`Ocaso con ${hmMargin(margin)} de margen`);
  return { level, label: VERDICT_LABEL[level], reasons, line: parts.join(' · ') };
}

// Cada horario conserva sus propios valores y hora de paso. Solo se comparan
// muestras de un mismo fenómeno, primero por gravedad y después por magnitud.
function forecastEvent(kind, entries, {off=0, fmt=ms=>new Date(ms).toISOString().slice(11,16)}) {
  const score = ({sample:w}) => kind==='cold' ? -coldReading(w) : kind==='gust' ? w.gust : kind==='storm' ? w.code : w.rainProb;
  const worst = [...entries].sort((a,b)=>Number(b.level==='bad')-Number(a.level==='bad') || score(b)-score(a))[0];
  const evidence = entries.map(({name,sample:w,level})=>{
    const values = kind==='cold' ? [['Aire',w.temp,'°C'],['Sensación',w.feels,'°C'],['Viento',w.wind,'km/h']]
      : kind==='gust' ? [['Viento',w.wind,'km/h'],['Rachas',w.gust,'km/h']]
      : [['Lluvia',w.rainProb,'%']];
    const detail = values.filter(([,v])=>Number.isFinite(v)).map(([key,v,unit])=>key+' '+weatherNumber(v)+' '+unit);
    if (kind==='storm') detail.unshift(level==='bad'?'Tormenta prevista':'Posible tormenta');
    if (kind==='cold' && !Number.isFinite(w.feels)) detail.push('Sin dato de sensación');
    return [name,'km '+Math.round((w.d+off)/1000),Number.isFinite(w.eta)?fmt(w.eta):'',...detail].filter(Boolean).join(' · ');
  });
  const {level,d,text,name,sample:w}=worst;
  const short=kind==='gust'?'Rachas '+weatherNumber(w.gust)+' km/h'
    : kind==='cold'?(Number.isFinite(w.feels)?'Sensación ':'Aire ')+weatherNumber(coldReading(w))+' °C'
    : kind==='rain'?'Lluvia '+weatherNumber(w.rainProb)+' %'
    : level==='bad'?'Tormenta prevista':'Posible tormenta';
  return {id:'wx-'+kind, weatherEvent:kind, category:'clima', level, d, short, scenario:name, text:text+' · '+name, hint:evidence.join('\n')};
}

// Una sola tarjeta ámbar por recorrido. Se lee de una vez y conserva dentro
// los puntos y horas. Cualquier riesgo crítico sigue teniendo su propia fila.
export function weatherDigest(risks) {
  const moderate=r=>r.level==='warn' && noticeCategory(r)==='clima';
  const details=risks.filter(moderate);
  if (!details.some(r=>r.weatherEvent) && details.length<2) return risks;
  const others=risks.filter(r=>!moderate(r));
  const names=new Set(details.map(r=>r.scenario).filter(Boolean));
  const parts=details.map(r=>r.short ? r.short+(names.size>1?' ('+r.scenario+')':'') : r.text);
  const scope=names.size===1?' · '+[...names][0]:'';
  const summary={id:'wx-review',level:'warn',category:'clima',
    text:parts.slice(0,3).join(' · ')+scope+(parts.length>3?' · +'+(parts.length-3):''),weatherDetails:details};
  return [...others,summary];
}

export function planVerdict({ central = [], slow = [], precision = null, mtb = null, mtb2 = null, astra = null, road = null, motion = null, engine, base = 'central', dry = false, stale = false, ...opts }) {
  // `base`: el motor de las horas en Automático; `central` son sus filas.
  const scenarios = [[STRATEGY_ENGINES[base],central || []],['Conservador',slow || []]];
  if (precision) scenarios.push([STRATEGY_ENGINES.precision,precision]);
  if (mtb) scenarios.push([STRATEGY_ENGINES.mtb,mtb]);
  if (mtb2) scenarios.push([STRATEGY_ENGINES.mtb2,mtb2]);
  if (astra) scenarios.push([STRATEGY_ENGINES.astra,astra]);
  if (road) scenarios.push([STRATEGY_ENGINES.road,road]);
  if (motion) scenarios.push([STRATEGY_ENGINES.motion,motion]);
  const active = Object.hasOwn(STRATEGY_ENGINES,engine) ? STRATEGY_ENGINES[engine] : '';
  const reports = [], reasons = [], groups = new Map();
  if (dry) reasons.push({ level:'bad', text:active?'Falta agua · '+active:'Falta agua en el escenario conservador' });
  for (const [name,along] of scenarios) {
    const report = rideVerdict({...opts,along});
    if (!report) continue;
    reports.push(report);
    const alerts = safetyAlerts({...opts,along});
    for (const reason of report.reasons) {
      const kind = reason.weatherEvent;
      if (!kind) {
        if (!reasons.some(r=>r.text===reason.text)) reasons.push(reason);
        continue;
      }
      const hard = alerts.find(a=>a.weatherEvent===kind && a.level==='bad');
      const event = hard && kind==='cold' ? {...hard,text:hard.text+' · En subida o tras la cima'} : reason;
      if (!groups.has(kind)) groups.set(kind,[]);
      groups.get(kind).push({...event,name,level:hard?'bad':event.level});
    }
  }
  for (const [kind,entries] of groups) reasons.push(forecastEvent(kind,entries,opts));
  if (!reports.length) {
    const { sun, start, end } = opts;
    if (Number.isFinite(sun?.set)) {
      const margin = (sun.set-end)/60000;
      if (margin < 0) reasons.push({ level:'bad', text:sun.endsDark===false?'Tramo de noche · Llegas de día':active?'Llegada de noche · '+active:'Llegada conservadora de noche' });
      else if (margin < VERDICT_LIMITS.sunMarginMin) reasons.push({ level:'warn', text:'Margen de ocaso: '+Math.floor(margin)+' min' });
    }
    if (Number.isFinite(sun?.rise) && start < sun.rise) reasons.push({level:'warn',text:'Sales antes del amanecer'});
    if (!reasons.length && Number.isFinite(sun?.set) && !scenarios.some(([,rows])=>rows.length)) return null;
  }
  if (!Number.isFinite(opts.sun?.set)) reasons.push({level:'warn',text:'Ocaso sin confirmar'});
  const incomplete = scenarios.some(([,rows]) => !rows.length || rows.some(w => !covered(w) ||
    ![w.wind,w.windFrom,w.rainProb,w.gust,w.code,w.temp,w.feels].every(Number.isFinite)));
  if (incomplete || stale) {
    const missing = reports.length ? 'Previsión incompleta' : 'Sin previsión';
    const text = stale && reports.length ? 'Previsión guardada, sin actualizar'+(incomplete?' · Cobertura parcial':'') : missing;
    reasons.push({level:'warn',category:'clima',id:'forecast',text});
  }
  if (!reasons.length) return reports.at(-1);
  reasons.sort((a,b) => Number(b.level==='bad') - Number(a.level==='bad'));
  const level = reasons[0].level;
  return {level, label:VERDICT_LABEL[level], reasons, line:reasons.map(r=>r.text).join(' · ')};
}

/**
 * Petición a Open-Meteo de la lluvia en un punto: 3 días pasados y `days` de previsión (hasta 7), aparte de la previsión del tiempo
 * para no mover sus índices horarios. `days` = días hasta la salida + 1.
 */
export function mudUrl(lat, lon, days = 1) {
  return `https://api.open-meteo.com/v1/forecast?latitude=${(+lat).toFixed(3)}&longitude=${(+lon).toFixed(3)}&daily=precipitation_sum&hourly=precipitation&past_days=3&forecast_days=${Math.max(1, Math.min(7, Math.round(days)))}&timezone=auto`;
}
/**
 * Lluvia (mm) de los 3 días anteriores al de la salida (`day`, «AAAA-MM-DD»), de la respuesta de `mudUrl`. Si alguno de esos días
 * aún no ha pasado (`today`), es previsión y sale `forecast: true`. null si el día no está en la respuesta o faltan datos.
 * `hours`: lluvia de cada hora del día de la salida, [fin de la hora en ms, mm], o null si no viene. La suma `mudTotal`.
 */
export function parseMud(json, { day = null, today = null } = {}) {
  const t = json?.daily?.time, v = json?.daily?.precipitation_sum;
  if (!Array.isArray(v) || !Array.isArray(t) || v.length !== t.length) return null;
  const i = day ? t.indexOf(day) : t.length - 1;
  if (i < 2) return null;
  const idx = [i - 3, i - 2, i - 1].filter((k) => k >= 0 && Number.isFinite(v[k]));
  if (idx.length < 2) return null;
  return { mm: Math.round(idx.reduce((s, k) => s + v[k], 0) * 10) / 10, forecast: !!today && idx.some((k) => t[k] >= today), hours: mudHours(json, t[i]) };
}
/** Las horas vienen en la hora local de la ruta: se pasan a ms para que no dependa de la zona del teléfono. */
function mudHours(json, day) {
  const t = json.hourly?.time, v = json.hourly?.precipitation, offset = json.utc_offset_seconds;
  if (!Array.isArray(t) || !Array.isArray(v) || !Number.isFinite(offset)) return null;
  const hours = t.flatMap((x, k) => (String(x).startsWith(day) && Number.isFinite(v[k]) ? [[Date.parse(x + 'Z') - offset * 1000, v[k]]] : []));
  return hours.length ? hours : null;
}
/**
 * Lluvia hasta la hora de salida `start`: los 3 días anteriores más las horas ya cumplidas de ese día (`same`).
 * `same` es null si no se conocen esas horas. `forecast`: parte de la suma aún no había caído al consultarla (`at`).
 */
export function mudTotal(mud, start) {
  const before = mud.hours?.filter(([end]) => end <= start), one = (x) => Math.round(x * 10) / 10;
  const same = before ? one(before.reduce((s, [, mm]) => s + mm, 0)) : null;
  return { mm: one(mud.mm + (same || 0)), same, forecast: !!mud.forecast || !!before?.some(([end]) => end > mud.at) };
}
/** Riesgo de barro a partir de la lluvia de los 3 días anteriores y del día de la salida: < 5 mm bajo, 5 a 20 medio, > 20 alto. Es lluvia caída, no el estado del suelo. */
export function mudRisk(mm) {
  if (!Number.isFinite(mm)) return null;
  return { level: mm < 5 ? 'bajo' : mm <= 20 ? 'medio' : 'alto', mm };
}

/** Indicio local, separado del acumulado de 3 días: exige coincidencia de
 * humedad superficial y precipitación reciente sobre tierra. Los umbrales
 * son orientativos, sin corregir la rodadura ni el tiempo de los motores.
 * La humedad volumétrica no equivale a saturación ni a probabilidad. */
export function soilAt(row,cls){
  if((cls!=='pista'&&cls!=='sendero')||row?.outsideForecast||!validSoil(row?.soil))return null;
  const soil=row.soil,rain6h=Number.isFinite(row.rain6h)&&row.rain6h>=0?row.rain6h:null;
  const frozen=(Number.isFinite(row.temp)&&row.temp<=0)||[56,57,66,67,71,73,75,77,85,86].includes(row.code);
  return {soil,rain6h,possibleMud:!frozen&&soil>=.30&&rain6h!==null&&rain6h>=1};
}


// Cada hueco del mapa queda sin clasificar. Las distancias son las de la
// ruta completa, incluso si se está preparando solo una parte.
export function forestInRange(forest,offset,total){
  if(!Array.isArray(forest))return [];
  const out=[];
  for(const g of forest){
    if(typeof g?.wooded!=='boolean')continue;
    const d0=Math.max(out.at(-1)?.d1||0,g.d0-offset),d1=Math.min(total,g.d1-offset);
    if(d1>d0)out.push({d0,d1,wooded:g.wooded});
  }
  return out;
}
// Renovar solo los cuadros recibidos. Una consulta parcial nunca borra
// zonas ya cartografiadas para esta misma ruta y sentido.
export function mergeForest(saved,fresh){
  if(!saved?.length)return fresh;
  const edges=new Set(),out=[];
  for(const g of [...saved,...fresh]){edges.add(g.d0);edges.add(g.d1);}
  let d0=0;
  for(const d1 of [...edges].sort((a,b)=>a-b)){
    const row=intervalAt(fresh,d0)||intervalAt(saved,d0),last=out.at(-1);
    if(row&&d1>d0){
      if(last?.d1===d0&&last.wooded===row.wooded)last.d1=d1;
      else out.push({d0,d1,wooded:row.wooded});
    }
    d0=d1;
  }
  return out;
}
function intervalAt(rows,d){
  let lo=0,hi=rows?.length||0;
  while(lo<hi){
    const i=(lo+hi)>>1;
    if(rows[i].d1<=d)lo=i+1;else hi=i;
  }
  return rows?.[lo]?.d0<=d?rows[lo]:null;
}
// Hipótesis inicial, no una medición de viento ni una corrección de tiempo.
// En ausencia de bosque explícito el motor conserva su exposición habitual.
export const FOREST_WIND=0.90;
export function windExposure(forest,d){
  return intervalAt(forest,d)?.wooded===true?FOREST_WIND:1;
}

// La previsión más próxima cambia en el punto medio entre muestras. Cruzar
// sus límites con los del firme y el bosque conserva incluso senderos cortos.
export function routeEnvironment(weather,surfaces,forest,totalM,usesShelter=false,eligible=forest){
  const cuts=new Set([0,totalM]),mid=[];
  for(let i=1;i<weather.length;i++){
    const m=(weather[i-1].d+weather[i].d)/2;
    mid.push(m);cuts.add(m);
  }
  for(const list of [surfaces,forest,eligible])for(const g of list){cuts.add(g.d0);cuts.add(g.d1);}
  function at(pos){
    const d=Math.min(Math.max(0,totalM-1e-6),Math.max(0,pos));
    let lo=0,hi=mid.length;
    while(lo<hi){const i=(lo+hi)>>1;if(mid[i]<=d)lo=i+1;else hi=i;}
    const w=weather[lo],ground=intervalAt(surfaces,d)?.cls||'',wooded=intervalAt(forest,d)?.wooded??null;
    const valid=!w?.outsideForecast&&Number.isFinite(w?.wind)&&w.wind>=0&&Number.isFinite(w.windFrom);
    const sheltered=usesShelter&&wooded===true&&valid&&w.wind>0&&windExposure(eligible,d)<1;
    const riderWind=valid?w.wind*WIND_AT_RIDER*(sheltered?FOREST_WIND:1):null;
    return {ground,wooded,sheltered,riderWind,soil:null,rain6h:null,possibleMud:false,...soilAt(w,ground)};
  }
  let woodedM=0,mappedM=0,windUsedM=0,offroadM=0,soilM=0,wettest=null,prev=0;
  for(const end of [...cuts].sort((a,b)=>a-b)){
    if(!(end>prev&&end<=totalM))continue;
    const len=end-prev,d=(prev+end)/2,p=at(d);
    if(p.wooded!==null)mappedM+=len;
    if(p.wooded)woodedM+=len;
    if(p.sheltered)windUsedM+=len;
    if(p.ground==='sendero'||p.ground==='pista')offroadM+=len;
    if(p.soil!==null){
      soilM+=len;
      if(!wettest||p.soil>wettest.soil||(p.soil===wettest.soil&&p.possibleMud&&!wettest.possibleMud))wettest={...p,d};
    }
    prev=end;
  }
  return {woodedM,mappedM,totalM,usesShelter,windUsedM,offroadM,soilM,wettest,at};
}

// ---------- Vista rápida (salidas de 2-3 h) ----------
/** Bloques de la sección «Avituallamiento», del tiempo y de compartir que la vista rápida esconde (el CSS de ruta.css los oculta con la misma lista). */
export const QUICK_HIDDEN = ['f-plan', 'f-despensa', 'f-hora', 'f-reparto', 'f-tomas', 'f-totales', 'f-enlace', 'compare'];
/** ¿Esconde la vista rápida este bloque? (`key` es su data-sec, p. ej. «f-despensa»). */
export const quickHides = (key) => QUICK_HIDDEN.includes(key);

// ---------- Servicios cerca de la ruta (bares, tiendas, taller de bici, baños, refugios) ----------
/** Tipos de servicio, con su nombre en pantalla. */
export const SERVICE_KINDS = { bar: 'Bar o cafetería', tienda: 'Tienda', taller: 'Taller de bici', wc: 'Baños', refugio: 'Refugio' };
const SERVICE_CAP = { bar: 150, tienda: 100, taller: 60, wc: 80, refugio: 60 };   // tope por tipo y ruta: lo que se guarda en el móvil queda pequeño
/** Tipo de servicio de un elemento de OpenStreetMap según sus etiquetas, o null si no es de los que buscamos. */
export function serviceKind(tags = {}) {
  const a = tags.amenity, s = tags.shop, t = tags.tourism;
  if (a === 'cafe' || a === 'bar' || a === 'pub' || a === 'restaurant') return 'bar';
  if (a === 'toilets') return 'wc';
  if (a === 'shelter' || t === 'alpine_hut' || t === 'wilderness_hut') return 'refugio';
  if (s === 'bicycle') return 'taller';
  if (s === 'supermarket' || s === 'convenience' || s === 'bakery') return 'tienda';
  return null;
}
/**
 * Consultas de Overpass para los servicios: una por trozo de la ruta (`chunk` m) y con la polilínea del propio track (`around`),
 * no con recuadros: en una ruta en diagonal un recuadro de 40 km abarca pueblos enteros y el servidor da tiempo agotado.
 * `around` mide la distancia al segmento entre puntos, así que basta un punto cada 500 m. Aparte de la de fuentes, para que un fallo aquí no se lleve por delante las fuentes ni los nombres de los puertos.
 */
export function servicesQuery(points, { chunk = 40000, radius = 400, step = 500 } = {}) {
  const total = points[points.length - 1].d, out = [];
  for (let d0 = 0; d0 < total; d0 += chunk) {
    const d1 = Math.min(total, d0 + chunk), pts = [];
    for (let d = d0; d < d1; d += step) { const p = pointAt(points, d); pts.push(`${p.lat.toFixed(5)},${p.lon.toFixed(5)}`); }
    const e = pointAt(points, d1); pts.push(`${e.lat.toFixed(5)},${e.lon.toFixed(5)}`);
    const ar = `(around:${radius},${pts.join(',')})`;
    out.push(`[out:json][timeout:60];(nwr["amenity"~"^(cafe|bar|pub|restaurant|toilets|shelter)$"]${ar};nwr["shop"~"^(bicycle|supermarket|convenience|bakery)$"]${ar};nwr["tourism"~"^(alpine_hut|wilderness_hut)$"]${ar};);out center tags 1500;`);
  }
  return out;
}
/** Recorta lo que devuelve Overpass a lo que se guarda: [{ i, la, lo, k, n?, h? }] (id, coordenadas, tipo, nombre y horario tal cual, sin interpretarlo). Nodos, vías y relaciones. */
export function trimServices(elements, points, { radius = 400, cap = true } = {}) {
  const seen = new Set(), by = {};
  for (const e of elements || []) {
    const tags = e.tags || {}, k = serviceKind(tags), lat = e.lat ?? e.center?.lat, lon = e.lon ?? e.center?.lon;
    if (!k || !Number.isFinite(lat) || !Number.isFinite(lon)) continue;
    const key = `${e.type}${e.id}`;
    if (seen.has(key)) continue; seen.add(key);
    const p = pointAt(points, nearestD(points, lat, lon)), off = haversine(p.lat, p.lon, lat, lon);
    if (off > radius) continue;
    const it = { i: key, la: +lat.toFixed(5), lo: +lon.toFixed(5), k, off: Math.round(off) };
    const n = osmName(tags); if (n) it.n = n.slice(0, 48);
    if (tags.opening_hours) it.h = String(tags.opening_hours).slice(0, 80);
    (by[k] ||= []).push(it);
  }
  const out = Object.values(by).flat();
  return cap ? capServices(out) : out.map(({ off, ...it }) => it);
}
/** Tope por tipo sobre TODOS los servicios de la ruta (no por trozo): se quedan los más cercanos al track. */
export function capServices(items) {
  const by = {};
  for (const it of items || []) (by[it.k] ||= []).push(it);
  return Object.entries(by).flatMap(([k, list]) => list.sort((a, b) => (a.off ?? 0) - (b.off ?? 0)).slice(0, SERVICE_CAP[k] ?? 60)).map(({ off, ...it }) => it);
}
/** Los servicios guardados, con su km (`d`) y su desvío (`off`, m) sobre este track, de principio a fin. */
export function parseServices(items, points, { radius = 450 } = {}) {
  return (items || []).map((s) => {
    const d = nearestD(points, s.la, s.lo), p = pointAt(points, d);
    return { id: s.i, lat: s.la, lon: s.lo, kind: s.k, name: s.n || SERVICE_KINDS[s.k] || '', named: !!s.n, hours: s.h || '', d, off: haversine(p.lat, p.lon, s.la, s.lo) };
  }).filter((v) => v.off <= radius).sort((a, b) => a.d - b.d);
}

/**
 * Resumen del inventario para pintarlo: trozos de la barra (bici, maillot, paradas, sin cubrir) en gramos y en % del mayor entre objetivo y total,
 * y la frase de dónde están los gramos que faltan o sobran. Sin consejos: solo datos.
 */
export function inventoryBreakdown(totals) {
  const t = totals || {}, base = Math.max(1, t.objective || 0, (t.bikeHc || 0) + (t.refillHc || 0) + (t.pickHc || 0) + (t.tomaDrinkHc || 0) + (t.pocketHc || 0) + (t.stopHc || 0));
  const parts = [
    { key: 'bici', label: 'En la bici', g: t.bikeHc || 0 },
    { key: 'recarga', label: 'En recargas', g: t.refillHc || 0 },
    { key: 'coges', label: 'Bidones que coges', g: t.pickHc || 0 },
    { key: 'bebida', label: 'Bebida en tomas', g: t.tomaDrinkHc || 0 },
    { key: 'maillot', label: 'En el maillot', g: t.pocketHc || 0 },
    { key: 'parada', label: 'En paradas', g: t.stopHc || 0 },
    { key: 'falta', label: 'Sin cubrir', g: t.rest >= 15 ? t.rest : 0 },
  ].filter((x) => x.g > 0).map((x) => ({ ...x, pct: Math.max(2, Math.round((x.g / base) * 100)) }));
  const gap = t.rest >= 15 ? t.rest : 0;
  const note = gap
    ? `Faltan ${gap} g para llegar a los ${t.objective} g del objetivo: ni las tomas ni los bidones los llevan${t.stopHc ? `; ${t.stopHc} g más te los dan en paradas` : ''}.`
    : t.extra >= 15 ? `Llevas ${t.extra} g más que el objetivo de ${t.objective} g.`
    : t.objective > 0 ? `Cuadra con el objetivo de ${t.objective} g${t.stopHc ? ` (${t.stopHc} g de ellos en paradas)` : ''}.` : '';
  const drinkNote = t.refillHc || t.pickHc || (t.bikeLoaded || 0) - (t.bikeHc || 0) > 5 ? 'Los hidratos de bidones y recargas son los que te da tiempo a beber a tu ritmo, así que pueden ser menos que lo que llevan.' : '';
  return { parts, gap, extra: t.extra >= 15 ? t.extra : 0, note, drinkNote };
}

// ---------- Quiebros de una línea (perfil) ----------
/**
 * Simplifica una polilínea (Douglas–Peucker) y devuelve los índices que se quedan: los quiebros, donde cambia la pendiente.
 * pts: [{ x, y }] en píxeles, así la tolerancia (`tol`, en píxeles) se adapta sola al zoom. Si quedan más de `maxPts`,
 * sube la tolerancia hasta que quepan. Siempre incluye el primero y el último. Con menos de 3 puntos devuelve todos.
 */
export function simplifyIdx(pts = [], tol = 1.5, maxPts = Infinity) {
  const n = pts.length;
  if (n < 3) return pts.map((_, i) => i);
  const run = (t) => {
    const keep = new Uint8Array(n); keep[0] = keep[n - 1] = 1;
    const stack = [[0, n - 1]];
    while (stack.length) {
      const [a, b] = stack.pop();
      const ax = pts[a].x, ay = pts[a].y, dx = pts[b].x - ax, dy = pts[b].y - ay, len = Math.hypot(dx, dy) || 1;
      let md = -1, mi = -1;
      for (let i = a + 1; i < b; i++) {
        const dist = Math.abs(dy * (pts[i].x - ax) - dx * (pts[i].y - ay)) / len;
        if (dist > md) { md = dist; mi = i; }
      }
      if (md > t) { keep[mi] = 1; stack.push([a, mi], [mi, b]); }
    }
    const out = []; for (let i = 0; i < n; i++) if (keep[i]) out.push(i);
    return out;
  };
  let t = Math.max(0.05, tol), out = run(t);
  for (let k = 0; k < 24 && out.length > Math.max(2, maxPts); k++) { t *= 1.5; out = run(t); }
  return out;
}

// ---------- Modo «En ruta»: panel inferior de tres alturas ----------
/**
 * Estado al que se ajusta el panel al soltar el tirador. `h` es su altura actual en px, `heights` las tres
 * alturas ({ collapsed, half, expanded }) y `vy` la velocidad del dedo en px/ms (positiva = hacia abajo).
 * Se proyecta unos 150 ms hacia delante para que un empujón rápido cambie de estado sin llegar a la mitad.
 */
export function sheetSnap(h, heights, vy = 0) {
  const keys = ['collapsed', 'half', 'expanded'];
  const hs = keys.map((k) => Number(heights?.[k]));
  if (hs.some((x) => !Number.isFinite(x))) return 'collapsed';
  const p = (Number.isFinite(h) ? h : hs[0]) - (Number.isFinite(vy) ? vy : 0) * 150;
  let best = 0;
  for (let i = 1; i < 3; i++) if (Math.abs(hs[i] - p) < Math.abs(hs[best] - p)) best = i;
  return keys[best];
}
/** Estado siguiente al pulsar el tirador con el teclado: sube y, desde arriba, vuelve a lo más bajo. */
export const sheetNext = (s) => (s === 'collapsed' ? 'half' : s === 'half' ? 'expanded' : 'collapsed');
/** Línea de datos del km marcado: «KM 82,4 // ALT. 512 m // VIENTO 31 km/h NO». Lo que falta se omite. */
export function kpiLine({ km, ele, wind, from } = {}) {
  const f1 = (v) => Number(v).toFixed(1).replace('.', ',');
  const out = [];
  if (Number.isFinite(km)) out.push(`KM ${f1(km)}`);
  if (Number.isFinite(ele)) out.push(`ALT. ${Math.round(ele)} m`);
  if (Number.isFinite(wind)) out.push(`VIENTO ${Math.round(wind)} km/h${from ? ` ${from}` : ''}`);
  return out.join(' // ');
}

// ---------- Ritmo: qué falta para afinarlo ----------
const PACE_OK_KEYS = ['ftp', 'pFlat', 'pClimb', 'rider', 'bike', 'profile'];
/** Qué ajustes de ritmo ha confirmado el usuario. Sin dato (ajustes de antes o enlace de otra persona) vale todo como confirmado: solo avisa lo que se ha dejado de verdad por defecto. */
export function paceOk(ok) {
  const has = ok && typeof ok === 'object';
  return Object.fromEntries(PACE_OK_KEYS.map((k) => [k, has ? ok[k] === true : true]));
}
/**
 * Lo que falta para que el tiempo previsto sea fiable. Solo lo que el modelo usa de verdad:
 * en velocidad media el peso no cuenta (80 kg fijos); el viento, el rebufo y el calor no entran.
 * `ok` marca qué ha confirmado el usuario (que el valor coincida con el de fábrica no cuenta como confirmado).
 * Devuelve { items, tips, allOk }: `items` es lo que falta confirmar (decide `allOk` y la marca «sin afinar»); `tips` son consejos que no se resuelven confirmando (pasar a potencia, subir una salida) y no cuentan. `fix` es una acción: { mode }, { terrain }, { ele: 'dem' }, { ok: true } o { goto }.
 */
export function paceQuality({ pace, calibrated = false, ridesOther = false, eleSrc = 'file', eleNoise = 0, unpavedPct = null } = {}) {
  const items = [], tips = [], ok = paceOk(pace?.ok);
  const prof = BIKE_PROFILES[pace?.profile] ? pace.profile : 'road_endurance', ter = BIKE_PROFILES[prof].terrain;
  const custom = !INTENTS[pace?.intent] || pace.intent === 'custom';
  if (custom) {
    if (!ok.pFlat || !ok.pClimb) items.push({ id: 'watts', text: 'Confirma tus vatios medios en llano y en subida.', fix: { ok: true } });
  } else if (!ok.ftp) items.push({ id: 'ftp', text: 'Pon tu FTP (los vatios que sostienes una hora): de él salen todos los demás.', fix: { ok: true } });
  if (!ok.rider || !ok.bike) items.push({ id: 'kg', text: 'Confirma tu peso con la ropa y el de la bici con bidones.', fix: { ok: true } });
  if (pace?.migrated) tips.push({ id: 'migrated', text: `Hemos pasado tu media de ${pace.migrated.kmh} km/h a ${pace.migrated.w} W. Pon tu FTP y una intención para afinarlo.` });
  if (unpavedPct !== null && unpavedPct >= 30 && ter === 'road') items.push({ id: 'profile', text: `El ${Math.round(unpavedPct)} % es pista o sendero y tienes bici de carretera.`, fix: { profile: 'gravel' } });
  else if (!ok.profile) items.push({ id: 'profile', text: 'Confirma el tipo de bici (resistencia, aire y velocidad máxima).', fix: { ok: true } });
  if (eleSrc === 'file' && eleNoise >= 4) items.push({ id: 'ele', text: `La altitud del archivo tiene ruido (±${Math.round(eleNoise)} m) y falsea las pendientes.`, fix: { ele: 'dem' } });
  return { items, tips, allOk: items.length === 0 };
}

// ---------- ¿Hace sol? ----------
/**
 * Resumen del cielo a lo largo de la ruta, con los puntos de día (los de noche no cuentan para «¿hay sol?»).
 * Devuelve null sin previsión de nubes. `word`: Despejado (<20 %), Poco nuboso (<50), Nuboso (<80), Cubierto.
 */
export function skySummary(along) {
  const all = (along || []).filter((w) => w && Number.isFinite(w.eta));
  const pts = all.filter((w) => Number.isFinite(w.clouds) && w.isDay !== 0);
  if (!pts.length) return null;
  const clouds = Math.round(pts.reduce((a, w) => a + w.clouds, 0) / pts.length);
  const uvs = pts.map((w) => w.uv).filter(Number.isFinite);
  const uv = uvs.length ? Math.max(...uvs) : null;
  const word = clouds < 20 ? 'Despejado' : clouds < 50 ? 'Poco nuboso' : clouds < 80 ? 'Nuboso' : 'Cubierto';
  // tramos seguidos con sol (menos de 50 % de nubes y de día): el más largo, entre la hora de su primer y su último punto
  const sun = (w) => Number.isFinite(w.clouds) && w.clouds < 50 && w.isDay !== 0;
  let best = null, cur = null;
  for (const w of all) {
    if (sun(w)) cur = cur ? { t0: cur.t0, t1: w.eta } : { t0: w.eta, t1: w.eta };
    else cur = null;
    if (cur && (!best || cur.t1 - cur.t0 > best.t1 - best.t0)) best = { ...cur };
  }
  const first = all[0]?.eta, last = all[all.length - 1]?.eta;
  const whole = !!best && Number.isFinite(first) && best.t0 <= first && best.t1 >= last;
  return { word, clouds, uv: uv === null ? null : Math.round(uv), sunny: clouds < 50, sun: best && best.t1 - best.t0 >= 20 * 60000 ? { ...best, whole } : null };
}

/** Por qué conviene otra hora de salida: solo lo que de verdad mejora (km de viento de cara, lluvia máxima, minutos de noche). */
export function startReasons(a, b) {
  const out = [], save = a.headKm - b.headKm;
  if (save >= 1) out.push(`${Math.round(save)} km menos de viento de cara`);
  if (a.rain - b.rain >= 10) out.push(`lluvia del ${Math.round(a.rain)} al ${Math.round(b.rain)} %`);
  if (a.dark - b.dark >= 15) out.push(`${Math.round(a.dark - b.dark)} min menos de noche`);
  return out.length ? out.slice(0, 2) : ['condiciones algo mejores'];
}

// Calibración del tiempo, independiente de la estimación de FTP.
export function timeCalibrationKey(pace) {
  const w = paceWatts(pace);
  const trail = mtbBike(pace) && mtbTrailKey(pace);
  const fields = [4,pace.profile,pace.intent,w.flat,w.climb,w.down,pace.rider,pace.bike,pace.drift?.on ? pace.drift : null];
  if (trail) fields.push(trail);
  const gear = gearKey(pace);
  if (gear) fields.push(gear);
  return JSON.stringify(fields);
}
// Mantener el formato de las copias v1. Un cliente antiguo ignorará esta
// clave, sin confundir el cociente de los firmes con el de la ruta entera.
export const terrainCalibrationKey=pace=>'terrain:'+timeCalibrationKey(pace);
export function timeCalibrationSample(c, pace, { group=false, comparable=false } = {}) {
  if (group || !comparable || c.warn?.length || c.coverage < .9 || c.offFrac > .1 ||
      !(c.planMoving > 0) || !(c.realMoving > 0) || !Number.isFinite(c.t0)) return null;
  const ratio = c.realMoving/c.planMoving;
  if (ratio < .6 || ratio > 1.8) return null;
  return { key:timeCalibrationKey(pace), id:String(c.t0), ratio, at:Date.now() };
}
export function calibrationWindow(rows, key, chronological=false) {
  const unique=new Map();
  for(const r of rows || []) if(r?.key===key && typeof r.id==='string' && Number.isFinite(r.ratio) && r.ratio>=.6 && r.ratio<=1.8) unique.set(r.id,r);
  const valid=[...unique.values()];
  if(chronological)return valid.sort((a,b)=>(Number(a.id)||a.at||0)-(Number(b.id)||b.at||0)).slice(-20);
  return valid.slice(-5);
}
// Para validar por terreno, ambos formatos describen un cociente absoluto
// real/base. Las salidas completas guardaban el residuo relativo al global;
// los parciales ya guardan el absoluto. Una misma salida cuenta una vez.
export function terrainEvidenceWindow(rows,key,kind){
  const unique=new Map();
  for(const r of rows||[]){
    if((r?.key!==key&&r?.key!=='terrain:'+key)||typeof r.id!=='string'||
       !Number.isFinite(r.ratio)||r.ratio<.6||r.ratio>1.8)continue;
    const value=r.terrain?.[kind],ratio=r.key===key?value*r.ratio:value;
    if(!Number.isFinite(ratio)||ratio<.6||ratio>1.8)continue;
    if(r.key===key||!unique.has(r.id))unique.set(r.id,{...r,ratio});
  }
  return [...unique.values()].sort((a,b)=>(Number(a.id)||a.at||0)-(Number(b.id)||b.at||0)).slice(-20);
}
export function timeCalibration(rows, pace) {
  const key=timeCalibrationKey(pace), partial=terrainCalibrationKey(pace), unique=new Map(), surfaces=new Map();
  for(const r of rows || []){
    if((r?.key!==key&&r?.key!==partial)||typeof r.id!=='string'||!Number.isFinite(r.ratio)||r.ratio<.6||r.ratio>1.8)continue;
    if(r.key===key)unique.set(r.id,r);
    if(r.key===key||!unique.has(r.id))surfaces.set(r.id,r);
  }
  const recent=[...unique.values()].slice(-5), n=recent.length;
  const factor=n<3 ? 1 : limitLearning(medianOf(recent.map(r=>r.ratio)));
  const terrain={},terrainCounts={};
  for(const k of ['carretera','pista','sendero']){
    // Los parciales miden real/base por firme. El factor general ya se
    // aplica en el horario y no se debe contar dos veces.
    const ratios=[];
    for(const r of surfaces.values()){
      const value=r.terrain?.[k];
      if(Number.isFinite(value)&&value>=.6&&value<=1.8)ratios.push(r.key===partial?value/factor:value);
    }
    if(ratios.length>5)ratios.splice(0,ratios.length-5);
    terrainCounts[k]=ratios.length;
    if(ratios.length>=3){
      // La parte atribuida al firme solo puede usar el margen que deja
      // el factor global. Las observaciones conservan el error completo.
      const residual=limitLearning(1+(medianOf(ratios)-1)/2);
      terrain[k]=limitLearning(factor*residual)/factor;
    }
  }
  const accuracy=n>=3?{medianAbs:medianOf(recent.map(r=>Math.abs(r.ratio-1))),bias:medianOf(recent.map(r=>r.ratio-1))}:null;
  return { n, factor,terrain,terrainCounts,accuracy };
}
export function estimationConfidence({ coverage=0, hasEle=false, noise=0, meteo=[], stale=false, calibrated=0, confirmed=false }={}) {
  const weatherCoverage = meteo.length ? meteo.filter(w=>!w.outsideForecast && w.windFrom !== null && [w.wind,w.gust,w.rainProb,w.code].every(Number.isFinite)).length/meteo.length : 0;
  const reasons=[];
  if(coverage<.9) reasons.push('firme parcialmente desconocido');
  if(!hasEle) reasons.push('sin altitud'); else if(noise>=4) reasons.push('altitud con ruido');
  if(weatherCoverage<1 || stale) reasons.push(stale?'previsión guardada':'previsión incompleta');
  if(!confirmed) reasons.push('ritmo sin confirmar');
  if(calibrated<3) reasons.push('sin tres actividades comparables');
  const level = !hasEle || coverage<.5 || weatherCoverage<.5 || stale ? 'baja' :
    coverage>=.9 && noise<4 && weatherCoverage===1 && confirmed && calibrated>=3 ? 'alta' : 'media';
  return {level,reasons,weatherCoverage};
}
export function waterVerification(record, now=Date.now()) {
  if(!record || !Number.isFinite(record.at) || record.at>now) return {status:'unknown',at:null};
  if(record.status==='dry') return {status:'dry',at:record.at};
  if(record.status==='working') return {status:now-record.at<=30*86400000?'working':'expired',at:record.at};
  return {status:'unknown',at:null};
}
/** Sensibilidad a perder cada recarga. Mantiene el reloj lento y las paradas,
 * y prueba únicamente alternativas en el recorrido, sin inventar desvíos. */
export function sourceFailureScenarios(total, opts, planned, candidates=[]) {
  const refills=[...new Set(planned.map(p=>p.ms).filter(ms=>ms>0 && ms<total))];
  const base=drinkPlan(total,{...opts,refills});
  const rows=[];
  for(const p of planned) {
    const same = q=>q.ms===p.ms || (p.sourceId!=null && p.sourceId===q.sourceId);
    if(!refills.includes(p.ms) || rows.some(r=>same(r.failed))) continue;
    const lost=new Set(planned.filter(same).map(q=>q.ms));
    const remaining=refills.filter(ms=>!lost.has(ms));
    const failed=drinkPlan(total,{...opts,refills:remaining});
    let alternative=null;
    if(failed.runOut!==null) {
      const first=failed.runOut;
      for(const q of candidates.filter(q=>q.ms>0 && q.ms<first && (p.sourceId==null || q.id!==p.sourceId) && Math.abs(q.d-p.d)>300 && !remaining.some(ms=>Math.abs(ms-q.ms)<60000)).sort((a,b)=>b.ms-a.ms)) {
        const trial=drinkPlan(total,{...opts,refills:[...remaining,q.ms]});
        if(trial.runOut===null || trial.runOut>first+60000) {
          const item={...q,runOut:trial.runOut};
          if(!alternative || trial.runOut===null || (alternative.runOut!==null && trial.runOut>alternative.runOut)) alternative=item;
          if(trial.runOut===null) break;
        }
      }
    }
    rows.push({failed:p,runOut:failed.runOut,alternative});
  }
  return {baseRunOut:base.runOut,rows};
}

// Viento longitudinal medio por distancia de los últimos 25 km, a la hora de paso.
// Sin cobertura horaria completa no se extrapola ni se confunde falta de datos con calma.
export function finalWind(points, t, samples, response, start, windowM = 25000) {
  const end = points.at(-1)?.d, from = Math.max(0, end - windowM);
  if (!(end > from) || !samples?.length || !response || !t?.length) return null;
  const list = Array.isArray(response) ? response : [response];
  let sum = 0, distance = 0, j = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i-1], b = points[i];
    if (b.d <= from || b.d <= a.d) continue;
    const heading = bearing(a.lat, a.lon, b.lat, b.lon);
    for (let d = Math.max(a.d, from); d < b.d;) {
      const next = Math.min(d + 1000, b.d), mid = (d + next) / 2;
      while (j+1 < samples.length && Math.abs(samples[j+1].d-mid) <= Math.abs(samples[j].d-mid)) j++;
      const h = list[j]?.hourly, s = (start + timeAt(points,t,mid))/1000;
      const times = h?.time, speeds = h?.wind_speed_10m, dirs = h?.wind_direction_10m;
      if (!times?.length || s < times[0] || s > times.at(-1) || !speeds || !dirs) return null;
      const k = times.findIndex(v=>v>=s), l = times[k]===s ? k : Math.max(0,k-1);
      if (times[k]-times[l]>3600 || ![speeds[l],speeds[k],dirs[l],dirs[k]].every(Number.isFinite) || speeds[l]<0 || speeds[k]<0) return null;
      const f = l===k ? 0 : (s-times[l])/(times[k]-times[l]);
      // Se interpolan las componentes longitudinales, no los ángulos circulares.
      const head = windRelative(heading,dirs[l],speeds[l]).head*(1-f) + windRelative(heading,dirs[k],speeds[k]).head*f;
      sum += head*(next-d); distance += next-d; d = next;
    }
  }
  return distance > 0 ? {head:sum/distance,distance} : null;
}
export function finalWindLabel(result) {
  if (!Number.isFinite(result?.head)) return {label:'FINAL: SIN DATOS',level:'unknown'};
  const n = Math.round(Math.abs(result.head));
  if (n === 0) return {label:'FINAL: SIN COMPONENTE NETA',level:'neutral'};
  return result.head > 0
    ? {label:`FINAL: CARA (-${n} km/h) · RESERVA EXTRA`,level:result.head>15?'warn':'neutral'}
    : {label:`FINAL: VIENTO A FAVOR (+${n} km/h)`,level:'favor'};
}

// Los km oficiales no se aproximan ni se fusionan por proximidad.
export function parseOfficialKmList(text,total) {
  const tokens = String(text || '').trim().replace(/\bkm\b/gi,'').trim().split(/[,;]\s+|;|\s+/).filter(Boolean);
  const out = [];
  for (const token of tokens) {
    // Coma decimal; listas sin espacios con varias comas son kilómetros enteros.
    for (const raw of (token.split(',').length>2 ? token.split(',') : [token])) {
      if (!/^\d+(?:[.,]\d{1,3})?$/.test(raw)) return [];
      const d = Math.round(Number(raw.replace(',','.'))*1000);
      if (!(d>0 && d<total)) return [];
      if (!out.includes(d)) out.push(d);
    }
  }
  return out.sort((a,b)=>a-b);
}

// El tiempo entre llegadas incluye la parada precedente, exactamente una vez.
// Si no hay agua en un oficial, el volumen se calcula hasta el siguiente que sí la tiene.
export function officialLegs(points,t,total,stations,mlh,gph) {
  const finish = points.at(-1).d, unique = new Map();
  for (const st of stations) if (Number.isFinite(st.d) && st.d>0 && st.d<finish && !unique.has(st.d)) unique.set(st.d,st);
  const stops = [...unique.values()].sort((a,b)=>a.d-b.d).map(st=>({...st,ms:timeAt(points,t,st.d)}));
  const bounds = [{d:0,ms:0,name:'Salida',water:true},...stops,{d:finish,ms:total,name:'Meta',water:true}];
  return bounds.slice(0,-1).map((a,i)=>{
    const b=bounds[i+1], wet=bounds.slice(i+1).find(x=>x.water!==false) || bounds.at(-1);
    return {fromD:a.d,toD:b.d,fromName:a.name,toName:b.name,waterUntilD:wet.d,ms:b.ms-a.ms,
      waterMs:wet.ms-a.ms,water:b.water!==false,ml:Math.ceil(Math.max(0,wet.ms-a.ms)*mlh/3600000),hc:Math.ceil(Math.max(0,b.ms-a.ms)*gph/3600000)};
  });
}

// ---------- Plan de horarios: meta, cortes y proyección en ruta ----------
export function cutoffRows(points,t,start,controls=[]){
  if(!points?.length||!t?.length||!Number.isFinite(start))return [];
  const total=points.at(-1).d;
  return controls.filter(c=>Number.isFinite(c.d)&&c.d>=0&&c.d<=total&&Number.isFinite(c.at))
    .sort((a,b)=>a.d-b.d).map(c=>{
      const eta=start+timeAt(points,t,c.d);
      return {...c,eta,margin:c.at-eta};
    });
}
// Prueba las salidas de más tarde a más temprano, nunca modifica el plan.
// evaluate devuelve el reloj conservador para esa salida, no un tiempo fijo.
export function latestDeparture({points,earliest,latest,controls,evaluate,step=900000}){
  if(!Array.isArray(controls)||!controls.length||![earliest,latest,step].every(Number.isFinite)||step<60000||latest<earliest)return null;
  const first=Math.ceil(earliest/step)*step,last=Math.floor(latest/step)*step;
  for(let st=last,n=0;st>=first&&n<192;st-=step,n++){
    const c=evaluate(st);
    if(!c?.valid||c.verdict?.level!=='go'||!c.schedule?.t)continue;
    const rows=cutoffRows(points,c.schedule.t,st,controls);
    if(rows.length===controls.length&&rows.every(r=>r.margin>=0))return {st,rows,total:c.schedule.total};
  }
  return null;
}
// Estimación de llegada desplazando el horario restante por el desfase observado.
// No adivina una velocidad futura ni propone recuperar retrasos.
export function progressForecast(points,t,start,d,now,{controls=[],maxAge=45000,fixAt=now}={}){
  if(!points?.length||!t?.length||![start,d,now,fixAt].every(Number.isFinite)||now<start||fixAt>now||now-fixAt>maxAge||d<0||d>points.at(-1).d)return null;
  const elapsed=timeAt(points,t,d),remaining=Math.max(0,t.at(-1)-elapsed),offset=now-(start+elapsed);
  const ahead=controls.filter(c=>c.d>d);
  return {delta:offset,remaining,eta:now+remaining,next:cutoffRows(points,t,start+offset,ahead)[0]||null};
}

// Resumen de geometría, sin afirmar que se conoce la dificultad real del camino.
export function technicalGeometry(points,hasEle=true){
  if(points.length<2)return {turns:0,turnShare:0,steepShare:0};
  const total=points.at(-1).d,step=20;let turn=0,steep=0,count=0,previous=null;
  for(let a=0;a<total;a+=step){
    const b=Math.min(total,a+step),p=pointAt(points,a),q=pointAt(points,b),h=bearing(p.lat,p.lon,q.lat,q.lon);
    if(previous!==null&&b-a>8){
      const angle=Math.abs(((h-previous+540)%360)-180);
      if(angle>=45){turn+=b-a;count++;}
    }
    if(hasEle&&Math.abs(gradeAt(points,(a+b)/2,100))>=.12)steep+=b-a;
    previous=h;
  }
  return {turns:count,turnShare:turn/(total||1),steepShare:hasEle?steep/(total||1):null};
}

export const workRanges = {
  firstKj:[1,3000],everyKj:[1,3000],firstMin:[1,180],everyMin:[1,180],
  backupMin:[10,180],budget:[0,99999],reserve:[0,99999]
};

// Las estrategias previas pueden guardar únicamente una referencia para
// compartir. El motor elegido es independiente de esa opción de exportación.
function validEngineSettings({exp,pace}) {
  if(exp?.engine!=null && (typeof exp.engine!=='string' || !Object.hasOwn(STRATEGY_ENGINES,exp.engine)))return false;
  if(exp?.reference!=null && typeof exp.reference!=='string')return false;
  if(exp?.marginBase!=null&&(exp.engine!=='slow'||!selectableEngines(pace).includes(exp.marginBase)))return false;
  const uses=key=>exp?.engine===key||exp?.reference===key;
  return (!mtbOnlyEngine(exp?.engine)&&!mtbOnlyEngine(exp?.reference)||mtbBike(pace)) && (!uses('road')||roadBike(pace));
}

// La referencia MTB elegida debe corresponder al mismo tiempo de marcha
// que sus sectores. La comparación opcional v113 conserva su reloj original.
export function validMtbReference(plan) {
  const end=plan.points.at(-1).d;
  if(!validMtbSnapshot(plan.mtb,end)||mtbOnlyEngine(plan.mode)&&!mtbBike(plan.pace))return false;
  if(plan.mode!=='mtb')return plan.mode==null || typeof plan.mode==='string';
  if(!plan.mtb)return false;
  const sectors=plan.mtb.sectors;
  return sectors[0].a===0 && Math.abs(sectors.at(-1).b-end)<.01 &&
    sectors.every((s,i)=>!i || Math.abs(s.a-sectors[i-1].b)<.01) &&
    Math.abs(sectors.reduce((n,s)=>n+s.predictedMs,0)-plan.moving.at(-1))<.01;
}

// Copia portable: formatos cerrados, sin ejecutar contenido ni restaurar claves arbitrarias.
export function readProjectBackup(text){
  if(typeof text!=='string'||text.length>64*1024*1024)throw Error('La copia supera el límite de 64 MB.');
  let x;
  try{x=JSON.parse(text,(key,value)=>{if(['__proto__','constructor','prototype','toString','valueOf','toJSON','hasOwnProperty'].includes(key))throw Error('Clave no admitida');return value;});}catch{throw Error('Archivo JSON de copia inválido.');}
  const id=v=>typeof v==='string'&&/^[a-zA-Z0-9._-]{1,120}$/.test(v);
  const finite=Number.isFinite,object=v=>v&&typeof v==='object'&&!Array.isArray(v);
  const array=(v,max)=>Array.isArray(v)&&v.length<=max;
  if(!object(x)||x.format!=='tactikvelo-backup'||x.version!==1||!array(x.routes,500)||!array(x.strategies,500)||!array(x.plans,1000)||!array(x.reports,5000)||!array(x.calibration,1000))throw Error('No es una copia compatible de TactikVelo.');
  // Las copias no son código. Solo el texto que se escapa en las vistas
  // puede tener caracteres de marcado o comillas; ni siquiera se aceptan
  // cadenas de ese tipo en valores de controles, cantidades o identificadores.
  const textFields=new Set(['name','gpxLabel','strategyName','routeName','font','label','abbr','desc','file']);
  function checkText(v,k='',parent='',depth=0){
    if(depth>32)throw Error('Estructura de copia demasiado profunda.');
    if(typeof v==='number'&&!finite(v))throw Error('Número de copia inválido.');
    if(typeof v==='string'){
      const free=textFields.has(k)||['cnames','notes','warn'].includes(parent)||(parent==='calibration'&&k==='key');
      if(v.length>4000||(!free&&/[<>"'`]/u.test(v)))throw Error('Texto no admitido en la copia.');
    }else if(v&&typeof v==='object'){
      for(const [key,val] of Object.entries(v)){
        if(/[<>"'`]/u.test(key))throw Error('Clave no admitida en la copia.');
        checkText(val,key,Array.isArray(v)?k:k.match(/^\d+$/)?parent:k,depth+1);
      }
    }
  }
  // Las lecturas antiguas (v84–v97) usaban JSON como clave de riskOff.
  // Normalizar únicamente ese diccionario antes de validar el resto de la copia.
  for(const p of x.strategies)if(object(p)&&object(p.riskOff))p.riskOff=normalizeNoticeReads(p.riskOff);
  // Los ajustes del ciclista tienen su propio validador (user-settings.js): aquí solo se comprueba que lo parezcan.
  if(x.settings!=null&&!object(x.settings))throw Error('Ajustes de la copia no válidos.');
  checkText({...x,settings:null});
  const optionalNum=(o,keys)=>keys.every(k=>o[k]==null||finite(o[k]));
  const optionalBool=(o,keys)=>keys.every(k=>o[k]==null||typeof o[k]==='boolean');
  const unique=(rows)=>new Set(rows.map(r=>r?.id)).size===rows.length;
  if(!unique(x.strategies)||!unique(x.plans)||!unique(x.reports))throw Error('La copia contiene identificadores duplicados.');
  const pointValid=p=>object(p)&&finite(p.d)&&p.d>=0;
  const validWps=rows=>array(rows,1500)&&rows.every(w=>pointValid(w)&&typeof w.name==='string'&&(w.turn==null||(w.type==='cruce'&&['IZQ','DER','RECTO'].includes(w.turn)))&&optionalNum(w,['stop'])&&optionalBool(w,['water']));
  const validStrategy=c=>object(c)&&['kj','time','adaptive'].includes(c.mode)&&
    typeof c.enabled==='boolean'&&typeof c.live==='boolean'&&
    (c.drinkPortion==null||[1,2].includes(c.drinkPortion))&&optionalBool(c,['drinkDisplay','auto'])&&
    Object.entries(workRanges).every(([k,[min,max]])=>Number.isInteger(c[k])&&c[k]>=min&&c[k]<=max);
  const validFuel=f=>object(f)&&(f.habits==null||!!normalizeHabits(f.habits))&&(f.strategy==null||validStrategy(f.strategy))&&array(f.bottles,50)&&f.bottles.every(b=>object(b)&&finite(b.ml)&&b.ml>0&&finite(b.hc)&&finite(b.na)&&optionalBool(b,['auto'])&&(b.pick==null||pointValid(b.pick)))&&
    array(f.refills,1500)&&f.refills.every(r=>object(r)&&optionalNum(r,['ms','d'])&&(finite(r.ms)||finite(r.d)))&&array(f.avoid,1500)&&f.avoid.every(finite)&&
    optionalNum(f,['bottleSize','mlh','holders','naTarget','officialMlh','officialGph','officialCapacity'])&&
    (f.stock==null||object(f.stock)&&Object.values(f.stock).every(finite))&&
    (f.tomas==null||array(f.tomas,1500)&&f.tomas.every(t=>object(t)&&finite(t.ms)&&array(t.items,50)&&t.items.every(it=>object(it)&&id(it.id)&&finite(it.n)&&it.n>=0&&(it.food==null||object(it.food)&&optionalNum(it.food,['hc','na','caf','ml'])))));
  const ids=new Set();
  for(const r of x.routes){
    if(!object(r)||!id(r.id)||ids.has(r.id)||typeof r.name!=='string'||r.name.length>200||!finite(r.at)||!array(r.pts,60000)||r.pts.length<2||
      !r.pts.every(p=>Array.isArray(p)&&p.length>=2&&p.length<=3&&finite(p[0])&&Math.abs(p[0])<=90&&finite(p[1])&&Math.abs(p[1])<=180&&(p[2]==null||finite(p[2])&&Math.abs(p[2])<12000))||
      (r.dem!=null&&(!Array.isArray(r.dem)||r.dem.length!==r.pts.length||!r.dem.every(v=>v==null||finite(v)))))throw Error('La copia contiene una ruta no válida.');
    ids.add(r.id);
  }
  const strategyOk=p=>!(!object(p)||!ids.has(p.id)||!finite(p.start)||!object(p.pace)||!validEngineSettings(p)||!validWps(p.wps)||!optionalNum(p,['gph','every','zoomW','arrivalGoal'])||!optionalBool(p,['reversed','feeding','gphAuto','showFont','showServ','showKm','feedOnMap','zoomOn','mapFood','mapWps','mapClimbs','mapArrows','windAnim'])||(p.charts!=null&&(!array(p.charts,20)||!p.charts.every(v=>typeof v==='string')))||
      !['setup','plan'].includes(p.stage)||(p.range!=null&&(!Array.isArray(p.range)||p.range.length!==2||!p.range.every(finite)||p.range[0]>=p.range[1]))||
      (p.workKj!=null&&(!finite(p.workKj)||p.workKj<0))||(p.fuel!=null&&!validFuel(p.fuel))||
      (p.cutoffs!=null&&(!array(p.cutoffs,100)||!p.cutoffs.every(c=>object(c)&&finite(c.d)&&finite(c.at)&&typeof c.name==='string'))));
  // Las otras estrategias guardadas de la misma ruta pasan las mismas comprobaciones que la que se usa.
  const versionOk=(v,id)=>object(v)&&typeof v.id==='string'&&typeof v.name==='string'&&object(v.plan)&&(v.facts==null||object(v.facts))&&strategyOk({...v.plan,id,stage:'plan'});
  for(const p of x.strategies)if(!strategyOk(p)||(p.versions!=null&&(!array(p.versions,8)||!p.versions.every(v=>versionOk(v,p.id)))))throw Error('La copia contiene una estrategia no válida.');
  const planIds=new Map();
  for(const p of x.plans){
    if(!object(p)||!id(p.id)||!array(p.points,60000)||p.points.length<2||!p.points.every((q,i)=>object(q)&&finite(q.lat)&&Math.abs(q.lat)<=90&&finite(q.lon)&&Math.abs(q.lon)<=180&&finite(q.d)&&q.d>=0&&(!i||q.d>=p.points[i-1].d))||
      !Array.isArray(p.moving)||p.moving.length!==p.points.length||!p.moving.every((m,i)=>finite(m)&&m>=0&&(!i||m>=p.moving[i-1]))||
      !Array.isArray(p.base)||p.base.length!==p.points.length||!p.base.every(finite)||!finite(p.total)||!object(p.pace)||!array(p.stops,2000)||!p.stops.every(s=>pointValid(s)&&finite(s.ms)&&typeof s.name==='string')||!array(p.surfaces,60000)||!p.surfaces.every(s=>object(s)&&finite(s.d0)&&finite(s.d1)&&['carretera','pista','sendero',''].includes(s.cls))||!array(p.climbs,1000)||!p.climbs.every(c=>object(c)&&finite(c.start)&&finite(c.end)&&typeof c.name==='string')||!array(p.watts,60000)||!p.watts.every(finite))throw Error('Referencia de Analytics no válida.');
    if(p.nutrition!=null){const n=p.nutrition, validReminder=(q)=>pointValid(q)&&q.d<=p.points.at(-1).d&&finite(q.ms)&&q.ms>=0&&q.ms<=p.total+1000;
      if(!object(n)||!['off','kj','time','adaptive'].includes(n.mode)||!array(n.meals,1500)||!array(n.drinks,2000)||!n.meals.every(validReminder)||!n.drinks.every(q=>validReminder(q)&&[1,2].includes(q.portion)))throw Error('Referencia nutricional no válida.');}
    if(!validMtbReference(p))throw Error('Sectores MTB no válidos.');
    if(!validMotionSnapshot(p.motion,p.points.at(-1).d))throw Error('Sectores del Motor Opus 5.6 no válidos.');
    if(!validContestSnapshot(p))throw Error('Previsiones de motores no válidas.');
    planIds.set(p.id,p);
  }
  // Opcionales para poder restaurar las salidas anteriores a v61.
  const nonnegative=v=>v==null||(finite(v)&&v>=0);
  const validWork=w=>w==null||object(w)&&['planKj','realKj','missingMs','coverage'].every(k=>nonnegative(w[k]))&&
    (w.coverage==null||w.coverage<=1)&&optionalNum(w,['deltaKj'])&&
    (w.trackId==null||typeof w.trackId==='string'&&/^[a-f0-9]{16}$/.test(w.trackId));
  const validSplit=(s,i,rows)=>object(s)&&typeof s.name==='string'&&
    ['start','end','distance','plan','real','reference','moving','plannedStop','stopped'].every(k=>finite(s[k])&&s[k]>=0)&&
    s.end>=s.start&&(!i||s.start>=rows[i-1].end)&&optionalNum(s,['watts','planWatts'])&&
    ['pista','sendero','carretera',''].includes(s.cls)&&['subida','bajada','llano','tramo'].includes(s.type);
  const validSurfaceRows=(rows,maxDistance,maxTime)=>array(rows,3)&&
    rows.every(q=>object(q)&&['carretera','pista','sendero'].includes(q.cls)&&
      ['distance','base','real'].every(k=>finite(q[k])&&q[k]>0))&&
    new Set(rows.map(q=>q.cls)).size===rows.length&&
    rows.reduce((s,q)=>s+q.distance,0)<=maxDistance+.01&&rows.reduce((s,q)=>s+q.real,0)<=maxTime+.01;
  for(const r of x.reports){
    if(r?.reliableSurfaces!=null&&!validSurfaceRows(r.reliableSurfaces,r.distance,r.moving)||
       r?.returnSurfaces!=null&&(!r.reliableSurfaces||!validSurfaceRows(r.returnSurfaces,r.ranges?.[0]?.a,r.unknown)))
      throw Error('Datos de calibración por firme no válidos.');
    if(!validMtbComparison(r?.mtb,r?.elapsed)||r?.navigation!=null&&(!object(r.navigation)||
       !['detourMs','uncertainMs','workMs'].every(k=>finite(r.navigation[k])&&r.navigation[k]>=0)||
       !nonnegative(r.navigation.workKj)||r.navigation.detourMs>r.elapsed))throw Error('Informe MTB no válido.');
    if(!validContestResult(r,planIds.get(r?.planId)))throw Error('Comparación de motores no válida.');
    if(!validMotionComparison(r?.motion))throw Error('Comparación del Motor Opus 5.6 no válida.');
    if(object(r)&&(!validWork(r.work)||['surfaceRows','sections','splits'].some(k=>r[k]!=null&&
      (!Array.isArray(r[k])||!r[k].every(row=>object(row)&&validWork(row.work))))||
      Array.isArray(r.graph)&&!r.graph.every(q=>object(q)&&nonnegative(q.planKj)&&nonnegative(q.realKj))))
      throw Error('Datos de trabajo de Analytics no válidos.');
    if(object(r)&&r.splits!=null&&(!array(r.splits,5000)||!r.splits.every(validSplit)))throw Error('Parciales de Analytics no válidos.');
    if(!validMtbDynamics(r)||r?.dynamics&&planIds.get(r.planId)?.pace?.profile!=='mtb')throw Error('Dinámica MTB no válida.');
    if(object(r)&&r.session!=null&&(!object(r.session)||!optionalNum(r.session,['np','hr','cadence'])))throw Error('Resumen de sensores no válido.');
    if(!object(r)||!id(r.id)||!planIds.has(r.planId)||!finite(r.at)||!finite(r.moving)||!finite(r.reference)||!object(r.c)||!array(r.graph,10000)||!r.graph.every(q=>pointValid(q)&&(q.gap===true||finite(q.moving)&&finite(q.total)&&optionalNum(q,['plan','real'])))||!array(r.ranges,300000)||!r.ranges.every(q=>object(q)&&finite(q.a)&&finite(q.b)&&q.a<=q.b)||!array(r.stopRows,300000)||!r.stopRows.every(q=>pointValid(q)&&finite(q.ms)&&finite(q.actual))||!array(r.surfaceRows,10)||!r.surfaceRows.every(q=>object(q)&&optionalNum(q,['firstD','base','watts'])&&finite(q.distance)&&finite(q.plan)&&finite(q.real))||!array(r.sections,1000)||!r.sections.every(q=>object(q)&&optionalNum(q,['firstD','lastD','planWatts'])&&finite(q.start)&&finite(q.end)&&finite(q.distance)&&finite(q.plan)&&finite(q.real))||!array(r.warn,100)||!r.warn.every(w=>typeof w==='string'))throw Error('Informe de Analytics no válido.');
  }
  if(!x.calibration.every(r=>object(r)&&typeof r.key==='string'&&typeof r.id==='string'&&finite(r.ratio)&&r.ratio>=.6&&r.ratio<=1.8))throw Error('Calibración no válida.');
  return x;
}

// v83: compare the planned simulation with only water deliveries whose availability has been verified.
// A provisional refill can never cover a confirmed-only deficit.
export function waterCoverage(total, options, planned=[], pickups=[]){
  const valid=rows=>rows.filter(r=>Number.isFinite(r.ms)&&r.ms>0&&r.ms<total);
  const refills=valid(planned).filter(r=>!r.unavailable), picks=valid(pickups);
  const opts={...options,refills:refills.map(r=>r.ms),bottles:(options.bottles||[]).filter(b=>!(b.pickMs>0)||!picks.some(p=>p.unavailable&&p.ms===b.pickMs))};
  const assumed=drinkPlan(total,opts);
  const confirmed=drinkPlan(total,{...opts,refills:refills.filter(r=>r.confirmed).map(r=>r.ms),
    bottles:opts.bottles.filter(b=>!(b.pickMs>0)||picks.some(p=>p.confirmed&&!p.unavailable&&p.ms===b.pickMs))});
  const pending=[...refills,...picks].filter(r=>!r.confirmed);
  return {state:assumed.over>0||assumed.runOut!==null?'deficit':confirmed.runOut!==null?'pending':'covered',
    runOut:assumed.runOut,confirmedRunOut:confirmed.runOut,over:assumed.over,pending};
}

// v84: los avisos vigentes nunca se eliminan por preferencias ni por lectura.
export function noticeCategory(r){
  if(r.category)return r.category;
  // El origen explícito prevalece sobre palabras en el texto o en nombres de puertos.
  if(r.ref==='ropa')return 'clima';
  if(r.ref==='agua')return 'agua';
  if(r.ref==='sodio')return 'avituallamiento';
  const s=[r.ref,r.id,r.text].join(' ').toLowerCase();
  if(/agua|fuente|bid[oó]n|seco|relleno/.test(s))return 'agua';
  if(/sodio|avituallamiento|comida|hidratos|nutrici[oó]n/.test(s))return 'avituallamiento';
  if(/horario|luz|anochec|amanec|ocaso|noche|oscur|l[ií]mite.*hora/.test(s))return 'horarios';
  if(/viento|racha|lluvia|tormenta|temperatura|sensaci[oó]n|calor|fr[ií]o|nieve|previsi[oó]n|ropa|helad|barro/.test(s))return 'clima';
  return 'plan';
}
// Las preferencias conservan sus categorías originales. La luz se consulta
// en Tiempo, mientras que los límites de paso y llegada se editan en Ruta.
export function noticeSource(r,category=noticeCategory(r)){
  if(category==='agua')return 'bidones';
  if(category==='avituallamiento')return 'comida';
  if(category==='clima')return 'tiempo';
  if(category==='horarios'&&/luz|anochec|amanec|ocaso|noche|oscur/i.test(r.text))return 'tiempo';
  return 'ruta';
}
// Las claves de lectura son datos, no marcado. Codificación reversible sin
// comillas ni signos prohibidos por el validador de copias.
const noticeKey = fields => 'n98:'+encodeURIComponent(JSON.stringify(fields)).replace(/'/g,'%27');
export function normalizeNoticeReads(read){
  if(!read||typeof read!=='object'||Array.isArray(read))return read;
  const entries=[];
  for(const [key,value] of Object.entries(read)){
    if(key.startsWith('n84:')&&value===true){
      let f;
      try{f=JSON.parse(key.slice(4));}catch{}
      if(Array.isArray(f)&&f.length===6&&(typeof f[0]==='string'||f[0]===null)&&
        ['bad','warn','info'].includes(f[1])&&typeof f[2]==='string'&&
        typeof f[3]==='string'&&typeof f[4]==='string'&&(f[5]===null||Number.isFinite(f[5]))){
        entries.push([noticeKey(f),true]);continue;
      }
    }
    // Ninguna otra clave se modifica: sigue sometida al validador.
    entries.push([key,value]);
  }
  return Object.fromEntries(entries);
}
export function noticeRows(risks,read={},prefs={}){
  read=normalizeNoticeReads(read);
  const rows=new Map();
  for(const r of risks||[]){
    const category=noticeCategory(r);
    // El minuto estimado cambia con el ritmo. Para los avisos moderados
    // se reactiva la campana al cambiar el fenómeno, el valor o el tramo.
    const identity=r.weatherDetails?.map(x=>x.text).sort().join('|')||r.hint||'';
    const key=noticeKey([r.id,r.level,category,r.text,identity,Number.isFinite(r.d)?Math.round(r.d/100):null]);
    const seen=read?.[key]===true;
    rows.set(key,{...r,category,source:noticeSource(r,category),key,read:seen,badge:r.level==='bad'||(!seen&&(category==='agua'||prefs?.[category]!==false))});
  }
  const rank={bad:0,warn:1,info:2};
  return [...rows.values()].sort((a,b)=>(rank[a.level]??3)-(rank[b.level]??3)||Number(a.read)-Number(b.read));
}
/** Cuántas cosas quedan por revisar. Las descargas fallidas cuentan como una sola y las que están en marcha, como ninguna. */
export function noticeCount(rows){
  const data=r=>r.id?.startsWith('data-')||r.id==='forecast',own=rows.filter(r=>r.badge);
  return own.filter(r=>!data(r)).length+Number(own.some(r=>data(r)&&r.level!=='info'));
}
export function confirmedWaterCues(points){return (points||[]).filter(p=>p.confirmed&&!p.unavailable&&Number.isFinite(p.d)).map(p=>({type:'W',d:p.d}));}
