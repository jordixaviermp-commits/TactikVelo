import assert from 'node:assert/strict';
import { resolve, sep } from 'node:path';
import { chromium } from 'playwright';
import { decodeRacePlan } from '../race-plan.js';
import { decodeDisplay } from '../display-studio.js';

// Página aislada, sin GPS, red, portapapeles ni envío real al sistema.
const root=resolve(import.meta.dirname,'..');
const base='http://localhost/TactikVelo/';
const browser=await chromium.launch(process.env.CHROMIUM_PATH
  ? {executablePath:process.env.CHROMIUM_PATH} : {channel:'chrome'});
try{
  for(const width of [320,390,1280]){
    const page=await browser.newPage({viewport:{width,height:844},serviceWorkers:'block'});
    const errors=[];
    page.on('pageerror',err=>errors.push(err.message));
    await page.route('**/*',route=>{
      const url=route.request().url();
      if(!url.startsWith(base))return route.abort();
      const file=resolve(root,new URL(url).pathname.slice(new URL(base).pathname.length)||'index.html');
      return file.startsWith(root+sep)?route.fulfill({path:file}):route.abort();
    });
    await page.addInitScript(()=>{
      window.shared=[];
      Object.defineProperty(navigator,'share',{configurable:true,value:async data=>{
        if(window.failShare)throw new DOMException('Prueba',window.failShare);
        window.shared.push(data);
      }});
      Object.defineProperty(navigator,'clipboard',{value:{writeText:async()=>{throw Error('Prueba');}}});
    });
    await page.goto(base);
    await page.locator('[data-act="example"]').click();
    await page.locator('[data-act="go"]').click();
    await page.locator('#change').click();
    await page.locator('#dialog [data-act="race-open"]').click();
    const panel=page.locator('#dialog .race-dlg');
    const field=panel.locator('#studio-code'), codes=panel.locator('[data-act="rd-share-codes"]');
    const manual=panel.locator('#rd-share-manual textarea');
    const planCode=await panel.locator('#race-code-text').inputValue(), plan=decodeRacePlan(planCode);
    const first=await field.inputValue();
    assert.ok(first.startsWith('TD2'+plan.id));
    assert.ok(decodeDisplay(first,plan).profile.length);
    const canvas=panel.locator('#rd-start-image canvas');
    await canvas.waitFor();
    assert.ok((await canvas.getAttribute('aria-label')).includes('TV'+plan.id));
    assert.ok(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    assert.ok(await panel.locator('[data-act="studio-copy"]').evaluate(el=>el.getBoundingClientRect().bottom<=innerHeight));
    if(process.env.STUDIO_SCREENSHOTS)await page.screenshot({path:process.env.STUDIO_SCREENSHOTS+'/prepare-'+width+'.png'});
    assert.deepEqual(await page.evaluate(()=>window.shared),[]);
    await codes.click();
    const [payload]=await page.evaluate(()=>window.shared);
    assert.deepEqual(payload.text.split('\n\n').filter(line=>/^(TV1|TD[12])/.test(line)),[planCode,first]);
    assert.equal(payload.files,undefined);
    await panel.locator('#studio-terrain-format').uncheck();
    const legacy=await field.inputValue();
    assert.ok(legacy.startsWith('TD1'+plan.id));
    await page.evaluate(()=>window.failShare='AbortError');
    await codes.click();
    assert.equal(await manual.isVisible(),false);
    await page.evaluate(()=>window.failShare='NotAllowedError');
    await codes.click();
    assert.ok((await manual.inputValue()).includes(legacy));
    assert.ok(!(await manual.inputValue()).includes(first));
    await panel.locator('#studio-terrain-format').check();
    assert.equal(await manual.isVisible(),false);
    assert.equal(await manual.inputValue(),'');
    await page.evaluate(()=>delete navigator.share);
    await codes.click();
    assert.ok((await manual.inputValue()).includes(first));
    await panel.locator('[data-act="studio-copy"]').click();
    assert.ok(await field.evaluate(el=>el.selectionStart===0&&el.selectionEnd===el.value.length));
    assert.ok(await panel.locator('#studio-code-status').isVisible());
    await panel.locator('[data-act="race-copy"]').click();
    assert.equal(await panel.locator('#studio-code-status').isVisible(),false);
    assert.ok(await panel.locator('#race-copy-status').isVisible());
    assert.equal(await panel.locator('#race-code-text').inputValue(),planCode);
    assert.deepEqual(errors,[]);
    await page.close();
    console.log('Preparación Garmin verificada a '+width+' px');
  }
}finally{
  await browser.close();
}
