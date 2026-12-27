// Simula las URL limpias y las redirecciones de Pages con la entrega real.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {mkdtemp, readFile, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {extname, join} from 'node:path';
import {launch} from './detalle.mjs';
import {publish} from '../tools/publicar.mjs';
import {verify} from '../tools/verificar-publicacion.mjs';

const dir=await mkdtemp(join(tmpdir(),'tv-pages-'));
const types={'.html':'text/html; charset=utf-8','.webmanifest':'application/manifest+json',
  '.js':'text/javascript','.css':'text/css','.json':'application/json','.woff2':'font/woff2',
  '.svg':'image/svg+xml','.gpx':'application/gpx+xml','.webp':'image/webp','.png':'image/png'};
let browser,release;
const server=createServer(async (req,res)=>{
  const path=new URL(req.url,'http://localhost').pathname;
  if (path==='/index.html'||path==='/privacy.html') {
    res.writeHead(308,{Location:path==='/index.html'?'/':'/privacy'}).end();
    return;
  }
  const name=path==='/'?'index.html':path==='/privacy'?'privacy.html':path.slice(1);
  if (!Object.hasOwn(release.files,name) && name!=='release.json') return res.writeHead(404).end();
  const data=await readFile(join(dir,name));
  res.writeHead(200,{'Content-Type':types[extname(name)]||'application/octet-stream',
    'Cache-Control':'public, max-age=0, must-revalidate','X-Content-Type-Options':'nosniff'}).end(data);
});
try {
  await publish(dir);
  release=JSON.parse(await readFile(join(dir,'release.json'),'utf8'));
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base='http://localhost:'+server.address().port+'/';
  assert.equal((await verify(base,release)).version,release.version);
  await assert.rejects(verify(base,{...release,version:'v0'}),/inventario/);
  browser=await launch();
  for (const width of [390,1280]) {
    const context=await browser.newContext({viewport:{width,height:844},hasTouch:width<600});
    context.setDefaultTimeout(15000);
    await context.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
    const errors=[];
    const page=await context.newPage();
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(base);
    await page.waitForFunction(()=>navigator.serviceWorker.controller);
    assert.ok((await page.locator('.brandstatic').innerText()).includes(release.version));
    assert.equal(await page.evaluate(async()=> (await fetch('/config.env')).status),404);
    await context.setOffline(true);
    for(const url of ['?origen=prueba','privacy','privacy.html','index.html','']) {
      const response=await page.goto(base+url);
      assert.ok(response.ok() && response.fromServiceWorker(),url);
      if(url.startsWith('privacy')) assert.match(await page.locator('body').innerText(),/Cloudflare Pages/);
      else await page.locator('.hub-toolbar [data-act="file"]').waitFor();
    }
    assert.deepEqual(errors,[]);
    await context.close();
    console.log('Pages · inicio, privacidad y regreso sin conexión a '+width+' px');
  }
} finally {
  await browser?.close();
  server.close();
  await rm(dir,{recursive:true,force:true});
}
