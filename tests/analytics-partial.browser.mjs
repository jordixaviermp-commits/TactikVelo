import assert from 'node:assert/strict';
import {resolve,sep} from 'node:path';
import {chromium} from 'playwright';
import {freezePlan,analyzeRide,clock} from '../analytics.js';
import {mtbReplay} from '../mtb-engine.js';
import {withMtbTrail} from '../mtb-planner.js';
import {buildTrack,predictScenarios,timeCalibrationKey,terrainCalibrationKey} from '../logic.js';

const root=resolve(import.meta.dirname,'..'),origin='http://localhost/TactikVelo/';
const start=Date.UTC(2026,1,1,13),unit=180/Math.PI/6371008.8;
// El sendero incluye una parte llana y otra de bajada para contrastar las cuatro opciones.
const track=buildTrack(Array.from({length:2001},(_,i)=>({lat:0,lon:i*unit*10,ele:200-Math.min(200,Math.max(0,i-1100))*.65})));
const pace={profile:'mtb',terrain:'mtb',ftp:270,intent:'z2',rider:71,bike:11};
const surfaces=[{cls:'pista',d0:0,d1:6000},{cls:'sendero',d0:9000,d1:13000}];
const {tl}=predictScenarios(track.points,pace,{surfaces});
const plan=freezePlan({routeId:'track',name:'Circuito de montaña con un nombre muy largo para mostrar en un móvil',
  mode:'precision',start,points:track.points,timeline:tl,baseline:tl,pace,surfaces,calibrationModel:4,head:7});
