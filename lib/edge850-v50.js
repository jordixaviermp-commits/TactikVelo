// Simulador de Race Display con página completa y esquema del mapa.
// Misma cuadrícula, glifos y algoritmos de carrera. El reloj lo aporta el reproductor.
import { decodeRacePlan, raceReference } from '../race-plan.js';
import { decodeDisplay, encodeTerrainDisplay } from '../display-studio.js';
import { workAt } from '../work-plan.js';
import { nextFuelAlert } from '../work-fuel.js';
import { gradeAt } from './track.js';
import { createCourseMap } from './mtb-map.js';
import { fontData } from './edge850-fonts.js';

const DEMO_PLAN = 'TV1C0JAG012KW00000000000005G015O004L0006X02S000EL0003B040G00HZ00060058W00N60007806BS00UE01O2X08PW012C000620A14017C0007O0B9K01FO0003X0D4801KY000600DW001O0000001O7';
const DEMO_DISPLAY = 'TD31O700D1247EKNB79GOSHA59EMWZNE87D01E0F02GWD04H4F06BSD06BSR06BSD09KGF0AQ4R0CQCB0A00000000015O001802S00055040G0055058W007306BS00BB08PW00BB0A1400D40B9K00IM0DW000IMC0302S006BS0B9KH16';
// Comparación web opcional. Se conservan el TV1, los giros y el relieve del
// ejemplo del Garmin. Las tomas pasan por el mismo TD2 que emite Planner.
function portionDemo(plan) {
  const source = new DisplaySettings();
  if (!source.load(DEMO_DISPLAY, plan)) throw Error('Demostración inválida.');
  const portions = [
    {d:1500, kind:'gel', grams:30}, {d:5200, kind:'solid', grams:40},
    {d:11300, kind:'drink', grams:20}, {d:14600, kind:'gel', grams:50}
  ];
  const cues = [...portions.map(({d}) => ({type:'F', d})),
    {type:'Q', d:2800}, {type:'W', d:8200}, {type:'Q', d:13000}];
  const terrain = {gain:source.ascent.at(-1), summits:source.summits,
    samples:source.knots.map((d,i)=>({d, gain:source.ascent[i]}))};
  return encodeTerrainDisplay(plan, {fields:source.fields}, source.profile, cues,
    terrain, null, [], [{type:'R', d:8200}], portions);
}
const format = (n, fmt) => fmt.endsWith('d') ? String(Math.trunc(n)).padStart(fmt === '%02d' ? 2 : 1, '0') : n.toFixed(fmt === '%.1f' ? 1 : 0);

function bitmap(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

// Las máscaras de letras y números son las exportadas por el campo, no texto HTML.
let fontCache;

async function readFonts() {
  const fonts = {};
  await Promise.all(Object.entries(fontData).map(async ([name, data]) => {
    const image = new Image();
    image.src = data.png;
    await image.decode();
    const mask = bitmap(image.width + (name === 'Labels' ? 11 : 0), image.height);
    const ctx = mask.getContext('2d');
    ctx.drawImage(image, 0, 0);
    const pixels = ctx.getImageData(0, 0, mask.width, mask.height);
    for (let i = 0; i < pixels.data.length; i += 4) {
      pixels.data[i + 3] = pixels.data[i];
      pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = 255;
    }
    ctx.putImageData(pixels, 0, 0);
    const chars = new Map();
    for (const line of data.meta.split(/\r?\n/)) {
      if (!line.startsWith('char ')) continue;
      const glyph = Object.fromEntries([...line.matchAll(/([a-zA-Z]+)=(-?\d+)/g)].map(m => [m[1], Number(m[2])]));
      chars.set(String.fromCodePoint(glyph.id), glyph);
    }
    // Labels del Edge carece de la g minúscula. Añadir a la máscara los
    // cinco trazos que usa el dispositivo para mostrar gramos de hidratos.
    if (name === 'Labels' && !chars.has('g')) {
      const x = image.width, y = 10;
      ctx.fillStyle = '#fff';
      ctx.fillRect(x + 2, y - 4, 7, 3);
      ctx.fillRect(x, y - 3, 3, 9);
      ctx.fillRect(x + 1, y + 4, 7, 3);
      ctx.fillRect(x + 6, y - 4, 3, 14);
      ctx.fillRect(x, y + 9, 8, 2);
      chars.set('g', {x, y:0, width:11, height:22, xoffset:0, yoffset:0, xadvance:11});
    }
    fonts[name] = {
      mask,
      chars,
      colors: new Map()
    };
  }));
  return fonts;
}

function tinted(font, color) {
  if (!font.colors.has(color)) {
    const ink = bitmap(font.mask.width, font.mask.height);
    const ctx = ink.getContext('2d');
    ctx.drawImage(font.mask, 0, 0);
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, ink.width, ink.height);
    font.colors.set(color, ink);
  }
  return font.colors.get(color);
}

// La pantalla se dibuja a resolución nativa y solo se escala por CSS.

function drawingContext(canvas, fonts) {
  canvas.width = 420;
  canvas.height = 600;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const texts = [];
  function getTextWidthInPixels(text, id) {
    let w = 0;
    for (const c of text) w += fonts[id].chars.get(c)?.xadvance ?? 0;
    return w;
  }
  return {
    texts,
    getTextWidthInPixels,
    setColor(n) {
      ctx.fillStyle = ctx.strokeStyle = '#' + n.toString(16).padStart(6, '0');
    },
    setPenWidth(n) {
      ctx.lineWidth = n;
    },
    drawText(x, y, id, text, accessibleText = text) {
      const font = fonts[id],
        ink = tinted(font, ctx.fillStyle);
      x = Math.trunc(x) - Math.floor(getTextWidthInPixels(text, id) / 2);
      y = Math.trunc(y);
      for (const c of text) {
        const g = font.chars.get(c);
        if (!g) continue;
        ctx.drawImage(ink, g.x, g.y, g.width, g.height, x + g.xoffset, y + g.yoffset, g.width, g.height);
        x += g.xadvance;
      }
      if (id !== 'Marks') texts.push(accessibleText);
    },
    fillRectangle(x, y, w, h) {
      ctx.fillRect(Math.trunc(x), Math.trunc(y), Math.trunc(w), Math.trunc(h));
    },
    fillPolygon(points) {
      ctx.beginPath();
      for (const [x, y] of points) ctx.lineTo(Math.trunc(x), Math.trunc(y));
      ctx.closePath();
      ctx.fill();
    },
    drawLine(a, b, c, d) {
      const z = ctx.lineWidth % 2 === 1 ? 0.5 : 0;
      ctx.beginPath();
      ctx.moveTo(Math.trunc(a) + z, Math.trunc(b) + z);
      ctx.lineTo(Math.trunc(c) + z, Math.trunc(d) + z);
      ctx.stroke();
    },
    fillCircle(x, y, r) {
      ctx.beginPath();
      ctx.arc(Math.trunc(x) + 0.5, Math.trunc(y) + 0.5, Math.trunc(r) + 0.5, 0, 2 * Math.PI);
      ctx.fill();
    }
  };
}

// La bebida con hidratos es una toma del plan. Su icono coincide con el de
// hidratación pero no altera los avisos independientes de 1/4 o 1/2 bidón.
function describePortion({kind, grams}) {
  const [pin, name] = {
    gel:[15, 'GEL'], solid:[16, 'SOLIDO'], drink:[26, 'BEBIDA'],
    mixed:[18, 'MIX'], food:[19, 'COMIDA']
  }[kind];
  return {kind, pin, name, grams, label:grams == null ? name : name + ' ' + grams + ' g'};
}

// La ruta y el exportador usan el mismo decodificador. El antiguo formato
// de demostración TD3 separa bebida y recarga y no se exporta al dispositivo.
class DisplaySettings {
  view = null;
  mapFields = [0, 1, 2];
  fields = [0, 0];
  dark = true;
  splitWater = false;
  profile = [];
  cues = [];
  portions = [];
  stops = [];
  ascent = [];
  knots = [];
  summits = [];

