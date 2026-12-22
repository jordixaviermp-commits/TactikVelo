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
          ['css/tokens','css/base','css/identidad','vendor/leaflet-1.9.4/leaflet','css/app','css/estilo','css/work-plan','css/race-mobile']
            .map(path=>'<link rel="stylesheet" href="'+path+'.css">').join('') +
          '<script src="vendor/leaflet-1.9.4/leaflet.js"></script><main style="width:90%;max-width:680px;margin:auto"></main>'
      });
      const file = resolve(root, url.slice(base.length));
      return file.startsWith(root+sep) ? r.fulfill({path:file}) : r.abort();
    });
    await page.goto(base);
    await page.evaluate(async () => {
      const {workPlanHtml,workCurve} = await import('./work-plan.js');
      const {predictScenarios} = await import('./logic.js');
      const points = Array.from({length:101},(_,i) => ({
        d:i*100, lat:40+i/1000, lon:2, es:Math.min(Math.max(0,i-60),20)*4
      }));
      const pace = {ftp:245,intent:'tempo'};
      const options = {dwells:[{d:3456,min:8}]};
      const {tl,slow} = predictScenarios(points,pace,options);
      const climbs = [{start:6000,end:8000}];
      document.querySelector('main').innerHTML = workPlanHtml({points,tl,slow,pace,climbs,options});
      window.route = {points,timeline:tl,work:workCurve(points,tl),start:123456789,hasEle:true,
        name:'Volta',stops:[{d:8000,kind:'climb',name:'Coll'}]};
    });
    const planner = page.locator('.tv-work');
    const heading = planner.locator(':scope > summary');
    assert.equal(await planner.evaluate(el=>el.open),false);
    assert.ok(await heading.isVisible());
    assert.match(await heading.textContent(),/kJ previstos.*kJ\/km de media.*Detalles/s);
    assert.ok(await heading.locator('> .planner-note').isVisible());
    assert.equal(await planner.locator('.tv-work-stats').isVisible(),false);
    assert.ok(await heading.evaluate(el=>el.scrollWidth <= el.clientWidth + 1));
    await heading.click();
    assert.equal(await planner.evaluate(el=>el.open),true);
    assert.ok(await planner.locator('.tv-work-stats').isVisible());
    assert.match(await planner.textContent(),/Estrategia por trabajo.*kJ\/km/s);
    await planner.getByText('Comparar ritmos').click();
    await planner.getByText('Trabajo por sectores',{exact:false}).click();
    await planner.locator('.tv-work-sector summary').first().click();
    assert.equal(await planner.locator('.tv-work-case').count(),2);
    assert.ok(await planner.evaluate(el=>el.scrollWidth <= el.clientWidth + 1));
    await heading.focus();
    await heading.press('Enter');
    assert.equal(await planner.evaluate(el=>el.open),false);
    assert.equal(await planner.locator('.tv-work-stats').isVisible(),false);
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
      await modal.locator('[data-rm-back]').click();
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
