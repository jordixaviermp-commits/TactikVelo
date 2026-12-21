import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path/posix';

const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');

test('TactikVelo: el manifest permite instalarla como app propia', () => {
  const m = JSON.parse(read('manifest.webmanifest'));
  assert.equal(m.display, 'standalone');
  assert.equal(m.scope, './');
  assert.equal(m.id, './');
  assert.equal(m.name, 'TactikVelo');
  assert.equal(m.theme_color.toUpperCase(), '#FFFFFF');
  assert.equal(m.background_color.toUpperCase(), '#F4F6F8');
  assert.equal(m.short_name, 'TactikVelo');
  const sizes = m.icons.map((i) => i.sizes);
  assert.ok(sizes.includes('192x192') && sizes.includes('512x512'));
  assert.ok(m.icons.some((i) => i.purpose === 'maskable'));
  for (const i of m.icons) assert.ok(existsSync(new URL(i.src, root)), `falta ${i.src}`);
});

test('TactikVelo: la página enlaza su manifest, sus iconos y sus hojas de estilo', () => {
  const h = read('index.html');
  assert.match(h, /<link rel="manifest" href="manifest\.webmanifest">/);
  assert.match(h, /apple-touch-icon" href="icons\/apple-touch\.png"/);
  assert.match(h, /apple-mobile-web-app-title" content="TactikVelo"/);
  for (const f of ['css/tokens.css', 'css/base.css', 'css/estilo.css', 'css/app.css', 'icons/mark.svg', 'icons/favicon.svg', 'icons/apple-touch.png']) {
    assert.ok(existsSync(new URL(f, root)), `falta ${f}`);
  }
});

/** Todos los archivos de texto del proyecto salvo lo de terceros. */
function* archivos(dir = '.') {
  for (const n of readdirSync(new URL(`${dir}/`, root))) {
    const p = join(dir, n);
    if (['vendor', 'ejemplo.gpx', 'node_modules', '.git', 'tests'].includes(n)) continue;
    if (statSync(new URL(p, root)).isDirectory()) yield* archivos(p);
    else if (/\.(js|css|html|svg|webmanifest)$/.test(n)) yield p;
  }
}

test('TactikVelo es independiente: ningún archivo sale de la carpeta ni nombra al club', () => {
  const malos = [];
  for (const f of archivos()) {
    const s = read(f);
    const hondo = f.split('/').length - 1;   // niveles de carpeta del archivo: más «../» que eso sale del proyecto
    for (const m of s.matchAll(/(?:(?:src|href|from|import)\s*[=(]?\s*['"]|url\(\s*['"]?)((?:\.\.\/)+)/g)) {
      if (m[1].length / 3 > hondo) malos.push(`${f}: sale del proyecto (${m[1]})`);
    }
    if (/monz[oó]n|club ciclista|cuadrilla|app del club/i.test(s)) malos.push(`${f}: nombra al club`);
  }
  assert.deepEqual(malos, []);
});

test('sin conexión: el service worker guarda todo lo que carga la app', () => {
  const sw = read('sw.js');
  const lista = [...sw.slice(sw.indexOf('const PRECACHE'), sw.indexOf('];', sw.indexOf('const PRECACHE'))).matchAll(/'([^']+)'/g)].map((m) => m[1]).filter((x) => x !== './');
  for (const f of lista) assert.ok(existsSync(new URL(f, root)), `el precache nombra ${f}, que no existe`);
  const norm = (base, rel) => new URL(rel, new URL(base, 'http://x/')).pathname.slice(1);
  const usados = new Set(['index.html']);
  for (const m of read('index.html').matchAll(/(?:src|href)="([^"#?]+)"/g)) if (!/^(https?:)?\/\//.test(m[1])) usados.add(norm('index.html', m[1]));
  const visitados = new Set();
  const js = (f) => { if (visitados.has(f)) return; visitados.add(f); usados.add(f); for (const m of read(f).matchAll(/(?:from|import\()\s*'(\.{1,2}\/[^']+)'/g)) js(norm(f, m[1])); };
  js('app.js');
  for (const f of readdirSync(new URL('css/', root)).filter((x) => x.endsWith('.css'))) for (const m of read(`css/${f}`).matchAll(/url\(\s*['"]?([^'")#?]+)/g)) if (!/^(data:|https?:)/.test(m[1])) usados.add(norm(`css/${f}`, m[1]));
  for (const m of read('vendor/leaflet-1.9.4/leaflet.css').matchAll(/url\(\s*['"]?(images\/[^'")#?]+)/g)) usados.add(`vendor/leaflet-1.9.4/${m[1]}`);
  const m = JSON.parse(read('manifest.webmanifest')); for (const i of m.icons) usados.add(norm('manifest.webmanifest', i.src));
  const faltan = [...usados].filter((f) => !lista.includes(f));
  assert.deepEqual(faltan, [], `faltan en el precache de sw.js: ${faltan.join(', ')}`);
  assert.match(sw, /startsWith\('tv-'\)/, 'solo borra las cachés de TactikVelo');
  assert.match(sw, /cache: 'reload'/, 'el precache salta la caché HTTP');
  assert.match(read('app-update.js'), /sw\.register\('sw\.js',\s*\{\s*updateViaCache:\s*'none'/, 'se registra con ruta relativa y revalida el worker');
});

// La versión visible tiene que identificar la misma entrega que la caché sin conexión.
test('la versión de la interfaz coincide con la versión de la caché', () => {
  const app = read('app.js'), sw = read('sw.js');
  const version = app.match(/const APP_VERSION = '(v[0-9]+)'/);
  assert.ok(version, 'falta una versión de aplicación válida');
  assert.equal(sw.match(/const CACHE = 'tv-(v[0-9]+)'/)?.[1], version[1]);
  assert.match(app, /brandstatic'\)\?\.insertAdjacentHTML\('beforeend', versionHtml\(\)\)/);
  assert.match(app, /menu-top[^\n]*\$\{versionHtml\(\)\}/);
});
