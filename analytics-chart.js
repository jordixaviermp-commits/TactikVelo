// Gráfico del informe. Las distancias son metros y los tiempos, milisegundos.
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const finite = Number.isFinite;
const valid = q => q && !q.gap && finite(q.d) && finite(q.total) && finite(q.moving);
const navy = '#0b111e', muted = '#4b5870', blue = '#1262b5';
const num = n => Number(n.toFixed(2));
const decimal = (n, places) => String(+n.toFixed(places)).replace('.', ',');

// Último registro de una posición repetida (por ejemplo, al salir de una parada).
function atOrBefore(rows, d, field) {
  let lo = 0, hi = rows.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (rows[mid][field] <= d) lo = mid + 1;
    else hi = mid;
  }
  return lo - 1;
}

/** No extrapolar un extremo perdido ni interpolar a través de una discontinuidad. */
export function readPoint(report, position) {
  const { graph: rows, ranges } = report;
  if (!finite(position) || !rows?.length) return null;
  let i = atOrBefore(rows, position, 'd');
  // Un hueco temporal puede empezar y terminar en el mismo kilómetro.
  while (i >= 0 && rows[i].d === position && !valid(rows[i])) i--;
  const a = rows[i];
  if (!valid(a)) return null;
  const b = position === a.d ? a : rows[i + 1];
  if (!valid(b) || b.d < position) return null;
  if (ranges) {
    const r = ranges[atOrBefore(ranges, position, 'a')];
    if (!r || a.d < r.a || b.d > r.b) return null;
  }
  const f = b === a ? 0 : (position - a.d) / (b.d - a.d);
  const mix = key => finite(a[key]) && finite(b[key]) ? a[key] + f * (b[key] - a[key]) : undefined;
  return { d: position, total: mix('total'), moving: mix('moving'), plan: mix('plan'), real: mix('real') };
}

function signedTime(ms) {
  const s = Math.round(ms / 1000), t = Math.abs(s), m = Math.floor(t / 60) % 60;
  const pad = n => String(n).padStart(2, '0');
  return (s < 0 ? '−' : s > 0 ? '+' : '') +
    (t >= 3600 ? Math.floor(t / 3600) + ':' + pad(m) : m) + ':' + pad(t % 60);
}

function timeAxis(graph, height) {
  let low = 0, high = 0;
  for (const q of graph) if (valid(q)) {
    low = Math.min(low, q.moving, q.total);
    high = Math.max(high, q.moving, q.total);
  }
  if (low === high) { low = -1000; high = 1000; }
  const maxSteps = clamp(Math.floor(height / 32), 3, 5);
  const units = [1, 2, 5, 10, 15, 20, 30, 60, 120, 180, 300, 600, 900, 1200, 1800, 3600, 7200, 10800, 21600, 43200, 86400, 172800, 345600];
  const seconds = units.find(n => Math.ceil(high / (n * 1000)) - Math.floor(low / (n * 1000)) <= maxSteps)
    || Math.ceil((high - low) / (maxSteps * 3600000)) * 3600;
  const step = seconds * 1000;
  const ticks = [];
  for (let i = Math.floor(low / step); i <= Math.ceil(high / step); i++) {
    const v = i * seconds;
    const value = seconds >= 3600 ? Math.abs(v / 3600) + ' h' : seconds >= 60 ? Math.abs(v / 60) + '′' : Math.abs(v) + '″';
    ticks.push({ ms: i * step, text: v ? (v > 0 ? '+' : '−') + value : '0' });
  }
  return { low: ticks[0].ms, high: ticks.at(-1).ms, ticks };
}

