import assert from 'node:assert/strict';
import {resolve, sep} from 'node:path';
import {chromium} from 'playwright';
import {openOldNutrition,openOldWater,openOldPace,openOldRoute,openOldWeather,leaveOld,closeSheet} from './nutri-anterior.mjs';
import {confirmStrategy} from './strategy-flow.mjs';

const root=resolve(import.meta.dirname,'..');
const base='http://localhost/TactikVelo/';

// Ruta de ejemplo con previsión estable. No se consultan servicios externos.
async function installRoutes(page, weather) {
  await page.route('**/*', route => {
    const url=new URL(route.request().url());
    const params=url.searchParams;
    if(weather && url.hostname==='api.open-meteo.com' && params.has('hourly')) {
      const start=Date.parse(params.get('start_date'))/1000;
      const time=Array.from({length:120},(_,i)=>start+3600*i);
      const hourly={time};
      const values={temperature_2m:20,apparent_temperature:20,relative_humidity_2m:50,is_day:1};
      for(const field of params.get('hourly').split(',')) hourly[field]=time.map(()=>values[field]??0);
      return route.fulfill({headers:{'Access-Control-Allow-Origin':'*'},
        json:params.get('latitude').split(',').map(()=>({hourly}))});
    }
    if(!url.href.startsWith(base))return route.abort();
    const relative=url.pathname.slice(new URL(base).pathname.length);
    if(relative==='config.js')return route.fulfill({contentType:'text/javascript',
      body:'export const PACING_URL=null, GARMIN_STORE_ID=null;'});
    const path=resolve(root,relative||'index.html');
    return path.startsWith(root+sep)?route.fulfill({path}):route.abort();
  });
}

const browser=await chromium.launch(process.env.CHROMIUM_PATH?
  {executablePath:process.env.CHROMIUM_PATH}:{channel:'chrome'});
