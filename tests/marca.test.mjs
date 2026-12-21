import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const tokens = read('css/tokens.css');

/** Valor de una variable dentro de un bloque (`:root {`). Hay un solo aspecto: blanco técnico. */
function bloque(inicio) {
  const i = tokens.indexOf(inicio); assert.ok(i >= 0, `falta el bloque ${inicio}`);
  return tokens.slice(i, tokens.indexOf('}', i));
}
const variable = (b, n) => { const m = b.match(new RegExp(`--${n}:\\s*(#[0-9a-fA-F]{6})`)); assert.ok(m, `falta --${n}`); return m[1]; };
const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
const contraste = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };

test('la paleta de marca es la de TactikVelo', () => {
  const o = bloque(':root {');
  assert.equal(variable(o, 'navy').toUpperCase(), '#0B111E');
  assert.equal(variable(o, 'volt').toUpperCase(), '#D2FF00');
  assert.equal(variable(o, 'cyan').toUpperCase(), '#00E5FF');
  assert.equal(variable(o, 'slate').toUpperCase(), '#233044');
});

test('contraste del texto (WCAG AA, 4,5:1) en el aspecto claro', () => {
  for (const [nombre, b] of [['claro', bloque(':root {')]]) {
    for (const [t, f] of [['text', 'bg'], ['text', 'card'], ['muted', 'card'], ['muted', 'bg'], ['on-accent', 'accent'], ['link', 'card'], ['bad', 'card'], ['ok', 'card']]) {
      const c = contraste(variable(b, t), variable(b, f));
      assert.ok(c >= 4.5, `${nombre}: --${t} sobre --${f} = ${c.toFixed(2)}:1`);
    }
  }
});

test('contraste de los colores de datos: textos 4,5:1 y gráficos 3:1 sobre el fondo y la tarjeta', () => {
  const textos = ['k-viento-txt', 'k-temp-txt', 'k-luz-txt', 'faint'], graficos = ['k-viento', 'k-temp', 'k-lluvia', 'k-luz'];
  for (const [nombre, b] of [['claro', bloque(':root {')]]) {
    for (const f of ['bg', 'card', 'surface']) {
      for (const t of textos) { const c = contraste(variable(b, t), variable(b, f)); assert.ok(c >= 4.5, `${nombre}: --${t} sobre --${f} = ${c.toFixed(2)}:1`); }
      if (f !== 'surface') for (const t of graficos) { const c = contraste(variable(b, t), variable(b, f)); assert.ok(c >= 3, `${nombre}: --${t} sobre --${f} = ${c.toFixed(2)}:1`); }
    }
  }
});

test('lenguaje «hoja de ruta» en claro: volt, cian y ámbar solo como relleno con tinta marino; texto de dato y línea de control con contraste', () => {
  const b = bloque(':root {'), navy = variable(b, 'navy');
  // relleno de marca con tinta marino (texto sobre el relleno) y filete marino de 1 px contra el fondo (≥ 3:1 para el borde)
  for (const n of ['volt', 'cyan', 'amber']) {
    const c = contraste(navy, variable(b, n)); assert.ok(c >= 7, `tinta marino sobre --${n} = ${c.toFixed(2)}:1`);
  }
  for (const f of ['bg', 'card']) {
    const fondo = variable(b, f);
    for (const t of ['tick', 'meteo', 'warn']) { const c = contraste(variable(b, t), fondo); assert.ok(c >= 4.5, `--${t} como texto sobre --${f} = ${c.toFixed(2)}:1`); }
    const c = contraste(variable(b, 'line-strong'), fondo); assert.ok(c >= 3, `--line-strong sobre --${f} = ${c.toFixed(2)}:1`);
    assert.ok(contraste(navy, fondo) >= 15, 'el filete marino se ve sobre el fondo');
  }
});

