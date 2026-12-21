// Cada preparación es local a la ruta. El plan, la pantalla, la geometría y
// los bytes del trayecto se guardan juntos, incluso si se abre otra estrategia.
import * as db from './analytics-store.js';
import { decodeRacePlan } from './race-plan.js';
import { decodeDisplay } from './display-studio.js';
import { fitForSharing } from './garmin-transfer.js';

export function courseStops(distance, climbs, waypoints, water, rows) {
  const events = [];
  function add(d, name, kind) {
    if (!Number.isFinite(d) || d <= 0 || d >= distance) return;
    const prev = events.find(x => Math.abs(x.d - d) < 1 && x.kind === kind);
    if (!prev) events.push({ d, name, kind });
  }
  for (const c of climbs) add(c.end, c.name, 'climb');
  for (const w of waypoints) add(w.d, w.name || 'Punto de ruta', w.water || w.type === 'fuente' ? 'water' : 'stop');
  for (const w of water) add(w.d, w.name || 'Relleno de agua', 'water');
  for (const row of rows) {
    if (row.stop && !events.some(x => Math.abs(x.d - row.d) < 1)) add(row.d, 'Parada', 'stop');
  }
  return events.sort((a,b) => a.d - b.d);
}

export function normalizedStrategyReview(review){
  if(typeof review?.stamp!=='string'||!/^[a-f0-9]{16}$/.test(review.stamp)||!Number.isFinite(review.at)||!['ready','review','conflict'].includes(review.state))return null;
  return {stamp:review.stamp,at:review.at,state:review.state};
}
export function sameStrategyReview(a,b){
  a=normalizedStrategyReview(a);b=normalizedStrategyReview(b);
  return a?.stamp===b?.stamp&&a?.state===b?.state;
}
export function asRecord(snap) {
  const { routeId, plan, fit, displayData, useTerrain, transfer, analytics, route, screen, checks } = snap;
  return { id:routeId, version:1, strategyReview:normalizedStrategyReview(snap.strategyReview), plan, fit, displayData, useTerrain, displayCode:transfer.code, analytics, route, screen, checks };
}
export function fromRecord(saved, routeId) {
  if (!saved) return null;
  const { plan, fit, displayData, useTerrain, displayCode, analytics, route, screen, checks } = saved;
  const decoded = decodeRacePlan(plan.code);
  if (saved.id !== routeId || (route.id!=null && route.id!==routeId) || saved.version !== 1 || plan.id !== decoded.id ||
      !fit.blob?.size || !fit.stamp || !route.points?.length ||
      !route.timeline?.t || route.timeline.t.length !== route.points.length ||
      Math.round(route.points.at(-1).d) !== decoded.distance ||
      (analytics && analytics.routeId !== routeId)) throw Error('Preparación incompleta. Revisa la estrategia en Planner.');
  if(route.timeline.dw?.length)route.timeline.t.dw=route.timeline.dw;
  const transfer = { code:displayCode, decoded:decodeDisplay(displayCode, decoded) };
  return { routeId, strategyReview:normalizedStrategyReview(saved.strategyReview), plan:{...plan,...decoded}, fit, files:fitForSharing(fit), displayData, useTerrain,
    transfer, analytics, route, screen, timeline:route.timeline, checks:[0,1,2].map(i=>checks?.[i]===true) };
}

// Serializar las escrituras por ruta evita mezclar varias revisiones.
const pending = new Map();
export async function savedRace(id) {
  await pending.get(id)?.catch(()=>{});
  return fromRecord(await db.get('races',id), id);
}
function enqueue(id, task) {
  const previous = pending.get(id);
  const write = (previous ? previous.catch(()=>{}) : Promise.resolve()).then(task);
  pending.set(id,write);
  const done = () => { if (pending.get(id) === write) pending.delete(id); };
  write.then(done,done);
  return write;
}
export function storeRace(snap) {
  const record=asRecord(snap);
  return enqueue(record.id, () => db.put('races',record));
}
// La primera preparación desde Mis rutas nunca sustituye una de otra pestaña.
export function createRace(snap) {
  const record=asRecord(snap);
  return enqueue(record.id, () => db.add('races',record));
}
export function removeRace(id) {
  return enqueue(id, () => db.remove('races',id));
}
