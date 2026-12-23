// Trabajo mecánico estimado al pedal. Distancias en metros, tiempos en ms.
// seg.dt es tiempo en movimiento. El reloj tl.t ya lleva las paradas y
// nunca se debe usar para integrar la potencia.
import { gradeAt, paceTimeline, timeAt, timeline, STRATEGY_ENGINES } from './logic.js';

export function workCurve(points, tl) {
  const { w, dt } = tl?.seg || {};
  const n = points?.length;
  if (!(n >= 2) || w?.length !== n - 1 || dt?.length !== n - 1 || !Number.isFinite(points[0]?.d)) return null;
  let total = 0;
  const samples = [{ d: points[0].d, kj: 0 }];
  for (let i = 0; i < n - 1; i++) {
    const d = points[i + 1]?.d;
    if (!Number.isFinite(d) || d < points[i].d ||
        !Number.isFinite(w[i]) || w[i] < 0 || !Number.isFinite(dt[i]) || dt[i] < 0 ||
        (d === points[i].d) !== (dt[i] === 0)) return null;
    total += w[i] * dt[i] / 1e6;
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
  const plan = engine==='mtb' ? 'plan MTB' : ['precision','road','motion'].includes(engine) ? 'plan del '+label : 'plan '+label.toLowerCase();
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
export function workStudy(input) {
  const study = analyse(input);
  return study && withBudget(study, input.config);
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

const num = new Intl.NumberFormat('es-ES', { maximumFractionDigits:1 });
const number = n => num.format(n);
const km = d => number(d/1000);
const kj = n => (n > 0 && n < .1 ? '&lt;0,1' : number(n)) + ' kJ';
const interval = s => 'km ' + km(s.a) + '–' + km(s.b);
const duration = ms => {
  const sec = Math.round(ms / 1000), h = Math.floor(sec / 3600);
  if (sec < 60) return sec + ' s';
  return (h ? h + ' h ' : '') + Math.floor(sec / 60) % 60 + ' min' + (sec % 60 ? ' ' + sec % 60 + ' s' : '');
};
const signed = (n, fmt) => (n < 0 ? '−' : n > 0 ? '+' : '') + fmt(Math.abs(n));
const cost = delta => signed(delta.ms, duration) + ' · ' + signed(delta.kj, kj);
const places = n => Number(n.toFixed(2));

// Remuestreo uniforme en distancia. Limitar el SVG aunque el GPX tenga muchos puntos.
function workChart({curve, long, budget, last, label}, points) {
  const length = points.at(-1).d, high = Math.max(curve.total, long?.total || 0, budget, 1);
  const x = d => places(400 * d / length), y = k => places(110 - k * 104 / high);
  function path(c) {
    return Array.from({length:161}, (_,i) => {
      const d = length * i / 160;
      return (i ? 'L' : 'M') + x(d) + ' ' + y(workAt(c,d));
    }).join('');
  }
  const route = path(curve);
  return `<figure class="tv-work-chart">
    <figcaption><b>Trabajo acumulado</b><span>${kj(high)}</span></figcaption>
    <svg role="img" aria-label="Trabajo acumulado por distancia. ${label} de ${number(curve.total)} kJ${long ? ' y conservador de ' + number(long.total) + ' kJ' : ''}." viewBox="0 0 400 112" preserveAspectRatio="none">
      <path d="M0 6H400M0 58H400M0 110H400M100 6V110M200 6V110M300 6V110" fill="none" stroke="var(--line)"/>
      ${last ? `<rect x="${x(last.start)}" width="${x(last.end-last.start)}" y="6" height="104" fill="var(--accent-2)"/>` : ''}
      <path d="${route}L400 110H0Z" fill="var(--volt)" fill-opacity=".4"/>
      <path d="${route}" fill="none" stroke="var(--navy)" stroke-width="2.5" vector-effect="non-scaling-stroke"/>
      ${long ? `<path d="${path(long)}" fill="none" stroke="var(--meteo)" stroke-width="2" stroke-dasharray="6 3" vector-effect="non-scaling-stroke"/>` : ''}
      <path d="M0 ${y(budget)}H400" stroke="var(--warn)" stroke-width="2" stroke-dasharray="2 4" vector-effect="non-scaling-stroke"/>
    </svg>
    <div class="tv-work-axis"><span>0 km</span><span>${km(length/2)} km</span><span>${km(length)} km</span></div>
    <div class="tv-work-key"><span>${label}</span>${long ? '<span class="tv-work-key-long">Conservador</span>' : ''}<span class="tv-work-key-budget">Objetivo</span>${last ? '<span class="tv-work-key-last">Última subida</span>' : ''}</div>
  </figure>`;
}

function budgetText({ budget, margin, slowProtection, long, finalCost, reserve, last, atFoot, plan }, config) {
  const exceeds = margin < -.001;
  const slowOver = long && long.total + slowProtection > budget + .001;
  return `<div class="tv-work-note${exceeds ? ' tv-work-warning' : ''}">
    <b>${positive(config.budget) ? 'Objetivo' : 'Objetivo automático'} · ${kj(budget)}</b>
    <p>${exceeds ? 'Faltan ' + kj(-margin) + ' para cubrir el ' + plan + ' y su reserva.' : margin > .001 ? 'Quedan ' + kj(margin) + ' de margen en el ' + plan + '.' : 'El ' + plan + ' encaja sin margen adicional.'}
    ${long ? (slowOver ? 'El conservador supera el objetivo en ' + kj(long.total + slowProtection - budget) + '.' : 'El conservador también encaja.') : ''}</p>
    ${last ? `<b>Última subida · km ${km(last.start)}–${km(last.end)}</b>
      <p>Coste previsto de ${kj(finalCost)}. ${atFoot >= 0 ? 'Al pie quedan ' + kj(atFoot) + ' del objetivo.' : 'El objetivo se supera antes del pie.'}
      ${positive(config.reserve) ? 'Reserva elegida de ' + kj(reserve) + '. ' + (reserve < finalCost ? 'Se mantiene el coste completo de la subida.' : 'El exceso se aparta como margen.') : 'La reserva automática cubre la subida.'}</p>`
       : positive(config.reserve) ? '<p>Sin subida final detectada, la reserva queda sin aplicar.</p>' : ''}
  </div>`;
}

function variants(study, total) {
  const { curve, best, faster, saving, margin } = study;
  const row = (alt,label) => {
    if (!alt) return '';
    const delta = { ms:alt.total - total, kj:alt.curve.total - curve.total };
    if (Math.abs(delta.ms) < 500 && Math.abs(delta.kj) < .5) return '';
    const over = delta.kj - margin;
    return `<div class="tv-work-case">
      <span><b>${label}</b><small>${alt.pFlat} W en llano · ${alt.pClimb} W en subida</small></span>
      <span><b>${duration(alt.total)} · ${kj(alt.curve.total)}</b><small>${cost(delta)}</small></span>
      <span>${over > .001 ? 'Faltan ' + kj(over) : 'Dentro del objetivo'}</span>
    </div>`;
  };
  const rows = row(saving,'Menos potencia') + row(faster,'Más potencia');
  if (!rows) return '<p>Sin tramos ajustables con los límites de este perfil.</p>';
  return `<details class="tv-work-fold">
    <summary><b>Comparar ritmos</b><small class="planner-note">Hasta un 5 % de variación</small><span>Detalles</span></summary>
    <p>Variación de hasta un 5 % en llano y subida. Se mantiene el ritmo de las bajadas, los senderos identificados y el tramo desde el último puerto. El aumento se limita al FTP.</p>
    ${rows}
    ${best ? `<p><b>Mayor ahorro de tiempo por kJ · ${interval(best)}</b><br>
      Con más potencia en ese sector se ganan ${duration(-best.faster.ms)} por ${kj(best.faster.kj)} extra.
      ${best.faster.kj > margin + .001 ? 'Supera el margen disponible.' : 'Cabe en el objetivo.'}</p>` : ''}
    <p>Estimación con el modelo de la ruta y las mismas paradas. Los cambios se comparan con el ${study.plan}, que se conserva.</p>
  </details>`;
}

function breakdown({sectors, peak}) {
  const change = (delta, text) => delta && (Math.abs(delta.ms) >= 500 || Math.abs(delta.kj) >= .5) ? `<p>${text} · ${cost(delta)}</p>` : '';
  return `<details class="tv-work-fold">
    <summary><b>Trabajo por sectores (${sectors.length})</b><small class="planner-note">Máximo de ${number(peak.perKm)} kJ/km</small><span>Detalles</span></summary>
    <p>Abre cada tramo para ver su coste y el efecto de variar la potencia.</p>
    ${sectors.map(s => `<details class="tv-work-sector">
      <summary><span>${s.climb ? 'Subida ' + s.climb + ' · ' : ''}${interval(s)}<small>${number(s.perKm)} kJ/km</small></span>
        <span>${kj(s.kj)}<small>${duration(s.ms)}</small></span>
        <span aria-hidden="true" class="tv-work-bar"><i style="width:${places(100 * s.perKm / (peak.perKm || 1))}%"></i></span>
      </summary>
      <div><p>Acumulado de ${kj(s.accumulated)} al terminar el tramo.${s.slow != null ? ' Con el ritmo conservador este sector cuesta ' + kj(s.slow) + '.' : ''}</p>
        ${s.protected ? '<p>Ritmo protegido hasta meta.</p>' : change(s.saving,'Menos potencia') + change(s.faster,'Más potencia') || '<p>Se mantiene el ritmo del plan.</p>'}
      </div>
    </details>`).join('')}
  </details>`;
}

// Cada recálculo de ritmo genera otra línea de tiempos. Reutilizar la simulación
// al cambiar solo el objetivo de kJ o volver a desplegar la misma pantalla.
const cache = new WeakMap();
export function workPlanHtml(input = {}) {
  const { points, tl, slow, config = {}, open = false, controls = '' } = input;
  const panel = (title, note, body) => `<details class="tv-work planner-detail" data-sec="work-plan" ${open ? 'open' : ''}>
    <summary><b>${title}</b><small class="planner-note">${note}</small><span>Detalles</span></summary>
    ${controls}
    ${body}
  </details>`;
  if (!points?.length || !tl) return '';
  let study = cache.get(tl);
  if (!study || study.points !== points || study.slow !== slow || study.climbs !== input.climbs || study.engine !== input.engine) {
    const data = analyse(input);
    if (!data) return panel('Trabajo sin estimar', 'Faltan datos de potencia', '<p>Se necesita la potencia por tramo para calcular los kJ.</p>');
    study = { ...data, points, slow, climbs:input.climbs, engine:input.engine };
    cache.set(tl, study);
  }
  const view = withBudget(study, config);
  const { curve, long, peak, margin } = view;
  const note = !positive(config.budget) ? number(curve.total * 1000 / points.at(-1).d) + ' kJ/km de media'
    : margin < -.001 ? 'Faltan ' + kj(-margin)
    : margin > .001 ? kj(margin) + ' de margen' : 'Sin margen adicional';
  return panel('<span class="num">' + number(Math.round(curve.total)) + ' kJ</span> previstos', note, `
    <p><b>Estrategia por trabajo</b> · ${number(curve.total * 1000 / points.at(-1).d)} kJ/km</p>
    <div class="tv-work-stats">
      <div>${view.label}<strong>${kj(curve.total)}</strong>${duration(tl.total)}</div>
      ${long ? `<div>Conservador<strong>${kj(long.total)}</strong>${duration(slow.total)}</div>` : ''}
    </div>
    ${workChart(view, points)}
    ${curve.total ? `<p><b>Mayor concentración · ${interval(peak)}</b><br>${number(peak.perKm)} kJ/km · ${number(100 * peak.kj / curve.total)} % del trabajo total.</p>` : ''}
    ${budgetText(view, config)}
    ${variants(view,tl.total)}
    ${breakdown(view)}
    <details class="tv-work-fold">
      <summary><b>¿Cómo se calculan los kJ?</b><small class="planner-note">Potencia × tiempo por tramo</small><span>Detalles</span></summary>
      <p>Planner estima el trabajo al pedalear a partir de la potencia y el tiempo de cada tramo. Tiene en cuenta el ritmo, el perfil, el firme y el viento disponible. Un minuto a 300 W suma 18 kJ.</p>
      <p>El Garmin usa el potenciómetro. Las paradas y las bajadas a 0 W no suman kJ, aunque el pulso siga alto. Si se pierde la señal, el trabajo se muestra como parcial.</p>
    </details>`);
}