// Retener los extremos en cada columna para que no desaparezcan cimas breves.
function altitudeProfile(points, x) {
  let lo = Infinity, hi = -Infinity, column = -1, min = 0, max = 0;
  const samples = [];
  const flush = () => {
    if (column < 0) return;
    samples.push(points[Math.min(min, max)]);
    if (min !== max) samples.push(points[Math.max(min, max)]);
  };
  for (let i = 0; i < points.length; i++) {
    const { d, es } = points[i];
    if (!finite(es)) return null;
    lo = Math.min(lo, es);
    hi = Math.max(hi, es);
    const pixel = Math.floor(x(d));
    if (pixel !== column) {
      flush();
      column = pixel;
      min = max = i;
    } else {
      if (es < points[min].es) min = i;
      if (es > points[max].es) max = i;
    }
  }
  flush();
  if (samples.at(-1) !== points.at(-1)) samples.push(points.at(-1));
  return { lo, hi, samples };
}

function line(x1, y1, x2, y2, stroke, width = 1, dash = '') {
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}" stroke-width="${width}" stroke-dasharray="${dash}"/>`;
}
function label(x, y, text, anchor = 'start', color = muted, size = 11, weight = 500) {
  return `<text x="${x}" y="${y}" text-anchor="${anchor}" style="font:${weight} ${size}px var(--mono, monospace);fill:${color}">${text}</text>`;
}
function circle(x, y, r, color, stroke, width) {
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}" stroke="${stroke}" stroke-width="${width}"/>`;
}

