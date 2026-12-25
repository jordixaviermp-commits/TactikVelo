import {confirmStrategy} from './strategy-flow.mjs';
import assert from 'node:assert/strict';
import { resolve, sep } from 'node:path';
import { chromium } from 'playwright';
import {openOldNutrition,openOldWater,openOldPace,openOldRoute,openOldWeather,closeSheet} from './nutri-anterior.mjs';

// Recorre la aplicación real, no el prototipo. Ruta ficticia, sin red ni GPS.
const root=resolve(import.meta.dirname,'..');
const base='http://localhost/TactikVelo/';
const browser=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{channel:'chrome'});
try{
  for(const width of [320,390,1280]){
    const page=await browser.newPage({viewport:{width,height:844},serviceWorkers:'block'});
    await page.route('**/*',route=>{
      const url=route.request().url();
      if(!url.startsWith(base))return route.abort();
      const path=resolve(root,new URL(url).pathname.slice(new URL(base).pathname.length)||'index.html');
      return path.startsWith(root+sep)?route.fulfill({path}):route.abort();
    });
    await page.route('**/config.js',route=>route.fulfill({contentType:'text/javascript',body:'export const PACING_URL=null, GARMIN_STORE_ID=null;'}));
    await page.goto(base);
    const dialog=page.locator('#dialog');
    const title=page.locator('#welcome-title');
    await title.waitFor();
    await page.evaluate(()=>document.fonts.ready);
    const role=el=>{const s=getComputedStyle(el);return {family:s.fontFamily.split(',')[0].replace(/["']/g,''),stretch:s.fontStretch,size:s.fontSize,weight:s.fontWeight}};
    const primary=await title.evaluate(role);
    assert.equal(primary.family,'Saira');assert.equal(primary.stretch,'78%');
    const checkTitle=async(locator,name)=>{
      await locator.first().waitFor({state:'visible'});
      let s;
      for(let attempt=0;attempt<5;attempt++){
        s=await locator.first().evaluate(role);
        if(s.family)break;
        await page.waitForTimeout(100);
      }
      assert.deepEqual(s,primary,`${width}px: título ${name}`);
    };
    const checkClose=async()=>{
      const button=dialog.locator(':is(.dlg,.setup-dialog) > h3 .linkbtn[data-act="close"]').first();
      await button.waitFor();
      const s=await button.evaluate(el=>{const c=getComputedStyle(el),b=el.getBoundingClientRect();return {family:c.fontFamily.split(',')[0].replace(/["']/g,''),radius:c.borderRadius,border:c.borderTopWidth,width:b.width,height:b.height};});
      assert.equal(s.family,'Inter');assert.equal(s.radius,'2px');assert.equal(s.border,'1px');assert.ok(s.width>=44&&s.height>=44,`${width}px: cierre táctil`);
      await button.click();assert.equal(await dialog.evaluate(el=>el.open),false);
    };
    for(const action of ['rider-edit','garage-open','recent','hub-race']){
      if(action==='rider-edit'||action==='garage-open'){
        await page.locator('#accountbtn').click();
        await dialog.locator('[data-act="'+action+'"]').click();
      }else await page.locator('.welcome [data-act="'+action+'"]').click();
      await checkTitle(dialog.locator(':is(.dlg,.setup-dialog) > h3'),action);
      await checkClose();
    }
    await page.locator('[data-act="example"]').click();
    await checkTitle(page.locator('.setup-title h2'),'Nueva ruta');
    await page.locator('[data-act="go"]').click();
    await checkTitle(page.locator('#strategy-step-title'),'Vamos a crear tu TactikVelo');
    await confirmStrategy(page,{mode:'completa'});
    const board=page.locator('.pv-board');await board.waitFor();
    await checkTitle(page.locator('.pv-intro h2'),'Planner');
    await page.locator('#menubtn').click();
    const menu=page.locator('#menu');
    const section=await menu.locator('.menu-cal-head h3').evaluate(role);assert.equal(section.family,'Saira');assert.equal(section.stretch,'78%');
    await menu.locator('[data-act="menu-close"]').click();
    const back=async()=>{await page.locator('#top [data-pv="back"]').click();await board.waitFor();};
    const visited=new Set();
    for(const dest of ['pace','ruta','profbox','tiempo','f-paradas','sec-avit','roadbook','briefing']){
      await board.locator('[data-pv="'+dest+'"]:visible').first().click();
      if(dest==='roadbook'){
        const book=page.locator('#race-mobile[open]');
        await book.waitFor();
        await book.locator('[data-rm-options]').click();await book.locator('[data-rm-link="roadbook"]').click();
      }
      const old={'sec-avit':openOldNutrition,'f-paradas':openOldWater,pace:openOldPace,ruta:openOldRoute,profbox:openOldRoute,tiempo:openOldWeather}[dest];
      if(old)await old(page,dest);
      await checkTitle(page.locator('.pv-pagehead h2'),dest);
      visited.add(dest);
      const tabs=await page.locator('#top .pv-local [data-pv]:visible').evaluateAll(nodes=>nodes.map(el=>el.dataset.pv));
      for(const tab of tabs){if(visited.has(tab))continue;await page.locator('#top .pv-local [data-pv="'+tab+'"]').click();await checkTitle(page.locator('.pv-pagehead h2'),tab);visited.add(tab);}
      if(old){await page.locator('#top [data-pv="back"]').click();await closeSheet(page)}else await back();
    }
    await page.locator('#change').click();
    await checkTitle(dialog.locator('.dlg > h3'),'Compartir');
    await dialog.locator('[data-act="race-open"]').click();
    await checkTitle(dialog.locator('.race-dlg > h3'),'Preparar Garmin');
    await dialog.locator('[data-act="race-back"]').click();
    await checkClose();
    await page.locator('#homebtn').click();await title.waitFor();
    await page.locator('[data-act="hub-analytics"]').click();
    await checkTitle(dialog.locator('.an-heading h2'),'Analytics');
    assert.ok(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth+2),`${width}px: Analytics sin desbordamiento`);
    console.log(`Continuidad visual real: ${width}px, ${visited.size} destinos del Planner y diálogos de inicio/Garmin/Analytics.`);
    await page.close();
  }
}finally{await browser.close()}
