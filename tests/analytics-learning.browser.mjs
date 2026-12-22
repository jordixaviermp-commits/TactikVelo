// CHROMIUM_PATH=/ruta/a/chromium node tests/analytics-learning.browser.mjs
import assert from 'node:assert/strict';
import { resolve, sep } from 'node:path';
import { chromium } from 'playwright';
import { buildTrack, timeline } from '../logic.js';
import { freezePlan, analyzeRide, calibrationCandidate } from '../analytics.js';

function fixtures(){
  const start=Date.UTC(2026,1,1,9);
  const {points,distance}=buildTrack(Array.from({length:501},(_,i)=>({lat:41+i*.00018,lon:1,ele:200+i/5})));
  const baseline=timeline(points,{mode:'speed',flatKmh:20});
  const plan=freezePlan({routeId:'aprendizaje',name:'Circuito MTB',start,points,timeline:baseline,baseline,
    pace:{profile:'mtb',intent:'z2',ftp:300,rider:70,bike:11},calibrationModel:4,surfaces:[{d0:0,d1:distance,cls:'pista'}]});
  const recording=points.map((point,i)=>({...point,t:start+Math.round(baseline.t[i]*1.05),w:180}));
  const full=analyzeRide(plan,recording);
  full.notes={0:'Parada existente',nutritionFeedback:'clear'};
  // Otra exportación de la misma grabación, con la mitad de puntos y sin potencia.
  const copy=analyzeRide(plan,recording.filter((_,i)=>!(i%2)).map(p=>({...p,w:null})));
  const partial=analyzeRide(plan,recording.slice(0,301).map(p=>({...p,t:p.t+600000})));
  assert.notEqual(full.id,copy.id);
  assert.ok(calibrationCandidate(full,plan,{comparable:true}));
  assert.equal(Math.round(partial.coverage*100),60);
  return {plan,full,copy,partial};
}

