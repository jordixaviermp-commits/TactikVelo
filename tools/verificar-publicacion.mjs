// Compara la web ya servida con la revisión de confianza, sin abrir cuentas.
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {publish} from './publicar.mjs';

export async function verify(base, release) {
  const origin=new URL(base);
  if (origin.username || origin.password || origin.href!==origin.origin+'/' ||
      !(origin.protocol==='https:' || origin.protocol==='http:' && ['localhost','127.0.0.1'].includes(origin.hostname))) {
    throw Error('Indica la URL HTTPS de la raíz del sitio.');
  }
  async function get(name) {
    const response=await fetch(new URL(name,origin),{redirect:'error',cache:'no-store',signal:AbortSignal.timeout(20000)});
    if (response.status!==200) throw Error(name+' · HTTP '+response.status);
    return response;
  }
  const remote=await (await get('release.json')).json();
  if (JSON.stringify(remote)!==JSON.stringify(release)) throw Error('El inventario publicado no coincide con esta revisión.');
  const todo=Object.entries(release.files).filter(([p])=>p!=='404.html');
  const count=todo.length;
  async function check() {
    while(todo.length){
      const [name,sha]=todo.shift();
      const r=await get(name==='index.html'?'':name==='privacy.html'?'privacy':name);
      if (name==='sw.js' && (!/javascript/.test(r.headers.get('content-type')||'') ||
         !/must-revalidate/.test(r.headers.get('cache-control')||''))) throw Error('Revisar el tipo y la caché del service worker.');
      const actual=createHash('sha256').update(new Uint8Array(await r.arrayBuffer())).digest('hex');
      if (actual!==sha) throw Error('Contenido distinto en '+name);
    }
  }
  await Promise.all(Array.from({length:4},check));
  const missing=await fetch(new URL('tactikvelo-archivo-ausente.js',origin),{redirect:'error',signal:AbortSignal.timeout(10000)});
  if (missing.status!==404) throw Error('El servidor no indica que falta un archivo.');
  return {version:release.version,count};
}

if (process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  const dir=await mkdtemp(join(tmpdir(),'tv-verificar-'));
  try {
    await publish(dir);
    const release=JSON.parse(await readFile(join(dir,'release.json'),'utf8'));
    const info=await verify(process.argv[2],release);
    console.log('TactikVelo '+info.version+' · '+info.count+' recursos comprobados');
  } finally {await rm(dir,{recursive:true,force:true});}
}
