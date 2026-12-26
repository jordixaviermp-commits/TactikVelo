// Trabajo mecánico estimado al pedal. Distancias en metros, tiempos en ms.
// seg.dt es tiempo en movimiento. El reloj tl.t ya lleva las paradas y
// nunca se debe usar para integrar la potencia.
import { gradeAt, paceTimeline, timeAt, timeline, STRATEGY_ENGINES } from './logic.js';

export function workCurve(points, tl) {
  const { w, dt } = tl?.seg || {};
  const n = points?.length;
  if (!(n >= 2) || w?.length !== n - 1 || dt?.length !== n - 1 || !Number.isFinite(points[0]?.d)) return null;
  const energy = tl.seg.energy > 0 ? tl.seg.energy : 1; // gasto aprendido de tus salidas
  let total = 0;
  const samples = [{ d: points[0].d, kj: 0 }];
  for (let i = 0; i < n - 1; i++) {
    const d = points[i + 1]?.d;
    if (!Number.isFinite(d) || d < points[i].d ||
        !Number.isFinite(w[i]) || w[i] < 0 || !Number.isFinite(dt[i]) || dt[i] < 0 ||
        (d === points[i].d) !== (dt[i] === 0)) return null;
    total += energy * w[i] * dt[i] / 1e6;
    if (!Number.isFinite(total)) return null;
    if (dt[i] > 0) samples.push({ d, kj: total });
  }
  return samples.at(-1).d > samples[0].d ? { samples, total } : null;
}

export function workAt(curve, d) {
  const p = curve?.samples;
  if (!p?.length || !Number.isFinite(d)) return null;
  let i = 0, j = p.length - 1;
  if (d <= p[0].d) return p[0].kj;
  if (d >= p[j].d) return p[j].kj;
  while (j - i > 1) {
    const m = (i + j) >>> 1;
    if (p[m].d <= d) i = m;
    else j = m;
  }
  return p[i].kj + (p[j].kj - p[i].kj) * (d - p[i].d) / (p[j].d - p[i].d);
}

// Comparación local, con el mismo motor, perfil, viento y calibración del plan.
// Respetar íntegramente el ritmo original en descensos, senderos conocidos
// y desde el pie del último puerto. La suma de los cambios locales no es
// una nueva previsión meteorológica ni modifica el plan guardado.
function alternatives(points, tl, pace, options, protectAt, engine) {
  if (!pace || points.some(p => !Number.isFinite(p.es))) return {};
  const dwells = (tl.t?.dw || []).map(({d, ms}) => ({d, min:ms / 60000}));
  const base = paceTimeline(pace, dwells, options);
  const trails = (options.surfaces || []).filter(s => s.cls === 'sendero').sort((a,b) => a.d0 - b.d0);
  let t = 0;
  const eligible = new Uint8Array(points.length - 1);
  for (let i = 0; i < eligible.length; i++) {
    const a = points[i], b = points[i + 1];
    if (b.d > protectAt) break;
    while (t < trails.length && trails[t].d1 <= a.d) t++;
    if (trails[t]?.d0 < b.d || b.es < a.es || gradeAt(points, (a.d + b.d) / 2) < 0) continue;
    eligible[i] = 1;
  }
  if (!eligible.includes(1)) return {};
  // Un motor derivado ya lleva su margen de marcha y, en MTB, cambios de
  // potencia locales. Solo trasladar el efecto relativo de variar el ritmo.
  const reference = engine && engine !== 'central' ? timeline(points,base).seg : null;
  function project(factor) {
    const ftp = Number.isFinite(pace.ftp) && pace.ftp >= 80 ? Math.min(600, pace.ftp) : null;
    const watts = (w, max) => factor > 1
      ? Math.max(w, Math.min(ftp ?? w, max, Math.round(w * factor)))
      : Math.min(w, Math.max(60, Math.round(w * factor)));
    const pFlat = watts(base.pFlat, 500), pClimb = watts(base.pClimb, 600);
    if (pFlat === base.pFlat && pClimb === base.pClimb) return null;
    const sim = timeline(points, { ...base, pFlat, pClimb });
    if (tl.seg.energy) sim.seg.energy = tl.seg.energy;
    let delta = 0;
    for (let i = 0; i < eligible.length; i++) {
      const dt=tl.seg.dt[i], w=tl.seg.w[i];
      if (!eligible[i] || reference && (!reference.dt[i] || !reference.w[i] || !w)) {
        sim.seg.dt[i] = dt;
        sim.seg.w[i] = w;
      } else if (reference) {
        const requested = w * (sim.seg.w[i] / reference.w[i] - 1);
        const deltaW = factor > 1
          ? Math.max(0, Math.min(requested, (ftp ?? w) - w, w * .05))
          : Math.min(0, Math.max(requested, -w * .05));
        const fraction = requested ? deltaW / requested : 0;
        sim.seg.w[i] = w + deltaW;
        sim.seg.dt[i] = dt * (1 + fraction * (sim.seg.dt[i] / reference.dt[i] - 1));
      }
      delta += sim.seg.dt[i] - tl.seg.dt[i];
      // Conservar el reloj elegido, con las mismas paradas incluso entre muestras.
      sim.t[i + 1] = tl.t[i + 1] + delta;
    }
    const curve = workCurve(points, sim);
    return curve && { curve, t:sim.t, total:tl.total + delta, pFlat, pClimb };
  }
  return { faster:project(1.05), saving:project(.95) };
}

