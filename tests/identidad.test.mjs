import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const css = path => read(path).replace(/\/\*[\s\S]*?\*\//g, '');
const tokens = css('css/tokens.css');
const identity = css('css/identidad.css');
const families = { '--font': 'Inter', '--font-display': 'Saira', '--mono': 'JetBrains Mono' };

// Solo se inspeccionan las declaraciones simples de las dos hojas de referencia.
function declarations(source) {
  return Object.fromEntries([...source.matchAll(/([\w-]+)\s*:\s*([^;{}]+)(?:;|$)/g)]
    .map(([, name, value]) => [name, value.trim()]));
}
function rule(source, selector) {
  const normalize = s => s.replace(/\s+/g, '');
  const block = [...source.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .find(([, head]) => normalize(head) === normalize(selector));
  assert.ok(block, 'Falta la regla compartida ' + selector);
  return declarations(block[2]);
}
const vars = { ...rule(tokens, ':root'), ...rule(identity, ':root') };
const firstFamily = value => value.split(',')[0].trim().replace(/["']/g, '');

test('La identidad comparte las tres familias y distingue título, texto y magnitud', () => {
  for (const [name, family] of Object.entries(families)) assert.equal(firstFamily(vars[name]), family);
  const title = rule(identity, '.tv-ui :where(.tv-title, .tv-section)');
  assert.match(title.font, /var\(--font-display\)/);
  assert.equal(title['font-stretch'], 'var(--tv-condensed)');
  assert.equal(title['text-transform'], 'none', 'Conservar la escritura de los nombres de ruta');
  assert.match(rule(identity, '.tv-ui').font, /var\(--font\)/);
  const number = rule(identity, '.tv-ui .tv-value');
  assert.match(number.font, /var\(--mono\)/);
  assert.match(number['font-variant-numeric'], /tabular-nums/);
});

test('Escala relativa, espaciado, radios y zonas táctiles de la referencia', () => {
  for (const [role, px] of Object.entries({ title: 26, section: 19, body: 16, label: 14, meta: 13, value: 22 })) {
    const size = vars['--tv-' + role];
    assert.match(size, /^[.\d]+rem$/, role);
    assert.equal(parseFloat(size) * 16, px, role);
  }
  assert.match(vars['--tv-ride'], /^clamp\(\s*4rem\s*,[^,]+,\s*5\.25rem\s*\)$/);
  assert.equal(vars['--tv-condensed'], '78%');
  assert.equal(vars['--tv-radius'], 'var(--r-xs)');
  assert.equal(vars['--r-xs'], '2px');
  assert.equal(vars['--tv-step'], '4px');
  assert.equal(vars['--tv-gap'].replace(/\s/g, ''), 'calc(var(--tv-step)*3)');
  assert.equal(vars['--tv-pad'].replace(/\s/g, ''), 'calc(var(--tv-step)*4)');
  assert.equal(vars['--tv-hit'], '44px');
  assert.equal(rule(identity, '.tv-ui :where(.tv-action, .tv-row)')['min-height'], 'var(--tv-hit)');
  assert.equal(rule(identity, '.tv-ui .tv-notice')['min-height'], 'var(--tv-hit)');
});

function luminance(value) {
  const name = value.match(/^var\((--[\w-]+)\)$/)?.[1];
  assert.ok(name, 'El color debe proceder de una variable compartida: ' + value);
  const hex = vars[name];
  assert.match(hex, /^#[0-9a-f]{6}$/i, name);
  const [r, g, b] = [1, 3, 5].map(i => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4;
  });
  return .2126 * r + .7152 * g + .0722 * b;
}

test('Contraste de texto sobre el fondo real de paneles, acciones y avisos ≥ 4,5:1', () => {
  for (const part of ['', '.tv-panel', '.tv-state', '.tv-notice', '.tv-action.is-primary', '.tv-action.is-navy',
    ...['ok', 'warn', 'error'].map(state => ':is(.tv-state,.tv-notice).is-' + state)]) {
    const { color, background } = rule(identity, '.tv-ui ' + part);
    const [light, dark] = [luminance(color), luminance(background)].sort((a, b) => b - a);
    const ratio = (light + .05) / (dark + .05);
    assert.ok(ratio >= 4.5, (part || '.tv-ui') + ' tiene contraste ' + ratio.toFixed(2) + ':1');
  }
});

test('La demo carga los estilos comunes en orden y evita paletas o familias paralelas', () => {
  const html = read('docs/estilo/index.html').replace(/<!--[\s\S]*?-->/g, '');
  const sheets = [...html.matchAll(/<link\b[^>]*rel=["']stylesheet["'][^>]*>/gi)]
    .map(([tag]) => tag.match(/\bhref=["']([^"']+)["']/i)?.[1]);
  assert.deepEqual(sheets, ['../../css/tokens.css', '../../css/identidad.css', 'demo.css']);
  assert.match(html, /<body\b[^>]*class=["'][^"']*\btv-ui\b/);
  const demo = css('docs/estilo/demo.css');
  assert.doesNotMatch(demo, /@import\b|https?:\/\/fonts\./i);
  for (const [, body] of demo.matchAll(/\{([^{}]*)\}/g)) {
    assert.doesNotMatch(body, /#[\da-f]{3,8}\b|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\s*\(/i,
      'Usa colores de tokens.css o identidad.css');
    for (const [, name, value] of body.matchAll(/([\w-]+)\s*:\s*([^;{}]+)(?:;|$)/g)) {
      if (name.startsWith('--')) assert.ok(!Object.hasOwn(vars, name), 'La demo redefine ' + name);
      if (/^(?:color|background(?:-color)?|fill|stroke|border(?:-.*)?-color|outline-color)$/.test(name)) {
        assert.doesNotMatch(value.trim(), /^(?!(?:inherit|none|initial|unset|transparent|currentColor)$)[a-z]+$/i,
          'Sustituye el color con nombre por el token adecuado: ' + value);
      }
      if (name === 'font-family') {
        assert.ok(Object.values(families).includes(firstFamily(value)) ||
          /^(?:inherit|var\(--(?:font|font-display|mono)\))$/.test(value.trim()), value);
      }
      if (name === 'font') assert.match(value, /\bvar\(--(?:font|font-display|mono)\)|^inherit\s*$/);
    }
  }
});

test('La aplicación carga la identidad compartida en todas las vistas y sin conexión', () => {
  const html = read('index.html');
  assert.match(html, /href="css\/identidad\.css"/);
  assert.ok(html.indexOf('css/identidad.css') > html.indexOf('css/app-update.css'));
  assert.match(read('sw.js'), /['"]css\/identidad\.css['"]/);
});

test('Crear estrategia tiene fila estable y un tamaño de icono explícito, compartidos con la demo',()=>{
 const bar=rule(identity,'.tv-strategy-bar');
 assert.equal(bar.display,'grid');
 assert.match(bar['grid-template-columns'],/minmax\(0, 1fr\)/);
 const action=rule(identity,'.tv-ui.tv-strategy-bar .tv-action');
 assert.equal(action['min-height'],'calc(var(--tv-hit) + var(--tv-step))');
 assert.equal(action['flex-direction'],'row');
 assert.equal(action['align-items'],'center');
 const svg=rule(identity,'.tv-strategy-bar .tv-action > svg');
 assert.equal(svg.width,'20px');assert.equal(svg.height,'20px');
 assert.match(read('docs/estilo/demo.js'),/class="tv-ui tv-strategy-bar"/);
 assert.doesNotMatch(css('css/estilo.css'),/\.dash-tac-copy|\.dash-tac-btn small/);
});
