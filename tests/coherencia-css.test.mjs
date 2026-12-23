import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

// Máximos heredados de v89. Reducirlos al migrar un módulo. Una hoja nueva parte de cero.
// Cada par cuenta declaraciones de tipo sin variable común y colores literales, respectivamente.
const legacy = new Map([
  ['analytics.css', [0, 25]],
  ['app.css', [0, 49]],
  ['base.css', [0, 4]],
  ['estilo.css', [0, 185]],
  ['notice-center.css', [0, 12]],
  ['race-event.css', [0, 13]],
  ['race-mobile.css', [0, 4]],
  ['race-sim.css', [0, 1]],
  ['water-map.css', [0, 38]],
  ['water-status.css', [0, 4]],
]);

const inspect = source => {
 const raw = source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/url\((?:[^()"']|"[^"]*"|'[^']*')*\)/gi, '');
 const faces = raw.match(/@font-face\s*{[^}]*}/gi) || [];
 const body = raw.replace(/@font-face\s*{[^}]*}/gi, '');
 const fonts = [...body.matchAll(/(?:^|[;{])\s*(?:font|font-family)\s*:\s*([^;}]+)/gmi)]
   .map(m => m[1].trim()).filter(v => !/(?:var\(--(?:mono|font|font-display)\s*[,)]|^(?:inherit|unset)\b)/i.test(v));
 const colors = body.match(/#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})\b|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\s*\(/gi) || [];
 const redefined = body.match(/--(?:font|mono|font-display|navy|volt|bg|surface|text|muted|line|cyan|tv-[\w-]+)\s*:/g) || [];
 return { fonts, colors, redefined, faces };
};

test('Las hojas de la aplicación reutilizan la paleta y las familias del proyecto', () => {
  const root = new URL('../css/', import.meta.url);
  for (const file of readdirSync(root, { recursive: true })) {
    if (!file.endsWith('.css') || file === 'tokens.css') continue;
    const source = readFileSync(new URL(file.replaceAll('\\', '/'), root), 'utf8');
    const { fonts, colors, redefined, faces } = inspect(source);
    if (file === 'base.css') {
      const families = faces.map(body => body.match(/font-family\s*:\s*([^;}]+)/i)?.[1].trim().replace(/['"]/g, ''));
      assert.deepEqual([...new Set(families)].sort(), ['Inter', 'JetBrains Mono', 'Saira']);
    } else assert.equal(faces.length, 0, file + ' debe reutilizar las fuentes de base.css');
    if (file === 'identidad.css') continue; // Define los roles y se comprueba en identidad.test.mjs.
    const [maxFonts, maxColors] = legacy.get(file) || [0, 0];
    assert.deepEqual(redefined, [], file + ' vuelve a definir variables compartidas');
    assert.ok(fonts.length <= maxFonts, file + ' debe usar --font, --font-display o --mono. Excepciones ' + fonts.length + '/' + maxFonts);
    assert.ok(colors.length <= maxColors, file + ' debe usar la paleta común. Excepciones ' + colors.length + '/' + maxColors);
  }
});

test('Mi roadbook solo organiza: colores, letra y símbolos son los compartidos', () => {
  const css = readFileSync(new URL('../css/hoja-ruta.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(css, /#[0-9a-f]{3,8}\b|rgba?\(|color-mix/i);
  assert.doesNotMatch(css, /font-size:\s*[\d.]/);
  for (const [, value] of css.matchAll(/font:([^;}]+)/g)) assert.match(value, /var\(--tv-[a-z]+\).*var\(--(font|mono|font-display)\)/);
  const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  const book = app.slice(app.indexOf('function rbCourse('), app.indexOf('function pvRoadbookView('));
  for (const shared of ['profileSvg(', 'catLegend()', 'hojaTone(', 'hojaIcon(', 'pvHead(', 'pvStat(']) assert.ok(book.includes(shared), shared);
});
