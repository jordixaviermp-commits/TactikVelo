import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve,sep} from 'node:path';
import {chromium} from 'playwright';
import {confirmStrategy} from './strategy-flow.mjs';
import {decodeRacePlan} from '../race-plan.js';
import {decodeDisplay,FIELD66,SPLIT71_FIELDS} from '../display-studio.js';

const root=resolve(import.meta.dirname,'..'),base='http://localhost/TactikVelo/';
const gpx=await readFile(resolve(root,'ejemplo.gpx'),'utf8');
const sample=gpx.replace(/<name>.*?<\/name>/,'<name>Volta als Secans · Coll de la Serra i camí de la Font</name>')
  .replace(/<trkseg>[\s\S]*?<\/trkseg>/,'<trkseg>'+gpx.match(/<trkpt [^>]+>.*?<\/trkpt>/g).slice(0,1450).join('')+'</trkseg>');
const browser=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{channel:'chrome'});
try{
for(const width of [320,390,768,1280]){
  const page=await browser.newPage({viewport:{width,height:844},hasTouch:width<900,serviceWorkers:'block'});
  page.setDefaultTimeout(15000);
  const errors=[];
  page.on('pageerror',err=>{errors.push(err.message);console.error(err.message);});
  await page.route('**/*',route=>{
    const url=route.request().url();
    if(!url.startsWith(base))return route.abort();
    const file=resolve(root,new URL(url).pathname.slice(new URL(base).pathname.length)||'index.html');
    return file.startsWith(root+sep)?route.fulfill({path:file}):route.abort();
  });
  await page.addInitScript(()=>Object.defineProperty(navigator,'share',{value:async obj=>window.shared=obj}));
  const hub=page.locator('#dialog[open]');
  const field=s=>hub.locator(s);
  const act=(action,owner=hub)=>owner.locator('[data-act="'+action+'"]').click();
  const open=()=>act('hub-race',page.locator('.welcome'));
  const step=i=>field('.rd-step[data-step="'+i+'"]').click();
  const tab=s=>field('[data-studio-view="'+s+'"]').click();
  const meter=(group,n)=>field('[data-meter="'+group+'"][data-meter-index="'+n+'"]');
  const left=meter('split71',0),right=meter('split71',1),sync=field('#studio-split-sync');
  const markers=field('#studio-overlays .studio-marker');
  const td=()=>field('#studio-code').inputValue(),tv=()=>field('#race-code-text').inputValue();
  const decode=async()=>decodeDisplay(await td(),decodeRacePlan(await tv()));
  const screenshot=async name=>{
    if(process.env.TV71_SCREENSHOTS)await page.screenshot({path:resolve(process.env.TV71_SCREENSHOTS,name+'-'+width+'.png')});
  };
  const fit=async name=>{
    const excess=await hub.evaluate(el=>[document.documentElement,el,...el.querySelectorAll('.studio-editor,.studio-view-tabs,.studio-screens,.studio-review')].filter(o=>o.clientWidth>0&&o.scrollWidth>o.clientWidth+1).map(o=>[o.className,o.scrollWidth,o.clientWidth]));
    assert.deepEqual(excess,[],name+' · '+width+' px');
  };
  const preview=async(pattern)=>{
    await page.waitForFunction(source=>new RegExp(source,'i').test(document.querySelector('#studio-editor-canvas canvas')?.getAttribute('aria-label')||''),pattern.source);
    await markers.nth(1).waitFor();
    assert.deepEqual(await markers.allTextContents(),['A','B']);
    assert.ok(await markers.evaluateAll(items=>items.every(x=>parseFloat(x.style.top)>=50)));
    assert.equal(await field('.race-dlg').getAttribute('data-studio-step-current'),'2');
    assert.equal(await field('[data-studio-view="split"]').getAttribute('aria-pressed'),'true');
    assert.equal(await field('[data-studio-controls="split"]').isVisible(),true);
    await fit('editor');
  };
  try{
    await page.goto(base);
    await page.locator('#file').setInputFiles({name:'Secans.gpx',mimeType:'application/gpx+xml',buffer:Buffer.from(sample)});
    await act('go',page);
    await confirmStrategy(page);
    await page.locator('#homebtn').click();
    await open();
    await act('rd-pin');
    await act('race-open');
    const plan=await tv(),baseTD=await td();
    const chooseSplit=field('[data-act="studio-edit-map"][data-map-mode="split"]');
    await field('[data-studio-canvas="split"] canvas').waitFor();
    await fit('selección');
    await chooseSplit.scrollIntoViewIfNeeded();
    await screenshot('presets');
    await chooseSplit.click();
    await preview(/POTENCIA 3 s.*TOTAL kJ.*A META/);
    assert.equal(await sync.isChecked(),false);
    assert.equal(await td(),baseTD);
    assert.equal((await decode()).requiredVersion,66);
    assert.equal((await decode()).split71,undefined);
    assert.equal(await left.inputValue(),'0');
    assert.equal(await right.inputValue(),'9');
    await field('#studio-editor-canvas canvas').scrollIntoViewIfNeeded();
    await screenshot('editor');
    for(const [i,control] of [left,right].entries()){
      assert.deepEqual(await control.locator('option').evaluateAll(options=>options.map(x=>+x.value)),SPLIT71_FIELDS);
      assert.doesNotMatch(await control.textContent(),/\bNP\b/);
      await markers.nth(i).click();
      await page.keyboard.press('Escape');
      assert.equal(await control.evaluate(el=>el===document.activeElement),true);
      assert.equal(await td(),baseTD);
    }
    await sync.check();
    assert.deepEqual((await decode()).split71,[0,9]);
    await sync.uncheck();
    assert.equal(await td(),baseTD);
    // Las preferencias de otras vistas deben conservarse al cambiar de ida y vuelta.
    await tab('original');
    await meter('race66',0).selectOption('9');
    await tab('kj');
    await meter('xcm66',1).selectOption('7');
    await tab('map');
    await field('[data-map-field="1"]').selectOption('3');
    const original=await decode(),withoutSplit=await td();
    assert.deepEqual(original.race66,[9,1,2,3]);
    assert.deepEqual(original.xcm66,[0,7]);
    assert.deepEqual(original.mapFields,[0,3,2]);
    await tab('split');
    await left.selectOption('9');
    assert.equal(await sync.isChecked(),true);
    assert.deepEqual((await decode()).split71,[9,0]);
    assert.equal(await right.inputValue(),'0');
    await right.selectOption('6');
    await left.selectOption('7');
    const configured=await td();
    assert.ok(configured.includes('Y276'));
    assert.deepEqual(await decode(),{...original,requiredVersion:71,split71:[7,6]});
    assert.equal(await tv(),plan);
    await preview(/CAD\. rpm.*PULSO.*A META/);
    await sync.scrollIntoViewIfNeeded();
    await screenshot('campos');
    await step(3);
    await fit('revisión');
    assert.match(await field('#studio-send-summary').textContent(),/v71.*Race Original/);
    assert.equal(await field('#studio-split-summary').textContent(),[FIELD66[7],FIELD66[6]].join(' / '));
    assert.ok(await field('#studio-split-summary').evaluate(el=>!el.parentElement.hidden));
    await field('#studio-split-summary').scrollIntoViewIfNeeded();
    await screenshot('resumen');
    await act('rd-share-codes');
    const sent=await page.evaluate(()=>window.shared.text);
    assert.ok(sent.includes(configured)&&sent.includes('Race Display v71')&&sent.includes(plan));
    await act('close');
    await page.reload();
    await open();
    await act('race-open');
    assert.equal(await td(),configured);
    assert.equal(await tv(),plan);
    await step(2);
    await tab('split');
    await preview(/CAD\. rpm.*PULSO.*A META/);
    assert.equal(await sync.isChecked(),true);
    assert.equal(await left.inputValue(),'7');
    assert.equal(await right.inputValue(),'6');
    await sync.uncheck();
    assert.equal(await td(),withoutSplit);
    assert.deepEqual(await decode(),original);
    await preview(/POTENCIA 3 s.*TOTAL kJ.*A META/);
    await step(3);
    assert.ok(await field('#studio-split-summary').evaluate(el=>el.parentElement.hidden));
    assert.match(await field('#studio-send-summary').textContent(),/v66.*Race Original/);
    await act('close');
    await page.locator('.welcome').waitFor();
    assert.deepEqual(errors,[]);
    console.log(width,'px · Mapa + XCM, dos campos, Y1/Y2, compartir, recuperación y desactivación.');
  }catch(error){
    await screenshot('fallo');
    console.error(width,await field('#studio-editor-canvas canvas').getAttribute('aria-label',{timeout:500}).catch(()=>null));
    throw error;
  }finally{await page.close();}
}
}finally{await browser.close();}