test('un solo aspecto: ni variante oscura ni «Modo sol», sin degradados ni sombras difuminadas', () => {
  for (const f of ['css/tokens.css', 'css/base.css', 'css/app.css', 'css/estilo.css', 'index.html', 'app.js']) {
    const s = read(f);
    assert.ok(!/data-theme/.test(s.replace(/localStorage\.removeItem\('tv-theme'\)/, '')), `${f}: queda data-theme`);
    assert.ok(!/prefers-color-scheme/.test(s), `${f}: prefers-color-scheme`);
    assert.ok(!/backdrop-filter/.test(s), `${f}: backdrop-filter (cristal)`);
  }
  for (const n of ['sh-1', 'sh-2', 'glow-volt', 'glow-cyan']) assert.ok(new RegExp(`--${n}:\\s*none`).test(tokens), `--${n} debe valer none`);
  assert.ok(/color-scheme:\s*light/.test(tokens) && !/color-scheme:\s*dark/.test(tokens));
  for (const f of ['css/base.css', 'css/app.css', 'css/estilo.css']) {
    const s = read(f);
    assert.ok(!/(^|[^-])(linear|radial)-gradient\(/.test(s.replace(/repeating-(linear|radial)-gradient/g, '')), `${f}: degradado (solo se admiten las tramas repeating-* que son datos, como «sin agua»)`);
    // sombras: ninguna con desenfoque; se admiten aros y barras (desenfoque 0), «none» y las variables de sombra, que valen none en tokens.css
    for (const m of s.matchAll(/box-shadow:\s*([^;}]+)[;}]/g)) { const v = m[1].trim(); if (/^(none|var\(--(glow|sh)-)/.test(v)) continue; for (const sh of v.split(/,(?![^(]*\))/)) assert.ok(!/^\s*(inset\s+)?-?[\d.]+(px)?\s+-?[\d.]+(px)?\s+0*[1-9][\d.]*px/.test(sh), `${f}: sombra con desenfoque «${sh.trim()}» (se admiten aros y barras sin desenfoque)`); }
  }
  assert.ok(!/#0B111E/i.test(read('app.js').match(/theme-color[^\n]*/)?.[0] || ''), 'theme-color ya no es marino');
});

test('sin fuentes ni recursos de estilo externos: todo se sirve desde el proyecto', () => {
  for (const f of ['index.html', 'css/base.css', 'css/app.css', 'css/estilo.css', 'css/tokens.css']) {
    const s = read(f);
    assert.ok(!/fonts\.googleapis|fonts\.gstatic|cdn\./i.test(s), `${f}: recurso externo`);
  }
  assert.ok(readdirSync(new URL('../fonts/', import.meta.url)).some((n) => n.startsWith('saira')));
});

test('TactikVelo sigue siendo la marca y Mi roadbook es una vista del Planner', () => {
  for (const f of ['index.html', 'manifest.webmanifest', 'brand.js', 'app.js', 'card.js', 'chuleta.js', 'tubo.js', 'logic.js']) {
    // Solo se admite el nombre de la función en el Planner y sus identificadores de navegación.
    const src = f === 'app.js' ? read(f).replace(/\bpvRoadbook(?:View)?\b|#tp-roadbook\b|'roadbook'|\broadbook:|\b(?:Mi|tu|del|el) roadbook\b|Roadbook y salida/g, '') : read(f);
    assert.doesNotMatch(src, /roadbook/i, f + ' conserva el nombre anterior');
  }
  assert.match(read('app.js'), /Mi roadbook/);
  assert.equal(JSON.parse(read('manifest.webmanifest')).name, 'TactikVelo');
  assert.match(read('brand.js'), /name: 'TactikVelo'/);
});

test('los iconos de línea que usa la interfaz existen y el menú apunta a secciones reales', () => {
  const app = read('app.js');
  const bloqueSvg = app.slice(app.indexOf('const SVG = {'), app.indexOf('const svg = '));
  const claves = new Set([...bloqueSvg.matchAll(/^\s*(?:const SVG = \{)?\s*(\w+):\s*'/gm)].map((m) => m[1]));
  const usados = new Set([...app.matchAll(/\bic\('(\w+)'\)/g)].map((m) => m[1]));
  for (const k of usados) assert.ok(claves.has(k), `falta el icono «${k}» en SVG`);
  // Las secciones siguen existiendo aunque el menú ya no tenga el bloque «Ir a».
  for (const id of ['sec-resumen', 'sec-mapa', 'sec-tiempo', 'sec-avit', 'sec-export', 'sec-compare']) {
    assert.match(app, new RegExp(`id="${id}"`), `no existe la sección ${id}`);
  }
  for (const k of ['reparto', 'hidratos', 'despensa', 'paradas', 'bidones', 'hora', 'totales', 'tomas', 'lista']) {
    assert.match(app, new RegExp(`FA\\('${k}'`), `no existe el bloque ${k}`);
  }
  for (const [id, key] of [['mapcard', 'submapa'], ['profbox', 'subperfil'], ['climbs', 'subclimbs']]) assert.match(app, new RegExp(`id="${id}" data-sec="${key}"`), `no existe el bloque ${id}`);
  assert.doesNotMatch(app, /class="tabbar"/, 'la barra inferior ya no existe');
});

test('plegables: cada «Cerrar esta sección» tiene su sección y el mapa arranca aunque esté cerrado', () => {
  const app = read('app.js');
  for (const m of app.matchAll(/closeBtn\('(\w+)'\)/g)) assert.match(app, new RegExp(`id="sec-${m[1]}"`), `closeBtn('${m[1]}') no tiene sección`);
  const initMap = app.slice(app.indexOf('function initMap()'), app.indexOf('function initMap()') + 600);
  assert.match(initMap, /map\.setView\(/, 'initMap necesita una vista inicial para que invalidateSize funcione');
  assert.match(app.slice(app.indexOf('function renderPlan()'), app.indexOf('function renderPlan()') + 120), /fitted = false/);
  const dm = app.indexOf('function drawMap()');
  assert.match(app.slice(dm, dm + 700), /getContainer\(\)\.clientWidth > 0/);
});

test('bloques plegables de las secciones 4 y 5: FA y FZ cierran bien', () => {
  const app = read('app.js');
  const regiones = [['function planReportHtml(', 'function tomaSheet('], ["id=\"sec-export\"", "id=\"sec-compare\""]];
  for (const [a, b] of regiones) {
    const r = app.slice(app.indexOf(a), app.indexOf(b));
    // El tercer argumento decide si está abierto. Solo el cuarto inicia una nueva secuencia.
    const bloques = [...r.matchAll(/\$\{FA\('[^']+', '[^']+', (?:true|false)(, true)?[,)]/g)];
    const abren = (r.match(/\$\{FA\(/g) || []).length, primeros = bloques.filter(m=>m[1]).length;
    const cierres = (r.match(/\$\{FZ\}/g) || []).length;
    assert.equal(bloques.length, abren, `cada bloque de ${a} debe poder comprobarse`);
    assert.ok(abren >= 2, `faltan bloques en ${a}`);
    assert.ok(primeros >= 1, `al menos un primer bloque en ${a}`);
    assert.equal(cierres, primeros, `cada secuencia debe cerrar en ${a}`);
  }
});

test('el ámbar y el aviso no se pintan como fondo marrón con texto oscuro', () => {
  const css = readFileSync(new URL('../css/estilo.css', import.meta.url), 'utf8');
  for (const m of css.matchAll(/background:\s*var\(--warn\);[^}]*color:\s*(#[0-9a-fA-F]{3,6}|var\(--navy\))/g)) {
    assert.fail('fondo --warn con texto oscuro: ' + m[0]);
  }
});

test('la ficha, la chuleta y la tira de tubo no dibujan emojis ni leen el icono de los alimentos', async () => {
  const { readFile } = await import('node:fs/promises');
  const emoji = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;
  for (const f of ['card.js', 'chuleta.js', 'tubo.js']) {
    const src = await readFile(new URL(`../${f}`, import.meta.url), 'utf8');
    const lineas = src.split('\n').filter((l) => emoji.test(l.replace(/\u2715/g, '')));
    assert.deepEqual(lineas, [], `${f} tiene emojis`);
  }
  for (const f of ['app.js', 'card.js', 'chuleta.js']) {
    const src = await readFile(new URL(`../${f}`, import.meta.url), 'utf8');
    assert.ok(!/\.icon\s*(\}|\|\|)/.test(src), `${f} lee el icono emoji de un alimento`);
  }
  // la interfaz tampoco: solo se permiten los campos de datos `icon: '…'` de los alimentos (compatibilidad con lo guardado)
  for (const f of ['app.js', 'logic.js']) {
    const src = await readFile(new URL(`../${f}`, import.meta.url), 'utf8');
    const lineas = src.split('\n').filter((l) => emoji.test(l.replace(/\u2715/g, '')) && !/\bicon: '/.test(l));
    assert.deepEqual(lineas.map((l) => l.trim().slice(0, 90)), [], `${f} tiene emojis en la interfaz`);
  }
  const card = await readFile(new URL('../card.js', import.meta.url), 'utf8');
  assert.ok(!/invert\(1\)|#0e1626|rgba\(11,17,30/.test(card), 'la ficha conserva el aspecto nocturno');
});
