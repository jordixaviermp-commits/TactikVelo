// Nutrición: resumen con mapa y perfil, y todo lo que ofrecían las páginas anteriores. Cada cambio llega al plan guardado.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve,sep} from 'node:path';
import {chromium} from 'playwright';
const root=resolve(import.meta.dirname,'..'),base='http://localhost/TactikVelo/',shots=process.env.SHOTS;
const browser=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{channel:'chrome'});
function forecast(q){
  const a=Date.parse(q.get('start_date'))/1000,b=Date.parse(q.get('end_date'))/1000;
  const time=Array.from({length:24*(1+(b-a)/86400)},(_,i)=>a+3600*i),fill=v=>time.map(()=>v);
  return q.get('latitude').split(',').map(()=>({hourly:{time,temperature_2m:fill(22),apparent_temperature:fill(22),wind_speed_10m:fill(8),
    wind_direction_10m:fill(290),wind_gusts_10m:fill(12),precipitation_probability:fill(5),precipitation:fill(0),weather_code:fill(1),
    cloud_cover:fill(20),relative_humidity_2m:fill(50),dew_point_2m:fill(9),uv_index:fill(2),is_day:fill(1)}}));
}
try{
  for(const width of [320,390,1280]){
    const page=await browser.newPage({viewport:{width,height:844},serviceWorkers:'block'});
    page.setDefaultTimeout(9000);
    const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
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
    const N=page.locator('#race-mobile[data-nutri][open]'),F=async()=>(await page.evaluate(()=>JSON.parse(localStorage['tv-ultima'])));
    const tab=k=>N.locator(`[data-nt-tab="${k}"]`).click(),state=N.locator('.nt-state'),tiles=N.locator('.nt-tiles'),undo=N.locator('[data-nt-op="undo"]');
    const meals=N.locator('.rm-point.rm-food'),shot=n=>shots?page.screenshot({path:`${shots}/${width}-${n}.png`}):0;
    const fits=async n=>{const over=await page.evaluate(()=>{const w=innerWidth;return [...document.querySelectorAll('#race-mobile :is(.nt-body,.nt-tiles,.nt-state,.rm-top,.rm-bottom,.rm-settings) *')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&(r.right>w+1||r.left<-1)}).map(e=>e.className||e.tagName).slice(0,4)});assert.deepEqual(over,[],n+' se sale a '+width)};
    // Al acabar una consulta la pantalla se repinta con marcadores nuevos, y boundingBox() da null si coincide con la lectura.
    const still=async pin=>{
      for(let i=0,last,now;i<100;i++,last=now){
        now=await pin.boundingBox();
        if(now&&now.x===last?.x&&now.y===last.y)return now;
        await page.waitForTimeout(50);
      }
      assert.fail('el marcador no se queda quieto a '+width);
    };
    const enter=()=>page.locator('#top [data-pv="sec-avit"]').first().click();
    await page.locator('.pv-book-launch').waitFor();const home=await page.evaluate(()=>document.querySelector('#toast').parentElement.tagName);
    await enter();await N.waitFor();
    await tiles.filter({hasText:/%/}).waitFor();
    // Resumen fijo y automático.
    await state.filter({hasText:/Automático/}).waitFor();
    const n0=await meals.count(),auto=await F();
    assert.ok(n0>=3);assert.match(await tiles.innerText(),/hidratos[\s\S]*agua[\s\S]*sodio/i);
    assert.equal(await N.locator('.nt-plot .rm-pin.rm-food').count(),n0);
    assert.equal(await undo.count(),0,'la previsión no cuenta como cambio');
    await shot('tomas');await fits('tomas');
    // Tocar una toma la abre en el sitio y editarla pasa el plan a tus tomas.
    await meals.nth(1).click();
    const field=N.locator('.nt-detail input[type=number]').first();await field.waitFor();await shot('editor');await fits('editor');
    await field.fill('2');await field.blur();
    await state.filter({hasText:/Editado por ti/}).waitFor();
    assert.match(await state.innerText(),/El motor propone/);
    assert.ok((await F()).fuel.tomas.length>=n0);
    assert.ok(await N.locator('.rm-point.rm-food .nt-tag.is-own').count()>=1);
    await undo.click();await state.filter({hasText:/Automático/}).waitFor();
    assert.equal((await F()).fuel.tomas??null,null);
    // Arrastrar en el perfil.
    const pin=N.locator('.nt-plot .rm-pin.rm-food').first(),b=await still(pin);
    await page.mouse.move(b.x+12,b.y+12);await page.mouse.down();await page.mouse.move(b.x+42,b.y+12,{steps:5});await page.mouse.up();
    await state.filter({hasText:/Editado por ti/}).waitFor();
    const at=await still(pin);assert.ok(at.x>b.x+20,'la toma se ha movido '+[b.x,at.x]);
    await state.locator('[data-act="fuel-auto"]').click();
    await state.filter({hasText:/Automático/}).waitFor();
    // Añadir toma, relleno y parada en el km elegido. fill() reintenta si un repintado sustituye el deslizador; evaluate() no.
    await N.locator('[data-nt-cursor]').fill('20000');
    await N.locator('[data-nt-add="refill"]').click();
    await N.locator('.rm-point.rm-water[aria-expanded="true"]').waitFor();
    assert.ok((await F()).fuel.refills.some(r=>Math.abs((r.d??r)-20000)<100));
    await N.locator('[data-act="refill-del"]').click();
    await N.locator('[data-nt-cursor]').fill('30000');
    await N.locator('[data-nt-add="station"]').click();
    const stop=N.locator('.rm-point.rm-stop[aria-expanded="true"]');await stop.waitFor();await shot('parada');await fits('parada');
    await N.locator('[data-stfood]').selectOption('trae');await N.locator('[data-act="bring-add"]').first().waitFor();await fits('traen');
    await N.locator('[data-ststop]').selectOption('10');
    assert.equal((await F()).wps.find(w=>w.type==='oficial').stop,10);
    await N.locator('[data-act="del-wp"]').click();await stop.waitFor({state:'detached'});
    await N.locator('[data-nt-add="meal"]').click();
    await state.filter({hasText:/Editado por ti/}).waitFor();assert.equal(await meals.count(),n0+1);
    await state.locator('[data-act="fuel-auto"]').click();await state.filter({hasText:/Automático/}).waitFor();
    // Agua.
    await N.locator('[data-nt-tile="water"]').click();
    assert.match(await N.locator('.nt-water').innerText(),/fuente|parada|agua/i);await shot('agua');await fits('agua');
    if(await N.locator('.rm-point.rm-dry').count()){
      await N.locator('.rm-point.rm-dry').first().click();await N.locator('[data-nt-add="pick"]').click();
      await N.locator('.rm-point.rm-bottle').first().waitFor();assert.ok((await F()).fuel.bottles.some(x=>x.pick));
    }
    // Ajustes: motor frente a ciclista.
    await tab('ajustes');await shot('ajustes');await fits('ajustes');
    const engine=N.locator('[data-nt-op="engine"]');if(await engine.count())await engine.click();
    await N.locator('.nt-who').filter({hasText:/Sigues al motor en todo/}).waitFor();
    const proposal=(await F()).gph;
    await N.locator('[data-nt-gph]').fill('80');await N.locator('[data-nt-gph]').blur();
    await N.locator('.nt-duo .is-own').filter({hasText:/Tú decides/i}).waitFor();
    assert.match(await N.locator('.nt-duo').innerText(),new RegExp(proposal+'[\\s\\S]*80'));
    assert.match(await N.locator('.nt-guide').innerText(),/entrenamiento/);await shot('tuyo');
    assert.equal((await F()).gphAuto,false);
    await N.locator('[data-nt-op="gph-auto"]').click();await N.locator('.nt-duo .is-own').waitFor({state:'detached'});
    assert.equal((await F()).gph,proposal);
    for(const [sel,v,read] of [['[data-fuel="mlh"]','720',f=>f.fuel.mlh],['[data-fuel="naTarget"]','610',f=>f.fuel.naTarget]]){
      await N.locator(sel).fill(v);await N.locator(sel).blur();await N.locator('.nt-use').first().waitFor();assert.equal(read(await F()),+v);
      await N.locator('.nt-use').first().click();await N.locator('.nt-use').first().waitFor({state:'detached'});
    }
    await N.locator('[data-nt-spread]').selectOption('manual');await N.locator('#every').selectOption('45');
    assert.equal((await F()).every,45);
    await N.locator('[data-water-sweat]').selectOption({index:2});await N.locator('[data-sweat-salt]').selectOption('high');
    await N.locator('[data-fuel="holders"]').selectOption('3');await N.locator('[data-fuel="bottleSize"]').selectOption('750');
    assert.equal((await F()).fuel.bottleSize,750);
    await N.locator('[data-nt-drinkmode]').selectOption('manual');assert.equal((await F()).fuel.drinkMode,'manual');
    await N.locator('[data-act="drinkmode"]').click();
    const bottles=(await F()).fuel.bottles.length;
    await N.locator('[data-act="bottle-add"]').click();assert.equal((await F()).fuel.bottles.length,bottles+1);
    await N.locator('.nt-bottle summary').first().click();
    await N.locator('[data-bottle="hc"][data-i="0"]').fill('47');await N.locator('[data-bottle="hc"][data-i="0"]').blur();
    assert.equal((await F()).fuel.bottles[0].hc,47);
    await N.locator('[data-bpick="0"]').selectOption('km');await N.locator('[data-bpickkm="0"]').fill('22');await N.locator('[data-bpickkm="0"]').blur();
    assert.equal((await F()).fuel.bottles[0].pick.d,22000);
    await N.locator('[data-nt-all]').selectOption('60');assert.ok((await F()).fuel.bottles.every(b=>b.hc===60));
    await N.locator('[data-fuel="refillWith"]').selectOption('igual');assert.equal((await F()).fuel.refillWith,'igual');
    await N.locator('[data-act="bottles-smart"]').click();
    // Un relleno puesto a mano se arrastra por el perfil.
    await tab('tomas');await N.locator('[data-nt-cursor]').fill('15000');
    await N.locator('[data-nt-add="refill"]').click();await N.locator('.rm-point.rm-water[aria-expanded="true"]').waitFor();
    const fill=N.locator('.nt-plot .rm-water.is-on'),fb=await still(fill),km0=(await F()).fuel.refills.find(r=>Math.abs(r.d-15000)<200).d;
    await page.mouse.move(fb.x+12,fb.y+12);await page.mouse.down();await page.mouse.move(fb.x+30,fb.y+12,{steps:4});await page.mouse.up();
    assert.ok((await F()).fuel.refills.some(r=>r.d>km0+1000),'el relleno se ha movido');
    await undo.click();assert.ok((await F()).fuel.refills.some(r=>r.d===km0),'deshacer lo devuelve');
    await tab('ajustes');
    const adv=N.locator('[data-nt-open="adv"]');await adv.locator('summary').click();
    await N.locator('[data-nt-work="mode"]').selectOption('time');await N.locator('[data-nt-work="everyMin"]').fill('35');await N.locator('[data-nt-work="everyMin"]').blur();
    await page.waitForFunction(()=>JSON.parse(localStorage['tv-ultima']).fuel.strategy?.everyMin===35);
    assert.ok(await adv.evaluate(e=>e.open),'Avanzado sigue abierto');
    await N.locator('[data-nt-work="drinkPortion"]').selectOption('1');await N.locator('[data-nt-work="budget"]').fill('1500');await N.locator('[data-nt-work="budget"]').blur();
    assert.equal((await F()).fuel.strategy.budget,1500);
    assert.equal((await F()).fuel.strategy.drinkPortion,1);
    await fits('avanzado');await shot('avanzado');
    await N.locator('[data-nt-op="work-remember"]').click();
    // Los editores de siempre se abren encima y devuelven aquí.
    await N.locator('[data-act="work-settings"]').click();await page.locator('dialog[open]').nth(1).waitFor();await page.keyboard.press('Escape');
    await N.locator('[data-nt-op="engine"]').click();await N.locator('.nt-who').filter({hasText:/Sigues al motor/}).waitFor();
    // Llevar.
    await tab('llevar');await shot('llevar');await fits('llevar');
    const first=N.locator('[data-inv]').first(),count=await N.locator('[data-briefing-progress]').innerText();
    await first.check();await page.waitForFunction(c=>document.querySelector('#race-mobile [data-briefing-progress]').textContent!==c,count);
    await N.locator('[data-inv-pockets]').check();await N.locator('.nt-group').filter({hasText:/Izquierdo|Derecho|Central/i}).first().waitFor();
    await N.locator('#onlystock').check();await N.locator('[data-act="stock"][data-n="1"]').first().click();await fits('stock');
    assert.equal((await F()).fuel.onlyStock,true);await N.locator('#onlystock').uncheck();
    for(const a of ['pantry-edit','route-habits']){await N.locator(`[data-act="${a}"]`).click();await page.locator('dialog[open]').nth(1).waitFor();await page.keyboard.press('Escape');await page.waitForFunction(()=>document.querySelectorAll('dialog[open]').length===1)}
    await N.locator('[data-act="pack-copy"]').click();
    const food=N.locator('[data-pon]').first(),was=await food.isChecked();await food.setChecked(!was);await food.setChecked(was);
    // Mi hora tipo y vuelta a Nutrición.
    await tab('ajustes');await N.locator('[data-nt-link="f-hora"]').click();await N.waitFor({state:'detached'});
    await page.locator('.pv-back').first().filter({hasText:'Nutrición'}).click();await N.waitFor();
    assert.equal(await N.locator('[data-nt-tab="ajustes"]').getAttribute('aria-selected'),'true');
    // Solo oficiales.
    await N.locator('[data-nt-open="adv"] summary').click();await N.locator('[data-official-only]').check();
    await N.locator('[data-official-rate="officialGph"]').waitFor();await tab('tomas');await N.locator('.nt-leg').first().waitFor();await shot('oficial');await fits('oficial');
    await tab('ajustes');await N.locator('[data-official-only]').uncheck();await tab('tomas');await meals.first().waitFor();
    // Cambiar el ritmo no toca los g/h del ciclista: cambia la propuesta.
    await tab('ajustes');await N.locator('[data-nt-gph]').fill('62');await N.locator('[data-nt-gph]').blur();await N.locator('.nt-duo .is-own').waitFor();
    await N.locator('[data-nt-link="pace"]').click();await N.waitFor({state:'detached'});
    await page.locator('select[data-intent]:visible').first().selectOption('tempo');
    await page.locator('#top [data-pv="back"]').filter({hasText:'Nutrición'}).click();await N.waitFor();
    assert.equal((await F()).gph,62);assert.match(await N.locator('.nt-duo').innerText(),/75[\s\S]*62/);
    await tab('tomas');
    // Opciones, vista anterior y quitar el plan.
    await N.locator('[data-rm-options]').click();await shot('opciones');await fits('opciones');
    await N.locator('[data-nt-link="sec-avit"]').click();await N.waitFor({state:'detached'});
    await page.locator('#top [data-pv="f-tomas"]').first().click();assert.equal(await N.count(),0,'las pestañas antiguas siguen siendo las antiguas');
    await page.locator('.pv-back').first().click();await N.waitFor();
    await N.locator('[data-rm-options]').click();await N.locator('[data-act="feed-off"]').click();
    if(!await N.count())await enter();
    await N.waitFor();if(await N.locator('.rm-settings').isVisible())await N.locator('[data-rm-back]').click();
    await N.locator('.nt-empty').waitFor();await shot('vacio');await fits('vacio');
    await N.locator('[data-nt-op="start"]').click();await meals.first().waitFor();
    await page.keyboard.press('Escape');await N.waitFor({state:'detached'});
    await page.waitForFunction(h=>document.querySelector('#toast').parentElement.tagName===h,home);
    assert.deepEqual(errors,[]);
    console.log('ok '+width);
    await page.close();
  }
}finally{await browser.close();}
