// Entrega reproducible para Pages. Solo recursos del planificador y licencias.
import { readFile, mkdir, writeFile, readdir, lstat } from 'node:fs/promises';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';

const root = fileURLToPath(new URL('../', import.meta.url));
const notices = ['LICENSE', 'fonts/LICENSE-Inter.txt', 'fonts/LICENSE-JetBrainsMono.txt',
  'fonts/LICENSE-Saira.txt', 'vendor/leaflet-1.9.4/LICENSE'];
const asset = /^(?:[a-z0-9-]+\.js|lib\/[a-z0-9-]+\.js|css\/[a-z0-9-]+\.css|icons\/[a-z0-9-]+\.(?:svg|png|webp)|fonts\/[a-zA-Z0-9-]+\.woff2|vendor\/leaflet-[\d.]+\/(?:leaflet\.(?:js|css)|images\/[a-z0-9-]+\.png)|index\.html|privacy\.html|manifest\.webmanifest|ejemplo\.gpx)$/;
const headers = '/*\n  Cache-Control: public, max-age=0, must-revalidate\n  X-Content-Type-Options: nosniff\n  X-Frame-Options: DENY\n  Referrer-Policy: strict-origin-when-cross-origin\n  Permissions-Policy: geolocation=(self), camera=(), microphone=()\n';
const digest = data => createHash('sha256').update(data).digest('hex');

export function publicFiles(sw) {
  const list = sw.match(/const PRECACHE = \[([\s\S]*?)\];/)?.[1];
  if (!list || !/^\s*'[^']+'(?:\s*,\s*'[^']+')*\s*,?\s*$/.test(list)) throw Error('Revisar el formato de PRECACHE.');
  const names = [...list.matchAll(/'([^']+)'/g)].map(m => m[1]);
  if (new Set(names).size !== names.length) throw Error('Recurso repetido en la caché.');
  for (const name of names) {
    if (name !== './' && (!asset.test(name) || name === 'sw.js')) throw Error('Recurso no autorizado en PRECACHE: '+name);
  }
  for (const name of ['./','index.html','app.js','config.js','manifest.webmanifest','privacy.html','edge-sync.js']) {
    if (!names.includes(name)) throw Error('Falta '+name);
  }
  return ['sw.js', ...names.filter(n=>n!=='./'), ...notices];
}

export function checkVersion(sw, app) {
  const version = sw.match(/const CACHE = 'tv-(v\d+)'/)?.[1];
  if (!version || !app.includes("const APP_VERSION = '"+version+"';")) throw Error('Versión incoherente entre app y caché.');
  return version;
}

// El aviso del sitio de GitHub sigue describiendo su propio alojamiento.
function hostedPrivacy(original) {
  const pattern = /<a href="https:\/\/docs\.github\.com\/en\/site-policy\/privacy-policies\/github-general-privacy-statement">GitHub Pages<\/a>/g;
  if ((original.match(pattern) || []).length !== 2) throw Error('Revisar el alojamiento en la política de privacidad (ES/EN).');
  return original.replace(pattern, '<a href="https://www.cloudflare.com/privacypolicy/">Cloudflare Pages</a>');
}

export async function publish(output=join(root,'dist')) {
  output = resolve(output);
  const sw = await readFile(join(root,'sw.js'),'utf8');
  const files = publicFiles(sw);
  const bytes = new Map();
  for (const name of files) {
    let path = root;
    for (const part of name.split('/')) {
      path = join(path, part);
      if ((await lstat(path)).isSymbolicLink()) throw Error('Enlace simbólico en '+name);
    }
    const data = await readFile(path);
    if (!data.length || data.length > 25*1024*1024) throw Error('Tamaño no válido de '+name);
    bytes.set(name, name==='privacy.html' ? Buffer.from(hostedPrivacy(data.toString())) : data);
  }
  const version = checkVersion(sw, bytes.get('app.js').toString());
  const config = bytes.get('config.js').toString();
  if (!/publishableKey:\s*'sb_publishable_[\w-]+'/.test(config) || /sb_secret_|service_role|pilot:\s*true|beta:\s*true|enabled:\s*false/i.test(config)) {
    throw Error('Revisar configuración pública antes de publicar.');
  }
  // Sin 404.html, Pages sirve la portada incluso si falta un módulo.
  bytes.set('404.html', Buffer.from('<!doctype html><html lang="es"><meta charset="utf-8"><title>TactikVelo</title><p>Esta dirección no existe. <a href="/">Abrir TactikVelo</a></p></html>\n'));
  bytes.set('_headers', Buffer.from(headers));
  const inventory = {version, files: Object.fromEntries([...bytes].filter(([p])=>p!=='_headers').map(([p,b])=>[p,digest(b)]))};
  bytes.set('release.json',Buffer.from(JSON.stringify(inventory)+'\n'));

  // La compilación no borra carpetas ajenas ni arrastra archivos de otra entrega.
  await mkdir(output,{recursive:true});
  if ((await lstat(output)).isSymbolicLink()) throw Error('Directorio de salida no válido.');
  const prior = await readdir(output,{recursive:true,withFileTypes:true});
  for (const entry of prior) {
    const name=join(entry.parentPath,entry.name).slice(resolve(output).length+1).replaceAll('\\','/');
    if (entry.isSymbolicLink() || !entry.isDirectory() && (!entry.isFile() || !bytes.has(name))) throw Error('Salida no limpia: '+name);
  }
  for (const [name,data] of bytes) {
    const file = join(output,name);
    await mkdir(dirname(file),{recursive:true});
    await writeFile(file,data);
  }
  return {version, count:bytes.size, size:[...bytes.values()].reduce((s,b)=>s+b.length,0)};
}

if (process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  execFileSync(process.execPath,['--test','tests/pwa.test.mjs','tests/privacy-sw.test.mjs','tests/app-update.test.mjs','tests/publicacion.test.mjs'],{cwd:root,stdio:'inherit'});
  const info=await publish();
  console.log('TactikVelo '+info.version+' · '+info.count+' archivos · '+info.size+' bytes');
}
