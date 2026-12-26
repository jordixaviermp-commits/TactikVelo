import assert from 'node:assert/strict';
import {resolve, sep} from 'node:path';
import {chromium} from 'playwright';

const root = resolve(import.meta.dirname,'..');
const base = 'http://localhost/TactikVelo/';
const browser = await chromium.launch(process.env.CHROMIUM_PATH
  ? { executablePath:process.env.CHROMIUM_PATH } : { channel:'chrome' });
try {
  for (const width of [320,390,1280]) {
    const page = await browser.newPage({viewport:{width,height:844},serviceWorkers:'block'});
    page.setDefaultTimeout(4500);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/*', r => {
      const url = r.request().url();
      if (!url.startsWith(base)) return r.abort();
      if (url === base) return r.fulfill({
        contentType:'text/html',
        body:'<!doctype html><meta charset="utf-8">' +
          ['css/tokens','css/base','css/identidad','vendor/leaflet-1.9.4/leaflet','css/app','css/estilo','css/race-mobile']
            .map(path=>'<link rel="stylesheet" href="'+path+'.css">').join('') +
          '<script src="vendor/leaflet-1.9.4/leaflet.js"></script><main style="width:90%;max-width:680px;margin:auto"></main>'
      });
      const file = resolve(root, url.slice(base.length));
      return file.startsWith(root+sep) ? r.fulfill({path:file}) : r.abort();
    });
    await page.goto(base);
    await page.evaluate(async () => {
      const {workCurve} = await import('./work-plan.js');
      const {predictScenarios} = await import('./logic.js');
      const points = Array.from({length:101},(_,i) => ({
        d:i*100, lat:40+i/1000, lon:2, es:Math.min(Math.max(0,i-60),20)*4
      }));
      const pace = {ftp:245,intent:'tempo'};
      const options = {dwells:[{d:3456,min:8}]};
      const {tl} = predictScenarios(points,pace,options);
      window.route = {points,timeline:tl,work:workCurve(points,tl),start:123456789,hasEle:true,
        name:'Volta',stops:[{d:8000,kind:'climb',name:'Coll'}]};
    });
    await page.evaluate(async () => {
      const {openRaceMobile} = await import('./race-mobile.js');
      const {workAt} = await import('./work-plan.js');
      const {timeAt} = await import('./logic.js');
      route.strategy = {enabled:true,mode:'kj'};
      route.last = {start:6000,end:8000};
      route.protection = 100;
      route.meals = [3000,6000].map(d => ({
        d, kj:workAt(route.work,d), ms:timeAt(route.points,route.timeline.t,d), label:'Barrita <img src=x>'
      }));
      window.openTest = () => openRaceMobile({route});
      navigator.geolocation.watchPosition = ok => {
        window.fix = () => ok({coords:{latitude:40.03,longitude:2,accuracy:4},timestamp:Date.now()});
        return 2;
      };
      navigator.geolocation.clearWatch = () => {};
      openTest();
    });
    const modal = page.locator('#race-mobile');
    const close = async () => {
      const back=modal.locator('[data-rm-back]'),live=await modal.locator('[data-rm-gps][aria-pressed="true"]').count();
      await back.click();
      await modal.locator('.rm-settings').waitFor({state:'hidden'});
      assert.equal(await modal.count(),1,'Atrás cierra los ajustes');
      if(live){
        assert.ok(await modal.locator('.rm-peek').isVisible(),'sigue visible el punto del perfil');
        await back.click();
        await modal.locator('.rm-peek').waitFor({state:'hidden'});
      }
      await back.click();
      if(live)await modal.locator('[data-rm-back].is-sure').click();
      await modal.waitFor({state:'detached'});
    };
    const settings=modal.locator('[data-rm-options]');
    await settings.click();
    assert.match(await modal.locator('.rm-work').innerText(),/Plan · 0 kJ/);
    assert.match(await modal.locator('.rm-work span').innerText(),/Toma 1 en [0-9]+ kJ/);
    assert.equal(await modal.locator('[data-rm-flag],[data-rm-keep]').count(),0);
    assert.match(await modal.locator('.rm-work span').innerText(),/previstos/);
    assert.match(await modal.locator('.rm-protection').innerText(),/100 kJ/);
    assert.match(await modal.locator('.rm-climbs .rm-climb').innerText(),/kJ/);
    assert.ok(await modal.evaluate(el=>el.scrollWidth <= el.clientWidth + 1));
    await modal.locator('[data-rm-gps]').click();
    await page.evaluate(()=>window.fix());
    assert.match(await modal.locator('.rm-work span').innerText(),/AVISO DE COMIDA/);
    assert.equal(await modal.locator('.rm-work img').count(),0);
    await page.evaluate(()=>window.fix());
    assert.match(await modal.locator('.rm-work span').innerText(),/AVISO DE COMIDA/);
    await settings.click();
    await modal.locator('[type=range]').press('End');
    assert.match(await modal.locator('.rm-km').innerText(),/3,0/);
    await settings.click();
    assert.match(await modal.locator('.rm-work small:first-of-type').innerText(),/Quedan 0 kJ/);
    assert.match(await modal.locator('.rm-work span').innerText(),/Sin más avisos previstos/);
    assert.equal(await page.evaluate(()=>localStorage.length),0);
    await close();
    await page.evaluate(()=>openTest());
    await settings.click();
    assert.match(await modal.locator('.rm-work span').innerText(),/Toma 1 en/);
    await close();
    await page.evaluate(()=>{route.strategy.mode='time';openTest();});
    await settings.click();
    assert.match(await modal.locator('.rm-work span').innerText(),/Toma 1 en [0-9]+ min/);
    await close();
    assert.deepEqual(errors,[]);
    await page.close();
    console.log('Estrategia por trabajo verificada a '+width+' px');
  }
} finally { await browser.close(); }
