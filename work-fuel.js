// Avisos sobre el inventario que ya preparó fuelPlan. Los intervalos son de
// marcha, mientras que la hora que se guarda en cada toma incluye las paradas.
import { AVIT_FOOD, distAtTime, gradeAt, slopeKind, terrainIn, terrainMinutes, timeAt } from './logic.js';
import { workAt, workCurve } from './work-plan.js';

const MIN_KJ_SEC = 10 * 60;
const positive = n => Number.isFinite(n) && n > 0;

// El protocolo K1 ya admite trabajo y un límite temporal común. La modalidad
// adaptativa usa también el intervalo habitual de tiempo como límite adicional.
export function effectiveWorkConfig(config) {
  return config?.mode==='adaptive'?{...config,mode:'kj',backupMin:Math.max(10,Math.min(config.backupMin,config.everyMin))}:config;
}

/** Un aviso, a partir del último atendido. index es el número de tomas ya
 * atendidas. Una laguna de potencia invalida sólo ese intervalo. 0 W sí vale. */
export function nextFuelAlert({config, count, elapsedSec, kj, lastSec = 0, lastKj = 0,
  index = 0, partial = false, blocked = false}) {
  config=effectiveWorkConfig(config);
  const mode = config?.enabled === false ? 'off' : config?.mode;
  const idle = {index, mode, due:false, remainingSec:null, remainingKj:null};
  if (mode !== 'kj' && mode !== 'time') return {...idle, mode:'off', reason:'off'};
  if (!(index < count)) return {...idle, reason:'complete'};
  const minutes = index ? config.everyMin : config.firstMin;
  const amount = index ? config.everyKj : config.firstKj;
  if (!positive(minutes) || (mode === 'kj' && (!positive(amount) || !positive(config.backupMin)))) {
    return {...idle, mode:'off', reason:'off'};
  }
  const gap = !Number.isFinite(kj) || !Number.isFinite(lastKj) || kj < lastKj || partial;
  const elapsed = Math.max(0, elapsedSec - lastSec);
  const backup = mode === 'kj' ? Math.min(180, Math.max(10, config.backupMin)) * 60 : null;
  const limit = mode === 'time' ? minutes * 60 : gap ? Math.min(backup, minutes * 60) : backup;
  const remainingKj = mode === 'kj' && !gap ? Math.max(0, amount - (kj - lastKj)) : null;
  const reached = remainingKj !== null && remainingKj <= 1e-8;
  const remainingSec = Math.max(0, (reached ? MIN_KJ_SEC : limit) - elapsed);
  const due = remainingSec === 0;
  let reason = 'waiting';
  if (due && blocked) reason = 'blocked';
  else if (mode === 'kj' && gap) reason = 'partial';
  else if (due) reason = mode === 'time' ? 'time' : reached ? 'kj' : 'backup';
  return {index, mode, reason, due:due && !blocked, remainingSec, remainingKj};
}

// timeline conserva movingAt cuando reparte paradas por hora o distancia.
// En los demás casos basta con quitar las paradas concretas de cada tramo.
function activeTimes(tl) {
  if (tl.movingAt?.length === tl.t.length) return tl.movingAt;
  if (!tl.t.dw?.length) return tl.t;
  const times = Float64Array.from(tl.t);
  let offset = 0, j = 0;
  for (let i = 0; i < times.length; i++) {
    while (j < tl.t.dw.length && tl.t.dw[j].j < i) offset += tl.t.dw[j++].ms;
    times[i] -= offset;
  }
  return times;
}

// Se busca el primer segundo que daría aviso en el simulador, sin recorrer
// toda la salida segundo a segundo. Tanto el tiempo como el trabajo crecen.
function firstDue(from, end, alertAt) {
  let lo = from + 1, hi = end;
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (alertAt(mid).due) hi = mid;
    else lo = mid + 1;
  }
  return hi;
}

/** Intervalos para la modalidad elegida: reparte las tomas ya calculadas por toda la
 * ruta y deja el último intervalo libre hasta meta. Si no caben por el terreno, los acorta. */
export function autoCadence({points, tl, tomas = [], config, terrain = 'road'}) {
  if (!config?.enabled || !config.auto || !tomas.length || !positive(tl?.t?.at(-1)) || tl.t.length !== points?.length) return config;
  const minutes = activeTimes(tl).at(-1) / 60000 / (tomas.length + 1);
  const kj = workCurve(points, tl)?.total / (tomas.length + 1);
  const fit = (n, lo, hi) => Math.max(lo, Math.min(hi, Math.ceil(n)));
  const at = f => {
    const every = fit(minutes * f, 10, 180), work = positive(kj) ? fit(kj * f, 1, 3000) : config.everyKj;
    // Con potencia, el tiempo solo limita los tramos suaves: necesita holgura sobre la media.
    const slack = positive(kj) ? fit(minutes * f * 1.25, 10, 180) : every;
    const limit = config.mode === 'adaptive' ? slack : every;
    return {...config, firstMin:limit, everyMin:limit, firstKj:work, everyKj:work,
      backupMin:config.mode === 'adaptive' ? slack : fit(minutes * f * 1.5, 10, 180)};
  };
  for (const f of [1, .95, .9, .85, .8, .7]) {
    const next = at(f);
    if (scheduleFuel({points, tl, tomas, config:next, terrain}).dynamic) return next;
  }
  return at(1);
}

