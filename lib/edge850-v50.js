// Simulador de Race Display con página completa y esquema del mapa de v51.
// Misma cuadrícula, glifos y algoritmos de carrera. El reloj lo aporta el reproductor.
import { decodeRacePlan, raceReference } from '../race-plan.js';
import { createCourseMap } from './mtb-map.js';
import { fontData } from './edge850-fonts.js';

const DEMO_PLAN = 'TV1C0JAG012KW00000000000005G015O004L0006X02S000EL0003B040G00HZ00060058W00N60007806BS00UE01O2X08PW012C000620A14017C0007O0B9K01FO0003X0D4801KY000600DW001O0000001O7';
const DEMO_DISPLAY = 'TD31O700D1247EKNB79GOSHA59EMWZNE87D01E0F02GWD04H4F06BSD06BSR06BSD09KGF0AQ4R0CQCB0A00000000015O001802S00055040G0055058W007306BS00BB08PW00BB0A1400D40B9K00IM0DW000IMC0302S006BS0B9KH16';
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
    const mask = bitmap(image.width, image.height);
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
    drawText(x, y, id, text) {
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
      if (id !== 'Marks') texts.push(text);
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

// Decodificador del campo v50. También permite la demo TD3 con bebida y recarga.
class DisplaySettings {
  fields = [0, 0];
  dark = true;
  splitWater = false;
  profile = [];
  cues = [];
  ascent = [];
  knots = [];
  summits = [];

  // En base 36, F=15 (comida), W=32 (agua), D=13 (bebida), R=27 (recarga).
  load(code, route) {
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
    if (this.value(chars, n - 3, 3) != sum || chars[6] > 7 || chars[7] > 7 || chars[6] !== 0 && chars[6] == chars[7] || chars[8] !== 13 && chars[8] !== 21 || chars[9] > 1) {
      return false;
    }
    const start = chars[9] === 1 ? 34 : 10;
    const end = n - 3;
    if (end < start) {
      return false;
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
    for (let j = 10; j < start; j++) {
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
}

// Cada segundo virtual genera una muestra. Cambiar el ritmo afecta solo al
// tiempo en movimiento. Los descansos y la potencia cero se mantienen.
class RaceReplay {
  constructor(route, demo, scenario, speed) {
    this.mode = demo ? 2 : 1;
    this.scenario = Number(scenario);
    this.speed = speed;
    this.second = 0;
    this.segment = 0;
    const factor = this.scenario === 1 ? 95 : this.scenario === 2 ? 105 : 100;
    let stops = 0;
    this.arrivals = route.rows.map(([, t, stop]) => {
      const arrival = stops + Math.round((t - stops) * factor / 100);
      stops += stop;
      return arrival;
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
  seek(v, target) {
    const route = v.plan;
    if (target < this.second) {
      this.segment = this.second = 0;
      v.resetMeasures();
    }
    v.started = true;
    v.verified = true;
    v.hasClock = true;
    const rows = route.rows;
    const last = rows.length - 1;
    while (this.second < target) {
      while (this.segment < last && this.second >= this.arrivals[this.segment + 1]) {
        this.segment++;
      }
      const r = rows[this.segment];
      const power = this.second < this.arrivals[this.segment] + r[2] ? 0 : this.watts(r[3], this.second);
      this.second++;
      v.samplePower(power);
    }
    while (this.segment < last && this.second >= this.arrivals[this.segment + 1]) {
      this.segment++;
    }
    const a = rows[this.segment];
    const spent = this.second - this.arrivals[this.segment];
    const stop = spent < a[2];
    v.stopIndex = stop ? this.segment : -1;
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
      v.reference = [planned, a[3], b[0]];
    }
    v.averageSpeed = this.second > 0 ? v.progress * 3.6 / this.second : 0.0;
    v.cadence = stop || this.segment == last ? 0 : 82 + this.second % 11;
    v.heart = stop ? 110 : 135 + this.second % 19;
    v.updateDelta(planned);
    if (this.segment == last) {
      v.finishTime = this.second;
      v.finishDelta = v.delta;
    }
    // Solo se muestran los avisos cruzados en los tres segundos reales
    // anteriores. Un salto atrás o al final no reactiva avisos caducados.
    const since = this.second - 3 * this.speed;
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
    this.npCursor = this.npSize = this.npSum = this.npFourth = this.npWindows = 0;
    this.npSamples = new Array(30).fill(0);
    this.powerSamples = [0, 0, 0];
    this.powerCursor = this.powerCount = 0;
  }
  // Promedio de tres muestras y NP estimada tras 571 ventanas completas de 30 s.
  samplePower(power) {
    this.npStarted = true;
    this.npSum += power - this.npSamples[this.npCursor];
    this.npSamples[this.npCursor] = power;
    this.npCursor = (this.npCursor + 1) % 30;
    if (this.npSize < 30) this.npSize++;
    if (this.npSize === 30) {
      const mean = this.npSum / 30;
      const squared = mean * mean;
      this.npFourth += squared * squared;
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
  normalizedPower() {
    if (this.npWindows < 571 || this.npSize < 30) {
      return "--";
    }
    return format(Math.sqrt(Math.sqrt(this.npFourth / this.npWindows)), "%.0f");
  }
  fieldLabel(id) {
    const labels = ["", "PULSO ppm", "CAD. rpm", "VEL. km/h", "ALT. m", "REST. km", "TIEMPO", "T. REST. EST."];
    return labels[id];
  }
  fieldValue(id) {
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
  centerText(dc, x, y, f, s, c) {
    const offset = f === this.lab ? 10 : f === this.strong ? 13 : f === this.marks ? 13 : f === this.n64 ? 33 : f === this.n45 ? 23 : f === this.n35 ? 18 : f === this.n29 ? 15 : 11;
    dc.setColor(c);
    dc.drawText(x, y - offset, f, s);
  }
  widthOf(dc, f, s) {
    return dc.getTextWidthInPixels(s, f);
  }
  caption(dc, x, y, s, c, w) {
    const f = this.widthOf(dc, this.strong, s) <= w ? this.strong : this.lab;
    this.centerText(dc, x, y, f, s, c);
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
    const color = diff < -10 ? this.LIME : diff > 10 ? this.GOLD : this.SKY;
    this.rect(dc, 0, 43, 420, 102, color);
    dc.setColor(diff < -10 ? 0xA8DC11 : diff > 10 ? 0xDE9020 : 0x32B7DE);
    dc.fillPolygon([[233, 43], [243, 43], [213, 145], [203, 145]]);
    dc.fillPolygon([[248, 43], [252, 43], [222, 145], [218, 145]]);
    this.digits(dc, 110, 93, this.signedTime(diff), "", 64, 204, this.BLACK);
    this.centerText(dc, 328, 76, this.lab, done ? "EN META" : "VS. PLAN", this.BLACK);
    this.caption(dc, 328, 108, diff < -10 ? "ADELANTADO" : diff > 10 ? "RETRASADO" : "EN TIEMPO", this.BLACK, 171);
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
      const np = this.normalizedPower();
      if (np === "--") {
        this.named(dc, 105, 257, "c", "NP EST.", this.purple);
        this.centerText(dc, 105, 291, this.lab, "CALCULANDO", this.muted);
      } else {
        this.meter(dc, 105, 257, "c", "NP EST.", this.purple, np, "W", 35);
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
  // El perfil se traza con las 24 alturas del TD y las cimas pendientes.
  graph(dc, r, d, pre, yt, yb) {
    if (this.studio.profile.length !== 24) {
      this.rect(dc, 12, yt + 14, 396, 8, this.rule);
      this.rect(dc, 12, yt + 14, Math.trunc(396.0 * d / r.distance), 8, this.green);
      return;
    }
    let x = 10;
    const h = (yb - yt - 20) / 35.0;
    const base = yb - 4;
    let y = base - this.studio.profile[0] * h;
    const marker = 11 + Math.trunc(398.0 * d / r.distance);
    let markY = y;
    dc.setPenWidth(4);
    for (let i = 1; i < 24; i++) {
      const x2 = 10 + 400 * i / 23;
      const y2 = base - this.studio.profile[i] * h;
      if (!pre && d < r.distance && marker >= x && marker <= x2) {
        markY = y + (y2 - y) * (marker - x) / (x2 - x);
        this.section(dc, x, y, marker, markY, yb, true);
        this.section(dc, marker, markY, x2, y2, yb, false);
      } else {
        this.section(dc, x, y, x2, y2, yb, !pre && (x2 <= marker || d >= r.distance));
        if (d >= r.distance) {
          markY = y2;
        }
      }
      x = x2;
      y = y2;
    }
    dc.setPenWidth(1);
    let lastX = -20;
    dc.setColor(this.ink);
    for (let j = 0; j < this.studio.summits.length; j++) {
      const peak = this.studio.summits[j];
      if (peak <= d) {
        continue;
      }
      const px = 10 + Math.trunc(400.0 * peak / r.distance);
      if (px - lastX < 13 || !pre && px - marker < 12) {
        continue;
      }
      const pos = 23.0 * peak / r.distance;
      const k = Math.min(22, Math.floor(pos));
      const high = this.studio.profile[k] + (pos - k) * (this.studio.profile[k + 1] - this.studio.profile[k]);
      const py = base - 8 - high * h;
      dc.fillPolygon([[px - 6, py], [px, py - 7], [px + 6, py]]);
      lastX = px;
    }
    if (!pre) {
      this.rect(dc, marker - 2, yt + 3, 5, yb - yt, this.BLACK);
      this.rect(dc, marker - 1, yt + 3, 3, yb - yt, this.WHITE);
      dc.setColor(this.WHITE);
      dc.fillCircle(marker, markY, 10);
      dc.setColor(this.BLACK);
      dc.fillCircle(marker, markY, 8);
      dc.setColor(this.LIME);
      dc.fillCircle(marker, markY, 5);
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
  profilePins(dc, r) {
    const first = [];
    let food = false;
    let drink = false;
    let refill = false;
    for (let i = 0; i < this.studio.cues.length; i++) {
      const hit = this.studio.cues[i];
      if (hit[0] === 15) {
        if (food) {
          continue;
        }
        food = true;
      } else if (hit[0] === 27) {
        if (refill) {
          continue;
        }
        refill = true;
      } else {
        if (drink) {
          continue;
        }
        drink = true;
      }
      first.push(hit);
      if (food && drink && (refill || !this.studio.splitWater)) {
        break;
      }
    }
    let previous = -13;
    for (let j = 0; j < first.length; j++) {
      const kind = first[j][0];
      const d = first[j][1];
      const x = 10 + Math.floor(400.0 * d / r.distance + 0.5);
      const pos = 23.0 * d / r.distance;
      const k = Math.min(22, Math.floor(pos));
      const level = this.studio.profile[k] + (pos - k) * (this.studio.profile[k + 1] - this.studio.profile[k]);
      const y = 384 - Math.floor(level * 56.0 / 35.0 + 0.5);
      const limit = 395 - 39 * (first.length - j - 1);
      const px = Math.trunc(Math.max(previous + 39, Math.min(limit, x)));
      previous = px;
      const color = this.cueAccent(kind);
      dc.setColor(this.NIGHT);
      dc.setPenWidth(5);
      dc.drawLine(px, 312, x, y);
      dc.setColor(color);
      dc.setPenWidth(3);
      dc.drawLine(px, 312, x, y);
      dc.setPenWidth(1);
      this.circle(dc, x, y, 6, this.NIGHT);
      this.circle(dc, x, y, 4, color);
      this.circle(dc, px, 311, 17, this.NIGHT);
      this.circle(dc, px, 311, 15, color);
      this.centerText(dc, px, 311, this.marks, this.cueGlyph(kind), this.NIGHT);
    }
  }
  startGraph(dc, r, extra) {
    if (this.studio.profile.length !== 24) {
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
    this.graph(dc, r, 0.0, true, 312, 388 + extra);
    this.rect(dc, 10, 388 + extra, 400, 2, this.ink);
    this.rect(dc, 10, 388 + extra, 2, 6, this.ink);
    this.rect(dc, 408, 388 + extra, 2, 6, this.ink);
    this.profilePins(dc, r);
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
    const extra = !cues.length && this.studio.profile.length === 24 ? 100 : 0;
    this.rect(dc, 0, 257, 420, 167 + extra, this.dark ? 0x0C1828 : 0xEFF5FA);
    this.startLabel(dc, 75, 278, "PERFIL", "h", this.blue, this.ink, 160);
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
      text = (id === 7 ? "REST. " : "T. ") + s;
    }
    this.centerText(dc, cx, 452 + extra, this.lab, text, this.ink);
  }
  terrainPanel(dc, r, done, extra) {
    const d = done ? r.distance : this.progress;
    const gain = this.studio.ascentRemaining(done ? 0.0 : d, r.distance);
    this.rect(dc, 0, 325, 420, 151 + extra, this.terrain);
    const x = gain == null ? 105 : 82;
    this.centerText(dc, x, 342, this.lab, done ? "DISTANCIA" : "RESTANTE", this.muted);
    this.distanceLabel(dc, x, 371, done ? r.distance : r.distance - d, 29, gain == null ? 193 : 153, this.ink);
    if (gain != null) {
      const tops = this.studio.climbsRemaining(done ? 0.0 : d);
      this.rect(dc, 164, 335, 2, 51, this.rule);
      this.rect(dc, 303, 335, 2, 51, this.rule);
      this.centerText(dc, 235, 342, this.lab, done ? "D+ PLAN" : "D+ REST.", this.muted);
      this.digits(dc, 235, 371, format(gain, "%d"), "m", 29, 132, this.ink);
      this.centerText(dc, 360, 342, this.lab, "SUBIDAS", this.muted);
      this.digits(dc, 360, 371, tops == null ? "--" : format(tops, "%d"), "", 29, 104, this.ink);
    } else {
      this.rect(dc, 209, 335, 2, 51, this.rule);
      this.centerText(dc, 315, 342, this.lab, done ? "TIEMPO" : "RECORRIDO", this.muted);
      if (done && this.finishTime != null) {
        this.digits(dc, 315, 370, this.clock(this.finishTime), "", 29, 193, this.ink);
      } else {
        this.distanceLabel(dc, 315, 371, d, 29, 193, this.ink);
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
    this.graph(dc, r, d, false, 393, (extras ? 430 : 466) + extra);
    if (extras) {
      this.rect(dc, 0, 435 + extra, 420, 2, this.rule);
      if (a > 0 && b > 0) {
        this.rect(dc, 209, 436 + extra, 2, 37, this.rule);
      }
      this.option(dc, b > 0 ? 105 : 210, a, extra);
      this.option(dc, a > 0 ? 315 : 210, b, extra);
    }
  }
  pendingCues(d, pre) {
    const kinds = this.studio.splitWater ? [15, 13, 27] : [15, 32];
    return kinds.map(kind => {
      const at = !pre && this.replay.cueNow(kind) ? d : this.studio.nextCue(kind, d);
      return { kind, at };
    }).filter(cue => cue.at != null);
  }
  cueCell(dc, { kind, at }, d, pre, x, w) {
    const title = kind === 15 ? "COMIDA" : kind === 13 ? "BEBIDA" : kind === 27 ? "RECARGA" : "AGUA";
    const color = this.cueInk(kind);
    const glyph = this.cueGlyph(kind);
    this.rect(dc, x - w / 2, pre ? 424 : 476, w, pre ? 100 : 82, this.cuePaper(kind));
    if (pre) {
      this.rect(dc, x - w / 2, 424, w, 4, this.cueAccent(kind));
      this.startLabel(dc, x, 446, title, glyph, color, color, w - 6);
    } else {
      const label = at > d && w > 140 ? title + " EN" : title;
      this.named(dc, x, 495, glyph, label, color);
    }
    if (!pre && at <= d) {
      this.centerText(dc, x, 528, this.strong, "AQUI", this.ink);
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
  mapBand(dc, warning) {
    const done = this.finishTime != null;
    const message = warning || (done ? "TRAYECTO COMPLETADO" : this.stopIndex >= 0 ? "PARADA PLANIFICADA" : "");
    if (message) {
      this.rect(dc, 0, 476, 420, 124, done ? this.LIME : this.GOLD);
      this.caption(dc, 210, 538, message, this.BLACK, 404);
      return;
    }
    const tint = this.delta < -10 ? 0xD2FF00 : this.delta > 10 ? 0xFF9900 : 0xEEF1F5;
    this.rect(dc, 0, 476, 420, 124, this.bg);
    this.rect(dc, 0, 476, 168, 124, tint);
    this.rect(dc, 0, 476, 420, 3, this.rule);
    this.rect(dc, 293, 483, 2, 110, this.rule);
    const abs = Math.abs(this.delta);
    const delta = (this.delta < 0 ? "-" : this.delta > 0 ? "+" : "") +
      (abs >= 3600 ? this.clock(abs) : format(abs / 60, "%02d") + ":" + format(abs % 60, "%02d"));
    const watts = this.actual == null ? "--" : format(this.actual, "%d");
    const km = this.decimal((this.plan.distance - this.progress) / 1000);
    this.centerText(dc, 84, 505, this.lab, "DESFASE", this.NIGHT);
    this.digits(dc, 84, 554, delta, "", 45, 158, this.NIGHT);
    this.centerText(dc, 231, 505, this.lab, "POT. 3 s W", this.muted);
    this.digits(dc, 231, 554, watts, "", 45, 118, this.ink);
    this.centerText(dc, 357, 505, this.lab, "REST. km", this.muted);
    this.digits(dc, 357, 554, km, "", 45, 118, this.ink);
  }
  drawMap(dc, ctx, course, turn, warning) {
    this.paintTheme();
    if (warning) {
      this.rect(dc, 0, 43, 420, 433, this.terrain);
      this.centerText(dc, 210, 226, this.strong, "SIN REFERENCIA DE RUTA", this.ink);
      this.centerText(dc, 210, 275, this.lab, "REVISA LA NAVEGACION", this.blue);
    } else course.draw(ctx, this.progress, this.dark, turn);
    this.rect(dc, 0, 0, 420, 43, this.NIGHT);
    this.centerText(dc, 76, 21, this.strong, "ESQUEMA", this.WHITE);
    this.centerText(dc, 212, 21, this.lab, this.replayTitle(), this.GOLD);
    this.digits(dc, 348, 21, this.clock(this.elapsed), "", 21, 136, this.WHITE);
    if (turn) this.turnBar(dc, turn, 43);
    this.mapBand(dc, warning);
  }
  draw(dc, turn, warning) {
    const r = this.plan;
    this.paintTheme();
    this.rect(dc, 0, 0, 420, 600, this.bg);
    this.topBar(dc, r);
    if (!this.started) return this.startPanel(dc, r);
    if (warning) {
      this.rect(dc, 0, 43, 420, 102, this.GOLD);
      this.centerText(dc, 34, 94, this.marks, "n", this.BLACK);
      this.caption(dc, 231, 94, warning, this.BLACK, 360);
      this.liveBlock(dc, true);
      this.rect(dc, 0, 322, 420, 3, this.rule);
      this.rect(dc, 0, 325, 420, 233, this.terrain);
      this.named(dc, 210, 355, "i", "DISTANCIA RECORRIDA", this.blue);
      this.distanceLabel(dc, 210, 399, this.progress, 45, 395, this.ink);
      this.rect(dc, 0, 441, 420, 3, this.rule);
      this.named(dc, 210, 473, "k", "TIEMPO TRANSCURRIDO", this.blue);
      this.digits(dc, 210, 517, this.clock(this.elapsed), "", 45, 390, this.ink);
      this.rect(dc, 0, 558, 420, 42, this.NIGHT);
      this.infoBar(dc, "REVISA LA NAVEGACION", "l", this.SKY);
      return;
    }
    const done = this.finishTime != null;
    const cues = done ? [] : this.pendingCues(this.progress, false);
    const extra = !done && !turn && !cues.length && this.studio.profile.length === 24 ? 82 : 0;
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
  navigation,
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
  const code = demo ? DEMO_DISPLAY : displayCode ?? '';
  if (typeof code !== 'string' || code && !studio.load(code, plan)) {
    throw Error('Configuración de pantalla inválida o de otro plan.');
  }
  studio.dark = dark ?? studio.dark;
  const sim = new RaceReplay(plan, demo, scenario, validSpeed(speed));
  const course = createCourseMap(navigation, demo, plan, sim.arrivals);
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
    duration: sim.duration,
    total: plan.total,
    distance: plan.distance,
    id: plan.id,
    dark: studio.dark,
    // Instante de llegada, sin sumar la parada del propio punto. Usa los
    // mismos redondeos y tiempos de marcha que el reproductor de este escenario.
    arrivalAt(distance) {
      const i = data.rows.findIndex(row => row.d >= distance);
      if (i < 0) return sim.duration;
      const b = data.rows[i];
      if (!i || b.d === distance) return sim.arrivals[i];
      const a = data.rows[i - 1], from = sim.arrivals[i - 1] + a.stop;
      return from + Math.round((sim.arrivals[i] - from) * (distance - a.d) / (b.d - a.d));
    },
    render(second, {
      start = false,
      map = false,
      signal = 'ok',
      dark = studio.dark,
      status = 'PLAN LISTO',
      speed = sim.speed
    } = {}) {
      const target = Math.min(sim.duration, Math.max(0, Math.round(Number(second) || 0)));
      studio.dark = dark;
      sim.speed = validSpeed(speed);
      startView.status = status;
      if (!start) sim.seek(view, target);
      const frame = start ? startView : view;
      dc.texts.length = 0;
      const warning = start || frame.finishTime != null ? null :
        signal === 'lost' ? 'SIN GPS' : signal === 'off' ? 'FUERA DE TRAYECTO' : null;
      const active = !start && !warning && frame.stopIndex < 0 && frame.finishTime == null;
      const turn = active ? course?.instruction(frame.progress) : null;
      if (!start && map && course) frame.drawMap(dc, canvas.getContext('2d'), course, turn, warning);
      else frame.draw(dc, turn, warning);
      canvas.setAttribute('aria-label', dc.texts.join(' '));
      return {
        nextTurn: warning ? undefined : course?.nextApproach(target),
        second: start ? 0 : sim.second,
        progress: frame.progress,
        stopped: frame.stopIndex >= 0,
        finished: frame.finishTime != null
      };
    }
  };
}
