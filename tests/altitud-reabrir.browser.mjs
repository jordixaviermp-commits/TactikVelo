// Una ruta sin altitud, con plan guardado, vuelve a pedir el relieve al abrirla desde Mis rutas.
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {resolve,sep} from 'node:path';
import {chromium} from 'playwright';

const root=fileURLToPath(new URL('../',import.meta.url)),base='http://localhost/TactikVelo/';
const gpx='<?xml version="1.0"?><gpx version="1.1" creator="prueba"><trk><name>Sin relieve</name><trkseg>'+
  Array.from({length:201},(_,i)=>'<trkpt lat="'+(41.5+i*.001)+'" lon="'+(1.5+i*.001)+'"/>').join('')+'</trkseg></trk></gpx>';
const browser=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{channel:'chrome'});
try {
  const page=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block'});
  page.setDefaultTimeout(15000);
  const errors=[];let online=false,asked=0;
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.href.startsWith(base)){
      const file=resolve(root,url.pathname.slice(12)||'index.html');
      return file.startsWith(resolve(root)+sep)?route.fulfill({path:file}):route.abort();
    }
    if(online&&url.pathname.endsWith('/elevation')){
      asked++;
      return route.fulfill({headers:{'access-control-allow-origin':'*'},json:{elevation:url.searchParams.get('latitude').split(',').map((_,i)=>200+i)}});
    }
    return route.abort();
  });
  await page.goto(base);
  await page.locator('#file').setInputFiles({name:'sin-relieve.gpx',mimeType:'application/gpx+xml',buffer:Buffer.from(gpx)});
  await page.locator('[data-act="go"]').click();
  await page.locator('[data-act="step-completa"]').click();
  await page.locator('[data-act="step-create"]').click();
  await page.locator('.pv-book-launch').click();
  const book=page.locator('#race-mobile[open]'),height=book.locator('.rm-read b');
  await height.filter({hasText:'Sin altitud'}).waitFor();
  await book.locator('[data-rm-back]').click();await book.waitFor({state:'detached'});
  await page.locator('#homebtn').click();
  online=true;
  await page.locator('.welcome [data-act="recent"]').first().click();
  await page.locator('[data-act="lib-options"]').first().click();
  await page.locator('[data-act="lib-book"]').first().click();
  // La altitud llega con Mi roadbook ya abierto: se repinta sin volver a entrar.
  await height.filter({hasText:/^\d+ m$/}).waitFor();
  assert.ok(asked>0);
  assert.deepEqual(errors,[]);
  console.log('Altitud recuperada al reabrir desde Mis rutas');
} finally { await browser.close(); }
