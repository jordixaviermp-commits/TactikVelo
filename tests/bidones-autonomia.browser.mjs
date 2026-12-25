import assert from 'node:assert/strict';
import {resolve, sep} from 'node:path';
import {chromium} from 'playwright';
import {closeSheet,unfold,openExample} from './ventanas.mjs';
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
    await openExample(page);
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
    const sheet=page.locator('#race-mobile[open]');
    const fits=async(locator,name)=>{
      await locator.waitFor();
      assert.ok(await locator.evaluate(el=>{
        const rect=el.getBoundingClientRect();
        return rect.left>=-1 && rect.right<=innerWidth+1 && el.scrollWidth<=el.clientWidth+1;
      }),width+' px · '+name+' sin desbordamiento horizontal');
    };
    if(disabled){
      await board.locator('.pv-sky [data-pv="tiempo"]').first().click();
      const retry=sheet.locator('[data-act="retry"]:visible').first();
      await retry.waitFor();assert.match(await retry.innerText(),/Activar/);
      await retry.click();
      await page.waitForFunction(()=>JSON.parse(localStorage.getItem('tv-ultima'))?.sources?.weather===true);
      await closeSheet(page);
    }
    if(weather)await page.waitForFunction(()=>localStorage.getItem('tv-prevision')!==null);
    const enterWater=async()=>{
      await board.locator('.pv-links [data-pv="f-bidones"]').click();await sheet.waitFor();
      if(!weather&&await sheet.locator('[data-nt-op="start"]:visible').count())await sheet.locator('[data-nt-op="start"]:visible').first().click();
      await sheet.locator('[data-nt-tab="bidones"]').click();await unfold(sheet.locator('.nt-body'));
    };
    const leaveWater=()=>closeSheet(page);
    await enterWater();
    const water=sheet.locator('.nt-body');
    const sweat=water.locator('[data-water-sweat]');
    const rate=water.locator('[data-fuel="mlh"]');
    const compare=water.locator('[data-act="water-compare"]');
    await fits(compare,'Comparar autonomía');
    if(width===320){
      const large=await page.addStyleTag({content:'html {font-size:125%}'});
      await fits(water,'Bidones al 125 %');
      await large.evaluate(el=>el.remove());
    }
    assert.equal(await sweat.locator('option').count(),5);
    assert.ok(await sweat.isVisible() && await rate.isVisible());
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

    // Cada enlace del Planner y de su guía abre algo que cabe y desde lo que se vuelve.
    await page.locator('#menubtn').click();
    const keys=await page.locator('#menu .mn-index details:not(.mn-mine) [data-pv]').evaluateAll(els=>[...new Set(els.map(e=>e.dataset.pv))]);
    await page.locator('#menu [data-act="menu-close"]').click();
    assert.ok(keys.length>=12,keys.join());
    for(const key of keys) {
      await page.locator('#menubtn').click();await page.locator('#menu .mn-index details:not(.mn-mine)').filter({has:page.locator('[data-pv="'+key+'"]')}).locator('summary').click();
      await page.locator('#menu .mn-index details:not(.mn-mine) [data-pv="'+key+'"]').click();
      const page_=page.locator('#top .pv-pagehead [data-pv="back"]'),box=page.locator('#dialog[open]');
      await sheet.or(page_).or(box).first().waitFor();
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false,width+' px · '+key);
      if(await sheet.count()){await fits(sheet,key);await sheet.locator('[data-rm-back]').click();await sheet.waitFor({state:'detached'})}
      else if(await box.count()){await fits(box,key);await box.locator('[data-act="close"]').first().click()}
      else await page_.click();
      await board.waitFor();
    }
    console.log(keys.length+' destinos del Planner con regreso · '+width+' px');
    assert.deepEqual(errors,[]);
    console.log('Bidones, autonomía y regreso al Planner · '+width+' px');
    await page.close();
  }
} finally { await browser.close(); }

