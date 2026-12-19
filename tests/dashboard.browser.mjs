import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { chromium } from 'playwright';
import * as R from '../logic.js';

const root = resolve(import.meta.dirname,'..');
const MIME = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.gpx':'application/xml','.woff2':'font/woff2'};
const server = createServer(async (req,res)=>{
  try {
    const path = resolve(root,'.'+new URL(req.url,'http://localhost').pathname.replace(/\/$/,'/index.html'));
    if (!path.startsWith(root+sep)) {res.writeHead(403).end();return;}
    const body=await readFile(path);
    res.writeHead(200,{'Content-Type':MIME[extname(path)]||'application/octet-stream'}).end(body);
  } catch {res.writeHead(404).end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin = 'http://127.0.0.1:'+server.address().port;
let browser;
try {
  browser = await chromium.launch({...(process.env.CHROMIUM_PATH ? {executablePath:process.env.CHROMIUM_PATH} : {channel:'chrome'}),headless:true});
  for (const width of [320,390,768]) {
    const context=await browser.newContext({viewport:{width,height:844},serviceWorkers:'block'});
    const page=await context.newPage();
    await page.route('**/*',route => route.request().url().startsWith(origin) ? route.continue() : route.abort());
    await page.goto(origin);
    const welcome=page.locator('.welcome');
    await welcome.locator('#welcome-title').waitFor();
    assert.equal(await welcome.locator('.welcome-resume').count(),0);
    assert.ok(await welcome.locator('[data-act="file"]').isVisible());
    assert.ok(await welcome.evaluate(el=>el.scrollWidth<=el.clientWidth+1&&el.querySelector('h2').scrollWidth<=el.querySelector('h2').clientWidth+1));
    const uploadChooser=page.waitForEvent('filechooser');
    await welcome.locator('[data-act="file"]').click();
    await (await uploadChooser).setFiles([]);
    await welcome.locator('[data-act="recent"]').click();
    await page.locator('#dialog').getByText('Aún no has planificado ninguna ruta en este dispositivo.').waitFor();
    await page.locator('#dialog [data-act="close"]').click();

    await page.locator('[data-act="example"]').click();
    await page.locator('[data-act="go"]').click();
    const top=page.locator('#top'), create=top.locator('.dash-tac-btn');
    await create.waitFor();
    await page.locator('#menubtn').click();
    const menu=page.locator('#menu');
    assert.ok(await menu.isVisible());
    assert.equal(await menu.getByText('Ir a',{exact:true}).count(),0);
    assert.equal(await menu.locator('.menu-actions .mi').count(),7);
    assert.ok(await menu.locator('[data-act="fit"]').isVisible());
    assert.ok(await menu.locator('[data-act="reverse"]').isVisible());
    assert.equal(await page.locator('#sec-mapa [data-act="reverse"]').count(),0);
    assert.equal(await menu.locator('.menu-cal-status').textContent(),'PENDIENTE');
    assert.ok(await menu.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    await menu.locator('[data-act="menu-close"]').click();
    assert.equal(await menu.isVisible(),false);
    const mode = width===320?'sencilla':width===390?'rapida':'completa';
    await top.locator('[data-view="'+mode+'"]').click();
    const stableInput=await page.locator('#ridefile').elementHandle();
    await page.locator('#menubtn').click();
    const chooserPromise=page.waitForEvent('filechooser');
    await menu.getByText('Registrar actividad',{exact:true}).click();
    const chooser=await chooserPromise;
    assert.equal(await menu.isVisible(),false);
    assert.ok(await stableInput.evaluate(el=>el===document.getElementById('ridefile')));
    const parsed=R.parseGPX(await readFile(resolve(root,'ejemplo.gpx'),'utf8'));
    const points=R.buildTrack(parsed.points).points;
    const tl=R.timeline(points,R.paceTimeline({profile:'road_endurance',intent:'z2',ftp:250,rider:72,bike:8},[],{surfaces:[]}));
    const stamp=Date.UTC(2026,0,1);
    const ride='<gpx><trk><trkseg>'+points.map((q,i)=>'<trkpt lat="'+q.lat+'" lon="'+q.lon+'"><time>'+new Date(stamp+Math.round(tl.t[i]*1.02)).toISOString()+'</time></trkpt>').join('')+'</trkseg></trk></gpx>';
    await chooser.setFiles({name:'actividad-prueba.gpx',mimeType:'application/gpx+xml',buffer:Buffer.from(ride)});
    const compare=page.locator('#sec-compare');
    await compare.locator('#cmpcomparable').waitFor();
    assert.equal(await top.locator('[data-view="completa"]').getAttribute('aria-pressed'),'true');
    assert.match(await compare.locator('.time-registration-state').textContent(),/Confirma/);
    await compare.locator('[data-act="time-cal-save"]').click();
    assert.match(await page.locator('#toast').textContent(),/Confirma/);
    await compare.locator('#cmpcomparable').check();
    await compare.locator('[data-act="time-cal-save"]').click();
    await compare.getByRole('button',{name:'Registrada',exact:true}).waitFor();
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('tv-tiempo-cal-v1')).length),1);
    assert.equal(await compare.getByRole('button',{name:'Registrada',exact:true}).isDisabled(),true);
    await page.locator('#menubtn').click();
    assert.equal(await menu.locator('.menu-cal-status').textContent(),'EN CURSO');
    await menu.locator('[data-act="menu-close"]').click();

    await page.locator('#menubtn').click();
    await menu.locator('[data-act="sec-all"][data-v="0"]').click();
    assert.equal(await page.locator('#sec-compare').getAttribute('open'),null);

    assert.equal(await top.locator('#vsel-d').count(),0);
    await top.locator('[data-act="view-info"]').click();
    await page.locator('#dialog').getByText('Completa',{exact:true}).waitFor();
    await page.locator('#dialog [data-act="close"]').click();
    await top.locator('[data-act="tactica-info"]').click();
    await page.locator('#dialog').getByText('Totales e inventario de salida',{exact:true}).waitFor();
    await page.locator('#dialog [data-act="close"]').click();
    // Una salida de noche debe anunciar NO-GO sin dedicar espacio a sus motivos.
    const start=top.locator('[data-act="start-calendar"]'), prior=(await start.locator('b').textContent()).split(':');
    const changeTime=async(h,m)=>{
      await start.click();
      const dlg=page.locator('#dialog');
      await dlg.locator('[data-act="start-month"][data-delta="1"]').click();
      await dlg.locator('[data-act="start-month"][data-delta="-1"]').click();
      await dlg.locator('[data-act="start-day"][aria-pressed="true"]').click();
      await dlg.locator('#start-hour').fill(h);
      await dlg.locator('#start-minute').fill(m);
      await dlg.locator('[data-act="start-apply"]').click();
    };
    await changeTime('23','30');
    const risk=top.locator('.verdict-compact');
    await risk.getByText('NO-GO // RIESGO',{exact:true}).waitFor();
    assert.equal(await risk.locator('.verdict-detail').isVisible(),false);
    assert.ok((await risk.boundingBox()).height<=44);
    await risk.locator('summary').click();
    assert.ok(await risk.locator('.verdict-detail').isVisible());
    await risk.locator('summary').click();
    const sec1=page.locator('#sec-resumen');
    if(await sec1.getAttribute('open')!==null) await sec1.locator(':scope > summary').click();
    assert.ok((await sec1.locator('#s1sum').boundingBox()).height<=38);
    assert.ok((await sec1.locator('#s1sum').textContent()).includes('NO-GO'));
    await sec1.locator(':scope > summary').click();
    const light=sec1.locator('[data-k="luz"]');
    assert.ok((await light.locator('summary').boundingBox()).height<=60);
    assert.ok((await light.locator('summary').textContent()).includes('noche'));
    // Todas las filas usan la misma columna de valores y tipografía, incluso con datos largos.
    const alignment = await sec1.locator('#s1').evaluate(el=>{
      const rows=[...el.querySelectorAll(':scope > details.fact > summary')];
      return rows.map(row=>{
        const label=row.querySelector(':scope > b'), value=row.querySelector(':scope > .s1-value');
        return { label:label.getBoundingClientRect().left, value:value.getBoundingClientRect().left,
          font:getComputedStyle(value).fontSize, overflow:row.scrollWidth-row.clientWidth,
          columns:getComputedStyle(row).gridTemplateColumns };
      });
    });
    assert.ok(alignment.length>=6);
    for(const row of alignment){
      assert.ok(Math.abs(row.label-alignment[0].label)<=1);
      assert.ok(Math.abs(row.value-alignment[0].value)<=1);
      assert.equal(row.font,alignment[0].font);
      assert.equal(row.columns,alignment[0].columns);
      assert.ok(row.overflow<=1);
    }

    await changeTime(prior[0],prior[1]);
    await top.locator('[data-view="sencilla"]').click();
    await create.click();
    await top.getByText('Estrategia creada',{exact:true}).waitFor();
    assert.equal(await top.locator('[data-view="sencilla"]').getAttribute('aria-pressed'),'true');
    assert.equal(await page.locator('#tacbtn').count(),0);
    assert.ok(await page.locator('#change').isVisible());
    assert.ok(await top.locator('.dash-tac-btn').isVisible());
    await page.locator('#change').click();
    const share=page.locator('dialog[open] .share-list');
    assert.equal(await share.locator('button').count(),7);
    assert.equal(await share.locator('button').nth(1).getAttribute('data-act'),'race-open');
    assert.equal(await share.locator('button').nth(2).getAttribute('data-do'),'tubo');
    assert.ok(await share.evaluate(el=>el.scrollWidth<=el.clientWidth+1&&new Set([...el.children].map(c=>c.getBoundingClientRect().left)).size===1));
    const vp=page.locator('dialog[open] [data-fit-vp]');
    assert.equal(await vp.inputValue(),'central');
    assert.match(await vp.locator('option[value="slow"]').textContent(),/Plan conservador/);
    const fitDownload=page.waitForEvent('download');
    await share.getByRole('button',{name:'Descargar FIT Ruta y avisos configurados'}).click();
    const fitFile=await fitDownload;
    assert.ok(fitFile.suggestedFilename().endsWith('.fit'));
    const fitBytes=await readFile(await fitFile.path());
    assert.equal(fitBytes.subarray(8,12).toString('ascii'),'.FIT');
    assert.ok(R.parseFIT(fitBytes.buffer.slice(fitBytes.byteOffset,fitBytes.byteOffset+fitBytes.byteLength)).points.length>1);
    await vp.selectOption('slow');
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('tv-fit-virtual-partner'))),'slow');
    if(await page.locator('#sec-export [data-fit-vp]').count()) assert.equal(await page.locator('#sec-export [data-fit-vp]').inputValue(),'slow');
    const slowDownload=page.waitForEvent('download');
    await share.locator('[data-act="fit"]').click();
    const slowBytes=await readFile(await (await slowDownload).path());
    assert.notDeepEqual(slowBytes,fitBytes);
    await vp.selectOption('off');
    const offDownload=page.waitForEvent('download');
    await share.locator('[data-act="fit"]').click();
    assert.notDeepEqual(await readFile(await (await offDownload).path()),slowBytes);
    await vp.selectOption('central');
    assert.ok(await share.isVisible());
    await share.locator('[data-act="race-open"]').click();
    const race=page.locator('dialog[open] .race-dlg');
    await race.locator('.race-display').waitFor();
    assert.match(await race.locator('.race-delta').textContent(),/ADELANTADO/);
    await race.locator('#race-delay').evaluate(el=>{el.value='48';el.dispatchEvent(new Event('input',{bubbles:true}));});
    assert.match(await race.locator('.race-delta').textContent(),/RETRASADO/);
    assert.match(await race.locator('.race-delta').textContent(),/00:48/);
    assert.ok(await race.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    const codeDownload=page.waitForEvent('download');await race.locator('[data-act="race-code"]').click();
    const raceCode=await readFile(await (await codeDownload).path(),'utf8');
    const {decodeRacePlan}=await import('../race-plan.js');
    const plan=decodeRacePlan(raceCode);assert.equal(plan.mode,'central');
    const raceDownload=page.waitForEvent('download');await race.locator('[data-act="race-fit"]').click();
    const raceFile=await raceDownload;assert.ok(raceFile.suggestedFilename().includes('TV'+plan.id));
    await race.locator('[data-race-mode]').selectOption('slow');
    const slowCodeDownload=page.waitForEvent('download');await race.locator('[data-act="race-code"]').click();
    const raceSlow=decodeRacePlan(await readFile(await (await slowCodeDownload).path(),'utf8'));
    assert.equal(raceSlow.mode,'slow');assert.ok(raceSlow.total>plan.total);
    await race.locator('[data-act="race-back"]').click();
    await share.locator('[data-do="tubo"]').click();
    const tube=page.locator('dialog[open] .cardlg');
    await tube.locator('img').waitFor();
    await page.waitForFunction(()=>document.querySelector('dialog[open] .cardlg img')?.naturalWidth>0);
    const tubeSizes=tube.locator('#tubeheight');
    assert.equal(await tubeSizes.inputValue(),'200');
    if(await tube.locator('[data-act="tubo-pdf"]').isEnabled()){
      for(const [mm,pt] of [['150','425.20'],['200','566.93']]){
        await tubeSizes.selectOption(mm);
        const waiting=page.waitForEvent('download');
        await tube.locator('[data-act="tubo-pdf"]').click();
        const download=await waiting;
        const contents=(await readFile(await download.path())).toString('latin1');
        assert.ok(contents.includes('99.21 0 0 '+pt+' '));
      }
    }
    await tube.locator('[data-act="close"]').click();
    await top.locator('[role="tab"][data-toptab="tiempo"]').click();
    assert.ok(await create.isVisible());
    await top.locator('[role="tab"][data-toptab="briefing"]').click();
    const briefing=top.locator('#tp-briefing');
    await briefing.getByText('Inventario de salida',{exact:true}).waitFor();
    assert.ok(await briefing.locator('.briefing-totals').isVisible());
    assert.equal(await top.locator('.verdict-compact').count(),0);
    assert.ok(await briefing.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    const breakdown=briefing.locator('.briefing-breakdown');
    if(await breakdown.count()){
      assert.equal(await breakdown.locator('.briefing-parts').isVisible(),false);
      await breakdown.locator('summary').click();
      assert.ok(await breakdown.locator('.briefing-parts').isVisible());
      await breakdown.locator('summary').click();
    }
    const item=briefing.locator('input[data-inv]').first();
    await item.check();
    const id=await item.getAttribute('data-inv');
    await top.locator('[data-toptab="briefing"]').press('ArrowRight');
    assert.equal(await top.locator('[data-toptab="ruta"]').getAttribute('aria-selected'),'true');
    await top.locator('[data-toptab="briefing"]').click();
    assert.equal(await briefing.locator('input[data-inv="'+id+'"]').isChecked(),true);
    await top.locator('[role="tab"][data-toptab="ruta"]').click();
    assert.ok(await top.locator('.dash-tac-summary').isVisible());
    assert.equal(await page.locator('#rest [data-act="tactica"]').count(),0);
    const sizes=await top.evaluate(el=>{
      const bounding = selector=>el.querySelector(selector).getBoundingClientRect();
      return { overflow:el.scrollWidth-el.clientWidth, mode:bounding('#view').bottom,
        pace:bounding('.dash-pace').top, paceEnd:bounding('.dash-pace').bottom,
        create:bounding('.dash-tac-btn').top, createEnd:bounding('.dash-tac-btn').bottom,
        tabs:bounding('.toptabs').top};
    });
    assert.ok(sizes.overflow<=1,`desbordamiento de portada a ${width}px`);
    assert.ok(sizes.mode<=sizes.pace && sizes.paceEnd<=sizes.create && sizes.createEnd<=sizes.tabs,`orden/solapamiento a ${width}px`);
    await top.locator('[data-act="smart-undo"]').click();
    await top.getByText('Crear tu TactikVelo',{exact:true}).waitFor();
    if(width===390) {
      const mapEntry=page.locator('.ertoolbar [data-act="er-open"]');
      assert.equal((await mapEntry.textContent()).trim(),'');
      assert.equal(await mapEntry.getAttribute('aria-label'),'Abrir el modo En ruta');
      assert.deepEqual(await mapEntry.evaluate(el=>[getComputedStyle(el).width,getComputedStyle(el).height]),['44px','44px']);
      await top.locator('[data-act="qv-open"]').click();
      const quick=page.locator('#qv[open]');
      await quick.locator('[data-act="er-open"]').waitFor();
      assert.equal(await quick.locator('[data-act="qv-gps"],[data-act="qv-wake"]').count(),0);
      assert.equal(await quick.locator('.qv-mapbar button').count(),1);
      await quick.locator('[data-act="er-open"]').click();
      const er=page.locator('#enruta'), firm=er.locator('[data-chip="surface"]');
      await er.waitFor();
      assert.equal(await mapEntry.isVisible(),false);
      assert.equal(await quick.count(),0);
      await page.waitForFunction(()=>document.body.classList.contains('noscroll')&&document.activeElement?.matches('#enruta .erexit'));
      await firm.waitFor();
      assert.equal(await er.locator('[data-chip="mapArrows"]').count(),0);
      if(await firm.getAttribute('aria-pressed')==='true') await firm.click();
      await firm.click();
      assert.equal(await firm.getAttribute('aria-pressed'),'true');
      assert.ok(await er.locator('#er-surface-legend').isVisible());
      await firm.click();
      assert.equal(await firm.getAttribute('aria-pressed'),'false');
      assert.equal(await er.locator('#er-surface-legend').isVisible(),false);
      await er.locator('.er-handle').press('Enter');
      await er.locator('.er-handle').press('Enter');
      await er.locator('#er-road .qv-body').waitFor();
      assert.equal(await er.locator('#er-road [data-act="er-open"]').count(),0);
      assert.ok(await er.locator('#er-road [data-act="qv-wake"],#er-road [data-act="qv-gps"]').count()>0);
      await er.locator('[data-act="er-exit"]').click();
    }
    await top.locator('[data-act="home"]').click();
    await welcome.locator('.welcome-resume').waitFor();
    assert.match(await welcome.locator('.welcome-distance').textContent(),/km$/);
    assert.ok(await welcome.evaluate(el=>el.scrollWidth<=el.clientWidth+1&&el.querySelector('.welcome-resume').scrollWidth<=el.querySelector('.welcome-resume').clientWidth+1));
    if (width===390) {
      await welcome.locator('[data-act="hub-race"]').click();
      await page.locator('#dialog [data-act="hub-open"]').first().click();
      await page.locator('#dialog [data-fit-vp]').waitFor();
      assert.ok(await page.locator('#dialog [data-act="fit"]').isVisible());
      await page.locator('#dialog [data-act="race-open"]').click();
      await page.locator('#dialog .race-display').waitFor();
      await page.locator('#dialog [data-act="close"]').click();
      await top.locator('[data-act="home"]').click();
    }
    {
      await welcome.locator('[data-act="hub-analytics"]').click();
      // Las exportaciones anteriores han congelado horarios independientes.
      const analytics=page.locator('#dialog .analytics-dlg');
      await analytics.locator('#an-reference').waitFor();
      assert.ok(await analytics.locator('#an-reference option').count()>=2);
      const reference=await analytics.locator('#an-reference').inputValue();
      await analytics.locator('#an-file').setInputFiles({name:'actividad-prueba-analytics.gpx',mimeType:'application/gpx+xml',buffer:Buffer.from(ride)});
      await analytics.locator('.an-results').waitFor();
      assert.ok(await analytics.locator('.an-confidence').isVisible());
      assert.ok(await analytics.evaluate(el=>el.scrollWidth<=el.clientWidth+1),'Analytics sin scroll horizontal');
      const original=await analytics.locator('.an-results').textContent();
      await analytics.locator('#an-sim').check();
      assert.match(await analytics.locator('.an-results').textContent(),/Simulación/);
      await analytics.locator('[data-an="tab"][data-i="1"]').click();
      await analytics.locator('#an-profile').waitFor();
      await analytics.locator('[data-an="tab"][data-i="2"]').click();
      await analytics.getByText('Previstas',{exact:true}).waitFor();
      await analytics.locator('[data-an="tab"][data-i="3"]').click();
      await analytics.getByText('Muestra válida',{exact:true}).waitFor();
      await analytics.locator('[data-act="close"]').click();
      await page.reload();
      await welcome.locator('[data-act="analytics-report"]').first().click();
      await analytics.locator('.an-results').waitFor();
      assert.equal(await analytics.locator('.an-results').textContent(),original,'El informe conserva el plan exacto tras recargar');
      await analytics.locator('[data-an="back"]').click();
      await analytics.locator('#an-reference').selectOption(reference);
      await analytics.locator('#an-file').setInputFiles({name:'renombrada.gpx',mimeType:'application/gpx+xml',buffer:Buffer.from(ride)});
      await analytics.locator('.an-results').waitFor();
      await analytics.locator('[data-an="back"]').click();
      await analytics.locator('[data-an="report"]').first().waitFor();
      assert.equal(await analytics.locator('[data-an="report"]').count(),1,'Sin duplicar la actividad');
      await analytics.locator('.an-legacy summary').click();
      await page.locator('#dialog [data-act="hub-open"]').first().click();
      await page.locator('#sec-compare[open]').waitFor();
      assert.ok(await page.locator('#sec-compare [data-act="ride-pick"]').isVisible());
      await top.locator('[data-act="home"]').click();
    }
    await welcome.locator('[data-act="resume"]').click();
    await top.locator('.dash-tac-btn').waitFor();
    if (width===320) {
      await top.locator('[data-act="home"]').click();
      await welcome.locator('[data-act="forget"]').click();
      assert.equal(await welcome.locator('.welcome-resume').count(),0);
      await welcome.locator('[data-act="recent"]').click();
      assert.ok(await page.locator('#dialog [data-act="open-rec"]').count()>0);
      await page.locator('#dialog [data-act="close"]').click();
    }
    await context.close();
  }
  console.log('Portada comprobada en Chrome a 320, 390 y 768 px.');
  const context=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
  const page=await context.newPage();
  const gpx=await readFile(resolve(root,'ejemplo.gpx'),'utf8');
  const gpxPoint=[...gpx.matchAll(/<trkpt lat="([^"]+)" lon="([^"]+)"/g)][100];
  const fixture={elements:[{type:'node',id:987654,lat:+gpxPoint[1],lon:+gpxPoint[2],tags:{amenity:'cafe',name:'Bar de prueba'}}]};
  await page.route('**/*',route=>{
    const url=route.request().url();
    if(url.startsWith(origin))return route.continue();
    if(url.includes('interpreter') && route.request().method()==='POST') {
      return route.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(fixture)});
    }
    return route.abort();
  });
  await page.goto(origin);
  await page.locator('[data-act="example"]').click();
  await page.locator('[data-act="go"]').click();
  const top=page.locator('#top');
  // Select service layer and open actual marker popup (no real POIs or external calls).
  const layer=page.locator('[data-chip="showServ"]');
  if(await layer.getAttribute('aria-pressed')!=='true') await layer.click();
  const marker=page.locator('#map .svdot.k-bar').first();
  await marker.waitFor({timeout:45000});
  await marker.click();
  const popup=page.locator('#map .poi-popup');
  await popup.getByText('Bar de prueba',{exact:true}).waitFor();
  await popup.locator('[data-poi-stop]').selectOption('10');
  assert.equal(await popup.locator('[data-poi-water]').isChecked(),false);
  await popup.locator('[data-act="poi-save"]').click();
  const readPlan=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('tv-ultima')));
  const first=await readPlan();
  assert.equal(first.wps.length,1);
  assert.equal(first.wps[0].name,'Bar de prueba');
  assert.equal(first.wps[0].stop,10);
  assert.equal(first.wps[0].water,false);
  await top.locator('[data-view="completa"]').click();
  await top.locator('.dash-tac-btn').click();
  await top.getByText('Estrategia creada',{exact:true}).waitFor();
  const sections=await page.locator('#sec-avit').evaluate(el=>['f-bidones','f-agua','f-serv'].map(k=>el.querySelector('[data-sec="'+k+'"]')?.parentElement===el));
  assert.deepEqual(sections,[true,true,true]);
  await top.locator('[data-act="home"]').click();
  await page.locator('[data-act="example"]').click();
  await page.locator('[data-act="go"]').click();
  await top.locator('[data-act="home"]').click();
  await page.locator('[data-act="recent"]').click();
  await page.locator('[data-act="open-rec"][data-id="'+first.id+'"]').click();
  await top.locator('.dash-tac-btn').waitFor();
  assert.equal((await readPlan()).wps[0].name,'Bar de prueba');
  await context.close();
  console.log('Mapa, servicio guardado, secciones independientes y recuperación de ruta comprobados en Chrome.');

} finally {
  await browser?.close();
  await new Promise(r=>server.close(r));
}
