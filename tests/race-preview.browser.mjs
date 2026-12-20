import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import html from '../tools/race-preview/build.cjs';

// El programa debe funcionar sin red incluso al importar los dos textos.
export async function checkRacePreview(browser) {
  const example = name => readFile(new URL('../garmin/race-display/ejemplo/'+name,import.meta.url),'utf8');
  for(const width of [360,1280]){
    const context=await browser.newContext({viewport:{width,height:844},offline:true});
    try{
      const page=await context.newPage();
      const errors=[];
      page.on('pageerror',error=>errors.push(String(error)));
      await page.setContent(html);
      const screen=page.locator('#field');
      await page.waitForFunction(()=>document.querySelector('#field').getAttribute('aria-label').includes('DEMO 60X'));
      await page.evaluate(()=>document.fonts.ready);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      await page.locator('[data-scene="2"]').click();
      assert.match(await screen.getAttribute('aria-label'),/RETRASADO/);
      await page.locator('[data-mode="1"]').click();
      await page.locator('#tv').fill(await example('plan-TV1.txt'));
      await page.locator('#td').fill(await example('pantalla-TD2.txt'));
      await page.locator('#load').click();
      await page.waitForFunction(()=>document.querySelector('#field').getAttribute('aria-label').includes('SIM 60X'));
      await page.locator('#reset').click();
      assert.equal(await page.locator('#now').textContent(),'0:00:00');
      assert.deepEqual(errors,[]);
    }finally{await context.close();}
  }
}