  // En base 36, F=15 (comida), W=32 (agua), D=13 (bebida), R=27 (recarga).
  load(code, route) {
    if (!code.startsWith('TD3')) {
      const settings = decodeDisplay(code, route);
      this.work = settings.work;
      this.view = settings.view ?? null;
      this.mapFields = settings.mapFields ?? this.mapFields;
      this.fields = settings.fields;
      this.dark = settings.theme === 'dark';
      this.profile = settings.profile;
      this.portions = (settings.portions ?? []).map(describePortion);
      this.cues = settings.cues.filter(c => c.type !== 'F' || !this.work || this.work.mode === 'off')
        .map(({type, d}) => [({F:15,W:32,Q:26,H:17})[type], d]);
      // Solo para dibujar. El recordatorio W de una recarga sigue en cues.
      this.stops = (settings.stops ?? []).map(({type, d}) => [parseInt(type, 36), d]);
      if (settings.terrain) {
        this.ascent = settings.terrain.samples.map(p => p.gain);
        this.knots = settings.terrain.samples.map(p => p.d);
        this.summits = settings.terrain.summits;
      }
      return true;
    }
    const n = code.length;
    const td2 = code.startsWith('TD2');
    const td3 = code.startsWith('TD3');
    if (n < 13 || n > 837 || (!td2 && !td3 && !code.startsWith('TD1')) || code.slice(3,6) !== route.id) {
      return false;
    }
    const chars = Array.from(code, c => c.charCodeAt(0));
    if (chars.length != n) {
      return false;
    }
    let sum = 0;
    for (let i = 0; i < n; i++) {
      const c = chars[i];
      if (c >= 48 && c <= 57) {
        chars[i] = c - 48;
      } else if (c >= 65 && c <= 90) {
        chars[i] = c - 55;
      } else {
        return false;
      }
      if (i < n - 3) {
        sum = (sum * 31 + c) % 46656;
      }
    }
    if (this.value(chars, n - 3, 3) != sum || chars[6] > 8 || chars[7] > 8 || chars[6] !== 0 && chars[6] == chars[7] || chars[8] !== 13 && chars[8] !== 21 || chars[9] > 1) {
      return false;
    }
    let start = chars[9] === 1 ? 34 : 10;
    const end = n - 3;
    if (end < start) {
      return false;
    }
    const profileEnd = start;
    let band = [0, 1, 2];
    if (start < end && chars[start] === 22) {
      band = chars.slice(start + 1, start + 4);
      if (td3 || start + 4 > end || new Set(band).size !== 3 || band.some(id => id > 7)) return false;
      start += 4;
    }
    let cueEnd = start;
    while (cueEnd < end) {
      const tag = chars[cueEnd];
      if (td2 && tag === 10 || (td2 || td3) && tag === 11) {
        break;
      }
      cueEnd += 5;
    }
    if (cueEnd > end || (cueEnd - start) / 5 > 160 || td2 && cueEnd == end) {
      return false;
    }
    const asc = [];
    const positions = [];
    const tops = [];
    if (cueEnd < end) {
      const adaptive = chars[cueEnd] === 11;
      if (cueEnd + 3 > end) {
        return false;
      }
      const size = adaptive ? this.value(chars, cueEnd + 1, 2) : 24;
      let offset = cueEnd + (adaptive ? 3 : 1);
      const countAt = offset + size * (adaptive ? 8 : 4) + 1;
      if (size < 2 || size > 56 || countAt + 2 > end || chars[countAt - 1] !== 12) {
        return false;
      }
      let lastAscent = -1;
      let previous = -1;
      for (let j = 0; j < size; j++) {
        if (adaptive) {
          const point = this.value(chars, offset, 4);
          if (point <= previous || j === 0 && point !== 0 || j == size - 1 && point != route.distance) {
            return false;
          }
          positions.push(point);
          previous = point;
          offset += 4;
        }
        const meters = this.value(chars, offset, 4);
        if (meters < lastAscent || j === 0 && meters !== 0) {
          return false;
        }
        asc.push(meters);
        lastAscent = meters;
        offset += 4;
      }
      const count = this.value(chars, countAt, 2);
      if (count > 160 || countAt + 2 + count * 4 != end) {
        return false;
      }
      let lastTop = 0;
      for (let i = countAt + 2; i < end; i += 4) {
        const summit = this.value(chars, i, 4);
        if (summit <= lastTop || summit > route.distance) {
          return false;
        }
        tops.push(summit);
        lastTop = summit;
      }
    }
    const p = [];
    for (let j = 10; j < profileEnd; j++) {
      p.push(chars[j]);
    }
    const decoded = [];
    let last = -1;
    let lastF = -1;
    let lastW = -1;
    let lastD = -1;
    let lastR = -1;
    for (let k = start; k < cueEnd; k += 5) {
      const typ = chars[k];
      const d = this.value(chars, k + 1, 4);
      if (d < last || d >= route.distance) {
        return false;
      }
      if (typ === 15 && d != lastF) {
        lastF = d;
      } else if (!td3 && typ === 32 && d != lastW) {
        lastW = d;
      } else if (td3 && typ === 13 && d != lastD) {
        lastD = d;
      } else if (td3 && typ === 27 && d != lastR) {
        lastR = d;
      } else {
        return false;
      }
      decoded.push([typ, d]);
      last = d;
    }
    this.splitWater = td3;
    this.mapFields = band;
    this.fields = [chars[6], chars[7]];
    this.dark = chars[8] === 13;
    this.profile = p;
    this.cues = decoded;
    this.ascent = asc;
    this.knots = positions;
    this.summits = tops;
    return true;
  }
  ascentRemaining(d, distance) {
    const last = this.ascent.length - 1;
    if (last < 1 || distance <= 0) {
      return null;
    }
    if (d <= 0) {
      return this.ascent[last];
    }
    if (d >= distance) {
      return 0;
    }
    let index = 0;
    let fraction = 0.0;
    if (this.knots.length > 0) {
      while (index + 1 < last && this.knots[index + 1] <= d) {
        index++;
      }
      fraction = (d - this.knots[index]) / (this.knots[index + 1] - this.knots[index]);
    } else {
      const position = 23.0 * d / distance;
      index = Math.floor(position);
      if (index >= last) {
        return 0;
      }
      fraction = position - index;
    }
    const completed = this.ascent[index] + fraction * (this.ascent[index + 1] - this.ascent[index]);
    return Math.floor(this.ascent[last] - completed + 0.5);
  }
  climbsRemaining(d) {
    if (this.ascent.length < 2) {
      return null;
    }
    let count = 0;
    for (let i = 0; i < this.summits.length; i++) {
      if (this.summits[i] > d) {
        count++;
      }
    }
    return count;
  }
  value(chars, i, n) {
    let out = 0;
    for (let j = i; j < i + n; j++) {
      out = out * 36 + chars[j];
    }
    return out;
  }
  nextCue(typ, d) {
    for (let i = 0; i < this.cues.length; i++) {
      const c = this.cues[i];
      if (c[0] == typ && c[1] >= d) {
        return c[1];
      }
    }
    return null;
  }
  profileDrink(d, rows) {
    let j = 0, k = 0;
    for (const [type, at] of this.cues) {
      if (at < d || type === 15 || type === 27) continue;
      if (type === 32) {
        // W puede ser una fuente. No duplicar una parada ni dar por potable
        // el agua pendiente de confirmar o marcada como no disponible.
        while (j < this.stops.length && this.stops[j][1] < at) j++;
        if (j < this.stops.length && this.stops[j][1] === at) continue;
        while (k < rows.length && rows[k][0] < at) k++;
        if (k < rows.length && rows[k][0] === at && rows[k][2] > 0) continue;
      }
      return at;
    }
    return null;
  }
}

// TV1 comprime por error de tiempo. Dos laderas a igual velocidad pueden
// compartir una fila. Subdividir solo al cambiar de terreno, conservando
// el próximo control de TV1, las paradas y la hora prevista a cada metro.
function effortRows(rows, track, effort) {
  const hill = effort === 'attack';
  if (!hill && effort !== 'wind' && effort !== 'draft') return rows;
  const result = [];
  for (let i = 0; i < rows.length - 1; i++) {
    const [d, t, stop, w] = rows[i], [end, time] = rows[i + 1];
    const count = Math.ceil((end - d) / 100);
    let previous;
    for (let step = 0; step < count; step++) {
      const mid = d + (end - d) * (step + .5) / count;
      const slope = track?.hasEle ? gradeAt(track.points, mid) : 0;
      const active = hill ? slope >= .03 : Math.abs(slope) < .03;
      if (previous === active) continue;
      previous = active;
      const at = step ? t + stop + (time - t - stop) * step / count : t;
      const power = !active ? 1 : hill ? 1.28 : effort === 'wind' ? 1.20 : .68;
      const duration = !active ? 1 : hill ? .88 : effort === 'wind' ? 1.09 : 1;
      result.push([d + (end - d) * step / count, at, step ? 0 : stop, w, power, duration, end]);
    }
  }
  result.push(rows.at(-1));
  return result;
}

// Cada segundo virtual genera una muestra. Cambiar el ritmo afecta solo al
// tiempo en movimiento. Los descansos y la potencia cero se mantienen.
class RaceReplay {
  constructor(route, demo, scenario, speed, track, work, effort, watts) {
    this.mode = demo ? 2 : 1;
    this.scenario = Number(scenario);
    this.speed = speed;
    this.second = 0;
    this.segment = 0;
    this.curve = track?.work ?? work;
    this.effort = effort;
    this.fixedW = Math.max(0, Math.min(1000, Math.round(Number(watts) || 0)));
    this.fuel = work ? (work.count && work.mode !== 'off' ? work : null) :
      track?.strategy?.enabled && track.foodCount ? {...track.strategy, count:track.foodCount} : null;
    this.rows = effortRows(route.rows, track, effort);
    const factor = this.scenario === 1 ? .95 : this.scenario === 2 ? 1.05 : 1;
    let elapsed = 0;
    this.arrivals = this.rows.map(([, t], i) => {
      if (!i) return 0;
      const [, from, stop,,, scale = 1] = this.rows[i - 1];
      elapsed += stop + (t - from - stop) * factor * scale;
      return Math.round(elapsed);
    });
    this.duration = this.arrivals.at(-1);
    this.visibleCues = new Set();
  }
  watts(target, t) {
    if (target === 0) {
      return 0;
    }
    const nominal = target < 0 ? 180 : target;
    const wave = Math.floor(t / 15.0) % 5 - 2;
    const pct = 100 + wave * 2 + (this.scenario === 1 ? 6 : this.scenario === 2 ? -6 : 0);
    return Math.floor((nominal * pct + 50) / 100.0);
  }
  // La pendiente de la curva de trabajo da los vatios locales del plan.
  // Aplicar el esfuerzo y después integrar con los segundos simulados,
  // que pueden ser distintos de los previstos. Un hueco nunca aporta 0 W.
  sample(v, row) {
    const t = this.second, i = this.segment;
    if (this.effort === 'lost' || this.effort === 'gap' && t >= 300 && t < 360) return null;
    const from = this.arrivals[i] + row[2];
    if (t < from || this.effort === 'coast' || this.effort === 'descent' && t >= 900 && t < 1500) return 0;
    if (this.effort === 'fixed') return this.fixedW;
    if (!this.curve) return this.watts(row[3], t);
    const b = this.rows[i + 1], seconds = this.arrivals[i + 1] - from;
    const step = (b[0] - row[0]) / seconds;
    const d = row[0] + (t - from) * step;
    const plannedTime = b[1] - row[1] - row[2];
    const joules = 1000 * (workAt(this.curve, d + step) - workAt(this.curve, d));
    const pace = this.scenario === 1 ? 1.06 : this.scenario === 2 ? .94 : 1;
    const w = plannedTime > 0 ? joules * seconds / plannedTime * (row[4] ?? 1) * pace : 0;
    // Arrastrar fracciones de julio evita acumular sesgo en rutas largas.
    const power = Math.round(w + v.remainder);
    v.remainder += w - power;
    return power;
  }
  fuelAt(v, blocked) {
    const last = v.alerts.at(-1);
    return nextFuelAlert({config:this.fuel, count:this.fuel.count, elapsedSec:v.moving,
      kj:v.workJ / 1000, lastSec:last?.moving ?? 0, lastKj:last?.kj ?? 0,
      index:v.alerts.length, partial:v.intervalGap, blocked});
  }
  seek(v, target, stopOnAlert = false) {
    const route = v.plan;
    if (target < this.second) {
      this.segment = this.second = 0;
      this.lastEstimated = null;
      v.resetMeasures();
    }
    v.started = true;
    v.verified = true;
    v.hasClock = true;
    const rows = this.rows;
    const last = rows.length - 1;
    while (this.second < target) {
      while (this.segment < last && this.second >= this.arrivals[this.segment + 1]) {
        this.segment++;
      }
      const r = rows[this.segment];
      if (this.second >= this.arrivals[this.segment] + r[2]) v.moving++;
      const power = this.sample(v, r);
      this.second++;
      v.samplePower(power);
      if (this.fuel && v.alerts.length < this.fuel.count && this.second < this.duration) {
        const i = this.second >= this.arrivals[this.segment + 1] ? this.segment + 1 : this.segment;
        // El reloj y el potenciómetro siguen activos incluso sin rumbo GPS.
        const blocked = this.second < this.arrivals[i] + rows[i][2];
        const alert = this.fuelAt(v, blocked);
        if (alert.due) {
          v.alerts.push({second:this.second, moving:v.moving, kj:v.workJ / 1000, reason:alert.reason,
            d:this.distanceAt(rows, this.second)});
          v.intervalGap = false;
          if (stopOnAlert) break;
        }
      }
    }
    while (this.segment < last && this.second >= this.arrivals[this.segment + 1]) {
      this.segment++;
    }
    const a = rows[this.segment];
    const spent = this.second - this.arrivals[this.segment];
    const stop = spent < a[2];
    v.stopIndex = stop && !v.warning ? this.segment : -1;
    v.elapsed = this.second;
    v.progress = a[0];
    v.speedNow = 0.0;
    let planned = a[1];
    if (this.segment == last) {
      v.reference = [route.total, -1, route.distance];
    } else if (stop) {
      planned += spent;
      v.reference = [planned, -1, a[0]];
    } else {
      const b = rows[this.segment + 1];
      const length = this.arrivals[this.segment + 1] - this.arrivals[this.segment] - a[2];
      const fraction = length > 0 ? (spent - a[2]) / length : 0.0;
      v.progress = a[0] + (b[0] - a[0]) * fraction;
      v.speedNow = length > 0 ? (b[0] - a[0]) / length : 0.0;
      planned = a[1] + a[2] + (b[1] - a[1] - a[2]) * fraction;
      v.reference = [planned, a[3], a[6] ?? b[0]];
    }
    v.averageSpeed = this.second > 0 ? v.progress * 3.6 / this.second : 0.0;
    v.cadence = stop || this.segment == last || v.watts === 0 ? 0 : 82 + this.second % 11;
    v.heart = stop ? 110 : 135 + this.second % 19;
    // El odómetro virtual sigue el ritmo del escenario. Agotar la simulación
    // sin señal no confirma la llegada ni borra las medidas de la salida.
    if (v.warning) {
      v.progress = Math.min(v.progress, route.distance - 1);
      this.lastEstimated = this.second;
    }
    v.updateDelta(planned);
    if (this.segment == last && !v.warning) {
      v.finishTime = this.second;
      v.finishDelta = v.delta;
    } else {
      v.finishTime = v.finishDelta = null;
    }
    // Solo se muestran los avisos cruzados en los tres segundos reales
    // anteriores. Un salto atrás o al final no reactiva avisos caducados.
    const since = Math.max(this.lastEstimated ?? -Infinity, this.second - 3 * this.speed);
    const start = since < 0 ? -1 : this.distanceAt(rows, since);
    this.visibleCues.clear();
    for (const [type, d] of v.studio.cues) {
      if (d > v.progress) break;
      if (d > start) this.visibleCues.add(type);
    }
  }
  distanceAt(rows, second) {
    let i = this.segment;
    while (i > 0 && this.arrivals[i] > second) i--;
    const [distance,, stop] = rows[i];
    const from = this.arrivals[i] + stop;
    if (i === rows.length - 1 || second <= from) return distance;
    return distance + (rows[i + 1][0] - distance) * ((second - from) / (this.arrivals[i + 1] - from));
  }
  cueNow(type) {
    return this.second < this.duration && this.visibleCues.has(type);
  }
}

