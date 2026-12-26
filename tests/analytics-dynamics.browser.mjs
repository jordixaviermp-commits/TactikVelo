import assert from 'node:assert/strict';
import {resolve,sep} from 'node:path';
import {launch,base,root} from './detalle.mjs';
import {analyzeRide,freezePlan} from '../analytics.js';
import {parseRideFIT} from '../logic.js';
import {fitCrc} from '../fit.js';

// 1,5 km inventados. Primer tramo con Flow cero, segundo sin Grit, último sin señal MTB.
function syntheticFit(){
  const definition=[0x40,0,0,20,0,6, 253,4,0x86, 0,4,0x85, 1,4,0x85, 7,2,0x84, 114,4,0x88, 115,4,0x88];
  const size=definition.length+301*23;
  const bytes=Buffer.alloc(14+size+2);
  bytes.set([14,0x20,0,0,0,0,0,0,46,70,73,84]);
  bytes.writeUInt32LE(size,4);
  bytes.writeUInt16LE(fitCrc(bytes,0,0,12),12);
  bytes.set(definition,14);
  for(let i=0;i<=300;i++){
    const offset=14+definition.length+i*23;
    bytes.writeUInt32LE(1100000000+i,offset+1);
    bytes.writeInt32LE(i*536,offset+5);
    bytes.writeUInt16LE(220,offset+13);
    bytes.fill(0xff,offset+15,offset+23);
    if(i<=100)bytes.writeFloatLE(24.5,offset+15);
    if(i<=200)bytes.writeFloatLE(i<=100?0:4,offset+19);
  }
  bytes.writeUInt16LE(fitCrc(bytes,0,0,14+size),14+size);
  return bytes;
}
const buffer=syntheticFit(),ride=parseRideFIT(buffer);
const points=ride.map(({lat,lon},i)=>({lat,lon,d:i*5,es:250+Math.min(i,300-i)}));
const tl={t:points.map((_,i)=>i*1000),total:300000,seg:{w:points.slice(1).map(()=>200)}};
const plan=freezePlan({name:'Sendero con una subida larga y una bajada de prueba',routeId:'track',start:ride[0].t,
  mode:'central',points,timeline:tl,baseline:tl,pace:{profile:'mtb',terrain:'mtb',intent:'z2',ftp:275,rider:70,bike:12}});
const legacy=analyzeRide(plan,ride.map(({lat,lon,t,w})=>({lat,lon,t,w})),{replayMtb:true});
legacy.notes={comment:'Conservar'};
legacy.splits[0].custom='Personal';
const browser=await launch();
try{
  for(const width of [320,390,768,1280]){
    const page=await browser.newPage({viewport:{width,height:844},serviceWorkers:'block'}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',r=>{
      const url=r.request().url();
      if(!url.startsWith(base))return r.abort();
      const path=resolve(root,new URL(url).pathname.slice(new URL(base).pathname.length)||'index.html');
      return path.startsWith(root+sep)?r.fulfill({path}):r.abort();
    });
    await page.goto(base);
    await page.evaluate(async({plan,legacy})=>{
      const db=await import('./analytics-store.js');
      await db.put('plans',plan);
      await db.put('reports',legacy);
    },{plan,legacy});
    await page.locator('[data-act="hub-analytics"]').click();
    const ui=page.locator('#dialog .analytics-dlg');
    const action=name=>ui.locator('[data-an="'+name+'"]').first();
    const open=async()=>{
      await ui.locator('#an-history-menu').evaluate(d=>d.open=true);
      await action('report').click();
      await ui.locator('[data-chart-cursor]').waitFor();
    };
    const fits=async()=>assert.ok(await ui.evaluate(e=>e.scrollWidth<=e.clientWidth+1),'Anchura '+width);
    await open();
    assert.equal(await ui.locator('[data-an-dynamics]').count(),0);
    await action('back').click();
    await action('open-import').click();
    await ui.locator('#an-reference').selectOption(plan.id);
    await ui.locator('#an-file').setInputFiles({name:'actividad.fit',mimeType:'application/octet-stream',buffer});
    await ui.getByText(/Dinámica MTB de Garmin añadida/).waitFor();
    const summary=ui.locator('.an-tip[data-an-dynamics]');
    assert.match(await summary.textContent(),/Grit 24,5 \(33 %\) · Flow 2,0 \(67 %\)/);
    assert.match(await summary.textContent(),/señal fiable/);
    await fits();
    const reports=await page.evaluate(async()=>(await import('./analytics-store.js')).all('reports'));
    assert.equal(reports.length,1);
    assert.deepEqual(reports[0].notes,legacy.notes);
    assert.equal(reports[0].splits[0].custom,'Personal');
    assert.equal(reports[0].moving,legacy.moving);
    const tab=i=>ui.locator('[data-an="tab"][data-i="'+i+'"]');
    await tab(1).press('Enter');
    const split=i=>ui.locator('.an-tr[data-an="split"][data-i="'+i+'"]');
    assert.match(await split(0).textContent(),/Grit 24,5 · Flow 0,0/);
    assert.match(await split(1).textContent(),/Flow 4,0/);
    assert.doesNotMatch(await split(1).textContent(),/Grit/);
    assert.equal(await split(2).locator('[data-an-dynamics]').count(),0);
    await action('sort').click();
    await split(0).press('Enter');
    const focus=ui.locator('.an-focus [data-an-dynamics]');
    assert.match(await focus.textContent(),/Media del tramo · Grit 24,5 · Flow 0,0/);
    await fits();
    await split(2).click();
    assert.equal(await focus.count(),0);
    await tab(0).click();
    await summary.waitFor();
    await action('back').click();
    await open();
    await summary.waitFor();
    assert.deepEqual(errors,[]);
    await page.close();
    console.log('Dinámica MTB · '+width+' px · reimportación y tramos');
  }
}finally{await browser.close();}