/** Recoloca sólo las tomas automáticas. Si la ruta no admite la secuencia
 * completa, conserva el plan previo tal cual y explica el motivo. */
export function scheduleFuel({points, tl, tomas = [], config, terrain = 'road'}) {
  config=effectiveWorkConfig(config);
  const count = tomas.length;
  const keep = reason => ({tomas, count, reason, dynamic:false, mode:'off', backupCount:0, delayedCount:0});
  if (!config?.enabled || config.mode === 'off') return keep('Se conserva el horario del plan.');
  if (!count) return keep('No hay tomas preparadas.');
  if (config.manual || config.fixed || config.hourOn || config.pattern || tomas.some(t => t.manual || t.fixed)) {
    return keep('Se conserva tu horario personalizado.');
  }
  if (tomas.some(t => t.station !== undefined || t.items?.some(it => it.id === AVIT_FOOD.id))) {
    return keep('El plan conserva las tomas fijadas en los avituallamientos.');
  }
  if (!(points?.length > 1) || tl?.t?.length !== points.length || !positive(tl.t.at(-1))) {
    return keep('Falta el horario de la ruta. Se conserva el plan.');
  }
  const active = activeTimes(tl);
  if (!positive(active.at(-1))) return keep('Falta el tiempo en marcha. Se conserva el plan.');
  const end = Math.ceil(active.at(-1) / 1000);
  const curve = config.mode === 'kj' ? workCurve(points, tl) : null;
  const fallback = config.mode === 'kj' && !curve;
  const tm = terrainMinutes(points, tl.t, {terrain});
  const at = sec => distAtTime(points, active, sec * 1000);
  const result = [];
  let lastSec = 0, lastKj = 0, backupCount = 0, delayedCount = 0;
  for (let index = 0; index < count; index++) {
    const alertAt = sec => nextFuelAlert({config, count, index, lastSec, lastKj,
      elapsedSec:sec, kj:curve ? workAt(curve, at(sec)) : null, partial:fallback});
    const start = alertAt(lastSec);
    if (start.mode === 'off') return keep('Revisa los intervalos de aviso. Se conserva el plan.');
    const due = curve ? firstDue(lastSec, end, alertAt) : lastSec + start.remainingSec;
    if (due >= end) return keep('No caben todas las tomas antes de meta. Se conserva el plan completo.');
    const trigger = alertAt(due).reason;
    let activeSec = due, d, ms, moved = '';
    while (activeSec < end) {
      d = at(activeSec);
      ms = timeAt(points, tl.t, d);
      const zone = terrainIn(tm, ms);
      const slope = slopeKind(gradeAt(points, d, 150));
      const stop = zone.cls === 'parada' || tl.t.dw?.some(w => Math.abs(w.d - d) < 1);
      const down = slope === 'bajada' || slopeKind(zone.g) === 'bajada';
      if (!stop && !down && slope !== 'rampa' && zone.cls !== 'malo' && zone.cls !== 'prohibido') break;
      moved ||= stop ? 'parada' : down ? 'bajada' : 'rampa';
      activeSec += 15;
    }
    if (activeSec >= end) return keep('Falta un tramo adecuado antes de meta. Se conserva el plan completo.');
    if (moved) delayedCount++;
    if (trigger === 'backup' || trigger === 'partial') backupCount++;
    const workKj = workAt(curve, d);
    const why = trigger === 'kj' ? `${Math.round(workKj - lastKj)} kJ desde ${index ? 'la toma anterior' : 'la salida'}`
      : trigger === 'backup' ? 'límite de tiempo' : trigger === 'partial' ? 'por tiempo, sin potencia'
      : `intervalo de ${(due - lastSec) / 60} min en marcha`;
    result.push({...tomas[index], activeSec, d, ms, workKj, trigger, moved, stuck:'', why:moved ? `por ${moved} · ${why}` : why});
    lastSec = activeSec;
    lastKj = workKj;
  }
  if (tomas.cadence !== undefined) result.cadence = tomas.cadence;
  const notes = [];
  if (fallback) notes.push('Sin potencia prevista, las tomas se calculan por tiempo.');
  else if (backupCount) notes.push(backupCount === 1 ? 'Un aviso por límite de tiempo.' : `${backupCount} avisos por límite de tiempo.`);
  if (delayedCount) notes.push(delayedCount === 1 ? 'Una toma aplazada por el terreno o una parada.' :
    `${delayedCount} tomas aplazadas por el terreno o las paradas.`);
  // Puede agotarse la cesta antes de meta incluso sin alcanzar el límite
  // horario, por ejemplo si el último tramo tiene una subida muy exigente.
  const gap = nextFuelAlert({config, count:count + 1, index:count, lastSec, lastKj,
    elapsedSec:end - 1, kj:workAt(curve, at(end - 1)), partial:fallback});
  if (gap.due) {
    notes.push(`Tras la última toma quedan ${Math.round((end - lastSec) / 60)} min en marcha hasta meta. Revisa el reparto.`);
  }
  return {tomas:result, dynamic:true, count, reason:notes.join(' '),
    mode:fallback ? 'time' : config.mode, backupCount, delayedCount};
}