// Invertir el tiempo de marcha del TV1 desde la posición actual. Una parada
// no consume el intervalo de comida y puede coincidir con una de las marcas.
function afterMoving(rows, d, seconds) {
  if (seconds <= 0) return d;
  for (let i = 1; i < rows.length; i++) {
    const [end, arrival] = rows[i];
    if (end <= d) continue;
    const [from, t, stop] = rows[i - 1];
    const duration = arrival - t - stop;
    const left = duration * (end - d) / (end - from);
    if (duration > 0 && seconds <= left) return d + seconds * (end - from) / duration;
    seconds -= left;
    d = end;
  }
  return rows.at(-1)[0];
}

// En marcha, 4 km recorridos y 16 por delante. El intervalo se desplaza
// como una unidad al acercarse a los extremos, sin ampliar un tramo vacío.
export function profileWindow(distance, d, overview = false) {
  if (overview || d >= distance || distance <= 20000) return {start:0, end:distance};
  const start = Math.max(0, Math.min(distance - 20000, d - 4000));
  return {start, end:start + 20000};
}

// Las muestras del TD son equidistantes. Los bordes y el cursor se calculan
// en metros antes de redondear a píxeles para que el perfil se desplace sin saltos.
export function profileHeight(samples, distance, d) {
  const last = samples.length - 1;
  if (d <= 0) return samples[0];
  if (d >= distance) return samples[last];
  const pos = last * d / distance, i = Math.floor(pos);
  return samples[i] + (pos - i) * (samples[i + 1] - samples[i]);
}

// Proyección orientativa en el gráfico. No cambia ni adelanta el aviso real.
export function profileFoodDistance(rows, d, work, next, age) {
  if (next.remainingSec == null) return null;
  const finish = rows.at(-1)[0];
  let at = afterMoving(rows, d, next.remainingSec);
  if (next.remainingKj > 0) {
    const target = workAt(work, d) + next.remainingKj;
    const samples = work.samples;
    for (let i = 1; i < samples.length; i++) {
      const a = samples[i - 1], b = samples[i];
      if (b.kj < target || b.kj === a.kj) continue;
      const projected = a.d + (b.d - a.d) * (target - a.kj) / (b.kj - a.kj);
      at = Math.min(at, Math.max(afterMoving(rows, d, 600 - age), projected));
      break;
    }
  }
  const m = Math.round(at);
  return m < finish ? m : null;
}

