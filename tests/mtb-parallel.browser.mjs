import {confirmStrategy} from './strategy-flow.mjs';
import assert from 'node:assert/strict';
import {resolve,sep} from 'node:path';
import {chromium} from 'playwright';
const root=resolve(import.meta.dirname,'..'),origin='http://localhost/TactikVelo/';
const browser=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{channel:'chrome'});
const unit=180/Math.PI/6371008.8;
const route=Array.from({length:601},(_,i)=>`<trkpt lat="${41+i*5*unit}" lon="1"><ele>${100+Math.max(0,Math.min(i-60,10))*.75}</ele></trkpt>`).join('');
const gpx=`<?xml version="1.0"?><gpx version="1.1"><trk><name>Test MTB</name><trkseg>${route}</trkseg></trk></gpx>`;
try{
  for(const [width,mode] of [[320,'sencilla'],[390,'rapida'],[1280,'completa']]){
    const page=await browser.newPage({viewport:{width,height:844},serviceWorkers:'block'});
    page.setDefaultTimeout(7500);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',r=>{
      const u=r.request().url();if(!u.startsWith(origin))return r.abort();
      const p=resolve(root,new URL(u).pathname.slice(new URL(origin).pathname.length)||'index.html');
      if(!p.startsWith(root+sep))return r.abort();return r.fulfill({path:p});
    });
    await page.goto(origin);
    await page.locator('#file').setInputFiles({name:'Test-MTB.gpx',mimeType:'application/gpx+xml',buffer:Buffer.from(gpx)});
    const advanced=page.locator('[data-sec="setup-advanced"]');
    await advanced.locator('summary').first().click();
    await advanced.locator('[data-profile=mtb]').click();
    await page.locator('[data-act=go]').click();
    const scenarios=page.locator('[data-act=step-scenarios]:visible');
    await scenarios.first().click();
    const dialog=page.locator('#dialog[open]');
    assert.match(await dialog.locator('[data-mtb-compare]').innerText(),/MTB/i);
    assert.deepEqual(await dialog.locator('[name=scenario]').evaluateAll(el=>el.map(x=>x.value)),['central','slow','precision']);
    await page.keyboard.press('Escape');
    await confirmStrategy(page,{mode});
    await page.locator('.pv-route-title [data-pv=ruta]').click();
    const panel=page.locator('[data-sec=mtb-study]');
    const summary=panel.locator(':scope > summary');
    await summary.waitFor();
    assert.match(await summary.innerText(),/15 %/);
    const before=await page.evaluate(()=>JSON.parse(localStorage['tv-ultima']).strategyRevision.stamp);
    await summary.focus();await page.keyboard.press('Enter');
    await panel.locator('details > summary').last().click();
    assert.match(await panel.innerText(),/Pico estimado/);
    assert.ok(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth+1&&document.documentElement.scrollWidth<=innerWidth+1));
    if(process.env.MTB_PREVIEW&&width===390)await panel.screenshot({path:process.env.MTB_PREVIEW+'-planner.png'});
    await summary.click();
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage['tv-ultima']).strategyRevision.stamp),before);
    await page.goto(origin);
    // Guardar un plan previo con previsión contrastable y un desvío de dos minutos.
    const id=await page.evaluate(async()=>{
      const [db,A,R,M]=await Promise.all(['analytics-store','analytics','logic','mtb-planner'].map(x=>import('./'+x+'.js')));
      const start=Date.UTC(2026,1,1,9),unit=180/Math.PI/6371008.8;
      const pace={profile:'mtb',terrain:'mtb',intent:'z2',ftp:305,rider:70,bike:12};
      const track=R.buildTrack(Array.from({length:1801},(_,i)=>({lat:0,lon:i*unit*5,ele:200})));
      const surfaces=[{cls:'sendero',d0:0,d1:9000}];
      const {tl}=R.predictScenarios(track.points,pace,{surfaces});
      const study=M.parallelMtb({track,tl,pace,start,surfaces,reports:[]});
      const plan=A.freezePlan({name:'Prueba de navegación',routeId:'prueba',timeline:tl,baseline:tl,start,points:track.points,pace,surfaces,calibrationModel:4,head:0,mtb:M.mtbSnapshot(study)});
      const records=[];
      const append=(lon,lat=0)=>records.push({lon,lat,t:start+5000*records.length,w:195});
      for(let i=0;i<track.points.length;i+=5){
        const q=track.points[i];append(q.lon);
        if(i===900)for(let k=1;k<=24;k++)append(q.lon,unit*120*(1-Math.abs(12-k)/12));
      }
      const result=A.analyzeRide(plan,records);
      await db.put('plans',plan);await db.put('reports',result);return result.id;
    });
    await page.locator('.welcome [data-act=hub-analytics]').click();
    await dialog.locator('[data-an=report][data-id="'+id+'"]').click();
    const report=dialog.locator('[data-mtb-report]');
    await report.locator('summary').click();
    assert.match(await report.innerText(),/00:02:00/);
    assert.match(await report.innerText(),/00:30:00/);
    assert.ok(await report.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    if(process.env.MTB_PREVIEW&&width===390)await report.screenshot({path:process.env.MTB_PREVIEW+'-analytics.png'});
    await report.locator('[data-an=mtb-review]').click();
    const toggle=dialog.locator('[data-an=mtb-approve]');
    assert.equal(await toggle.count(),0);
    await dialog.locator('#an-comparable').check();
    await dialog.locator('#an-group').check();
    assert.equal(await toggle.count(),0);
    await dialog.locator('#an-group').uncheck();
    assert.equal(await dialog.locator('[data-an=cal-save]').count(),0);
    await toggle.click();
    await dialog.locator('[data-an=mtb-remove]').click();
    await toggle.waitFor();
    assert.equal(await page.evaluate(async id=>(await (await import('./analytics-store.js')).get('reports',id)).mtb.approved,id),false);
    assert.deepEqual(errors,[]);
    console.log('MTB paralelo · '+mode+' · '+width+' px · resumen, desvío y aprendizaje opcional');
    await page.close();
  }
}finally{await browser.close();}