function makePlot(plan, report, width, height) {
  const mobile = width < 500, fs = mobile ? 10 : 11;
  const points = plan.points, distance = points.at(-1).d, graph = report.graph;
  const bottom = height - 23, top = 14;
  const axis = timeAxis(graph, height - 110);
  const left = Math.max(mobile ? 38 : 45, 9 + Math.max(...axis.ticks.map(t => t.text.length)) * 7);
  const right = width - 15, span = right - left;
  const x = d => num(left + span * d / distance);
  const profile = altitudeProfile(points, x);
  const floor = bottom - (profile ? clamp(Math.round(height * .28), 64, 92) : 26);
  const y = ms => num(top + (axis.high - ms) * (floor - top) / (axis.high - axis.low));
  const yh = es => profile.hi === profile.lo ? bottom - 12 :
    num(bottom - 2 - (es - profile.lo) / (profile.hi - profile.lo) * (bottom - floor - 25));
  const zero = y(0);
  let html = '';

  // Escala horizontal independiente del número de muestras almacenadas.
  const unit = distance < 1000 ? 1 : 1000;
  const total = distance / unit;
  const ideal = total / Math.max(2, Math.floor(span / 68));
  const mag = 10 ** Math.floor(Math.log10(ideal));
  const step = [1, 2, 2.5, 5, 10].find(v => v * mag >= ideal) * mag;
  const endLabel = decimal(total, unit === 1 ? 0 : total < 10 ? 2 : 1) + (unit === 1 ? ' m' : ' km');
  const endWidth = endLabel.length * fs * .65;
  for (let i = 0; i * step < total; i++) {
    const px = x(i * step * unit);
    if (i && right - px < endWidth + 18) break;
    html += line(px, top, px, bottom, '#dce4ec', 1, '3 4') +
      label(px, bottom + 17, decimal(i * step, 3), 'middle', muted, fs);
  }
  html += label(right + 6, bottom + 17, endLabel, 'end', muted, fs);
  for (const tick of axis.ticks) {
    const py = y(tick.ms);
    if (tick.ms) html += line(left, py, right, py, '#d6dfe9', 1, '4 4');
    html += label(left - 7, py + 4, tick.text, 'end', muted, fs);
  }

  if (profile) {
    const path = profile.samples.map((p, i) => (i ? 'L' : 'M') + x(p.d) + ' ' + yh(p.es)).join('');
    html += label(left, floor + 16, 'ALTITUD DEL PLAN · M', 'start', muted, 10, 650) +
      label(left - 6, yh(profile.lo) + 3, Math.round(profile.lo), 'end', muted, fs);
    if (Math.round(profile.hi) !== Math.round(profile.lo)) {
      html += label(left - 6, yh(profile.hi) + 3, Math.round(profile.hi), 'end', muted, fs);
    }
    html += `<path d="${path}L${right} ${bottom}H${left}Z" fill="#dbe4ed"/>
      <path d="${path}" fill="none" stroke="#718297" stroke-width="1.45"/>`;
  } else {
    html += label(left, bottom - 4, 'Sin altitud en el plan', 'start', muted, fs);
  }

  let area = '', totalPath = '', movingPath = '', first = null, last = null, isolated = '';
  function finish() {
    if (!first) return;
    area += 'L' + x(last.d) + ' ' + zero + 'Z';
    if (last === first) isolated += circle(x(first.d), y(first.total), 2.3, navy, 'white', 1);
    first = last = null;
  }
  let rangeIndex = 0;
  for (const q of graph) {
    if (!valid(q)) { finish(); continue; }
    if (report.ranges) {
      while (report.ranges[rangeIndex] && report.ranges[rangeIndex].b < q.d) {
        rangeIndex++;
        finish();
      }
      if (!report.ranges[rangeIndex] || q.d < report.ranges[rangeIndex].a) continue;
    }
    const px = x(q.d), py = y(q.total);
    if (!first) area += 'M' + px + ' ' + zero;
    area += 'L' + px + ' ' + py;
    totalPath += (first ? 'L' : 'M') + px + ' ' + py;
    movingPath += (first ? 'L' : 'M') + px + ' ' + y(q.moving);
    first ??= q;
    last = q;
  }
  finish();
  html += `<path d="${area}" fill="#e1eaf4" fill-opacity=".85"/><g data-chart-selection></g>` +
    line(left, zero, right, zero, '#8695ab', 1.3) +
    `<path d="${totalPath}" fill="none" stroke="${navy}" stroke-width="${mobile ? 2.5 : 2.9}" stroke-linejoin="round"/>
    <path data-chart-moving d="${movingPath}" fill="none" stroke="${blue}" stroke-width="2" stroke-dasharray="5 4"/>` + isolated;
  const markers = [];
  for (const stop of report.stopRows || []) {
    if (!(stop.actual > 0) || stop.covered === false) continue;
    const q = readPoint(report, stop.d);
    if (!q) continue;
    const px = x(q.d), py = y(q.total);
    markers.push({ d: q.d, px, py });
    html += line(px, py, px, zero, '#ab6d0f', 1, '2 4') + circle(px, py, 4.3, '#ffb129', navy, 1.4);
  }
  html += '<g data-chart-cursor></g>';
  return { html, markers, left, right, top, bottom, floor, x, y, yh, profile, distance, mobile };
}

