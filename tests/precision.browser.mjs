import {confirmStrategy} from './strategy-flow.mjs';
import assert from 'node:assert/strict';
import {resolve,sep} from 'node:path';
import {chromium} from 'playwright';
import {decodeRacePlan} from '../race-plan.js';
const root=resolve(import.meta.dirname,'..'),origin='http://localhost/TactikVelo/';
const browser=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{channel:'chrome'});
try{
  for(const width of [320,1280]){
    const page=await browser.newPage({viewport:{width,height:844},serviceWorkers:'block'});
    page.setDefaultTimeout(7500);const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',r=>{
      const u=r.request().url();if(!u.startsWith(origin))return r.abort();
      const p=resolve(root,u.slice(origin.length)||'index.html');
      if(!p.startsWith(root+sep))return r.abort();return r.fulfill({path:p});
    });
    await page.goto(origin);
    await page.locator('#file').setInputFiles(resolve(root,'ejemplo.gpx'));
    await page.locator('[data-act=go]').click();
    await confirmStrategy(page);
    await page.locator('.pv-route-title [data-pv=ruta]').click();
    const panel=page.locator('.precision-panel');
    await panel.locator(':scope > summary').click();
    const folds=panel.locator('.engine-fold');
    assert.deepEqual(await folds.evaluateAll(el=>el.map(x=>x.dataset.sec)),['central-study','slow-study','precision-study','road-study','motion-study']);
    assert.match(await folds.first().locator('summary').innerText(),/Automático/i);
    for(const fold of await folds.all()){
      await fold.locator(':scope > summary').click();
      assert.ok(await fold.evaluate(e=>e.scrollWidth<=e.clientWidth+1));
      await fold.locator(':scope > summary').click();
    }
    const time=async sec=>(await panel.locator('[data-sec='+sec+'-study] > summary .planner-note').innerText()).split(' · ')[0];
    const pick=async value=>{
      await panel.locator('[data-act=step-engine]').click();
      if(value)await dialog.locator('[name=scenario][value='+value+']').check();
      else await dialog.locator('[name=automatic]').click();
      if(value)await dialog.locator('button.is-primary[type=submit]').click();
      await dialog.waitFor({state:'hidden'});
    };
    assert.match(await panel.innerText(),/Horquilla orientativa/i);
    await panel.locator('[data-act=precision-pin]').click();
    assert.match(await panel.innerText(),/Plan A fijado/i);
    assert.ok(await panel.evaluate(e=>e.scrollWidth<=e.clientWidth+1));
    await panel.locator('[data-act=precision-unpin]').click();
    assert.doesNotMatch(await panel.innerText(),/Plan A fijado/i);
    const dialog=page.locator('#dialog[open]');
    const choice=dialog.locator('[data-share-reference]'); // Compartir ya no elige motor
    const share=dialog.locator('.share-list');
    const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('tv-ultima')).exp.reference);
    assert.equal(await saved(),undefined);
    const central=await time('central'), motorTime=await time('precision');
    await pick('precision');
    assert.equal(await saved(),'precision');
    assert.equal(await time('central'),central);
    assert.match(await panel.locator('[data-sec=precision-study] > summary').innerText(),/Elegido/i);
    assert.ok(await panel.evaluate(e=>e.scrollWidth<=e.clientWidth+1));
    await page.locator('#change').click();
    assert.equal(await choice.count(),0);
    assert.ok(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    await share.locator('[data-act=fit-menu]').click();
    assert.ok(await dialog.locator('[data-fit-vp]').isChecked());
    assert.ok((await dialog.locator('.race-code-tools').innerText()).includes('Motor GPT-6.3 Astra · '+motorTime.replace(/^0/,'')));
    await dialog.locator('[data-act=llevar]').click();
    await share.locator('[data-act=race-open]').click();
    assert.equal(await dialog.locator('[data-race-mode]').count(),0); // Race Display tampoco elige motor
    const code=await dialog.locator('#race-code-text').inputValue();
    assert.equal(decodeRacePlan(code).total,motorTime.split(':').reduce((n,t)=>n*60+Number(t),0));
    await dialog.locator('.rd-back').click();
    await dialog.locator('[data-act=close]').first().click();
    await page.reload();
    await page.locator('.welcome [data-act=resume]').click();
    await page.locator('#change').click();
    assert.equal(await choice.count(),0);
    assert.equal(await saved(),'precision');
    await dialog.locator('[data-act=close]').click();
    await page.locator('.pv-route-title [data-pv=ruta]').click();
    if(!await panel.evaluate(el=>el.open))await panel.locator(':scope > summary').click();
    await pick('');
    assert.equal(await saved(),undefined);
    assert.equal(await page.evaluate(()=>localStorage.getItem('tv-fit-virtual-partner')),null);
    await panel.locator('[data-act=precision-map]').click();
    await page.locator('#modes [data-mode=precision].on').waitFor();
    assert.match(await page.locator('#legend').innerText(),/Calidad de datos/i);
    assert.ok(await page.locator('#modes').evaluate(e=>e.scrollWidth<=e.clientWidth+1));
    assert.deepEqual(errors,[]);
    await page.close();
    console.log('Precisión, comparador y capa del mapa verificados a '+width+' px');
  }
}finally{await browser.close();}
