import {confirmStrategy} from './strategy-flow.mjs';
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
        if(window.deferShare)await new Promise((resolve,reject)=>{window.rejectShare=reject;});
        if(window.failShare)throw new DOMException('Prueba',window.failShare);
        window.shared.push(data);
      }});
      Object.defineProperty(navigator,'clipboard',{value:{writeText:async()=>{throw Error('Prueba');}}});
    });
    await page.goto(base);
    if(width===390){
      // La ruta de ejemplo de Planner puede no tener fuentes. Este vector
      // garantiza que el canvas real pinta y retira los puntos del TD.
      const frames=await page.evaluate(async()=>{
        const {createEdge850}=await import('./lib/edge850-v50.js');
        const {decodeRacePlan}=await import('./race-plan.js');
        const {encodeDisplay}=await import('./display-studio.js');
        const planCode='TV1C0S2SW12KW00000000000000007PS01UO01O000FFK02TO00000X77';
        const plan=decodeRacePlan(planCode);
        const cues=[{type:'F',d:4100},{type:'Q',d:9200},{type:'W',d:3000}];
        const stops=[{type:'R',d:3000},{type:'S',d:3000},{type:'P',d:6000},{type:'X',d:18000}];
        const displayCode=encodeDisplay(plan,{profile:true},Array.from({length:24},(_,i)=>i),cues,null,[],stops);
        const canvas=document.createElement('canvas');
        const sim=await createEdge850(canvas,{planCode,displayCode});
        function frame(d,options){
          sim.render(sim.arrivalAt(d),options);
          return canvas.getAttribute('aria-label');
        }
        return [frame(0,{start:true}),frame(6100),frame(6100,{signal:'lost'}),frame(plan.distance),
          frame(3000,{signal:'off'}),frame(9200,{signal:'off'}),frame(9200)];
      });
      assert.match(frames[0],/BEBIDA 1\/4 km 9,2/);
      assert.match(frames[1],/BEBIDA 1\/4 3,1 km/);
      assert.match(frames[0],/Comida km 4,1 · Bebida km 9,2 · Parada km 3,0 · Parada km 10,0$/);
      assert.match(frames[1],/Bebida km 9,2 · Parada km 10,0$/);
      assert.doesNotMatch(frames[1],/Parada km 3,0|Comida km/);
      assert.match(frames[2],/SIN GPS - PLAN ESTIMADO.*Bebida km 9,2 · Parada km 10,0$/);
      assert.doesNotMatch(frames[3],/Bebida km|Comida km|Parada km/);
      assert.match(frames[4],/AGUA EST\..*DESVIO - PLAN ESTIMADO.*Parada km 3,0 · Parada km 10,0$/);
      for (const frame of frames) assert.doesNotMatch(frame,/Agua sin confirmar|Agua no disponible|Parada km (?:6,0|18,0)/);
      assert.match(frames[5],/BEBIDA 1\/4 EST\..*DESVIO - PLAN ESTIMADO/);
      assert.doesNotMatch(frames[4]+frames[5],/AQUI/);
      assert.match(frames[6],/BEBIDA 1\/4 AQUI/);
    }
    await page.locator('[data-act="example"]').click();
    await page.locator('[data-act="go"]').click();
    const created=await confirmStrategy(page,{undo:width===320});
    await page.locator('#change').click();
    await page.locator('#dialog [data-act="race-open"]').click();
    const panel=page.locator('#dialog .race-dlg');
    const field=panel.locator('#studio-code'), codes=panel.locator('[data-act="rd-share-codes"]');
    const manual=panel.locator('#rd-share-manual textarea');
    const planCode=await panel.locator('#race-code-text').inputValue(), plan=decodeRacePlan(planCode);
    const first=await field.inputValue();
    assert.ok(first.startsWith('TD2'+plan.id));
    assert.ok(decodeDisplay(first,plan).profile.length);
    await panel.locator('[data-guide-plan="'+plan.id+'"]').waitFor({state:'attached'});
    await page.waitForFunction(()=>{const img=document.querySelector('[data-guide-plan]');return img?.complete&&img.naturalWidth===420;});
    assert.match(await panel.locator('[data-guide-caption]').textContent(),new RegExp('TV'+plan.id));
    assert.equal(await panel.locator('[data-rd-strategy-state]').getAttribute('data-rd-strategy-state'),width===320?'none':created.strategyRevision.state);
    const step=n=>panel.locator(`.rd-step[data-step="${n}"]`).click();
    const viewTab=name=>panel.locator(`[data-act="studio-view"][data-studio-view="${name}"]`).click();
    const more=panel.locator('.studio-more');
    assert.equal(await panel.locator('.rd-step[aria-current="step"]').getAttribute('data-step'),'1');
    assert.equal(await panel.locator('[data-act="studio-copy"]').isVisible(),false);
    assert.equal(await panel.locator('.rd-step[data-step="3"]').isEnabled(),false);
    for(const id of ['original','kj','climb','map'])await panel.locator(`[data-studio-canvas="${id}"] canvas`).waitFor({state:'attached'});
    for(const id of ['original','kj','climb','map'])await panel.locator(`[data-studio-canvas="${id}"] canvas`).waitFor({state:'attached'});
    assert.ok(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    if(process.env.STUDIO_SCREENSHOTS)await page.screenshot({path:process.env.STUDIO_SCREENSHOTS+'/prepare-'+width+'.png'});
    await panel.locator('[data-act="studio-choose-layout"][data-layout="kj"]').click();
    assert.equal(decodeDisplay(await field.inputValue(),plan).view.layout,'kj');
    await panel.locator('[data-act="studio-choose-layout"][data-layout="original"]').click();
    await step(2);
    assert.ok(await panel.locator('[data-studio-step="2"]').isVisible());
    const profileStops=panel.locator('#studio-stops');
    assert.equal(await profileStops.isChecked(),false);
    assert.match(await panel.locator('#studio-stops-note').textContent(),/v59/);
    await profileStops.check();
    assert.equal(await profileStops.isChecked(),true);
    assert.equal(decodeDisplay(await field.inputValue(),plan).profile.length,24);
    const detail=panel.locator('#studio-detail');
    assert.equal(await detail.isChecked(),false);
    await detail.check();
    const hd=decodeDisplay(await field.inputValue(),plan);
    assert.ok(hd.profile.length>24&&hd.profile.length<=192);
    assert.equal(hd.requiredVersion,61);
    assert.ok((await panel.locator('#studio-stops-note').textContent()).includes(hd.profile.length+' alturas'));
    await profileStops.uncheck();
    assert.equal(await detail.isChecked(),false);
    await detail.check();
    assert.equal(await profileStops.isChecked(),true);
    await detail.uncheck();
    assert.equal(decodeDisplay(await field.inputValue(),plan).profile.length,24);
    const portions=panel.locator('#studio-portions');
    assert.equal(await portions.isChecked(),false);
    if(await portions.isEnabled()){
      await portions.check();
      const enriched=decodeDisplay(await field.inputValue(),plan);
      assert.equal(enriched.requiredVersion,62);
      assert.ok(enriched.portions.length);
      assert.equal(await detail.isChecked(),true);
      assert.equal(await profileStops.isChecked(),true);
      assert.match(await panel.locator('#studio-transfer').textContent(),/v62/);
      assert.equal(await panel.locator('#race-code-text').inputValue(),planCode);
      await portions.uncheck();
    }else assert.match(await panel.locator('#studio-portions-note').textContent(),/Sin tomas/);
    await profileStops.uncheck();
    assert.equal(await field.inputValue(),first);
    assert.equal(await panel.locator('[data-act="studio-copy"]').isVisible(),false);
    await step(3);
    const details=panel.locator('.rd-share-details');
    assert.equal(await details.getAttribute('open'),null);
    assert.equal(await panel.locator('.notice-transfer').isVisible(),false);
    assert.ok(await panel.locator('[data-act="race-copy"]').isVisible());
    assert.ok(await panel.locator('[data-act="studio-copy"]').isVisible());
    assert.ok(await panel.evaluate(el=>el.querySelector('[data-act="studio-copy"]').compareDocumentPosition(el.querySelector('.rd-share-details')) & Node.DOCUMENT_POSITION_FOLLOWING));
    await details.locator('summary').click();
    assert.equal(await panel.locator('.notice-transfer').isVisible(),true);
    await details.locator('summary').click();
    const canvas=panel.locator('#rd-start-image canvas');
    await canvas.waitFor();
    assert.ok((await canvas.getAttribute('aria-label')).includes('TV'+plan.id));
    assert.deepEqual(await page.evaluate(()=>window.shared),[]);
    await codes.click();
    const [payload]=await page.evaluate(()=>window.shared);
    assert.deepEqual(payload.text.split('\n\n').filter(line=>/^(TV1|TD[12])/.test(line)),[planCode,first]);
    assert.equal(payload.files,undefined);
    await step(2);
    await viewTab('original');
    assert.equal(await panel.locator('[data-studio-field] option[value="5"]').count(),0);
    await viewTab('map');
    await panel.locator('[data-act="studio-kj"]').click();
    await panel.locator('#studio-overlays .studio-marker').first().waitFor();
    assert.equal(await panel.locator('#studio-overlays .studio-marker').count(),3);
    await viewTab('original');
    assert.deepEqual(decodeDisplay(await field.inputValue(),plan).mapFields,[0,1,3]);
    await panel.locator('#studio-screens canvas[aria-label*="TRABAJO kJ"]').waitFor({state:'attached',timeout:5000});
    for(const id of ['original','kj','climb','map'])await panel.locator(`[data-studio-canvas="${id}"] canvas`).waitFor({state:'attached'});
    assert.deepEqual(await panel.locator('#studio-screens [data-preview-view]').evaluateAll(nodes=>nodes.map(n=>n.dataset.previewView)),['original','kj','climb','map']);
    const slots=panel.locator('[data-studio-field]');
    const initial=decodeDisplay(first,plan).fields;
    for(const i of [0,1]){
      await slots.nth(i).selectOption({label:'Trabajo acumulado (kJ)'});
      const saved=decodeDisplay(await field.inputValue(),plan);
      assert.equal(saved.fields[i],8);
      assert.equal(saved.fields[1-i],initial[1-i]);
      assert.deepEqual(saved.mapFields,[0,1,3]);
      assert.match(await panel.locator('#studio-transfer .warn').innerText(),/v52\.1/);
      const screen=panel.locator('#studio-screens [data-preview-view="original"] canvas[aria-label*="TOTAL kJ"]');
      const map=panel.locator('#studio-screens canvas[aria-label*="TRABAJO kJ"]');
      await screen.waitFor({state:'attached',timeout:5000});
      await map.waitFor({state:'attached',timeout:5000});
      const value=(await screen.getAttribute('aria-label')).match(/TOTAL kJ (\d+)/)?.[1];
      assert.ok(Number(value)>0);
      assert.equal((await map.getAttribute('aria-label')).match(/TRABAJO kJ (\d+)/)?.[1],value);
      await panel.locator(`#studio-overlays .studio-marker[data-slot="${i}"]`).waitFor();
      await panel.locator(`#studio-overlays .studio-marker[data-slot="${i}"]`).click();
      assert.ok(await slots.nth(i).evaluate(el=>el===document.activeElement));
      if(process.env.STUDIO_SCREENSHOTS)await panel.locator('#studio-editor-canvas canvas').screenshot({path:process.env.STUDIO_SCREENSHOTS+'/total-'+width+'-'+i+'.png'});
      await slots.nth(i).selectOption(String(initial[i]));
    }
    await panel.locator('#studio-layout').selectOption('kj');
    let view=decodeDisplay(await field.inputValue(),plan);
    assert.equal(view.view.layout,'kj');
    await panel.locator('#studio-screens canvas[aria-label*="RACE kJ"]').waitFor({state:'attached',timeout:5000});
    await viewTab('climb');
    await panel.locator('#studio-autoclimb').check();
    view=decodeDisplay(await field.inputValue(),plan);
    assert.equal(view.view.autoClimb,true);
    if(view.view.climbs.length)await panel.locator('#studio-screens canvas[aria-label*="SUBIDA AUTOMATICA"]').waitFor({state:'attached',timeout:5000});
    await panel.locator('#studio-autoclimb').uncheck();
    await panel.locator('#studio-layout').selectOption('original');
    assert.equal(decodeDisplay(await field.inputValue(),plan).view,undefined);
    await viewTab('map');
    await panel.locator('[data-map-field="0"]').selectOption('3');
    assert.deepEqual(decodeDisplay(await field.inputValue(),plan).mapFields,[3,1,0]);
    await panel.locator('[data-act="studio-classic"]').click();
    assert.equal(await field.inputValue(),first);
    await more.locator('summary').click();
    await panel.locator('#studio-terrain-format').uncheck();
    await step(3);
    const legacy=await field.inputValue();
    assert.ok(legacy.startsWith('TD1'+plan.id));
    await page.evaluate(()=>window.failShare='AbortError');
    await codes.click();
    assert.equal(await manual.isVisible(),false);
    await page.evaluate(()=>window.failShare='NotAllowedError');
    await codes.click();
    await manual.waitFor({state:'visible'});
    assert.ok((await manual.inputValue()).includes(legacy));
    assert.ok(!(await manual.inputValue()).includes(first));
    // Una solicitud antigua puede finalizar después de que se cambie el formato.
    await page.evaluate(()=>{window.deferShare=true;});
    await codes.click();
    await page.waitForFunction(()=>typeof window.rejectShare==='function');
    assert.equal(await manual.inputValue(),'');
    await step(2);
    await panel.locator('#studio-terrain-format').check();
    await step(3);
    assert.equal(await manual.isVisible(),false);
    assert.equal(await manual.inputValue(),'');
    // Borrar la propiedad revelaría Navigator.prototype.share en Chrome.
    // Sustituimos explícitamente la API para simular un navegador sin Web Share.
    await page.evaluate(()=>Object.defineProperty(navigator,'share',{configurable:true,value:undefined}));
    assert.equal(await page.evaluate(()=>typeof navigator.share),'undefined');
    await codes.click();
    await manual.waitFor({state:'visible'});
    const sharedText=await manual.inputValue();
    assert.ok(sharedText.includes(first));
    assert.ok(!sharedText.includes(legacy));
    assert.ok(sharedText.includes(planCode));
    await page.evaluate(()=>window.rejectShare(new DOMException('Prueba','NotAllowedError')));
    assert.equal(await manual.inputValue(),sharedText);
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
