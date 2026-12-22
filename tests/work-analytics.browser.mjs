// CHROMIUM_PATH=/ruta/a/chromium node tests/work-analytics.browser.mjs
import assert from 'node:assert/strict';
import { resolve, sep } from 'node:path';
import { chromium } from 'playwright';
import { freezePlan, analyzeRide } from '../analytics.js';

const root=resolve(import.meta.dirname,'..'),origin='http://localhost/TactikVelo/';
const start=Date.UTC(2026,1,1);
const points=Array.from({length:101},(_,i)=>({lat:41+.001*i,lon:1,d:i*100,es:120+Math.min(i,100-i)}));
const t=points.map((_,i)=>i*10000),tl={t,total:t.at(-1),seg:{w:points.slice(1).map((_,i)=>i<50?300:100)}};
const plan=freezePlan({name:'Puerto de prueba',routeId:'id',start,mode:'central',points,timeline:tl,baseline:tl,pace:{profile:'mtb'},
  climbs:[{name:'Puerto',start:0,end:5000}]});
const ride=(day,w=240)=>points.map((p,i)=>({...p,t:start+day*86400000+t[i],w}));
const full=analyzeRide(plan,ride(1));
const prior=analyzeRide(plan,ride(0,200));
const loss=analyzeRide(plan,ride(2).map((q,i)=>({...q,w:i===41?null:q.w})));
const legacy=analyzeRide(plan,ride(-1));
delete legacy.work;
for(const row of [...legacy.splits,...legacy.sections,...legacy.surfaceRows])delete row.work;
for(const q of legacy.graph){delete q.planKj;delete q.realKj;}
legacy.notes={0:'Notas de la salida'};
legacy.splits[0].custom='Conservar';
const gpx=rows=>Buffer.from('<gpx creator="Garmin"><trk><trkseg>'+rows.map(r=>
  `<trkpt lat="${r.lat}" lon="${r.lon}"><time>${new Date(r.t).toISOString()}</time><power>${r.w}</power></trkpt>`).join('')+'</trkseg></trk></gpx>');
const browser=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{channel:'chrome'});
try{
  for(const width of [320,390,1366]){
    const page=await browser.newPage({viewport:{width,height:844},serviceWorkers:'block'});
    page.setDefaultTimeout(7500);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',req=>{
      const url=req.request().url();
      if(!url.startsWith(origin))return req.abort();
      const p=resolve(root,url.slice(origin.length)||'index.html');
      if(!p.startsWith(root+sep))return req.abort();
      return req.fulfill({path:p});
    });
    await page.goto(origin);
    await page.evaluate(async({plan,rows})=>{
      const db=await import('./analytics-store.js');
      await db.put('plans',plan);
      for(const row of rows)await db.put('reports',row);
    },{plan,rows:[full,prior,loss,legacy]});
    await page.locator('[data-act="hub-analytics"]').click();
    const ui=page.locator('#dialog .analytics-dlg');
    const open=async r=>{
      await ui.locator("#an-history-menu").evaluate(d=>d.open=true);
      await ui.locator(`[data-an="report"][data-id="${r.id}"]`).click();
      await ui.locator('[data-chart-cursor]').waitFor();
      assert.ok(await ui.evaluate(el=>el.scrollWidth<=el.clientWidth+1),'Anchura '+width);
    };
    const action=name=>ui.locator(`[data-an="${name}"]`).first();
    const chart=ui.locator('#an-chart svg'),focus=ui.locator('.an-focus');
    await open(full);
    assert.match(await ui.locator('.an-work').textContent(),/200 kJ[\s\S]+240 kJ[\s\S]+\+40 kJ/);
    assert.match(await ui.locator('.an-repeated').textContent(),/\+40 kJ/);
    await action('motion').click();
    await chart.press('Home');
    await chart.press('PageUp');
    await action('work').click();
    assert.match(await chart.getAttribute('aria-valuetext'),/plan 30 kJ, medido 24 kJ/);
    assert.match(await focus.textContent(),/Dif. −6 kJ/);
    assert.ok(await chart.locator('[data-chart-main]').isVisible());
    assert.ok(await chart.locator('[data-chart-moving]').isVisible());
    assert.doesNotMatch(await chart.innerHTML(),/NaN|undefined|Infinity/);
    assert.ok(await ui.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    if(process.env.ANALYTICS_SCREENSHOTS)await page.screenshot({path:`/tmp/kj-screen-${width}.png`});
    await action('refresh').click();
    await ui.getByText('Informe actualizado.',{exact:true}).waitFor();
    assert.match(await chart.getAttribute('aria-label'),/Trabajo acumulado/);
    assert.equal(await chart.getAttribute('aria-valuenow'),'1000');
    await ui.locator('[data-an="tab"][data-i="1"]').click();
    await action('split').click();
    assert.match(await focus.textContent(),/Puerto[\s\S]+Plan 150 kJ · Medido 120 kJ · Dif. −30 kJ/);
    assert.equal(await chart.getAttribute('aria-valuenow'),'5000');
    await action('work').click();
    assert.equal(await chart.locator('[data-chart-moving]').isVisible(),false);
    await action('back').click();
    await open(loss);
    assert.match(await ui.locator('.an-work').textContent(),/Medido parcial/);
    assert.equal(await ui.locator('.an-repeated').count(),0);
    await action('work').click();
    assert.match(await chart.getAttribute('aria-valuetext'),/plan 200 kJ/);
    assert.doesNotMatch(await chart.getAttribute('aria-valuetext'),/medido/);
    assert.match(await focus.textContent(),/Sin medición completa/);
    await action('back').click();
    await open(legacy);
    const saved=()=>page.evaluate(async id=>(await import('./analytics-store.js')).get('reports',id),legacy.id);
    assert.equal(await action('work').count(),0);
    assert.deepEqual(await saved(),legacy);
    const complete=rows=>ui.locator('#an-complete-file').setInputFiles({name:'original.gpx',mimeType:'application/gpx+xml',buffer:gpx(rows)});
    await complete(ride(-1,310));
    await ui.locator('#an-feedback.warn').waitFor();
    assert.deepEqual(await saved(),legacy);
    await complete(ride(-1));
    await ui.getByText(/Informe completado/).waitFor();
    const upgraded=await saved();
    assert.deepEqual(upgraded.notes,legacy.notes);
    assert.equal(upgraded.splits[0].custom,'Conservar');
    assert.deepEqual(upgraded.work,full.work);
    assert.equal(await action('complete').count(),0);
    const absent=analyzeRide(plan,ride(3).map(q=>({...q,w:null})));
    absent.notes={0:'Nota antes de añadir potencia'};
    const measured=analyzeRide(plan,ride(3));
    const completed=await page.evaluate(async({absent,measured})=>{
      const db=await import('./analytics-store.js');
      await db.put('reports',absent);
      if(!db.canAddPower(absent,measured))throw Error('No permite completar la potencia');
      await db.completeReport(measured);
      return db.get('reports',absent.id);
    },{absent,measured});
    assert.equal(completed.work.coverage,1);
    assert.deepEqual(completed.notes,absent.notes);
    assert.equal(completed.work.realKj,measured.work.realKj);
    assert.deepEqual(errors,[]);
    await page.close();
    console.log('Trabajo en Analytics verificado a '+width+' px');
  }
}finally{await browser.close();}
