// Rutómetro resume el Planner: mismo motor, horario, potencias y tomas, sin parámetros propios.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve,sep} from 'node:path';
import {chromium} from 'playwright';
import {openOldNutrition,closeNutrition} from './nutri-anterior.mjs';
const root=resolve(import.meta.dirname,'..'),base='http://localhost/TactikVelo/';
const browser=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{channel:'chrome'});
function forecast(q){
  const a=Date.parse(q.get('start_date'))/1000,b=Date.parse(q.get('end_date'))/1000;
  const time=Array.from({length:24*(1+(b-a)/86400)},(_,i)=>a+3600*i),fill=v=>time.map(()=>v);
  return q.get('latitude').split(',').map(()=>({hourly:{time,temperature_2m:fill(14),apparent_temperature:fill(13),wind_speed_10m:fill(24),
    wind_direction_10m:fill(290),wind_gusts_10m:fill(38),precipitation_probability:fill(5),precipitation:fill(0),weather_code:fill(1),
    cloud_cover:fill(20),relative_humidity_2m:fill(50),dew_point_2m:fill(4),uv_index:fill(2),is_day:fill(1)}}));
}
try{
  const page=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block'});
  page.setDefaultTimeout(9000);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>{
    const url=new URL(r.request().url()),headers={'access-control-allow-origin':'*'};
    if(url.hostname==='api.open-meteo.com'&&url.pathname==='/v1/forecast')return r.fulfill({headers,json:forecast(url.searchParams)});
    if(!url.href.startsWith(base))return r.abort();
    const file=resolve(root,url.pathname.slice('/TactikVelo/'.length)||'index.html');
    return file.startsWith(root+sep)?r.fulfill({path:file}):r.abort();
  });
  await page.goto(base);
  await page.locator('#file').setInputFiles({name:'r.gpx',mimeType:'application/gpx+xml',buffer:await readFile(resolve(root,'ejemplo.gpx'))});
  await page.locator('[data-act="go"]').click();
  await page.locator('[data-act="step-completa"]').click();
  await page.locator('[data-act="step-create"]').click();
  const board=page.locator('#top .pv-board'),book=page.locator('#race-mobile[open]');
  await page.locator('.pv-weather').waitFor();
  const text=l=>l.first().innerText().then(t=>t.replace(/\s+/g,' ').trim());
  const arrivals=new Set();
  for(const engine of ['','central','slow','precision','road','motion']){
    if(engine){
      await board.locator('[data-act="step-engine"]').click();
      await page.locator('#dialog input[name="scenario"][value="'+engine+'"]').check();
      await page.locator('#dialog form button[type="submit"]:not([name="automatic"])').click();
      await page.locator('#dialog').waitFor({state:'hidden'});
    }
    const planner={
      motor:await text(board.locator('[data-act="step-engine"] b')),
      arrival:await text(board.locator('.pv-arrival strong')),
      duration:await text(board.locator('.pv-figures .pv-stat').filter({hasText:'Duración'}).locator('strong')),
      work:(await text(board.locator('.pv-aux'))).match(/([\d.]+) kJ/)[1],
      watts:await board.locator('.pv-power strong').allInnerTexts(),
      gph:await text(board.locator('[data-pv="f-hidratos"] strong')),
    };
    // Las tomas, una por una, en la hoja del Planner.
    await board.locator('[data-pv="f-tomas"]').first().click();
    await openOldNutrition(page,'f-tomas');
    const list=await page.evaluate(()=>document.querySelector('#top').parentElement.innerText);
    await page.locator('#top [data-pv="back"]').click();
    await closeNutrition(page);
    await page.locator('.pv-book-launch').click();
    assert.equal(await text(book.locator('.rm-eta')),planner.arrival,engine+': llegada');
    const rows=await book.locator('.rm-point').evaluateAll(els=>els.map(el=>[el.className,el.querySelector('.rm-number').textContent,el.lastChild.textContent]));
    assert.equal(rows.at(-1)[2],planner.arrival,engine+': meta');
    const meals=rows.filter(r=>/rm-food/.test(r[0]));
    assert.ok(meals.length>0);
    for(const [,km,hour] of meals){
      assert.ok(list.includes(km),engine+': toma en km '+km);
      // Con un motor elegido, el Planner también usa un único horario para las tomas.
      if(engine)assert.ok(list.includes(hour),engine+': toma a las '+hour);
    }
    const start=book.locator('.rm-point.rm-start');
    assert.ok((await start.innerText()).includes(planner.motor.replace(/ \W$/,'').trim()),engine+': motor');
    await start.click();
    const setup=await book.locator('.rm-edit').evaluate(el=>[...el.querySelectorAll('.rm-set')].map(r=>[...r.querySelectorAll('b,i,input,select')].map(x=>x.matches('select')?x.selectedOptions[0].text:x.value??x.textContent).join(' ')).join(' | '));
    for(const value of [planner.arrival,planner.duration.replace(' h',''),planner.work+' kJ',planner.gph.replace(/\s*g\/h/,'')+' g/h',...planner.watts.map(w=>w.replace(/\s+/g,' ').trim())])
      assert.ok(setup.includes(value),engine+': '+value+' en '+setup);
    // Cambiar una subida recalcula la llegada con ese mismo motor; volver a «Plan» la deja como estaba.
    const climb=book.locator('.rm-point.rm-climb').first(),zone=book.locator('[data-rm-edit="climb-zone"]'),eta=book.locator('.rm-eta');
    await climb.click();await zone.selectOption('sweet');
    await climb.filter({hasText:'Sweet Spot'}).waitFor();
    const faster=await text(eta);
    assert.ok(faster<planner.arrival,engine+': '+faster+' con la subida a Sweet Spot');
    await zone.selectOption('plan');await climb.filter({hasNotText:'Sweet Spot'}).waitFor();
    assert.equal(await text(eta),planner.arrival,engine+': vuelve al plan');
    // La hoja completa cuenta lo mismo.
    await book.locator('[data-rm-options]').click();await book.locator('[data-rm-link="roadbook"]').click();
    const sheet=await text(page.locator('.rb-clock'));
    assert.ok(sheet.includes(planner.arrival)&&!/conservadora/i.test(sheet),engine+': '+sheet);
    await page.locator('#top [data-pv="back"]').click();
    arrivals.add(planner.arrival);
    console.log('Rutómetro = Planner · '+planner.motor.replace(/\s+/g,' ')+' · '+planner.arrival+' · subida a Sweet Spot '+faster);
  }
  assert.ok(arrivals.size>1,'la prueba compara motores con horarios distintos');
  assert.deepEqual(errors,[]);
}finally{await browser.close()}
