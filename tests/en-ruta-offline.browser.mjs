import {openExample} from './ventanas.mjs';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {extname,resolve,sep} from 'node:path';
import {chromium} from 'playwright';
import {confirmStrategy} from './strategy-flow.mjs';

// El servidor solo vive durante la instalación. La segunda apertura se hace
// sin servidor, con el worker real y con la ruta del propio Planner.
const root=resolve(import.meta.dirname,'..');
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css',
  '.svg':'image/svg+xml','.webmanifest':'application/manifest+json','.woff2':'font/woff2'};
const server=createServer(async(req,res)=>{
  try{
    const rel=new URL(req.url,'http://localhost').pathname.slice(1);
    const path=resolve(root,rel||'index.html');
    if(!path.startsWith(root+sep)||rel.includes('..'))throw Error();
    const data=await readFile(path);
    res.writeHead(200,{'Content-Type':types[extname(path)]||'application/octet-stream'});
    res.end(data);
  }catch{res.writeHead(404);res.end()}
});
const browser=await chromium.launch(process.env.CHROMIUM_PATH
  ? {executablePath:process.env.CHROMIUM_PATH} : {channel:'chrome'});
try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base='http://localhost:'+server.address().port+'/';
  const context=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'});
  context.setDefaultTimeout(10000);
  const errors=[];
  context.on('page',p=>p.on('pageerror',err=>errors.push(err.message)));
  let prepare=false,queries=0;
  await context.route('**/*',r=>{
    const url=r.request().url();
    if(url.startsWith(base))return r.continue();
    if(prepare&&url.startsWith('https://overpass-api.de/')&&r.request().method()==='POST'){
      queries++;
      return r.fulfill({headers:{'Access-Control-Allow-Origin':'*'},json:{elements:[
        {type:'way',tags:{highway:'track'},geometry:[{lat:41.91,lon:.19},{lat:41.92,lon:.20}]}
      ]}});
    }
    return r.abort();
  });
  const a=await context.newPage();
  await a.goto(base);
  await a.waitForFunction(()=>navigator.serviceWorker.controller);
  await openExample(a);
  await a.locator('[data-act=go]').click();
  await confirmStrategy(a,{mode:'completa'});
  await a.locator('.pv-board [data-act="er-open"]').click();
  const ride=a.locator('#race-mobile');
  const expected=await ride.locator('[data-rm-row] .rm-label b').allTextContents();
  assert.ok(expected.length>2);
  prepare=true;
  await ride.locator('[data-rm-options]').click();
  await ride.locator('[data-rm-download]').click();
  await ride.locator('.rm-paths').filter({hasText:/Caminos guardados en \d+ de/}).waitFor();
  assert.ok(queries>0);
  prepare=false;
  await a.close();
  await new Promise(resolve=>{server.close(resolve);server.closeAllConnections()});
  assert.equal(server.listening,false);
  await context.route('**/*',r=>r.abort('internetdisconnected'));
  const b=await context.newPage();
  await context.setOffline(true);
  await b.waitForFunction(()=>!navigator.onLine);
  const response=await b.goto(base);
  assert.ok(response.fromServiceWorker());
  assert.equal(await b.evaluate(()=>fetch('./uncached-probe').then(()=>true,()=>false)),false);
  await b.locator('.welcome [data-act=recent]').click();
  await b.locator('[data-act=lib-options]').first().click();
  await b.locator('[data-act=lib-enruta]').first().click();
  const offline=b.locator('#race-mobile');
  await offline.locator('.rm-offline').filter({hasText:/caminos locales/i}).waitFor();
  assert.deepEqual(await offline.locator('[data-rm-row] .rm-label b').allTextContents(),expected);
  await offline.locator('[data-rm-mode=nav]').click();
  assert.ok(await offline.locator('.rm-map .leaflet-overlay-pane path').count()>=3);
  assert.ok(await offline.locator('.rm-offline').isVisible());
  assert.ok(await offline.locator('.rm-elevation svg').isVisible());
  assert.deepEqual(errors,[]);
  console.log('En ruta · apertura sin conexión desde Mis rutas con estrategia, track, perfil y caminos locales');
}finally{
  if(server.listening)server.close();
  await browser.close();
}