try {
  for(const width of [320,390,768,1280]) {
    const page=await browser.newPage({viewport:{width,height:844},serviceWorkers:'block'});
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    page.setDefaultTimeout(12000);
    const weather=width!==320;
    await installRoutes(page,weather);
    await page.goto(base);
    await page.locator('[data-act="example"]').click();
    await page.locator('[data-act="go"]').click();
    const disabled=width===768;
    if(disabled){
      await page.locator('[data-act="step-data"]').click();
      const form=page.locator('[data-step-panel="data"]');
      await form.locator('input[name="weather"]').uncheck();
      await form.locator('[type="submit"]').click();
    }
    await confirmStrategy(page,{mode:'completa',undo:!weather});
    await page.evaluate(()=>document.fonts.ready);

    const board=page.locator('#top .pv-board');
    const back=async()=>{
      await page.locator('#top [data-pv="back"]').click();
      await board.waitFor();
    };
    const fits=async(locator,name)=>{
      await locator.waitFor();
      assert.ok(await locator.evaluate(el=>{
        const rect=el.getBoundingClientRect();
        return rect.left>=-1 && rect.right<=innerWidth+1 && el.scrollWidth<=el.clientWidth+1;
      }),width+' px · '+name+' sin desbordamiento horizontal');
    };
    if(disabled){
      await board.locator('.pv-sky [data-pv="tiempo"]').first().click();
      await openOldWeather(page);
      const retry=page.locator('#sec-tiempo [data-act="retry"]');
      assert.equal(await retry.textContent(),'Activar previsión');
      assert.equal(await page.locator('#top .besth').count(),0);
      await retry.click();
      await retry.waitFor({state:'hidden'});
      await page.locator('#top .besth').waitFor();
      await page.waitForFunction(()=>JSON.parse(localStorage.getItem('tv-ultima'))?.sources?.weather===true);
      await leaveOld(page);
    }
    if(weather)await page.waitForFunction(()=>localStorage.getItem('tv-prevision')!==null);
    const enterWater=async()=>{await board.locator('.pv-links [data-pv="f-bidones"]').click();await openOldWater(page)};
    const leaveWater=async()=>{await page.locator('#top [data-pv="back"]').click();await closeSheet(page)};
    await enterWater();
    const water=page.locator('.wm-page');
    await water.locator('.wm-map.leaflet-container').waitFor();
    if(!weather)await water.locator('[data-act="feed-on"]').click();
    const plan=water.locator('details.wm-plan');
    const sweat=water.locator('[data-water-sweat]');
    const rate=water.locator('[data-fuel="mlh"]');
    const compare=water.locator('[data-act="water-compare"]');
    await fits(compare,'Comparar autonomía');
    if(width===320){
      const large=await page.addStyleTag({content:'html {font-size:125%}'});
      await fits(water.locator('.pv-priority'),'Resumen de agua al 125 %');
      await fits(water.locator('.wm-autonomy'),'Autonomía al 125 %');
      await large.evaluate(el=>el.remove());
    }
    assert.equal(await sweat.locator('option').count(),5);
    assert.ok(await sweat.isVisible() && await rate.isVisible());
    assert.ok(await water.evaluate(el=>{
      const top=selector=>el.querySelector(selector).getBoundingClientRect().top;
      return top('.wm-plan')<top('[data-act="water-compare"]') &&
        top('[data-act="water-compare"]')<top('.wm-map');
    }), 'El resumen y la comparación preceden al mapa');
    const summary=plan.locator(':scope > summary');
    await summary.click();
    await fits(plan,'Plan de agua');
    await plan.locator('[data-wm="risk"]').click();
    assert.ok(await water.locator('.wm-map').evaluate(el=>document.activeElement===el));
    await summary.click();
    for(const key of ['basic','refills']){
      await water.locator('[data-wm="'+key+'"]').click();
      const section=water.locator('.wm-settings-'+key+'[open]');
      await fits(section,'Acceso desde el resumen a '+key);
      await section.locator(':scope > summary').click();
    }
    const original=[await sweat.inputValue(),await rate.inputValue()];
    const dialog=page.locator('#dialog[open]');
    await compare.press('Enter');
    await fits(dialog,'Comparación');
    const high=dialog.locator('[data-act="water-profile-preview"][data-v="high"]');
    if(weather) {
      await high.click();
      assert.deepEqual([await sweat.inputValue(),await rate.inputValue()],original);
    }
    await dialog.locator('[data-act="close"]').first().click();
    assert.deepEqual([await sweat.inputValue(),await rate.inputValue()],original);
    if(weather) {
      await compare.click();
      await high.click();
      await dialog.locator('[data-act="water-profile-apply"]').click();
      assert.equal(await sweat.inputValue(),'high');
      assert.ok(Number(await rate.inputValue())>Number(original[1]));
    }
    // Agua y sales comparten la misma sudoración y ya no se repiten en Totales.
    const salt=water.locator('[data-sweat-salt]'),sodium=water.locator('[data-fuel="naTarget"]');
    await fits(water.locator('.wm-salts'),'Sales');
    if(weather){
      const before=Number(await sodium.inputValue());
      await salt.selectOption('high');
      assert.ok(Number(await sodium.inputValue())>before,'Con más sal en el sudor sube el sodio');
      await salt.selectOption('normal');
    }
    await sodium.fill('700');
    await sodium.press('Tab');
    await water.locator('[data-act="na-auto"]').click();
    assert.equal(await water.locator('[data-act="na-auto"]').count(),0);
    await rate.fill('615');
    await rate.press('Tab');
    await sweat.selectOption('mediumHigh');
    assert.equal(await rate.inputValue(),'615','El consumo manual se conserva');
    await leaveWater();
    await enterWater();
    assert.equal(await sweat.inputValue(),'mediumHigh');
    assert.equal(await rate.inputValue(),'615');
    await leaveWater();

    const destinations=['ruta','pace','mapcard','profbox','climbs','tiempo','wx-chart','wx-table','wx-kit',
      'f-paradas','f-serv','f-hidratos','f-despensa','sec-avit','f-hora','f-reparto','f-tomas','f-totales',
      'f-lista','roadbook','briefing','sec-export','f-equipo','f-pasa','f-enlace','sec-compare'];
    for(const key of destinations) {
      const shortcut=board.locator('[data-pv="'+key+'"]:visible').first();
      if(await shortcut.isVisible())await shortcut.click();
      else {
        await page.locator('#menubtn').click();
        await page.locator('#menu [data-pv="guide"]').click();
        await page.locator('#dialog .pv-guide [data-pv="'+key+'"]').click();
      }
      const food=['sec-avit','f-hidratos','f-despensa','f-hora','f-reparto','f-tomas','f-totales','f-lista'].includes(key);
      const drink=['f-paradas','f-serv'].includes(key),pace=key==='pace',route=['ruta','mapcard','profbox','climbs'].includes(key),weather=['tiempo','wx-chart','wx-table','wx-kit'].includes(key);
      if(food)await openOldNutrition(page,key);else if(drink)await openOldWater(page,key);else if(pace)await openOldPace(page);else if(route)await openOldRoute(page,key);else if(weather)await openOldWeather(page,key);
      if(key==='roadbook') {
        // Rutómetro se abre como pantalla propia; la hoja completa está en sus opciones.
        const book=page.locator('#race-mobile[open]');
        await fits(book.locator('.rm-view'),'Rutómetro');
        await book.locator('[data-rm-options]').click();
        await book.locator('[data-rm-link="roadbook"]').click();
      }
      await fits(page.locator('.pv-priority:visible').first(),key);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false,width+' px · '+key);
      if(food||drink||pace||route||weather){await page.locator('#top [data-pv="back"]').click();await closeSheet(page)}
      else await back();
    }
    console.log('27 vistas del Planner con resumen y regreso · '+width+' px');
    assert.deepEqual(errors,[]);
    console.log('Bidones, autonomía y regreso al Planner · '+width+' px');
    await page.close();
  }
} finally { await browser.close(); }