// Coordenadas y tamaños de DeviceRaceView.mc en el Edge 850.
class DeviceRaceView {
  constructor(plan, studio, replay) {
    this.plan = plan;
    this.studio = studio;
    this.replay = replay;
    this.WHITE = 0xFFFFFF;
    this.NIGHT = 0x0A111D;
    this.BLACK = 0x060A10;
    this.LIME = 0xC2FF19;
    this.SKY = 0x45D5FF;
    this.GOLD = 0xFFAD24;
    this.lab = "Labels";
    this.strong = "Strong";
    this.marks = "Marks";
    this.n64 = "Digits64";
    this.n45 = "Digits45";
    this.n35 = "Digits35";
    this.n29 = "Digits29";
    this.n21 = "Digits21";
    this.resetMeasures();
  }
  resetMeasures() {
    this.started = this.verified = this.hasClock = false;
    this.elapsed = this.progress = 0;
    this.actual = this.finishTime = this.finishDelta = null;
    this.stopIndex = -1;
    this.npStarted = false;
    this.workJ = 0;
    this.moving = 0;
    this.remainder = 0;
    this.partial = this.intervalGap = false;
    this.watts = null;
    this.alerts = [];
    this.npCursor = this.npSize = this.npSum = this.npFourth = this.npRounding = this.npWindows = 0;
    this.npSamples = new Array(30).fill(0);
    this.powerSamples = [0, 0, 0];
    this.powerCursor = this.powerCount = 0;
  }
  // Promedio de tres muestras y NP estimada tras 571 ventanas completas de 30 s.
  samplePower(power) {
    this.watts = power;
    if (power == null) {
      this.partial = this.intervalGap = true;
      this.powerCount = 0;
      this.actual = null;
      if (this.npSize) {
        this.npSamples.fill(0);
        this.npSize = this.npSum = 0;
      }
      return;
    }
    this.workJ += power;
    this.npStarted = true;
    this.npSum += power - this.npSamples[this.npCursor];
    this.npSamples[this.npCursor] = power;
    this.npCursor = (this.npCursor + 1) % 30;
    if (this.npSize < 30) this.npSize++;
    if (this.npSize === 30) {
      const mean = this.npSum / 30;
      const squared = mean * mean;
      const term = squared * squared - this.npRounding;
      const total = this.npFourth + term;
      this.npRounding = (total - this.npFourth) - term;
      this.npFourth = total;
      this.npWindows++;
    }
    this.powerSamples[this.powerCursor] = power;
    this.powerCursor = (this.powerCursor + 1) % 3;
    if (this.powerCount < 3) this.powerCount++;
    if (this.powerCount === 3) {
      this.actual = Math.trunc((this.powerSamples[0] + this.powerSamples[1] + this.powerSamples[2] + 1) / 3);
    }
  }
  replayTitle() {
    return (this.replay.mode === 2 ? 'DEMO ' : 'SIM ') + this.replay.speed + 'X';
  }
  updateDelta(planned) {
    this.delta = Math.floor(this.elapsed - planned + 0.5);
  }
  clock(seconds) {
    const n = seconds < 0 ? 0 : seconds;
    return format(n / 3600, "%d") + ":" + format(n / 60 % 60, "%02d") + ":" + format(n % 60, "%02d");
  }
  npWatts() {
    // Tras un corte se muestra el acumulado válido hasta completar otra ventana.
    if (this.npWindows < 571) return null;
    return Math.round(Math.sqrt(Math.sqrt(this.npFourth / this.npWindows)));
  }
  npLabel() {
    return this.partial ? "NP PARC." : "NP RUTA";
  }
  fieldLabel(id) {
    if (id === 8 && this.partial) return "kJ PARC.";
    const labels = ["", "PULSO ppm", "CAD. rpm", "VEL. km/h", "ALT. m", "REST. km", "TIEMPO", "T. REST. EST.", "TOTAL kJ"];
    return labels[id];
  }
  fieldValue(id) {
    if (id === 8) return this.workText();
    if (id === 1) {
      return this.heart == null ? "--" : format(this.heart, "%d");
    }
    if (id === 2) {
      return this.cadence == null ? "--" : format(this.cadence, "%d");
    }
    if (id === 3) {
      return this.speedNow == null ? "--" : format(this.speedNow * 3.6, "%.1f");
    }
    if (id === 4) {
      return "--";
    }
    if (id === 5) {
      return this.plan == null || this.reference == null ? "--" : format(Math.max(0, this.plan.distance - this.progress) / 1000.0, "%.1f");
    }
    if (id === 6) {
      return this.started ? this.clock(Math.trunc(this.elapsed)) : "--";
    }
    if (id === 7) {
      return !this.verified || !this.started || this.plan == null || this.reference == null ? "--" : this.clock(Math.trunc(Math.max(0, this.plan.total - this.reference[0])));
    }
    return "";
  }
  planAverage(route) {
    return route.distance * 3.6 / route.total;
  }
  rect(dc, x, y, w, h, ink) {
    dc.setColor(ink);
    dc.fillRectangle(x, y, w, h);
  }
  paintTheme() {
    this.dark = this.studio.dark;
    this.bg = this.dark ? this.BLACK : this.WHITE;
    this.ink = this.dark ? this.WHITE : this.BLACK;
    this.muted = this.dark ? 0xE2EAF5 : 0x101D2D;
    this.rule = this.dark ? 0x586981 : 0x29384A;
    this.terrain = this.dark ? 0x101A27 : 0xE6EFF7;
    this.blue = this.dark ? 0x39D5FF : 0x0062CB;
    this.purple = this.dark ? 0xBA8BFF : 0x7129DF;
    this.green = this.dark ? this.LIME : 0x2C7200;
  }
  centerText(dc, x, y, f, s, c, accessibleText) {
    const offset = f === this.lab ? 10 : f === this.strong ? 13 : f === this.marks ? 13 : f === this.n64 ? 33 : f === this.n45 ? 23 : f === this.n35 ? 18 : f === this.n29 ? 15 : 11;
    dc.setColor(c);
    dc.drawText(x, y - offset, f, s, accessibleText);
  }
  widthOf(dc, f, s) {
    return dc.getTextWidthInPixels(s, f);
  }
  caption(dc, x, y, s, c, w, accessibleText) {
    const f = this.widthOf(dc, this.strong, s) <= w ? this.strong : this.lab;
    this.centerText(dc, x, y, f, s, c, accessibleText);
  }
  named(dc, x, y, mark, s, c) {
    const wide = this.widthOf(dc, this.lab, s);
    this.centerText(dc, x - wide / 2 - 3, y, this.marks, mark, c);
    this.centerText(dc, x + 15, y, this.lab, s, this.muted);
  }
  digits(dc, x, y, s, u, size, w, c) {
    const unit = u.length > 0 ? this.widthOf(dc, this.lab, u) + 4 : 0;
    let f = size >= 64 ? this.n64 : size >= 45 ? this.n45 : size >= 35 ? this.n35 : size >= 29 ? this.n29 : this.n21;
    if (f === this.n64 && this.widthOf(dc, f, s) + unit > w) {
      f = this.n45;
    }
    if (f === this.n45 && this.widthOf(dc, f, s) + unit > w) {
      f = this.n35;
    }
    if (f === this.n35 && this.widthOf(dc, f, s) + unit > w) {
      f = this.n29;
    }
    if (f === this.n29 && this.widthOf(dc, f, s) + unit > w) {
      f = this.n21;
    }
    const numWidth = this.widthOf(dc, f, s);
    if (numWidth + unit > w) {
      this.centerText(dc, x, y, this.lab, s + u, c);
      return;
    }
    this.centerText(dc, x - unit / 2, y, f, s, c);
    if (unit > 0) {
      const rise = f === this.n64 ? 24 : f === this.n45 ? 15 : f === this.n35 ? 10 : f === this.n29 ? 7 : 3;
      this.centerText(dc, x + numWidth / 2 + 2, y + rise, this.lab, u, c);
    }
  }
  decimal(v) {
    const t = Math.floor(v * 10 + 0.5);
    return format(t / 10, "%d") + "," + format(t % 10, "%d");
  }
  distanceLabel(dc, x, y, gap, size, w, c) {
    if (gap < 1000) {
      const m = gap <= 0 ? 0 : Math.trunc(Math.max(1, Math.floor(gap + 0.5)));
      this.digits(dc, x, y, format(m, "%d"), "m", size, w, c);
    } else {
      this.digits(dc, x, y, this.decimal(gap / 1000.0), "km", size, w, c);
    }
  }
  signedTime(diff) {
    const t = Math.abs(diff);
    const body = t >= 3600 ? this.clock(t) : format(t / 60, "%d") + ":" + format(t % 60, "%02d");
    return (diff < 0 ? "-" : diff > 0 ? "+" : "") + body;
  }
  topBar(dc, r) {
    this.rect(dc, 0, 0, 420, 43, this.NIGHT);
    const w1 = this.widthOf(dc, this.strong, "TACTIK");
    const w2 = this.widthOf(dc, this.strong, "VELO");
    this.centerText(dc, 12 + w1 / 2, 21, this.strong, "TACTIK", this.WHITE);
    this.centerText(dc, 13 + w1 + w2 / 2, 21, this.strong, "VELO", this.LIME);
    if (this.replay != null) {
      this.rect(dc, 167, 4, 112, 35, this.GOLD);
      this.centerText(dc, 223, 21, this.lab, this.replayTitle(), this.BLACK);
      this.digits(dc, 350, 21, this.clock(r.total), "", 21, 133, this.WHITE);
      return;
    }
    this.centerText(dc, 238, 21, this.lab, r.mode === "C" ? "CENTRAL" : "CONSERV.", this.WHITE);
    this.centerText(dc, 355, 21, this.strong, "TV" + r.id, this.LIME);
  }
  banner(dc, diff, done) {
    const color = this.warning ? 0xEEF1F5 : diff < -10 ? this.LIME : diff > 10 ? this.GOLD : this.SKY;
    this.rect(dc, 0, 43, 420, 102, color);
    dc.setColor(this.warning ? 0xCFD8E2 : diff < -10 ? 0xA8DC11 : diff > 10 ? 0xDE9020 : 0x32B7DE);
    dc.fillPolygon([[233, 43], [243, 43], [213, 145], [203, 145]]);
    dc.fillPolygon([[248, 43], [252, 43], [222, 145], [218, 145]]);
    this.digits(dc, 110, 93, this.signedTime(diff), "", 64, 204, this.BLACK);
    this.centerText(dc, 328, 76, this.lab, done ? "EN META" : "VS. PLAN", this.BLACK);
    this.caption(dc, 328, 108, this.warning ? "ESTIMADO" : diff < -10 ? "ADELANTADO" : diff > 10 ? "RETRASADO" : "EN TIEMPO", this.BLACK, 171);
  }
  workText() {
    return this.npStarted ? String(Math.round(this.workJ / 1000)) : "--";
  }
  workDelta(curve=this.studio.work) {
    const planned = workAt(curve, this.progress);
    if (this.warning || this.partial || !this.npStarted || planned == null) return "--";
    const delta = Math.round(this.workJ / 1000) - Math.round(planned);
    return (delta > 0 ? "+" : "") + delta;
  }
  meter(dc, x, y, key, title, color, v, u, size) {
    this.named(dc, x, y, key, title, color);
    this.digits(dc, x, y + (size === 45 ? 40 : 32), v, u, size, 194, this.ink);
  }
  liveBlock(dc, doneOrLost) {
    const speed = this.speedNow == null ? "--" : this.decimal(this.speedNow * 3.6);
    const avg = this.averageSpeed == null ? "--" : this.decimal(this.averageSpeed);
    const ref = this.reference;
    if (!this.npStarted && doneOrLost) {
      this.meter(dc, 105, 163, "d", "VELOCIDAD", this.blue, speed, "km/h", 35);
      this.meter(dc, 315, 163, "d", "VEL. MEDIA", this.blue, avg, "km/h", 35);
      this.rect(dc, 209, 145, 3, 95, this.rule);
      this.rect(dc, 0, 237, 420, 3, this.rule);
      this.centerText(dc, 210, 280, this.lab, this.finishTime != null ? "TIEMPO FINAL ABAJO" : "SIN DATOS DE POTENCIA", this.muted);
      return;
    }
    if (this.npStarted) {
      this.meter(dc, 105, 163, "a", "POTENCIA 3 s", this.purple, this.actual == null ? "--" : format(this.actual, "%d"), "W", 45);
      const np = this.npWatts();
      if (np == null) {
        this.named(dc, 105, 257, "c", this.npLabel(), this.purple);
        this.centerText(dc, 105, 291, this.lab, this.watts == null ? "SIN POTENCIA" : "CALCULANDO", this.muted);
      } else {
        this.meter(dc, 105, 257, "c", this.npLabel(), this.purple, String(np), "W", 35);
      }
    } else {
      this.meter(dc, 105, 163, "d", "VELOCIDAD", this.blue, speed, "km/h", 35);
      this.meter(dc, 105, 257, "k", "TIEMPO", this.blue, this.hasClock ? this.clock(Math.trunc(this.elapsed)) : "--", "", 29);
    }
    if (doneOrLost) {
      this.meter(dc, 315, 163, "d", "VELOCIDAD", this.blue, speed, "km/h", 35);
    } else if (ref != null && ref[1] >= 0) {
      this.meter(dc, 315, 163, "b", "PLAN TRAMO", this.green, format(ref[1], "%d"), "W", 45);
    } else {
      this.named(dc, 315, 163, "b", "PLAN TRAMO", this.green);
      this.centerText(dc, 315, 202, this.strong, this.stopIndex >= 0 ? "PARADA" : "SIN OBJ.", this.ink);
    }
    this.meter(dc, 315, 257, "d", "VEL. MEDIA", this.blue, avg, "km/h", 35);
    this.rect(dc, 209, 145, 3, 179, this.rule);
    this.rect(dc, 0, 237, 420, 3, this.rule);
  }
  section(dc, x1, y1, x2, y2, floorY, covered) {
    if (x2 <= x1) {
      return;
    }
    const fill = covered ? this.dark ? 0x739F00 : 0x9AD904 : this.dark ? 0x1557B8 : 0x7BB3FF;
    const line = covered ? this.dark ? this.LIME : 0x2E5700 : this.dark ? 0x65C7FF : 0x004BAA;
    dc.setColor(fill);
    dc.fillPolygon([[x1, y1], [x2, y2], [x2, floorY], [x1, floorY]]);
    dc.setColor(line);
    dc.drawLine(x1, y1, x2, y2);
  }
  graph(dc, r, d, pre, yt, yb) {
    const samples = this.studio.profile;
    if (samples.length < 2) {
      this.rect(dc, 12, yt + 14, 396, 8, this.rule);
      this.rect(dc, 12, yt + 14, Math.trunc(396.0 * d / r.distance), 8, this.green);
      return;
    }
    const {start, end} = profileWindow(r.distance, d, pre);
    const xAt = at => 10 + Math.round(400 * (at - start) / (end - start));
    const compact = yb - yt < 50;
    const h = (yb - yt - (compact ? 12 : 16)) / 35, base = yb - 6;
    const yAt = at => base - profileHeight(samples, r.distance, at) * h;
    const marker = Math.max(11, Math.min(409, xAt(d))), markY = yAt(d);
    const last = samples.length - 1;
    let x = 10, y = yAt(start);
    dc.setPenWidth(4);
    for (let i = Math.floor(start * last / r.distance) + 1; i <= last; i++) {
      const at = Math.min(end, r.distance * i / last);
      const x2 = xAt(at), y2 = at === end ? yAt(at) : base - samples[i] * h;
      if (!pre && d < r.distance && marker >= x && marker <= x2) {
        this.section(dc, x, y, marker, markY, yb, true);
        this.section(dc, marker, markY, x2, y2, yb, false);
      } else {
        this.section(dc, x, y, x2, y2, yb, !pre && (x2 <= marker || d >= r.distance));
      }
      if (at === end) break;
      x = x2;
      y = y2;
    }
    dc.setPenWidth(1);
    if (!pre) {
      this.rect(dc, marker - 2, yt + 3, 5, yb - yt, this.BLACK);
      this.rect(dc, marker - 1, yt + 3, 3, yb - yt, this.WHITE);
      this.circle(dc, marker, markY, compact ? 7 : 10, this.WHITE);
      this.circle(dc, marker, markY, compact ? 5 : 8, this.BLACK);
      this.circle(dc, marker, markY, compact ? 3 : 5, this.warning ? this.GOLD : this.LIME);
    }
  }
  startLabel(dc, x, y, text, glyph, color, fg, w) {
    const font = this.widthOf(dc, this.strong, text) + 32 > w ? this.lab : this.strong;
    const width = this.widthOf(dc, font, text);
    this.centerText(dc, x - width / 2 - 4, y, this.marks, glyph, color);
    this.centerText(dc, x + 16, y, font, text, fg);
  }
  cueGlyph(kind) {
    return kind === 15 ? "f" : kind === 27 ? "g" : "e";
  }
  cueAccent(kind) {
    return kind === 15 ? 0xFFAF24 : kind === 27 ? 0x69E7BD : 0x31CFFF;
  }
  cueInk(kind) {
    return this.dark ? this.cueAccent(kind) : kind === 15 ? 0xA64100 : kind === 27 ? 0x006648 : 0x005AAF;
  }
  cuePaper(kind) {
    if (kind === 15) {
      return this.dark ? 0x21180D : 0xFFF2DB;
    }
    if (kind === 27) {
      return this.dark ? 0x06251B : 0xD4FBEC;
    }
    return this.dark ? 0x051F31 : 0xDEF3FF;
  }
  circle(dc, x, y, radius, c) {
    dc.setColor(c);
    dc.fillCircle(x, y, radius);
  }
  // La casilla separa los símbolos y la línea corta conserva el km real.
  pinColor(kind) {
    if (kind === 28) return 0xC099FF;
    if (kind === 16) return 0xFFE062;
    return this.cueAccent(kind === 26 ? 26 : 15);
  }
  pinSymbol(dc, kind, x, y) {
    this.circle(dc, x, y, 8, this.NIGHT);
    this.circle(dc, x, y, 7, this.pinColor(kind));
    dc.setColor(this.NIGHT);
    if (kind === 28) {
      dc.fillRectangle(x - 4, y - 4, 2, 10);
      dc.fillRectangle(x - 2, y - 4, 7, 5);
    } else if (kind === 15) {
      dc.fillRectangle(x - 3, y - 4, 7, 9);
      dc.setColor(this.GOLD);
      dc.drawLine(x - 2, y + 2, x + 2, y - 2);
    } else if (kind === 16) {
      dc.fillPolygon([[x,y - 6],[x + 5,y],[x,y + 6],[x - 5,y]]);
    } else if (kind === 18 || kind === 19) {
      dc.fillRectangle(x - 1, y - 5, 3, 11);
      dc.fillRectangle(x - 5, y - 1, 11, 3);
    } else {
      dc.fillPolygon([[x,y - 6],[x - 4,y + 1],[x + 4,y + 1]]);
      dc.fillCircle(x, y + 1, 4);
    }
  }
  profilePins(dc, r, d, cy, pre = false) {
    if (this.studio.profile.length < 2 || d >= r.distance) return false;
    const {start, end} = profileWindow(r.distance, d, pre);
    const cells = new Uint8Array(24);
    const alt = [];
    let left = 0, right = 420;
    if (!pre) {
      const first = r.distance < 1000 ? "0" : this.decimal(start / 1000);
      const last = r.distance < 1000 ? end + " m" : this.decimal(end / 1000) + " km";
      const w1 = this.widthOf(dc, this.lab, first), w2 = this.widthOf(dc, this.lab, last);
      left = 20 + w1;
      right = 400 - w2;
      this.centerText(dc, 10 + w1 / 2, cy, this.lab, first, this.ink);
      this.centerText(dc, 410 - w2 / 2, cy, this.lab, last, this.ink);
    }
    const xAt = at => 10 + Math.round(400 * (at - start) / (end - start));
    const pin = (kind, at, name) => {
      if (at == null || at < start || at > end || at >= r.distance) return;
      const x = xAt(at);
      let best = -1, gap = Infinity;
      for (let i = 0; i < cells.length; i++) {
        const center = 14 + 17 * i;
        if (cells[i] || center < left || center > right) continue;
        const delta = Math.abs(center - x);
        if (delta < gap) {
          best = i;
          gap = delta;
        }
      }
      if (best < 0) return;
      cells[best] = kind;
      dc.setColor(this.pinColor(kind));
      dc.drawLine(14 + 17 * best, cy + (x < left || x > right ? 11 : 8), x, cy + 12);
      dc.fillRectangle(x - 1, cy + 11, 3, 3);
      alt.push(name + ' km ' + this.decimal(at / 1000));
    };
    dc.setPenWidth(2);
    const food = this.foodPortion(d);
    const meal = this.profileFood(r, d);
    const drink = this.studio.profileDrink(d, r.rows);
    const dynamic = this.studio.work?.count;
    const estimated = dynamic && !this.activeFood();
    const name = food ? (estimated ? 'Toma estimada ' : '') + food.label : dynamic ? 'Comida estimada' : 'Comida';
    pin(food?.pin ?? 15, meal, name);
    const sameDrink = food?.pin === 26 && meal != null && drink != null && meal <= end && Math.abs(meal - drink) <= 50;
    if (!sameDrink) pin(26, drink, 'Bebida');
    // Un mismo puesto puede llegar por TV1, por TD o por ambos. La prioridad
    // es la distancia, con una sola bandera por grupo de paradas próximas.
    const {splitWater, cues, stops} = this.studio;
    const stations = splitWater ? cues : stops;
    let i = 0, j = 0, lastX = -32, count = 0;
    while (count < (pre ? 24 : 4)) {
      while (i < r.rows.length && r.rows[i][2] <= 0) i++;
      while (j < stations.length && stations[j][0] !== 27 && stations[j][0] !== 28) j++;
      const at = Math.min(r.rows[i]?.[0] ?? Infinity, stations[j]?.[1] ?? Infinity);
      if (at > end || at >= r.distance) break;
      if (r.rows[i]?.[0] === at) i++;
      if (stations[j]?.[1] === at) j++;
      if (at < d || xAt(at) - lastX < (pre ? 32 : 17)) continue;
      pin(28, at, 'Parada');
      lastX = xAt(at);
      count++;
    }
    cells.forEach((kind, index) => {
      if (kind) this.pinSymbol(dc, kind, 14 + 17 * index, cy);
    });
    dc.setPenWidth(1);
    if (alt.length) dc.profileSummary = ' · ' + alt.join(' · ');
    return !pre || alt.length > 0;
  }
  startGraph(dc, r, extra) {
    if (this.studio.profile.length < 2) {
      this.centerText(dc, 210, 348, this.strong, "PERFIL NO DISPONIBLE", this.ink);
      this.centerText(dc, 210, 387, this.lab, "DISPLAY STUDIO", this.blue);
      return;
    }
    const unit = r.distance < 1000 ? 1 : 1000;
    const total = r.distance / unit;
    let scale = 0.1;
    while (scale * 10 <= total / 4.0) {
      scale *= 10;
    }
    const chunk = total / (4.0 * scale);
    const step = scale * (chunk <= 1.12 ? 1.0 : chunk <= 2.25 ? 2.0 : chunk <= 2.75 ? 2.5 : chunk <= 4.5 ? 4.0 : chunk <= 6.5 ? 5.0 : 10.0);
    const end = unit === 1 ? format(r.distance, "%d") : this.decimal(total);
    const edge = 406 - this.widthOf(dc, this.lab, end);
    this.centerText(dc, 36, 407 + extra, this.lab, unit === 1 ? "0 m" : "0 km", this.ink);
    this.centerText(dc, edge + this.widthOf(dc, this.lab, end) / 2, 407 + extra, this.lab, end, this.ink);
    let last = 62;
    for (let i = 1; i <= 6 && i * step < total; i++) {
      const n = i * step;
      const x = 10 + Math.floor(400 * n / total + 0.5);
      const t = Math.floor(n + 0.5);
      const s = Math.abs(n - t) < 0.001 ? format(t, "%d") : this.decimal(n);
      const width = this.widthOf(dc, this.lab, s);
      if (x - width / 2 < last + 7 || x + width / 2 > edge - 8) {
        continue;
      }
      this.rect(dc, x, 298, 1, 90 + extra, this.dark ? 0x38485A : 0xBFCCDA);
      this.rect(dc, x - 1, 388 + extra, 2, 6, this.ink);
      this.centerText(dc, x, 407 + extra, this.lab, s, this.ink);
      last = x + width / 2;
    }
    const pins = this.profilePins(dc, r, 0, 302, true);
    this.graph(dc, r, 0, true, pins ? 315 : 312, 388 + extra);
    this.rect(dc, 10, 388 + extra, 400, 2, this.ink);
    this.rect(dc, 10, 388 + extra, 2, 6, this.ink);
    this.rect(dc, 408, 388 + extra, 2, 6, this.ink);
  }
  startPanel(dc, r) {
    const line = this.dark ? 0x40536A : 0xA7B7C7;
    this.rect(dc, 0, 43, 420, 113, this.LIME);
    this.rect(dc, 261, 57, 2, 84, 0x719A12);
    this.centerText(dc, 131, 63, this.strong, "OBJETIVO", this.NIGHT);
    this.digits(dc, 131, 114, this.clock(r.total), "", 64, 252, this.NIGHT);
    this.centerText(dc, 312, 63, this.strong, "MEDIA", this.NIGHT);
    this.centerText(dc, 383, 65, this.lab, "km/h", this.NIGHT);
    this.digits(dc, 341, 110, this.decimal(this.planAverage(r)), "", 45, 149, this.NIGHT);
    const gain = this.studio.ascentRemaining(0.0, r.distance);
    const mid = gain == null ? 210 : 105;
    this.startLabel(dc, mid, 176, "DISTANCIA", "i", this.blue, this.ink, 199);
    this.distanceLabel(dc, mid, 215, r.distance, 45, gain == null ? 388 : 195, this.ink);
    if (gain != null) {
      this.rect(dc, 209, 156, 2, 99, line);
      this.startLabel(dc, 315, 176, "DESNIVEL +", "j", this.green, this.ink, 199);
      this.digits(dc, 315, 215, format(gain, "%d"), "m", 45, 192, this.ink);
    }
    this.rect(dc, 0, 255, 420, 2, line);
    const cues = this.pendingCues(0, true);
    const extra = !cues.length && this.studio.profile.length >= 2 ? 100 : 0;
    this.rect(dc, 0, 257, 420, 167 + extra, this.dark ? 0x0C1828 : 0xEFF5FA);
    this.startLabel(dc, 75, 278, "PERFIL", "h", this.blue, this.ink, 160);
    if (this.studio.work && this.studio.view) {
      const target = this.studio.work.budget || this.studio.work.samples.at(-1).kj;
      this.centerText(dc, 194, 278, this.lab, target + " kJ", this.ink);
    }
    if (gain != null) {
      const count = this.studio.summits.length;
      this.caption(dc, 334, 278, format(count, "%d") + (count === 1 ? " SUBIDA" : " SUBIDAS"), this.ink, 162);
    }
    this.startGraph(dc, r, extra);
    if (cues.length) this.cueRow(dc, 0, true, cues);
    else if (!extra) {
      const [d,t] = r.rows[1];
      this.rect(dc, 0, 424, 420, 100, this.terrain);
      this.rect(dc, 209, 434, 2, 80, line);
      this.centerText(dc, 105, 446, this.lab, d >= r.distance ? "META" : "CONTROL", this.muted);
      this.distanceLabel(dc, 105, 485, d, 35, 193, this.ink);
      this.centerText(dc, 315, 446, this.lab, "PLAN", this.muted);
      this.digits(dc, 315, 485, this.clock(t), "", 35, 193, this.ink);
    }
    this.startStatus(dc);
  }
  startStatus(dc) {
    this.rect(dc, 0, 524, 420, 76, this.NIGHT);
    this.circle(dc, 28, 544, 11, this.LIME);
    dc.setColor(this.NIGHT);
    dc.setPenWidth(3);
    dc.drawLine(22, 544, 26, 548);
    dc.drawLine(26, 548, 34, 539);
    dc.setPenWidth(1);
    this.centerText(dc, 51 + this.widthOf(dc, this.strong, "PLAN CARGADO") / 2, 544, this.strong, "PLAN CARGADO", this.LIME);
    const ready = this.status === "PLAN LISTO";
    const hint = ready ? "LISTO PARA SALIR - START" : this.status === "SIN REFERENCIA" ? "REVISA TRAYECTO Y GPS" : this.status;
    const font = this.widthOf(dc, this.strong, hint) <= 360 ? this.strong : this.lab;
    this.centerText(dc, 28, 579, this.marks, ready ? "m" : "l", ready ? this.LIME : this.GOLD);
    this.centerText(dc, 51 + this.widthOf(dc, font, hint) / 2, 579, font, hint, ready ? this.LIME : this.WHITE);
  }
  option(dc, cx, id, extra) {
    if (id <= 0) {
      return;
    }
    let s = this.fieldValue(id);
    if (id === 3 && this.speedNow != null) {
      s = this.decimal(this.speedNow * 3.6);
    }
    let text = this.fieldLabel(id) + " " + s;
    if (this.widthOf(dc, this.lab, text) > 199) {
      text = (id === 8 ? (this.partial ? "PARC. kJ " : "kJ ") : id === 7 ? "REST. " : "T. ") + s;
    }
    this.centerText(dc, cx, 452 + extra, this.lab, text, this.ink);
  }
  terrainPanel(dc, r, done, extra) {
    const d = done ? r.distance : this.progress;
    const gain = this.studio.ascentRemaining(done ? 0.0 : d, r.distance);
    this.rect(dc, 0, 325, 420, 151 + extra, this.terrain);
    const pins = this.profilePins(dc, r, d, 393);
    const labelY = pins ? 339 : 342, valueY = pins ? 367 : 371;
    const x = gain == null ? 105 : 82;
    this.centerText(dc, x, labelY, this.lab, done ? "DISTANCIA" : "RESTANTE", this.muted);
    this.distanceLabel(dc, x, valueY, done ? r.distance : r.distance - d, 29, gain == null ? 193 : 153, this.ink);
    if (gain != null) {
      const tops = this.studio.climbsRemaining(done ? 0.0 : d);
      this.rect(dc, 164, valueY - 36, 2, 51, this.rule);
      this.rect(dc, 303, valueY - 36, 2, 51, this.rule);
      this.centerText(dc, 235, labelY, this.lab, done ? "D+ PLAN" : "D+ REST.", this.muted);
      this.digits(dc, 235, valueY, format(gain, "%d"), "m", 29, 132, this.ink);
      this.centerText(dc, 360, labelY, this.lab, "SUBIDAS", this.muted);
      this.digits(dc, 360, valueY, tops == null ? "--" : format(tops, "%d"), "", 29, 104, this.ink);
    } else {
      this.rect(dc, 209, valueY - 36, 2, 51, this.rule);
      this.centerText(dc, 315, labelY, this.lab, done ? "TIEMPO" : "RECORRIDO", this.muted);
      if (done && this.finishTime != null) {
        this.digits(dc, 315, valueY - 1, this.clock(this.finishTime), "", 29, 193, this.ink);
      } else {
        this.distanceLabel(dc, 315, valueY, d, 29, 193, this.ink);
      }
    }
    let a = this.studio.fields[0];
    let b = this.studio.fields[1];
    if (a === 5) {
      a = 0;
    }
    if (b === 5) {
      b = 0;
    }
    const extras = !done && (a > 0 || b > 0);
    this.graph(dc, r, d, false, pins ? 406 : 393, (extras ? (pins ? 438 : 430) : 466) + extra);
    if (extras) {
      const y = (pins ? 444 : 435) + extra, h = pins ? 30 : 39;
      this.rect(dc, 0, y, 420, 2, this.rule);
      if (a > 0 && b > 0) {
        this.rect(dc, 209, y + 1, 2, h - 2, this.rule);
      }
      this.option(dc, b > 0 ? 105 : 210, a, pins ? extra + 6 : extra);
      this.option(dc, a > 0 ? 315 : 210, b, pins ? extra + 6 : extra);
      // Geometría de los campos que realmente se dibujan, para el editor web.
      if(a>0)this.editableSlots.push({index:0,x:0,y,w:b>0?210:420,h});
      if(b>0)this.editableSlots.push({index:1,x:a>0?210:0,y,w:a>0?210:420,h});
    }
  }
  activeFood() {
    const last = this.alerts.at(-1);
    return !!(this.studio.work?.count && last && this.moving - last.moving < 3 * this.replay.speed);
  }
  foodIndex(d) {
    const {portions, cues, work} = this.studio;
    // Durante AHORA se mantiene la toma que acaba de dispararse. Al buscar
    // hacia atrás en el simulador, el índice sale del historial reconstruido.
    if (work?.count) return this.alerts.length - (this.activeFood() ? 1 : 0);
    const here = portions.length && this.started && this.replay.cueNow(15);
    let index = 0;
    for (const [type, at] of cues) {
      if (at > d || (!here && at === d)) break;
      if (type === 15) index++;
    }
    return index - (here ? 1 : 0);
  }
  foodPortion(d) {
    return this.studio.portions.length ? this.studio.portions[this.foodIndex(d)] : null;
  }
  foodCaption(dc, x, y, food, color, w) {
    let text = food.label;
    if (this.widthOf(dc, this.lab, text) > w - 8) {
      const amount = food.grams == null ? '' : ' ' + food.grams + 'g';
      text = food.name.slice(0, 3) + amount;
      if (this.widthOf(dc, this.lab, text) > w - 8) text = food.name[0] + amount;
    }
    this.centerText(dc, x, y, this.lab, text, color, food.label);
  }
  nextFood() {
    const work = this.studio.work;
    return this.started ? this.replay.fuelAt(this, this.stopIndex >= 0) :
      nextFuelAlert({config:work, count:work.count, elapsedSec:0, kj:0});
  }
  profileFood(r, d) {
    const work = this.studio.work;
    if (!work || work.mode === 'off') {
      if (this.studio.portions.length && this.replay?.cueNow(15)) return Math.trunc(d);
      return this.studio.nextCue(15, d);
    }
    if (this.activeFood()) return Math.trunc(d);
    if (this.alerts.length >= work.count) return null;
    const age = this.moving - (this.alerts.at(-1)?.moving ?? 0);
    return profileFoodDistance(r.rows, d, work, this.nextFood(), age);
  }
  pendingCues(d, pre) {
    const kinds = this.studio.splitWater ? [15, 13, 27] : [15, 26, 17, 32];
    return kinds.map(kind => {
      if (kind === 15 && this.studio.work?.count && this.studio.work.mode !== 'off') {
        const now = this.activeFood();
        if (!now && this.alerts.length >= this.studio.work.count) return {kind, at:null};
        const next = this.nextFood();
        const label = now ? "COMIDA " + this.alerts.length + "/" + this.studio.work.count :
          next.reason === 'partial' ? "COMIDA RELOJ" : "COMIDA EN";
        const value = now ? "AHORA" : next.reason === 'blocked' ? "AL SALIR" :
          next.remainingKj > 1e-8 && next.remainingSec > 60 ? Math.ceil(next.remainingKj) + " kJ" : Math.max(1, Math.ceil(next.remainingSec / 60)) + " MIN";
        return {kind, at:d, label, value, now, food:this.foodPortion(d)};
      }
      const at = !pre && this.replay.cueNow(kind) ? d : this.studio.nextCue(kind, !pre&&(kind===26||kind===17)?d-50:d);
      if(kind===26||kind===17){
        if(this.activeFood())return {kind,at:null};
        if(at!=null)return {kind,at,now:!pre&&!this.warning&&at-d<=50,label:kind===26?'BEBIDA 1/4':'BEBIDA 1/2'};
      }
      return { kind, at, food:kind === 15 ? this.foodPortion(d) : null };
    }).filter(cue => cue.at != null);
  }
  cueCell(dc, { kind, at, label, value, now, food }, d, pre, x, w) {
    const portion = kind === 26 || kind === 17;
    const title = portion ? label : kind === 15 ? "COMIDA" : kind === 13 ? "BEBIDA" : kind === 27 ? "RECARGA" : "AGUA";
    const tint = food?.pin === 26 ? 26 : kind;
    const color = this.cueInk(tint);
    const glyph = this.cueGlyph(kind);
    this.rect(dc, x - w / 2, pre ? 424 : 476, w, pre ? 100 : 82, now ? this.GOLD : this.cuePaper(tint));
    if (pre) this.rect(dc, x - w / 2, 424, w, 4, this.cueAccent(tint));
    if (food) this.foodCaption(dc, x, pre ? 446 : 495, food, now ? this.NIGHT : color, w);
    else if (portion && this.studio.portions.length) {
      const short = this.widthOf(dc, this.lab, title) > w - 8 ? title.replace('BEBIDA', 'BEB.') : title;
      this.caption(dc, x, pre ? 446 : 495, short, now ? this.NIGHT : color, w - 8, title);
    } else if (label && !portion) {
      if (now) this.caption(dc, x, 495, label, this.NIGHT, w - 12);
      else this.named(dc, x, pre ? 446 : 495, glyph, label, color);
    } else if (pre) {
      this.startLabel(dc, x, 446, title, glyph, color, color, w - 6);
    } else if (portion) {
      this.caption(dc, x, 495, title, now ? this.NIGHT : color, w - 12);
    } else {
      this.named(dc, x, 495, glyph, at > d && w > 140 ? title + " EN" : title, color);
    }
    // Las porciones usan la misma distancia numérica que el Edge. La fuente
    // de los títulos no contiene la coma decimal de los kilómetros.
    if (value) {
      const parts = value.split(' ');
      if (parts.length === 2 && !now && /^\d+$/.test(parts[0])) {
        this.digits(dc, x, pre ? 485 : 527, parts[0], parts[1], pre ? 45 : 35, w - 10, this.ink);
      } else this.caption(dc, x, pre ? 485 : 528, value, now ? this.NIGHT : this.ink, w - 12);
      return;
    }
    if (!pre && at <= d + (portion ? 50 : 0)) {
      this.centerText(dc, x, 528, this.strong, this.warning ? "EST." : "AQUI", now ? this.NIGHT : this.ink);
    } else if (pre) {
      const unit = at < 1000 ? "m" : "km";
      const value = at < 1000 ? format(at, "%d") : this.decimal(at / 1000.0);
      const space = w - 12 - this.widthOf(dc, this.lab, unit) - 5;
      const font = this.widthOf(dc, this.n45, value) <= space ? this.n45 : this.widthOf(dc, this.n35, value) <= space ? this.n35 : this.widthOf(dc, this.n29, value) <= space ? this.n29 : this.n21;
      const whole = this.widthOf(dc, font, value);
      const uw = this.widthOf(dc, this.lab, unit);
      this.centerText(dc, x - whole / 2 - 3, 485 + (font === this.n45 ? 11 : 6), this.lab, unit, this.ink);
      this.centerText(dc, x + uw / 2 + 3, 485, font, value, this.ink);
    } else {
      this.distanceLabel(dc, x, 527, at - d, 35, w - 10, this.ink);
    }
  }
  cueRow(dc, d, pre, cues) {
    const w = 420 / cues.length;
    cues.forEach((cue, i) => this.cueCell(dc, cue, d, pre, (i + 0.5) * w, w));
    const line = pre ? this.dark ? 0x40536A : 0xA7B7C7 : this.rule;
    for (let x = w; x < 420; x += w) {
      this.rect(dc, x - 1, pre ? 428 : 476, 2, pre ? 96 : 82, line);
    }
  }
  infoBar(dc, s, key, c) {
    this.centerText(dc, 26, 579, this.marks, key, c);
    this.caption(dc, 229, 579, s, this.WHITE, 364);
  }
  footer(dc, r, done) {
    this.rect(dc, 0, 558, 420, 42, this.NIGHT);
    if (this.warning) return this.infoBar(dc, this.warning, "n", this.GOLD);
    if (done) {
      this.infoBar(dc, "TRAYECTO COMPLETADO", "g", this.LIME);
      return;
    }
    if (this.stopIndex >= 0) {
      this.infoBar(dc, "PARADA PLANIFICADA", "k", this.SKY);
      return;
    }
    const ref = this.reference;
    if (ref == null) {
      return;
    }
    const scheduled = raceReference(r.data, ref[2]).t;
    this.centerText(dc, 18, 579, this.marks, "g", this.LIME);
    this.centerText(dc, 79, 579, this.lab, ref[2] >= r.distance ? "META" : "CONTROL", this.WHITE);
    this.distanceLabel(dc, 171, 579, ref[2] - this.progress, 21, 89, this.LIME);
    this.rect(dc, 221, 567, 2, 24, 0x637084);
    this.centerText(dc, 260, 579, this.lab, "PLAN", 0xD6DEEB);
    this.digits(dc, 353, 579, this.clock(Math.trunc(scheduled)), "", 21, 123, this.WHITE);
  }
  turnBar(dc, turn, top, compact = false) {
    const y = top + (compact ? 21 : 41);
    const x = compact ? 48 : 54, radius = compact ? 14 : 25;
    this.rect(dc, 0, top, 420, compact ? 42 : 82, this.SKY);
    dc.setColor(this.BLACK);
    const side = turn.dir === 'IZQ' ? -1 : 1;
    const arrow = turn.dir === 'RECTO'
      ? [[-0.18,1],[-0.18,-0.1],[-0.72,-0.1],[0,-1],[0.72,-0.1],[0.18,-0.1],[0.18,1]]
      : [[-0.78,1],[-0.78,-0.48],[0,-0.48],[0,-1],[1,-0.3],[0,0.42],[0,-0.1],[-0.4,-0.1],[-0.4,1]];
    dc.fillPolygon(arrow.map(([u,v]) => [x + side*u*radius, y + v*radius]));
    this.centerText(dc, 195, y, this.strong, turn.label, this.BLACK);
    this.distanceLabel(dc, 344, y, turn.gap, compact ? 29 : 45, 136, this.BLACK);
  }
  mapBand(dc, turn) {
    const done = this.finishTime != null;
    const message = done ? "TRAYECTO COMPLETADO" : this.stopIndex >= 0 ? "PARADA PLANIFICADA" : "";
    if (message) {
      this.rect(dc, 0, 476, 420, 124, done ? this.LIME : this.GOLD);
      this.caption(dc, 210, 538, message, this.BLACK, 404);
      return;
    }
    if (!turn && this.activeFood()) {
      this.rect(dc, 0, 476, 420, 124, this.GOLD);
      const food = this.foodPortion(this.progress);
      if (food) this.centerText(dc, 210, 538, this.lab, food.label + ' AHORA', this.NIGHT);
      else this.caption(dc, 210, 538, 'COMIDA ' + this.alerts.length + '/' + this.studio.work.count + ' AHORA', this.NIGHT, 404);
      return;
    }
    const tint = this.warning ? 0xEEF1F5 : this.delta < -10 ? 0xD2FF00 : this.delta > 10 ? 0xFF9900 : 0xEEF1F5;
    this.rect(dc, 0, 476, 420, 124, this.bg);

    this.rect(dc, 0, 476, 420, 3, this.rule);

    const abs = Math.abs(this.delta);
    const delta = (this.delta < 0 ? "-" : this.delta > 0 ? "+" : "") +
      (abs >= 3600 ? this.clock(abs) : format(abs / 60, "%02d") + ":" + format(abs % 60, "%02d"));
    const watts = this.actual == null ? "--" : format(this.actual, "%d");
    const km = this.decimal((this.plan.distance - this.progress) / 1000);
    const labels = [this.warning ? "EST." : "DESFASE", "POT. 3 s W", this.warning ? "km EST." : "REST. km", "TRABAJO kJ", "PULSO ppm", "CAD. rpm", "VEL. km/h", "ALT. m"];
    const values = [delta, watts, km, this.fieldValue(8)];
    if (this.npStarted && this.partial) labels[3] = "kJ PARC.";
    else if (!this.warning && this.studio.work && this.npStarted && this.elapsed % 10 >= 5) {
      labels[3] = "kJ VS PLAN";
      values[3] = this.workDelta();
    }
    this.studio.mapFields.forEach((id, i) => {
      const x = [84, 231, 357][i], width = i ? 126 : 168;
      this.editableSlots.push({index:i,x:x-width/2,y:479,w:width,h:121});
      if (!id) this.rect(dc, x - width / 2, 479, width, 121, tint);
      if (i) this.rect(dc, x - width / 2, 483, 2, 110, this.rule);
      this.centerText(dc, x, 505, this.lab, labels[id], id ? this.muted : this.NIGHT);
      this.digits(dc, x, 554, values[id] ?? this.fieldValue(id - 3), "", 45, width - 10, id ? this.ink : this.NIGHT);
    });
  }
  drawMap(dc, ctx, course, turn) {
    this.paintTheme();
    course.draw(ctx, this.progress, this.dark, turn);
    if (this.warning) {
      this.rect(dc, 0, 43, 420, 35, this.GOLD);
      this.centerText(dc, 210, 60, this.lab, this.warning, this.NIGHT);
    }
    this.rect(dc, 0, 0, 420, 43, this.NIGHT);
    this.centerText(dc, 76, 21, this.strong, "ESQUEMA", this.WHITE);
    this.centerText(dc, 212, 21, this.lab, this.replayTitle(), this.GOLD);
    this.digits(dc, 348, 21, this.clock(this.elapsed), "", 21, 136, this.WHITE);
    if (turn) this.turnBar(dc, turn, 43);
    this.mapBand(dc, turn);
  }
  viewMode(preview='configured') {
    if (!this.started || !this.verified || !this.reference || this.delta == null ||
        this.stopIndex >= 0 || this.finishTime != null) return 0;
    // Solo el reproductor web puede forzar un diseño. No se toca DisplaySettings.
    if (preview==='original') return 0;
    if (preview==='kj') return 1;
    if (preview==='climb') return 2;
    if (!this.studio.view) return 0;
    const {autoClimb,climbs,layout}=this.studio.view;
    if (!this.warning && autoClimb && climbs.some(c=>this.progress>=c.start&&this.progress<c.end)) return 2;
    return layout==='kj'?1:0;
  }
  energyCell(dc,x,y,label,value,color,small=false){
    this.centerText(dc,x,y+14,this.lab,label,color);
    this.digits(dc,x,y+48,value,"",small?35:45,196,color);
  }
  energyView(dc,r,mode,cues,turn,preview){
    // Para comparar diseños aún no enviados, usar la curva prevista del recorrido
    // solo como vista previa. El diseño configurado usa exactamente su código TD.
    const curve=this.studio.work??preview?.curve;
    const planned=workAt(curve,this.progress);
    const top=this.studio.view?.climbs.find(c=>c.end>this.progress)?.end??
      this.studio.summits.find(d=>d>this.progress)??preview?.summits.find(d=>d>this.progress);
    const toTop=top==null?null:workAt(curve,top);
    const asKj=x=>x==null?"--":String(Math.round(Math.max(0,x)));
    const climbKj=planned==null||toTop==null?"--":asKj(toTop-planned);
    const topKm=top==null?"--":this.decimal((top-this.progress)/1000);
    const planKj=asKj(planned), work=this.workText(), workTitle=this.partial?"kJ PARC.":"TOTAL kJ";
    const color=this.warning?0xEEF1F5:this.delta < -10?this.LIME:this.delta>10?this.GOLD:0xEEF1F5;
    this.rect(dc,0,43,210,90,color);this.rect(dc,210,43,210,90,this.terrain);
    this.energyCell(dc,105,47,this.warning?"VS. T. EST.":"VS. TIEMPO",this.signedTime(this.delta),this.BLACK,true);
    this.energyCell(dc,315,47,"VS. PLAN kJ",this.workDelta(curve),this.ink);
    this.rect(dc,0,133,420,2,this.rule);
    this.energyCell(dc,105,137,mode===2?"CIMA kJ EST.":workTitle,mode===2?climbKj:work,this.ink);
    this.energyCell(dc,315,137,mode===2?"km A CIMA":"PLAN kJ",mode===2?topKm:planKj,this.ink);
    this.rect(dc,0,226,420,2,this.rule);
    this.energyCell(dc,105,230,"POT. 3 s W",this.actual==null?"--":format(this.actual,"%d"),this.ink);
    this.energyCell(dc,315,230,"OBJETIVO W",!this.reference||this.reference[1]<0?"--":format(this.reference[1],"%d"),this.ink);
    this.rect(dc,0,319,420,2,this.rule);
    this.energyCell(dc,105,323,mode===2?workTitle:"CIMA kJ EST.",mode===2?work:climbKj,this.blue,true);
    this.energyCell(dc,315,323,mode===2?"PLAN kJ":"km A CIMA",mode===2?planKj:topKm,this.ink,true);
    const pins=this.profilePins(dc,r,this.progress,421);
    this.rect(dc,209,135,2,pins?257:274,this.rule);
    this.rect(dc,0,pins?393:410,420,2,this.rule);
    this.centerText(dc,210,pins?403:421,this.lab,mode===2?"SUBIDA AUTOMATICA":"RACE kJ",this.muted);
    this.graph(dc,r,this.progress,false,pins?434:430,pins?469:472);
    this.rect(dc,0,473,420,3,this.rule);
    if(cues.length){
      this.cueRow(dc,this.progress,false,cues);
      if(turn)return this.turnBar(dc,turn,558,true);
    }else if(turn){this.turnBar(dc,turn,476);}
    else{
      this.centerText(dc,210,499,this.lab,"TRABAJO PREVISTO HASTA META",this.muted);
      const total=curve?.samples.at(-1)?.kj;
      this.digits(dc,210,538,planned==null||total==null?"--":asKj(total-planned)," kJ",35,392,this.ink);
    }
    this.footer(dc,r,false);
  }
  draw(dc, turn, layout, preview) {
    const r = this.plan;
    this.paintTheme();
    this.rect(dc, 0, 0, 420, 600, this.bg);
    this.topBar(dc, r);
    if (!this.started) return this.startPanel(dc, r);
    const done = this.finishTime != null;
    const cues = done ? [] : this.pendingCues(this.progress, false);
    const view=this.viewMode(layout);
    if(view){this.energyView(dc,r,view,cues,turn,preview);return;}
    const extra = !done && !turn && !cues.length && this.studio.profile.length >= 2 ? 82 : 0;
    this.banner(dc, done ? this.finishDelta : this.delta, done);
    this.terrainPanel(dc, r, done, extra);
    this.liveBlock(dc, done);
    this.rect(dc, 0, 322, 420, 3, this.rule);
    if (!extra) this.rect(dc, 0, 473, 420, 3, this.rule);
    if (done) {
      this.named(dc, 93, 516, 'k', 'TIEMPO FINAL', this.blue);
      this.digits(dc, 296, 516, this.clock(this.finishTime), '', 35, 229, this.ink);
    } else if (cues.length) {
      this.cueRow(dc, this.progress, false, cues);
      if (turn) return this.turnBar(dc, turn, 558, true);
    } else if (turn) {
      this.turnBar(dc, turn, 476);
    } else if (!extra) {
      this.named(dc, 100, 516, "k", "T. REST. EST.", this.blue);
      this.digits(dc, 302, 516, this.fieldValue(7), "", 35, 216, this.ink);
    }
    this.footer(dc, r, done);
  }
}
const validSpeed = speed => [10, 30, 60, 120].includes(Number(speed)) ? Number(speed) : 60;