const positive = v => Number.isFinite(v) && v > 0 ? v : 0;
const difference = (curve, a, b) => workAt(curve, b) - workAt(curve, a);

function analyse({points, tl, slow, pace, options = {}, climbs = [], engine}) {
  const curve = workCurve(points, tl);
  if (!curve || !tl.t || tl.t.length !== points.length || !Number.isFinite(tl.total)) return null;
  const end = points.at(-1).d;
  const hills = (climbs || []).filter(c => c.start >= 0 && c.start < c.end && c.end <= end)
    .sort((a,b) => a.start - b.start);
  const last = hills.at(-1);
  // Un máximo de doce puertos desglosados, incluido siempre el último.
  const key = hills.slice(0, -1).sort((a,b) => (b.gain || 0) - (a.gain || 0)).slice(0, 11);
  if (last) key.push(last);
  const cuts = new Set([0, end]);
  key.forEach(c => { cuts.add(c.start); cuts.add(c.end); });
  // Completar enlaces largos y recorridos sin puertos con hitos de distancia.
  const step = end / 5;
  for (let i = 1; i < 5; i++) {
    const d = i * step;
    if (!key.some(c => d >= c.start - step / 4 && d <= c.end + step / 4)) cuts.add(d);
  }
  const { faster, saving } = alternatives(points, tl, pace, options, last?.start ?? end, engine);
  const long = engine==='slow' || slow===tl ? null : workCurve(points, slow);
  const label = Object.hasOwn(STRATEGY_ENGINES,engine) ? STRATEGY_ENGINES[engine] : STRATEGY_ENGINES.central;
  const plan = engine==='mtb' ? 'plan MTB' : ['precision','road','motion','mtb2','astra'].includes(engine) ? 'plan del '+label : 'plan '+label.toLowerCase();
  const bounds = [...cuts].sort((a,b) => a - b);
  const sectors = bounds.slice(1).map((b, i) => {
    const a = bounds[i], hill = key.find(c => c.start === a && c.end === b);
    const kj = difference(curve, a, b);
    const duration = t => timeAt(points,t,b) - timeAt(points,t,a);
    const ms = duration(tl.t);
    const change = alt => alt && { kj: difference(alt.curve, a, b) - kj, ms:duration(alt.t) - ms };
    return { a, b, kj, ms, perKm:kj * 1000 / (b - a), climb: hill ? hills.indexOf(hill) + 1 : 0,
      protected:!!last && a >= last.start, slow:long && difference(long,a,b),
      faster:change(faster), saving:change(saving), accumulated:workAt(curve,b) };
  });
  const peak = sectors.reduce((p,s) => p.perKm >= s.perKm ? p : s);
  const best = sectors.filter(s => s.faster?.ms < -1000 && s.faster.kj >= .5)
    .sort((a,b) => a.faster.ms / a.faster.kj - b.faster.ms / b.faster.kj)[0];
  return { curve, last, sectors, peak, best, faster, saving, long, label, plan };
}

// El presupuesto es un techo elegido por el ciclista. La reserva es la parte
// de ese techo apartada para el último puerto, nunca se suma el puerto dos veces.
// Cada recálculo de ritmo genera otra línea de tiempos: mientras sea la misma, la simulación se reutiliza aunque cambie el objetivo.
const cache = new WeakMap();
export function workStudy(input) {
  const {points, tl, slow, climbs, engine, pace} = input;
  let known = tl && cache.get(tl);
  if (!known || known.points !== points || known.slow !== slow || known.climbs !== climbs || known.engine !== engine || known.ftp !== pace?.ftp) {
    known = {points, slow, climbs, engine, ftp:pace?.ftp, study:analyse(input)};
    if (tl) cache.set(tl, known);
  }
  return known.study && withBudget(known.study, input.config);
}

function withBudget(study, config = {}) {
  const { curve, last } = study;
  const finalCost = last ? difference(curve, last.start, last.end) : 0;
  const reserve = last ? positive(config.reserve) || finalCost : 0;
  const protection = Math.max(0, reserve - finalCost);
  const budget = positive(config.budget) || curve.total + protection;
  const margin = budget - curve.total - protection;
  const slowFinalCost = last && study.long ? difference(study.long,last.start,last.end) : 0;
  const slowProtection = last && study.long ? Math.max(0,positive(config.reserve)-slowFinalCost) : 0;
  const atFoot = last ? budget - workAt(curve, last.start) : null;
  return { ...study, finalCost, reserve, budget, margin, protection, slowProtection, atFoot };
}