export function mountRideChart(container, { plan, report, onSelect, position, selected }) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('tabindex', '0');
  svg.setAttribute('role', 'slider');
  svg.setAttribute('aria-label', 'Posición en el recorrido y desfase acumulado');
  svg.setAttribute('aria-valuemin', '0');
  svg.setAttribute('aria-valuemax', String(plan.points.at(-1).d));
  svg.style.cssText = 'display:block;width:100%;height:100%;cursor:crosshair;touch-action:pan-y;user-select:none';
  container.replaceChildren(svg);
  let plot, highlight, cursor, motion, showMoving = true, destroyed = false;

  function update(d, range = null) {
    position = d;
    selected = range;
    if (!plot || destroyed) return;
    const { left, right, top, bottom, floor, x, y, yh, distance, profile, mobile } = plot;
    d = clamp(finite(d) ? d : 0, 0, distance);
    const px = x(d), q = readPoint(report, d);
    const value = q ? signedTime(q.total) : 'Sin datos';
    svg.setAttribute('aria-valuenow', String(d));
    svg.setAttribute('aria-valuetext', decimal(d / 1000, 2) + ' km, ' + (q ? 'desfase acumulado ' : '') + value);
    let band = '';
    if (finite(range?.start) && finite(range?.end) && range.end > range.start) {
      const a = x(clamp(range.start, 0, distance)), b = x(clamp(range.end, 0, distance));
      band = `<rect x="${a}" width="${b - a}" y="${top - 4}" height="${bottom - top + 4}" fill="#d2ff00" opacity=".34"/>` +
        line(a, top - 4, a, bottom, navy, 1, '3 3') + line(b, top - 4, b, bottom, navy, 1, '3 3');
    }
    highlight.innerHTML = band;
    const py = q ? y(q.total) : top + 38;
    let overlay = line(px, top - 3, px, bottom, navy, 1.3, '4 3');
    if (q) overlay += circle(px, py, 5.2, '#d2ff00', navy, 2.2);
    if (profile) {
      const i = atOrBefore(plan.points, d, 'd'), a = plan.points[i], b = plan.points[i + 1];
      if (a) {
        const es = b ? a.es + (b.es - a.es) * (d - a.d) / (b.d - a.d) : a.es;
        overlay += circle(px, yh(es), 4, navy, 'white', 1);
      }
    }
    const size = mobile ? 12 : 13, w = Math.max(62, value.length * size * .63 + 13), h = mobile ? 21 : 24;
    const tx = clamp(px - w / 2, left, right - w + 6), ty = py > h + 13 ? py - h - 10 : Math.min(py + 11, floor - h);
    cursor.innerHTML = overlay +
      `<rect x="${tx}" y="${ty}" width="${w}" height="${h}" rx="2" fill="${navy}"/>` +
      label(tx + w / 2, ty + h / 2 + 4, value, 'middle', 'white', size, 700);
  }

  function setMoving(visible) {
    showMoving = !!visible;
    if (motion) motion.style.display = showMoving ? '' : 'none';
  }

  function render() {
    const width = svg.clientWidth, height = svg.clientHeight;
    if (!width || !height || destroyed) return;
    plot = makePlot(plan, report, width, height);
    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    svg.innerHTML = plot.html;
    highlight = svg.querySelector('[data-chart-selection]');
    cursor = svg.querySelector('[data-chart-cursor]');
    motion = svg.querySelector('[data-chart-moving]');
    setMoving(showMoving);
    update(position, selected);
  }

  function scrub(event) {
    if (!plot) return;
    const rect = svg.getBoundingClientRect();
    const px = (event.clientX - rect.left) * svg.clientWidth / rect.width;
    const py = (event.clientY - rect.top) * svg.clientHeight / rect.height;
    const stop = plot.markers.find(m => Math.hypot(m.px - px, m.py - py) <= 9);
    const ratio = clamp((px - plot.left) / (plot.right - plot.left), 0, 1);
    onSelect(stop?.d ?? ratio * plot.distance);
  }

  svg.onpointerdown = event => {
    if (!event.isPrimary || event.button !== 0) return;
    svg.setPointerCapture(event.pointerId);
    scrub(event);
  };
  svg.onpointermove = event => {
    if (svg.hasPointerCapture(event.pointerId)) scrub(event);
  };
  svg.onkeydown = event => {
    if (!plot) return;
    const step = plot.distance < 5000 ? 10 : 100;
    const target = {
      ArrowLeft: position - step, ArrowDown: position - step, ArrowRight: position + step, ArrowUp: position + step,
      Home: 0, End: plot.distance, PageUp: position + step * 10, PageDown: position - step * 10
    }[event.key];
    if (!finite(target)) return;
    event.preventDefault();
    onSelect(clamp(target, 0, plot.distance));
  };
  render();
  const observer = new ResizeObserver(render);
  observer.observe(container);
  return {
    update, setMoving,
    destroy() {
      destroyed = true;
      observer.disconnect();
      svg.onpointerdown = svg.onpointermove = svg.onkeydown = null;
      svg.remove();
    }
  };
}