const root=resolve(import.meta.dirname,'..'),origin='http://localhost/TactikVelo/';
const {plan,full,copy,partial}=fixtures();
const browser=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{channel:'chrome'});
try{
  for(const width of [320,390,768,1280]){
    const page=await browser.newPage({viewport:{width,height:844},serviceWorkers:'block'});
    page.setDefaultTimeout(7500);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',route=>{
      const url=route.request().url();
      if(!url.startsWith(origin))return route.abort();
      const path=resolve(root,new URL(url).pathname.slice(new URL(origin).pathname.length)||'index.html');
      return path.startsWith(root+sep)?route.fulfill({path}):route.abort();
    });
    await page.goto(origin);
    await page.locator('[data-act=hub-analytics]').waitFor();
    await page.evaluate(async({plan,reports})=>{
      const db=await import('./analytics-store.js');
      await db.put('plans',plan);
      for(const report of reports)await db.put('reports',report);
    },{plan,reports:[full,copy,partial]});
    const ui=page.locator('#dialog .analytics-dlg');
    const action=(act,r)=>ui.locator('[data-an="'+act+'"]'+(r?'[data-id="'+r.id+'"]':''));
    const read=(id,table='reports')=>page.evaluate(async({table,id})=>(await import('./analytics-store.js')).get(table,id),{table,id});
    const samples=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('tv-tiempo-cal-v1')||'[]'));
    const fit=async()=>{
      await page.evaluate(()=>document.fonts.ready);
      assert.ok(await ui.evaluate(el=>[el,el.closest('dialog')].every(x=>x.scrollWidth<=x.clientWidth+1)),width+' px · sin desbordamiento');
    };
    const list=async()=>{
      await ui.locator('#an-history-menu').waitFor();
      await ui.locator('#an-history-menu').evaluate(d=>d.open=true);
      await action('report',full).waitFor();
      assert.match(await ui.locator('#an-learning-menu').textContent(),/Estado de la calibración/i);
      await fit();
    };
    const open=async()=>{await page.locator('[data-act=hub-analytics]').click();await list();};
    const back=async()=>{await action('back').click();await list();};
    await page.locator('[data-act=hub-analytics]').click();
    await ui.locator('.an-menu-profile').waitFor();
    assert.equal(await ui.locator('#an-history-menu').evaluate(d=>d.open),false);
    assert.equal(await ui.locator('#an-import-menu').evaluate(d=>d.open),false);
    assert.match(await ui.locator('.an-menu-counts').innerText(),/3 informes.*2 salidas/);
    await fit();
    const shortcut=ui.locator('[data-an="latest-split"]').first();
    if(await shortcut.count()){
      await shortcut.click();
      await ui.locator('[data-an="tab"][data-i="1"][aria-pressed="true"]').waitFor();
      await ui.locator('[data-an="tab"][data-i="4"]').click();
      assert.match(await ui.locator('#an-panel').innerText(),/Trabajo mecánico/);
      await action('back').click();
      await ui.locator('.an-menu-profile').waitFor();
    }
    if(process.env.ANALYTICS_SCREENSHOTS)await page.screenshot({path:'../v118-home-'+width+'.png'});
    await ui.locator('[data-an="open-import"]').click();
    await ui.locator('#an-reference').waitFor();
    await ui.locator('#an-import-menu > summary').click();
    await ui.locator('#an-history-menu > summary').click();
    assert.equal(await ui.locator('.an-copy-group').count(),1);
    await list();
    assert.equal(await action('report').count(),3);
    assert.match(await ui.innerText(),/copia|duplicad|repetid/i);
    assert.deepEqual(await samples(),[],'Abrir el histórico no registra muestras');
    await action('review',partial).click();
    await ui.locator('#an-comparable').check();
    assert.match(await ui.innerText(),/60\s*%/);
    assert.match(await ui.innerText(),/hora prevista no es un requisito/);
    await action('terrain-save').click();
    await action('undo').waitFor();
    assert.match((await samples())[0].key,/^terrain:/);
    await action('undo').click();
    await action('undo').waitFor({state:'hidden'});
    assert.equal(await action('cal-save').count(),0);
    await fit();
    await back();

    await action('edit',full).click();
    await ui.locator('#an-title').fill('Descartar');
    await action('cancel-edit').click();
    await ui.locator('#an-title').waitFor({state:'hidden'});
    assert.equal((await read(full.id)).routeName,full.routeName);
    const title='MTB <x-ruta> '+ 'Sendero'.repeat(7),comment='Curvas <x-nota> y piedras & raíces';
    await action('edit',full).click();
    await ui.locator('#an-title').fill(title);
    await ui.locator('#an-comment').fill(comment);
    await fit();
    await action('save-edit').click();
    await ui.locator('#an-title').waitFor({state:'hidden'});
    await list();
    const edited=await read(full.id);
    assert.equal(edited.routeName,title);
    assert.deepEqual(edited.notes,{...full.notes,comment});
    assert.equal(edited.moving,full.moving);
    assert.equal((await read(plan.id,'plans')).name,plan.name);
    await page.reload();
    await open();
    assert.ok((await action('report',full).textContent()).includes(title));
    assert.equal(await ui.locator('x-ruta,x-nota').count(),0);
    await action('edit',full).click();
    assert.equal(await ui.locator('#an-comment').inputValue(),comment);
    await action('cancel-edit').click();

    await action('review',full).click();
    await ui.locator('#an-comparable').check();
    await action('cal-save').click();
    await action('undo').waitFor();
    const registered=await samples();
    assert.equal(registered.length,1);
    assert.equal(registered[0].id,String(full.c.t0));
    await back();
    const cancelled=page.waitForEvent('dialog').then(d=>d.dismiss());
    await action('delete',copy).click();
    await cancelled;
    assert.ok(await read(copy.id),'Cancelar conserva la copia');
    const confirmed=page.waitForEvent('dialog').then(d=>d.accept());
    await action('delete',copy).click();
    await confirmed;
    await action('report',copy).waitFor({state:'hidden'});
    await list();
    assert.equal(await read(copy.id),undefined);
    assert.equal(await action('report').count(),2);
    assert.deepEqual(await samples(),registered,'Borrar la copia respeta la calibración del original');
    assert.deepEqual(await read(full.id),edited);
    assert.ok(await read(plan.id,'plans'));
    await action('review',full).click();
    await action('undo').click();
    await action('undo').waitFor({state:'hidden'});
    assert.deepEqual(await samples(),[]);
    await back();
    await ui.locator('[data-act=close]').click();
    await page.locator('[data-act=hub-analytics]').waitFor();
    assert.deepEqual(errors,[]);
    await page.close();
    console.log('Analytics · calibración, edición y borrado de copias a '+width+' px');
  }
}finally{await browser.close();}
