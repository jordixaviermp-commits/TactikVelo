import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, rm, readFile, writeFile, readdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {publish, publicFiles, checkVersion} from '../tools/publicar.mjs';

const read = p => readFile(new URL('../'+p,import.meta.url),'utf8');
const sw = await read('sw.js');

test('solo se distribuye la aplicación instalable con sus licencias', async t=>{
  const dir=await mkdtemp(join(tmpdir(),'tv-publicacion-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  const info=await publish(dir);
  const output=p=>readFile(join(dir,p),'utf8');
  const release=JSON.parse(await output('release.json'));
  assert.equal(info.version, release.version);
  const names=(await readdir(dir,{recursive:true,withFileTypes:true})).filter(e=>e.isFile());
  assert.equal(names.length,info.count);
  assert.deepEqual(Object.keys(release.files).sort(),[...publicFiles(sw),'404.html'].sort());
  for (const [name,sha] of Object.entries(release.files)) {
    assert.equal(createHash('sha256').update(await readFile(join(dir,name))).digest('hex'),sha,name);
    assert.doesNotMatch(name,/^(?:supabase|docs|tests|tools|garmin|\.github)\//);
  }
  assert.equal((await output('privacy.html')).match(/Cloudflare Pages/g)?.length,2);
  assert.doesNotMatch(await output('privacy.html'),/GitHub Pages/);
  assert.match(await read('privacy.html'),/GitHub Pages/);
  assert.equal(await output('config.js'),await read('config.js'));
  assert.match(await output('_headers'),/max-age=0, must-revalidate/);
  assert.match(await output('_headers'),/geolocation=\(self\)/);
  assert.deepEqual(await publish(dir),info);
  assert.equal((await output('release.json')).trim(),JSON.stringify(release));
  await writeFile(join(dir,'privado.fit'),'prueba');
  await assert.rejects(publish(dir),/Salida no limpia/);
  assert.equal(await output('privado.fit'),'prueba');
});

test('impide mezclar versiones y añadir datos o scripts externos a la entrega',async()=>{
  for (const name of ['../app.js','secreto.fit','rutas.gpx','.env','supabase/clave.js','https://otro.test/externo.js','app.js']) {
    assert.throws(()=>publicFiles(sw.replace("'ejemplo.gpx'",()=>JSON.stringify(name).replaceAll('"',"'"))));
  }
  assert.throws(()=>publicFiles(sw.replace("'index.html',",'')));
  assert.throws(()=>checkVersion(sw,"const APP_VERSION = 'v0';"));
  assert.equal(checkVersion(sw,await read('app.js')),sw.match(/tv-(v\d+)/)[1]);
});
