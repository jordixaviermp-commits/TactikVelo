// Geometría local para «En ruta». Distancias en metros, tiempos en ms y rumbos
// en grados desde el norte. La geometría no conoce los cruces ni los caminos.
import { bearing, haversine, pointAt } from './lib/track.js';

const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const rumbo = (a, b) => bearing(a.lat, a.lon, b.lat, b.lon);

/** Rumbo del trazado, suavizado a ambos lados para que el mapa no tiemble. */
export function courseAt(points, d) {
  if (!points || points.length < 2 || !Number.isFinite(d)) return 0;
  const total = points.at(-1).d;
  d = clamp(d, 0, total);
  const a = pointAt(points, Math.max(0, d - 12));
  const b = pointAt(points, Math.min(total, d + 12));
  // En una vuelta de 180° las dos muestras pueden coincidir.
  return haversine(a.lat, a.lon, b.lat, b.lon) < 1 ? rumbo(pointAt(points, d), b) : rumbo(a, b);
}

/**
 * Cambios de dirección destacados del GPX, nunca instrucciones de giro.
 * Medir el rumbo en ventanas de 30 m evita depender del muestreo del archivo.
 * Dentro de una curva encadenada se conserva el cambio más pronunciado.
 */
export function routeTurns(points) {
  const turns = [];
  if (!points || points.length < 3) return turns;
  const total = points.at(-1).d;
  for (let i = 1; i < points.length - 1; i++) {
    const p = points[i], d = p.d;
    if (d < 15 || total - d < 15) continue;
    const a = pointAt(points, Math.max(0, d - 30));
    const b = pointAt(points, Math.min(total, d + 30));
    if (haversine(a.lat, a.lon, p.lat, p.lon) < 12 ||
        haversine(p.lat, p.lon, b.lat, b.lon) < 12) continue;
    const delta = (rumbo(p, b) - rumbo(a, p) + 540) % 360 - 180;
    const angle = Math.round(Math.abs(delta));
    // En una inversión exacta no se puede deducir por qué lado pasar.
    if (angle < 50 || angle > 175) continue;
    const item = { d, side: delta > 0 ? 'right' : 'left', angle };
    const last = turns.at(-1);
    if (!last || d - last.d >= 55) turns.push(item);
    else if (angle > last.angle) turns[turns.length - 1] = item;
  }
  return turns;
}

/** Primera curva que aún no se ha pasado, en los próximos 300 m. */
export function turnAt(turns, d) {
  if (!Number.isFinite(d)) return null;
  const item = turns?.find(t => t.d >= d);
  return item && item.d - d <= 300 ? item : null;
}

/** El mapa abre campo a velocidad alta y se acerca antes de una curva. */
export function zoomFor(speedMps, turnDistanceM) {
  const speed = Number.isFinite(speedMps) && speedMps >= 0 ? speedMps : 5;
  if (Number.isFinite(turnDistanceM) && turnDistanceM >= 0) {
    if (turnDistanceM <= 45) return 18;
    if (turnDistanceM <= Math.max(120, speed * 12)) return 17;
  }
  return speed >= 16 ? 14 : speed >= 10 ? 15 : speed >= 4 ? 16 : 17;
}

/**
 * Proyección ortogonal en cada segmento, no solo en los vértices del GPX.
 * En una ruta que se cruza, ni la hora ni el orden de los puntos bastan
 * para elegir entre dos pasadas. Se usa el último km GPS fiable o, al
 * reanudar, el km indicado por el usuario. En caso de duda se congela el
 * avance. No actualizar avisos ni prevD si outside o ambiguous son true.
 */
