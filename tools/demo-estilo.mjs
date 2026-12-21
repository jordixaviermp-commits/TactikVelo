// node tools/demo-estilo.mjs [destino.html] · Sin servidor ni dependencias externas.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const demo = resolve(root, 'docs/estilo');
const output = resolve(process.argv[2] || 'TactikVelo-Demo-Estilo.html');
const read = file => readFileSync(file, 'utf8');
const data = (file, mime) => 'data:' + mime + ';base64,' + readFileSync(file).toString('base64');
const icon = data(resolve(root, 'icons/mark.svg'), 'image/svg+xml');
const index = resolve(demo, 'index.html');
if (!/\.html?$/i.test(output) || output.toLowerCase() === index.toLowerCase()) {
  throw new Error('Elige un archivo HTML distinto de la página fuente.');
}

let html = read(index);
function inline(tag, content) {
  if (!html.includes(tag)) throw new Error('Falta en la demo: ' + tag);
  // El contenido puede incluir secuencias como $& y $' en las plantillas de JS.
  html = html.replace(tag, () => content);
}

const fonts = new Set();
for (const href of ['../../css/tokens.css', '../../css/identidad.css', 'demo.css']) {
  const file = resolve(demo, href);
  const css = read(file).replace(/url\(\s*(['"]?)(\.\.\/\.\.\/fonts\/[\w.-]+\.woff2)\1\s*\)/gi,
    (_, quote, url) => {
      fonts.add(url);
      return 'url("' + data(resolve(dirname(file), url), 'font/woff2') + '")';
    });
  inline('<link rel="stylesheet" href="' + href + '">', '<style>\n' + css + '\n</style>');
}
if (fonts.size < 3) throw new Error('Faltan fuentes locales de la demo.');

for (const src of ['graficos.js', 'demo.js']) {
  const js = read(resolve(demo, src)).replace(/<\/script/gi, () => '<\\/script');
  inline('<script src="' + src + '"></script>', '<script>\n' + js + '\n</script>');
}
html = html.replaceAll('../../icons/mark.svg', () => icon);

const licenses = ['Inter', 'Saira', 'JetBrainsMono'].map(name =>
  read(resolve(root, 'fonts/LICENSE-' + name + '.txt'))).join('\n\n');
inline('</body>', '<script type="text/plain" id="licencias-fuentes">\n' + licenses + '\n</script>\n</body>');
writeFileSync(output, html, 'utf8');
console.log(output);