const ride=track.points.flatMap((p,i)=>(i>600&&i<900)||i>1500?[]:[{...p,t:start+Math.round(1.05*tl.t[i])+(i>600?300000:0)}]);
const report=analyzeRide(plan,ride);
report.notes={nutrition:'anotación anterior'};
assert.ok(report.navigation.uncertainMs>0);
delete report.reliableSurfaces;
const gpx='<gpx creator="Garmin"><trk><trkseg>'+ride.map(p=>'<trkpt lat="'+p.lat+'" lon="'+p.lon+'"><time>'+new Date(p.t).toISOString()+'</time></trkpt>').join('')+'</trkseg></trk></gpx>';
const browser=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{channel:'chrome'});
try{
  for(const width of [320,390,768,1280,1366]){
    const page=await browser.newPage({viewport:{width,height:844},serviceWorkers:'block'});
    page.setDefaultTimeout(6000);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',r=>{
      const u=r.request().url();if(!u.startsWith(origin))return r.abort();
      const p=resolve(root,new URL(u).pathname.slice(new URL(origin).pathname.length)||'index.html');
      if(!p.startsWith(root+sep))return r.abort();return r.fulfill({path:p});
    });
    await page.goto(origin);
    await page.evaluate(async({plan,report})=>{
      const db=await import('./analytics-store.js');
      await db.put('plans',plan);await db.put('reports',report);
    },{plan,report});
    const ui=page.locator('#dialog[open] .analytics-dlg');
    const btn=a=>ui.locator('[data-an="'+a+'"]');
    const snapshot=()=>page.evaluate(async()=>{
      const db=await import('./analytics-store.js');
      return JSON.stringify([await db.all('plans'),await db.all('reports'),localStorage['tv-tiempo-cal-v1']]);
    });
    const open=async(prepared=false)=>{
      await page.locator('.welcome [data-act="hub-analytics"]').click();
      await ui.locator('#an-history-menu').waitFor();
      await ui.locator('#an-history-menu').evaluate(d=>d.open=true);
      await btn('report').first().click();
      await ui.locator('[data-mtb-report] summary').click();
      if(prepared){
        assert.match(await ui.locator('[data-mtb-report]').textContent(),/Comparación posterior/);
        await btn('mtb-review').click();
        return;
      }
      assert.match(await ui.locator('[data-mtb-report]').textContent(),/Simulación posterior/);
      assert.match(await ui.locator('[data-mtb-report]').textContent(),/Motor GPT-6.3 Astra/);
      const panel=ui.locator('[data-mtb-report]');
      const trail=panel.getByRole('combobox',{name:'Dificultad de los senderos'});
      assert.equal(await trail.inputValue(),'auto');
      assert.deepEqual(await trail.locator('option').allTextContents(),['Auto','Fluido','Técnico','Muy técnico']);
      const before=await snapshot(),map=await ui.locator('#an-map').elementHandle(),chart=await ui.locator('#an-chart').elementHandle();
      const results=new Set();
      await trail.focus();
      for(const choice of ['flow','technical','veryTechnical','auto','veryTechnical']){
        await trail.selectOption(choice);
        const replay=mtbReplay({...plan,pace:withMtbTrail(pace,choice)},report);
        const time=clock(replay.movingMs);
        results.add(time);
        assert.deepEqual(await panel.locator('[data-mtb-replay] td').allTextContents(),
          [clock(report.reference),time,clock(Math.abs(report.moving-report.reference)),clock(Math.abs(report.moving-replay.movingMs))]);
        assert.match(await panel.locator('summary').innerText(),new RegExp(time));
        assert.ok(await trail.evaluate(el=>el===document.activeElement));
        assert.ok(await panel.evaluate(el=>el.open&&el.scrollWidth<=el.clientWidth+1));
      }
      assert.equal(results.size,4);
      assert.equal(await snapshot(),before);
      assert.ok(await map.evaluate(el=>el.isConnected));
      assert.ok(await chart.evaluate(el=>el.isConnected));
      if(process.env.AN_TRAIL_PREVIEW)await panel.screenshot({path:process.env.AN_TRAIL_PREVIEW+width+'.png'});
      await btn('tab').nth(1).click();
      await btn('tab').first().click();
      await panel.locator('summary').click();
      assert.equal(await trail.inputValue(),'veryTechnical');
      await btn('mtb-review').click();
      assert.ok(await ui.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    };
    await open();
    await ui.locator('#an-complete-file').setInputFiles({name:'actividad.gpx',mimeType:'application/gpx+xml',buffer:Buffer.from(gpx)});
    await ui.getByText('Tramos revisados.',{exact:false}).waitFor();
    assert.match(await ui.locator('#an-panel').textContent(),/10,0 km/);
    assert.equal(await btn('terrain-save').count(),0);
    await ui.locator('#an-comparable').check();
    await ui.locator('#an-group').check();
    await ui.locator('#an-group:not(:disabled)').waitFor();
    assert.equal(await btn('terrain-save').count(),0);
    await ui.locator('#an-group').uncheck();
    await ui.locator('#an-group:not(:disabled)').waitFor();
    assert.equal(await btn('cal-save').count(),0);
    if(process.env.AN_PREVIEW)await page.screenshot({path:process.env.AN_PREVIEW+width+'.png'});
    await btn('terrain-save').click();
    await btn('undo').waitFor();
    assert.ok(await btn('undo').evaluate(b=>b===document.activeElement));
    const data=await page.evaluate(()=>JSON.parse(localStorage['tv-tiempo-cal-v1']));
    assert.equal(data.length,1);assert.equal(data[0].key,terrainCalibrationKey(pace));
    assert.notEqual(data[0].key,timeCalibrationKey(pace));
    await btn('mtb-approve').click();
    await btn('mtb-remove').waitFor();
    await page.reload();await open(true);
    assert.equal(await btn('mtb-remove').count(),1);
    await btn('undo').click();
    assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage['tv-tiempo-cal-v1'])),[]);
    await btn('back').click();
    await ui.locator('#an-history-menu').waitFor();
    await ui.locator('#an-history-menu').evaluate(d=>d.open=true);
    const [saved]=await page.evaluate(async()=>await(await import('./analytics-store.js')).all('reports'));
    assert.equal(saved.notes.nutrition,'anotación anterior');
    assert.deepEqual(saved.ranges,report.ranges);
    assert.equal(saved.reliableSurfaces.length,2);
    assert.equal(saved.mtb.retrospective,true);
    assert.equal(saved.mtb.approved,true);
    // El sendero de la ruta empieza después del final de esta otra actividad.
    const early=analyzeRide(plan,ride.slice(0,501));
    await page.evaluate(async r=>{await(await import('./analytics-store.js')).put('reports',r);},early);
    await btn('refresh').click();
    await ui.locator('[data-an="report"][data-id="'+early.id+'"]').click();
    await ui.locator('[data-mtb-report] summary').click();
    assert.equal(await ui.locator('[data-mtb-replay]').count(),1);
    assert.equal(await ui.locator('[name=mtbTrail]').count(),0);
    await btn('back').click();
    await ui.locator('#an-history-menu').waitFor();
    await ui.locator('#an-history-menu').evaluate(d=>d.open=true);
    assert.deepEqual(errors,[]);
    await page.close();
    console.log('Analytics parcial · '+width+' px · simulación, revisión, confirmación y retirada');
  }
}finally{await browser.close();}
