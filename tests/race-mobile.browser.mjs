import {openExample} from './ventanas.mjs';
import {confirmStrategy} from './strategy-flow.mjs';
import assert from 'node:assert/strict';
import { resolve, sep } from 'node:path';
import { chromium } from 'playwright';

const root = resolve(import.meta.dirname, '..'), base = 'http://localhost/TactikVelo/';
const browser = await chromium.launch(process.env.CHROMIUM_PATH
  ? { executablePath: process.env.CHROMIUM_PATH } : { channel: 'chrome' });
try {
  for (const width of [320,390,1280]) {
    const page = await browser.newPage({ viewport:{width,height:844},serviceWorkers:'block' });
    page.setDefaultTimeout(4500);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/*', req => {
      const url = req.request().url();
      if (!url.startsWith(base)) return req.abort();
      const p = resolve(root,url.slice(base.length) || 'index.html');
      if (!p.startsWith(root+sep)) return req.abort();
      return req.fulfill({ path:p });
    });
    await page.goto(base);
    // Sin red ni coordenadas reales. Se comprueba que la ubicación solo se solicita con un gesto.
    await page.evaluate(async hasEle => {
      const {openRaceMobile} = await import('./race-mobile.js');
      const points = [0,1000,2000,3000].map((d,i)=>({lat:41+i*.008,lon:1+(i%2)*.004,d,ele:i===1?290:200}));
      const stops = [{d:1000,kind:'climb',name:'Coll del Pinar'}, {d:2000,kind:'water',name:'Fuente <img src=x>'}];
      const surface = hasEle ? [{d0:500,d1:1500,cls:'sendero'}] : [];
      const timeline = {t:[0,300000,600000,900000]};
      window.calls = [];
      navigator.geolocation.watchPosition=(ok,fail)=>{
        window.fix = (p) => ok({coords:{latitude:p.lat,longitude:p.lon,accuracy:4},timestamp:Date.now()});
        window.deny = () => fail({code:1});
        window.calls.push('start');
        return 0;
      };
      navigator.geolocation.clearWatch=id=>window.calls.push(id);
      const route = {points,stops,surface,timeline,hasEle,start:new Date(2026,1,1,9,0).getTime(),
        name:'Volta de la vall · Ruta de prueba con un nombre largo'};
      openRaceMobile({route,focusD:1000,onExit:()=>window.calls.push('back')});
    },width!==320);
    const modal = page.locator('#race-mobile[open]');
    await modal.locator('.rm-offline').waitFor();
    assert.ok(await modal.evaluate(el=>el.scrollWidth<=el.clientWidth+1),'Anchura '+width);
    assert.ok(await modal.locator('.rm-map .leaflet-overlay-pane path').count() >= 3);
    const read = modal.locator('.rm-read');
    assert.match(await read.innerText(),/1,0 km/);
    assert.match(await read.innerText(),/09:05/);
    assert.match(await read.innerText(),width===320 ? /Sin altitud/ : /290 m/);
    assert.equal(await modal.locator('.rm-point img').count(),0);
    // La cima sigue en el rutómetro de Race Display. El mapa móvil solo
    // señaliza los puntos útiles para el ciclista y la llegada.
    await modal.locator('[data-rm-fit]').click();
    assert.equal(await modal.locator('.rm-pin.rm-climb').count(),0);
    assert.equal(await modal.locator('.rm-pin.rm-water').count(),1);
    const options = modal.locator('[data-rm-options]');
    await options.click();
    await modal.getByRole('checkbox',{name:/puntos del plan/i}).uncheck();
    assert.equal(await modal.locator('.rm-pin').count(),0);
    await modal.locator('[data-rm-layer=surface]').click();
    assert.match(await modal.locator('.rm-legend').innerText(),width===320 ? /no incluye/ : /Sendero/);
    await page.goBack();
    await modal.locator('.rm-settings').waitFor({state:'hidden'});
    assert.equal(await modal.count(),1,'Atrás cierra solo Ajustes incluso sin GPS');
    assert.equal(await modal.locator('.rm-pin').count(),0);
    assert.match(await modal.locator('.rm-point.rm-water').innerText(),/sin verificar/i);
    await modal.locator('.rm-point.rm-water').click();
    assert.match(await read.innerText(),/2,0 km/);
    await modal.locator('input[type=range]').press('End');
    assert.match(await read.innerText(),/3,0 km/);
    assert.deepEqual(await page.evaluate(()=>window.calls),[]);
    const gps = modal.locator('[data-rm-gps]'), status = modal.locator('.rm-status');
    await gps.click();
    await page.evaluate(()=>window.fix({lat:41.008,lon:1.004}));
    assert.match(await status.innerText(),/Quedan 2,0 km/);
    await options.click();
    assert.match(await modal.locator('.rm-arrival').innerText(),/Llegada orientativa/);
    await options.click();
    // A mitad de un tramo recto sin vértices también hay recorrido.
    await page.evaluate(()=>window.fix({lat:41.012,lon:1.002}));
    assert.match(await status.innerText(),/Quedan 1,5 km/);
    await page.evaluate(()=>window.fix({lat:42,lon:1}));
    assert.match(await status.innerText(),/Fuera del recorrido/);
    assert.ok(await modal.locator('.rm-arrival').evaluate(el=>el.hidden));
    assert.match(await read.innerText(),/1,5 km/);
    await page.evaluate(()=>window.deny());
    assert.match(await status.innerText(),/denegada/);
    assert.equal(await gps.getAttribute('aria-pressed'),'false');
    await gps.click();
    const exit=modal.locator('[data-rm-back]');
    const back=()=>width===320?page.goBack():width===390?page.keyboard.press('Escape'):exit.click();
    await modal.locator('[data-rm-mode="nav"]').click();
    await modal.locator('[data-rm-sheet]').click();
    await options.click();
    await back();
    await modal.locator('.rm-settings').waitFor({state:'hidden'});
    assert.ok(await modal.evaluate(e=>e.classList.contains('rm-expanded')),'la chuleta sigue abierta');
    await back();
    await modal.locator('[data-rm-sheet]').waitFor();
    assert.equal(await gps.getAttribute('aria-pressed'),'true');
    await back();
    await modal.locator('[data-rm-back].is-sure').waitFor();
    assert.deepEqual(await page.evaluate(()=>window.calls),['start',0,'start'],'la confirmación no para el GPS');
    await back();
    await page.locator('#race-mobile').waitFor({state:'detached'});
    assert.deepEqual(await page.evaluate(()=>window.calls),['start',0,'start',0,'back']);
    if (width===390) {
      // Acceso desde la estrategia de la aplicación y desde una cima de su rutómetro.
      await openExample(page);
      await page.locator('[data-act="go"]').click();
      await confirmStrategy(page);
      await page.locator('#homebtn').click();
      await page.locator('[data-act="hub-race"]').click();
      const hub = page.locator('#dialog[open]');
      await hub.locator('[data-act="hub-enruta"]').click();
      await modal.locator('.rm-offline').waitFor();
      assert.match(await read.innerText(),/0,0 km/);
      await modal.locator('[data-rm-back]').click();
      await page.locator('#race-mobile').waitFor({state:'detached'});
      await hub.locator('[data-act="rd-book"]').click();
      const ascent = hub.locator('[data-act="rd-point"]').nth(1);
      const distance = await ascent.getAttribute('data-d');
      assert.ok(Number(distance)>0);
      await ascent.click();
      await modal.locator('.rm-offline').waitFor();
      assert.equal(Number(await modal.locator('input[type=range]').getAttribute('max'))>Number(distance),true);
      assert.ok(Math.abs(Number(await modal.locator('input[type=range]').inputValue())-Number(distance))<1);
      await modal.locator('[data-rm-back]').click();
      await page.locator('#race-mobile').waitFor({state:'detached'});
      assert.ok(await ascent.isVisible());
    }
    assert.deepEqual(errors,[]);
    await page.close();
    console.log('En ruta con el móvil verificado a '+width+' px');
  }
} finally { await browser.close(); }