/**
 * Un motor por sesión. Comparte las máscaras de fuente, nunca los datos
 * de ruta o el reloj. El instante es absoluto en segundos de carrera.
 */
export async function createEdge850(canvas, {
  planCode = '',
  displayCode = '',
  demo = false,
  preview62 = false,
  navigation,
  route,
  effort = 'plan',
  watts,
  scenario = 0,
  speed = 60,
  dark
} = {}) {
  const data = decodeRacePlan(demo ? DEMO_PLAN : planCode);
  const plan = {
    data,
    id: data.id,
    total: data.total,
    distance: data.distance,
    mode: data.mode === 'central' ? 'C' : 'S',
    rows: data.rows.map(({d,t,stop,w}) => [d,t,stop,w])
  };
  const studio = new DisplaySettings();
  const code = demo ? (preview62 ? portionDemo(data) : DEMO_DISPLAY) : displayCode ?? '';
  if (typeof code !== 'string' || code && !studio.load(code, plan)) {
    throw Error('Configuración de pantalla inválida o de otro plan.');
  }
  const fixed = studio.cues.filter(([type]) => type === 15);
  const profileProducts = Object.freeze(studio.portions.map(({kind, grams}, i) =>
    Object.freeze({kind, grams, d:fixed[i]?.[1] ?? null})));
  studio.dark = dark ?? studio.dark;
  const sim = new RaceReplay(plan, demo, scenario, validSpeed(speed), route, studio.work, effort, watts);
  const course = createCourseMap(navigation, demo, {...plan, rows:sim.rows}, sim.arrivals);
  const previews = {curve:sim.curve,
    summits:(route?.stops??[]).filter(s=>s.kind==='climb'&&Number.isFinite(s.d)&&s.d>0&&s.d<=plan.distance).map(s=>s.d).sort((a,b)=>a-b)};
  const view = new DeviceRaceView(plan, studio, sim);
  const startView = new DeviceRaceView(plan, studio, null);
  const fonts = await (fontCache ??= readFonts().catch(error => {
    fontCache = null;
    throw error;
  }));
  const dc = drawingContext(canvas, fonts);
  canvas.setAttribute('role', 'img');
  return {
    hasMap: !!course,
    get profileProducts() { return profileProducts; },
    get demoPortions() { return demo && preview62 ? profileProducts : undefined; },
    hasEncodedWork: !!studio.work?.samples?.length,
    hasPreviewWork: !!previews.curve?.samples?.length,
    duration: sim.duration,
    total: plan.total,
    distance: plan.distance,
    id: plan.id,
    dark: studio.dark,
    fuel: sim.fuel,
    deviceFuel: !!(studio.work?.count && studio.work.mode !== 'off'),
    // Misma reproducción y mismo umbral que al pulsar «Reproducir».
    advanceToAlert() {
      sim.seek(view, sim.duration, true);
      return sim.second;
    },
    // Instante de llegada, sin sumar la parada del propio punto. Usa los
    // mismos redondeos y tiempos de marcha que el reproductor de este escenario.
    arrivalAt(distance) {
      const i = sim.rows.findIndex(([d]) => d >= distance);
      if (i < 0) return sim.duration;
      const [to] = sim.rows[i];
      if (!i || to === distance) return sim.arrivals[i];
      const [a,, stop] = sim.rows[i - 1], from = sim.arrivals[i - 1] + stop;
      return from + Math.round((sim.arrivals[i] - from) * (distance - a) / (to - a));
    },
    render(second, {
      start = false,
      map = false,
      layout = 'configured',
      signal = 'ok',
      dark = studio.dark,
      status = 'PLAN LISTO',
      speed = sim.speed
    } = {}) {
      const target = Math.min(sim.duration, Math.max(0, Math.round(Number(second) || 0)));
      studio.dark = dark;
      sim.speed = validSpeed(speed);
      startView.status = status;
      view.warning = start ? null : signal === 'lost' ? 'SIN GPS - PLAN ESTIMADO' :
        signal === 'off' ? 'DESVIO - PLAN ESTIMADO' : null;
      sim.seek(view, target);
      const frame = start ? startView : view;
      frame.editableSlots=[];
      dc.texts.length = 0;
      dc.profileSummary = '';
      const estimated = !!frame.warning;
      const active = !start && !estimated && frame.stopIndex < 0 && frame.finishTime == null;
      const turn = active ? course?.instruction(frame.progress) : null;
      if (!start && map && course) frame.drawMap(dc, canvas.getContext('2d'), course, turn);
      else frame.draw(dc, turn, layout, layout==='kj'||layout==='climb'?previews:undefined);
      canvas.setAttribute('aria-label', dc.texts.join(' ') + dc.profileSummary);
      const plannedKj = workAt(sim.curve, view.progress);
      const kj = !view.npStarted && view.partial ? null : view.workJ / 1000;
      const deltaKj = estimated || plannedKj == null || view.partial ? null : kj - plannedKj;
      // Sincronizar la chuleta con el icono del campo incluso al rebobinar o
      // al cambiar de esfuerzo. La posición es absoluta desde la salida.
      const nextFoodDistance = frame.finishTime == null ? frame.profileFood(plan, frame.progress) : null;
      return {
        editableSlots:frame.editableSlots,
        nextFoodDistance,
        currentFoodIndex: nextFoodDistance == null ? null : frame.foodIndex(frame.progress),
        estimated,
        nextTurn: estimated ? undefined : course?.nextApproach(target),
        second: sim.second,
        workKj: kj == null ? null : Math.round(kj),
        plannedKj, deltaKj,
        projectedKj: deltaKj == null ? null : (sim.curve.total ?? sim.curve.samples.at(-1).kj) + deltaKj,
        watts:view.watts, npWatts:frame.npWatts(), npLabel:frame.npLabel(),
        partial:view.partial, alerts:[...view.alerts], moving:view.moving,
        nextAlert:sim.fuel ? sim.fuelAt(view, view.stopIndex >= 0) : null,
        progress: view.progress,
        stopped: view.stopIndex >= 0,
        finished: view.finishTime != null
      };
    }
  };
}