export function matchFix(points, coords, { prevD, dtMs, hintD, maxOff } = {}) {
  const lat = coords?.latitude ?? coords?.lat, lon = coords?.longitude ?? coords?.lon;
  if (!points || points.length < 2 || !Number.isFinite(lat) || Math.abs(lat) > 90 ||
      !Number.isFinite(lon) || Math.abs(lon) > 180) return null;
  const havePrev = Number.isFinite(prevD);
  const reference = havePrev ? prevD : hintD;
  const accuracy = Number.isFinite(coords.accuracy) ? Math.max(0, coords.accuracy) : 10;
  const limit = Number.isFinite(maxOff) ? maxOff : clamp(accuracy * 1.5, 45, 80);
  const tolerance = clamp(accuracy, 8, 22);
  const sy = 111195, sx = sy * Math.cos(lat * Math.PI / 180);
  const candidates = [];
  let nearest = Infinity, nearestD = null;
  for (let i = 1; i < points.length; i++) {
    const a = points[i-1], b = points[i];
    const x = (a.lon - lon) * sx, y = (a.lat - lat) * sy;
    const dx = (b.lon - a.lon) * sx, dy = (b.lat - a.lat) * sy;
    const len2 = dx*dx + dy*dy;
    if (!(len2 > 0 && b.d > a.d)) continue;
    const t = clamp(-(x*dx + y*dy) / len2, 0, 1);
    const off = Math.sqrt((x + t*dx)**2 + (y + t*dy)**2);
    if (!Number.isFinite(off) || off > nearest + tolerance) continue;
    if (off < nearest) { nearest = off; nearestD = a.d + t*(b.d - a.d); }
    if (off <= limit) candidates.push({ d: a.d + t*(b.d - a.d), off, course: Math.atan2(dx,dy)*180/Math.PI });
  }
  if (!Number.isFinite(nearest)) return null;
  if (nearest > limit) return { d: havePrev ? prevD : null, off: nearest, nearestD, outside: true, ambiguous: false };

  // Agrupar segmentos contiguos para que una pista muy muestreada no
  // desplace la proyección hacia el extremo de la banda de precisión.
  const heading = Number.isFinite(coords.heading) && coords.speed >= 1.5 ? coords.heading : null;
  const difference = (a,b) => Math.abs((a-b+540)%360-180);
  const gap = p => Math.abs(p.d - reference);
  const passes = [];
  for (const p of candidates) {
    if (p.off > nearest + tolerance) continue;
    const last = passes.at(-1);
    if (!last || p.d - last.d > 65) passes.push(p);
    else if (Math.abs(p.off - last.off) < 0.1 && Math.abs(p.d - last.d) > 1) {
      // Muy cerca del extremo de una ida y vuelta ambas pasadas se solapan.
      if (heading !== null ? difference(p.course,heading) < difference(last.course,heading)
          : Number.isFinite(reference) && gap(p) <= gap(last) + 0.1) passes[passes.length - 1] = p;
    } else if (p.off < last.off) passes[passes.length - 1] = p;
  }
  let ambiguous = false;
  const elapsed = Number.isFinite(dtMs) ? Math.max(0, dtMs) / 1000 : 0;
  if (passes.length > 1) {
    if (!Number.isFinite(reference)) ambiguous = true;
    else {
      passes.sort((a,b) => gap(a) - gap(b));
      // Dos ramas a igual distancia del km conocido no son distinguibles.
      ambiguous = gap(passes[1]) - gap(passes[0]) <= 2 * tolerance;
      // Tras una pausa larga pueden ser posibles las dos pasadas.
      if (havePrev && elapsed > 30 && passes.slice(0, 2).every(p =>
        p.d >= prevD - 60 && p.d <= prevD + elapsed * 25 + 60)) ambiguous = true;
    }
  }
  let best = passes[0];
  if (ambiguous && heading !== null) {
    // Solo se desempata en movimiento y con una única dirección compatible.
    const aligned = passes.filter(p => difference(p.course,heading) < 65);
    if (aligned.length === 1 && difference(aligned[0].course,heading) < 35) {
      best = aligned[0];
      ambiguous = false;
    }
  } else if (ambiguous && havePrev && elapsed < 30 && passes.length === 2) {
    const [a,b] = passes;
    // Si acabamos de pasar por el extremo común, continuar por el ramal
    // de regreso en vez de volver a descontar los kilómetros de la ida.
    if (Math.max(gap(a),gap(b)) < 120 && Math.abs(gap(a)-gap(b)) < 1 &&
        difference(a.course,b.course) > 155) {
      best = a.d > b.d ? a : b;
      ambiguous = false;
    }
  }
  // Una fijación aislada en otro tramo de la ruta no debe tachar
  // kilómetros de la chuleta. Tras una pausa la ventana crece con el tiempo.
  if (havePrev && Math.abs(best.d - prevD) > Math.max(650, elapsed * 30 + 80)) ambiguous = true;
  return { d: ambiguous ? (havePrev ? prevD : null) : best.d,
    off: best.off, outside: false, ambiguous };
}
