import {confirmStrategy} from './strategy-flow.mjs';
import assert from 'node:assert/strict';
import {resolve,sep} from 'node:path';
import {chromium} from 'playwright';
import {openAnalysis,closeSheet} from './ventanas.mjs';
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
    const panel=await openAnalysis(page);
    // Ruta explica el motor del plan. El automático usa dos: el Central y el margen del Conservador.
    const secs=()=>panel.locator('.engine-fold').evaluateAll(el=>el.map(x=>x.dataset.sec));
    assert.deepEqual(await secs(),['central-study','slow-study']);
    assert.match(await panel.locator('.engine-fold').first().locator('summary').innerText(),/Automático/i);
    const act=name=>page.locator('[data-act="'+name+'"]:visible').first();
    const engines=page.locator('[data-sec="step-scenarios"]');
    const noteOf=async(box,sec)=>(await box.locator('[data-sec='+sec+'-study] > summary .planner-note').innerText()).split(' · ')[0];
    await panel.locator('[data-act=step-compare]').click();
    const folds=engines.locator('.engine-fold');await folds.first().waitFor();
    assert.deepEqual(await folds.evaluateAll(el=>el.map(x=>x.dataset.sec)),['central-study','slow-study','precision-study','road-study','motion-study']);
    for(const fold of await folds.all()){
      await fold.locator(':scope > summary').click();
      assert.ok(await fold.evaluate(e=>e.scrollWidth<=e.clientWidth+1));
      await fold.locator(':scope > summary').click();
    }
    const motorTime=await noteOf(engines,'precision');
    await act('step-back').click();
    await openAnalysis(page);
    const pick=async value=>{
      await panel.locator('[data-act=step-compare]').click();
      await engines.locator('[name=engine][value="'+value+'"]').check();
      await act('step-create').click();
      await openAnalysis(page);
    };
    assert.match(await (await openAnalysis(page,'confianza')).innerText(),/Horquilla orientativa/i);await openAnalysis(page);
    await panel.locator('[data-act=precision-pin]').click();
    await panel.locator('[data-act=precision-unpin]').waitFor();
    assert.ok(await panel.evaluate(e=>e.scrollWidth<=e.clientWidth+1));
    await panel.locator('[data-act=precision-unpin]').click();
    await panel.locator('[data-act=precision-unpin]').waitFor({state:'detached'});
    const dialog=page.locator('#dialog[open]');
    const choice=dialog.locator('[data-share-reference]'); // Compartir ya no elige motor
    const share=dialog.locator('.share-list');
    const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('tv-ultima')).exp.reference);
    assert.equal(await saved(),undefined);
    await pick('precision');
    assert.equal(await saved(),'precision');
    assert.deepEqual(await secs(),['precision-study']);
    assert.equal(await noteOf(panel,'precision'),motorTime);
    assert.match(await panel.locator('[data-sec=precision-study] > summary').innerText(),/Elegido/i);
    assert.ok(await panel.evaluate(e=>e.scrollWidth<=e.clientWidth+1));
    await closeSheet(page);
    await page.locator('#change').click();
    assert.equal(await choice.count(),0);
    assert.ok(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    await share.locator('[data-act=fit-menu]').click();
    assert.ok(await dialog.locator('[data-fit-vp]').isChecked());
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
    await openAnalysis(page);
    await pick('');
    assert.equal(await saved(),undefined);
    assert.deepEqual(await secs(),['central-study','slow-study']);
    assert.equal(await page.evaluate(()=>localStorage.getItem('tv-fit-virtual-partner')),null);
    // El mapa de precisión es un color más de la pestaña Mapa.
    await (await openAnalysis(page,'confianza')).locator('[data-act=precision-map]').click();
    const map=page.locator('#race-mobile[data-mapa][open]');await map.waitFor();
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage['tv-ultima']).mode),'precision');
    assert.match(await map.innerText(),/Precisión[\s\S]*Alta/);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    assert.deepEqual(errors,[]);
    await page.close();
    console.log('Precisión, comparador y capa del mapa verificados a '+width+' px');
  }
}finally{await browser.close();}
