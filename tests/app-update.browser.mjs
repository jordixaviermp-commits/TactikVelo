import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { chromium } from 'playwright';

const root=resolve(import.meta.dirname,'..');
const swSource=await readFile(resolve(root,'sw.js'),'utf8');
const baseVersion=Number(swSource.match(/const CACHE = 'tv-v(\d+)'/)[1]);
let version=baseVersion;
// Aislamos el ciclo real del worker y el aviso, sin datos ni llamadas externas.
const server=createServer(async(req,res)=>{
  try {
    const path=resolve(root,'.'+new URL(req.url,'http://localhost').pathname.replace(/\/$/,'/index.html'));
    if(!path.startsWith(root+sep)){res.writeHead(403).end();return;}
    const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.webmanifest':'application/manifest+json'};
    let body;
    if(path===resolve(root,'app.js')) body="import { setupAppUpdates } from './app-update.js';\nconst APP_VERSION = 'v"+version+"';\ndocument.querySelector('.brandstatic').append(APP_VERSION);window.fixtureVersion=APP_VERSION;setupAppUpdates({version:APP_VERSION,beforeReload:async()=>window.blockUpdate?'Espera a que termine el guardado.':null});";
    else if(path===resolve(root,'sw.js')) body=swSource.replace("const CACHE = 'tv-v"+baseVersion+"'","const CACHE = 'tv-v"+version+"'");
    else body=await readFile(path);
    res.writeHead(200,{'Content-Type':mime[extname(path)]||'application/octet-stream','Cache-Control':'no-store'}).end(body);
  }catch{res.writeHead(404).end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
let browser;
try {
  browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{channel:'chrome'}),headless:true});
  const context=await browser.newContext({viewport:{width:320,height:740}});
  const page=await context.newPage();
  await page.goto(origin);
  await page.waitForFunction(()=>navigator.serviceWorker.controller!==null);
  await page.evaluate(()=>localStorage.setItem('tv-test-update','dato conservado'));
  assert.equal(await page.locator('#app-update').isHidden(),true);
  version++;
  await page.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration();await r.update();});
  const notice=page.locator('#app-update');
  await notice.waitFor({state:'visible',timeout:30000});
  assert.match(await notice.innerText(),new RegExp('v'+version));
  assert.equal(await page.evaluate(()=>window.fixtureVersion),'v'+baseVersion);
  assert.ok(await notice.evaluate(el=>{
    const rect=el.getBoundingClientRect();
    return rect.left>=0&&rect.right<=innerWidth&&rect.top>=0&&rect.bottom<=innerHeight&&el.scrollWidth<=el.clientWidth+1;
  }), 'aviso legible y dentro de la pantalla móvil');
  await page.evaluate(()=>{window.blockUpdate=true;});
  await page.locator('#app-update-now').click();
  await page.getByText('Espera a que termine el guardado.').waitFor();
  assert.equal(await page.evaluate(()=>window.fixtureVersion),'v'+baseVersion);
  await page.evaluate(()=>{window.blockUpdate=false;});
  await page.locator('#app-update-now').click();
  await page.waitForFunction(v=>window.fixtureVersion==='v'+v,version);
  assert.equal(await page.evaluate(()=>localStorage.getItem('tv-test-update')),'dato conservado');
  await context.setOffline(true);
  await page.reload();
  await page.waitForFunction(v=>window.fixtureVersion==='v'+v,version);
  await context.close();
  console.log('Actualización PWA real: aviso, protección de guardado, datos intactos y reapertura offline.');
}finally{await browser?.close();server.close();}
