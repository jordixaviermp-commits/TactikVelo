import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { newerVersion, readWorkerVersion } from '../app-update.js';
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

test('la versión se compara numéricamente, sin avisos de retroceso', () => {
  assert.equal(newerVersion('v100', 'v99'), true);
  assert.equal(newerVersion('v80', 'v90'), false);
  assert.equal(newerVersion('v90', 'v90'), false);
  assert.equal(newerVersion(null, 'v90'), false);
  assert.equal(newerVersion('invalid', 'v90'), false);
});
test('consulta la versión del worker sin usar almacenamiento', async () => {
  const worker = { postMessage(message, ports) {
    assert.equal(message.type, 'TV_UPDATE_VERSION');
    ports[0].postMessage({ version: 'v90' }); ports[0].close();
  }};
  assert.equal(await readWorkerVersion(worker), 'v90');
  assert.equal(await readWorkerVersion({ postMessage() { throw new Error('offline'); } }), null);
});
const currentVersion = read('sw.js').match(/const CACHE = 'tv-(v\d+)'/)[1];
const previousVersion = 'v'+(Number(currentVersion.slice(1))-1);
function workerContext(version = currentVersion) {
  const listeners = new Map(), messages = [], requested = [];
  let claims = 0, skips = 0;
  const scope = 'https://test.github.io/TactikVelo/';
  const cache = { addAll: async (reqs) => requested.push(...reqs), match: async (key) => key.endsWith('app.js') ? { text:async()=> "const APP_VERSION = '" + version + "';" } : { body: 'cached' } };
  const ctx = vm.createContext({ URL, Request: class { constructor(url,options){ this.url=url; this.options=options; } },
    caches: { open: async()=>cache, keys:async()=>['tv-'+previousVersion,'tv-'+currentVersion,'other-app'], delete:async k=>messages.push(k) },
    fetch: async()=>({body:'network'}), self: { registration:{scope}, location:{origin:'https://test.github.io'}, addEventListener:(type,fn)=>listeners.set(type,fn), clients:{claim:async()=>claims++},skipWaiting:async()=>skips++ }});
  vm.runInContext(read('sw.js'),ctx);
  const event = async (type,extra={}) => {let promise;listeners.get(type)({...extra,waitUntil:p=>{promise=p;},respondWith:p=>{promise=p;}});return promise;};
  return { event,requested,messages,scope,claims:()=>claims,skips:()=>skips };
}
test('instala el paquete completo y espera la confirmación', async()=>{
  const w = workerContext();
  await w.event('install');
  assert.ok(w.requested.some(r=>r.url==='app-update.js' && r.options.cache==='reload'));
  assert.equal(w.skips(),0);
  await w.event('message',{data:{type:'TV_UPDATE_ACTIVATE'},ports:[]});
  assert.equal(w.skips(),1);
  await w.event('activate');
  assert.deepEqual(w.messages,['tv-'+previousVersion]);
  assert.equal(w.claims(),1);
});
test('rechaza una publicación incoherente y conserva el worker anterior',async()=>{
  const w=workerContext(previousVersion);
  await assert.rejects(w.event('install'),/incoherente/);
  assert.equal(w.skips(),0);
  assert.deepEqual(w.messages,[]);
});
test('lee el paquete desde la caché incluso con parámetros, no intercepta otros proyectos',async()=>{
  const w=workerContext();
  assert.equal((await w.event('fetch',{request:{method:'GET',mode:'navigate',url:w.scope+'?v=90'}})).body,'cached');
  assert.equal((await w.event('fetch',{request:{method:'GET',mode:'cors',url:w.scope+'app.js'}})).text instanceof Function,true);
  assert.equal(await w.event('fetch',{request:{method:'GET',mode:'cors',url:'https://test.github.io/otra/app.js'}}),undefined);
  assert.equal(await w.event('fetch',{request:{method:'GET',mode:'cors',url:'https://weather.example/data'}}),undefined);
});
test('la interfaz no fuerza recargas y protege escrituras y vistas en ruta',()=>{
  const ui=read('app-update.js'), app=read('app.js');
  assert.match(ui,/visibilitychange/);
  assert.match(ui,/updateViaCache: 'none'/);
  assert.match(ui,/await beforeReload\(\)/);
  assert.match(app,/await Promise\.all\(\[\.\.\.LIB_PENDING\]\)/);
  assert.match(app,/S\.enruta \|\| S\.raceView/);
  assert.doesNotMatch(ui,/localStorage\.(clear|removeItem)|indexedDB\.deleteDatabase/);
});
