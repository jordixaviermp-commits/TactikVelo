// Rutómetro: la pantalla Consulta con el plan editable. Todo cambio llega al plan guardado.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve,sep} from 'node:path';
import {chromium} from 'playwright';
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
  for(const width of [320,390,1280]){
    const page=await browser.newPage({viewport:{width,height:844},serviceWorkers:'block'});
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
    await page.locator('.pv-book-launch').click();
    const book=page.locator('#race-mobile[open]'),plan=()=>page.evaluate(()=>JSON.parse(localStorage['tv-ultima']));
    const edit=key=>book.locator('[data-rm-edit="'+key+'"]'),opened=book.locator('.rm-point[aria-expanded="true"]');
    const status=book.locator('.rm-status'),undo=book.locator('[data-rm-undo]'),arrival=book.locator('.rm-eta');
    const undoLast=async()=>{await book.locator('[data-rm-options]').click();await undo.click();await book.locator('.rm-settings').waitFor({state:'hidden'})};
    await status.filter({hasText:/Peor viento: km/}).waitFor({state:'attached'});
    assert.match(await book.locator('.rm-head span').last().innerText(),/hora/i);
    assert.ok(await book.locator('.rm-point.rm-wind').count()>0);
    assert.ok(await undo.isDisabled());
    // Pantalla propia: su título, sin acceso a En ruta, sin Deshacer en la cabecera y sin ubicación.
    assert.equal(await book.locator('#rm-title').innerText().then(t=>t.toLowerCase()),'rutómetro');
    assert.equal(await book.locator('.rm-tabs,[data-rm-mode],[data-rm-locate],.rm-top [data-rm-undo]').count(),0);
    assert.ok(!/en ruta/i.test(await book.innerText()));
    // Ampliar el mapa lo abre entero; el mismo botón y Escape lo devuelven.
    const mapbox=book.locator('.rm-mapbox'),small=await mapbox.boundingBox(),fit=book.locator('[data-rm-fit]');
    for(const close of [()=>fit.click(),()=>page.keyboard.press('Escape')]){
      await fit.click();
      const big=await mapbox.boundingBox(),screen=page.viewportSize();
      assert.ok(big.width>=screen.width-2&&big.height>=screen.height-70,'el mapa ocupa la pantalla '+JSON.stringify([big,screen]));
      assert.ok(await book.locator('.rm-sheet').isHidden());
      // El mapa se vuelve a encuadrar en los dos fotogramas siguientes.
      await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
      await book.locator('.rm-pin').first().click({force:true});
      await book.locator('.rm-peek').click();await book.locator('.rm-peek').waitFor({state:'hidden'});
      await close();
      assert.deepEqual(await mapbox.boundingBox(),small);
      assert.ok(await book.locator('.rm-sheet').isVisible());
    }
    await book.locator('[data-rm-options]').click();await book.locator('.rm-settings').waitFor();
    assert.equal(await book.locator('.rm-top button:visible').count(),1);
    await book.locator('[data-rm-back]').click();await book.locator('.rm-settings').waitFor({state:'hidden'});
    const before=await plan(),was=await arrival.innerText();

    // Un puerto a Sweet Spot y otro a unos vatios concretos.
    const climbs=book.locator('.rm-point.rm-climb');
    await climbs.first().click();
    // Se cambia tocando el dato: sin botones dentro de la fila.
    assert.equal(await book.locator('.rm-detail .tv-action').count(),0);
    assert.equal(await edit('climb-zone').inputValue(),'plan');
    await edit('climb-zone').focus();await edit('climb-zone').selectOption('sweet');
    await opened.filter({hasText:'Sweet Spot'}).waitFor();
    assert.equal(await edit('climb-zone').inputValue(),'sweet');
    // Un dato que llega solo no quita la elección, el foco ni la fila abierta.
    await page.waitForTimeout(300);
    assert.equal(await page.evaluate(()=>document.activeElement.dataset.rmEdit),'climb-zone','el foco sigue en el control usado');
    assert.notEqual(await arrival.innerText(),was);
    await climbs.nth(1).click();
    await edit('climb-w').fill('201');await edit('climb-w').press('Tab');
    await opened.filter({hasText:'Fijada por ti'}).waitFor();
    let now=await plan();
    assert.deepEqual(now.pace.climbs.map(c=>c.k||c.w),['sweet',201]);
    assert.ok(now.summary.total<before.summary.total,'el horario guardado cambia');

    // Un dato que llega mientras se escribe no toca la cifra a medias.
    await edit('climb-w').focus();await edit('climb-w').fill('20');
    await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
    await edit('climb-w').fill('201');await edit('climb-w').press('Tab');
    assert.equal((await plan()).pace.climbs[1].w,201);

    // Sin nombre descargado, la subida se bautiza en su fila; vacío, vuelve el de siempre.
    assert.equal(await edit('climb-name').inputValue(),'');
    await edit('climb-name').fill('Alto de la prueba');await edit('climb-name').press('Enter');
    await climbs.filter({hasText:'Alto de la prueba'}).waitFor();
    assert.deepEqual(Object.values((await plan()).cnames),['Alto de la prueba']);
    assert.equal((await plan()).pace.climbs.length,2,'el nombre no toca los vatios');
    await edit('climb-name').fill('');await edit('climb-name').press('Enter');
    await climbs.filter({hasText:'Alto de la prueba'}).waitFor({state:'detached'});
    assert.deepEqual((await plan()).cnames,{});

    // Un gel de otros gramos, otra hora, otra toma.
    const meals=book.locator('.rm-point.rm-food');
    const count=await meals.count();
    await meals.last().click();
    const options=await edit('swap-0').locator('option').evaluateAll(els=>els.map(e=>e.value));
    const other=options.find(v=>v!=='gel')||options[0];
    await edit('swap-0').selectOption(other);
    await edit('swap-0').selectOption('gel');
    await edit('grams-0').fill('50');await edit('grams-0').press('Tab');
    await opened.filter({hasText:'Gel · 50 g'}).waitFor();
    now=await plan();
    assert.equal(now.fuel.tomas.at(-1).items[0].food.hc,50);
    assert.equal(now.fuel.tomas.length,count);
    const ms=now.fuel.tomas.at(-1).ms;
    const [h,m]=(await edit('time').inputValue()).split(':').map(Number),earlier=h*60+m-5;
    await edit('time').fill(String(Math.floor(earlier/60)).padStart(2,'0')+':'+String(earlier%60).padStart(2,'0'));
    assert.equal((await plan()).fuel.tomas.at(-1).ms,ms-300000);
    await edit('units-0').selectOption('2');
    await opened.filter({hasText:/2 × Gel · 50 g/}).waitFor();
    await edit('units-0').selectOption('0');
    assert.equal(await meals.count(),count-1);
    await book.locator('.rm-profile input').evaluate(el=>{el.value=el.max*.9;el.dispatchEvent(new Event('input',{bubbles:true}))});
    await book.locator('[data-rm-add]').click();
    assert.equal(await meals.count(),count);
    assert.equal(await opened.count(),1);

    // De un vistazo: cuántos muros hay y cuánto rato sopla de cara. Tocar filtra; otro toque lo deshace.
    const tile=k=>book.locator('[data-rm-show="'+k+'"]');
    assert.match(await tile('wind').locator('strong').innerText(),/min|h/);
    assert.match(await tile('wall').locator('strong').innerText(),/^(\d+|—)$/);
    await tile('wind').click();
    assert.equal(await tile('wind').getAttribute('aria-pressed'),'true');
    assert.equal(await book.locator('.rm-point:not(.rm-wind)').count(),0);
    await tile('wind').click();
    assert.equal(await tile('wind').getAttribute('aria-pressed'),'false');

    // El tramo de viento se consulta en el mapa, y nada desborda.
    await book.locator('.rm-sheet select').first().selectOption('wind');
    await book.locator('.rm-point.rm-wind').first().click();
    assert.match(await book.locator('.rm-detail').innerText(),/rachas de/i);
    assert.ok(await book.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    assert.ok(await book.locator('.rm-mapbox').evaluate(el=>el.clientHeight>75));

    // Lo guardado sobrevive a cerrar, y deshacer vuelve al plan inicial.
    while(await undo.isEnabled())await undoLast();
    now=await plan();
    assert.equal(now.pace.climbs,undefined);assert.equal(now.fuel.tomas??null,null);
    assert.equal(await arrival.innerText(),was);
    await book.locator('.rm-sheet select').first().selectOption('all');
    
    // La configuración: el FTP se escribe ahí mismo; el agua abre su ventana y se vuelve a la misma fila.
    await book.locator('.rm-point.rm-start').click();
    const ftp=(await plan()).pace.ftp;
    await edit('set-ftp').fill(String(ftp+20));await edit('set-ftp').press('Tab');
    assert.equal((await plan()).pace.ftp,ftp+20);
    assert.notEqual(await arrival.innerText(),was);
    await undoLast();assert.equal((await plan()).pace.ftp,ftp);
    await edit('set-pClimb').fill('210');await edit('set-pClimb').press('Tab');
    let pace=(await plan()).pace;
    assert.deepEqual([pace.intent,pace.pClimb],['custom',210]);
    await undoLast();pace=(await plan()).pace;
    assert.notEqual(pace.intent,'custom');
    await edit('set-bebida').click();
    const water=page.locator('#race-mobile[data-agua][open]');await water.waitFor();
    await water.locator('[data-rm-back]').click();await water.waitFor({state:'detached'});
    await book.locator('.rm-point.rm-start[aria-expanded="true"]').waitFor();
    await edit('set-motor').click();
    assert.equal(await page.locator('#dialog input[name="scenario"][value="slow"]').count(),0);
    await page.locator('#dialog input[name="conservative"]').check();
    await page.locator('#dialog form button[type="submit"]:not([name="automatic"])').click();
    await opened.filter({hasText:'Conservador'}).waitFor();
    await edit('set-motor').click();await page.locator('#dialog button[name="automatic"]').click();
    await opened.filter({hasText:'Automático'}).waitFor();
    assert.equal(await arrival.innerText(),was);
    await climbs.first().click();await edit('climb-zone').selectOption('race');
    const total=(await plan()).summary.total;
    await book.locator('[data-rm-back]').click();await book.waitFor({state:'detached'});
    await page.locator('#top [data-act="er-open"]').first().click();
    const ride=page.locator('#race-mobile[open]');
    await ride.locator('[data-rm-gps]').waitFor();
    assert.equal(await ride.locator('[data-rm-edit],[data-rm-undo],.rm-point.rm-climb').count(),0);
    await ride.locator('[data-rm-back]').click();await ride.waitFor({state:'detached'});
    await page.reload();
    assert.equal((await plan()).summary.total,total);
    assert.deepEqual(errors,[]);
    await page.close();
    console.log('Rutómetro editable a '+width+' px');
  }
  // Una ruta con dos muros: uno dentro de una subida y otro suelto. Los vatios se cambian desde el propio muro.
  let ele=200,line='';
  for(let i=0;i<=1500;i++){
    const d=i*20;ele+=20*(d>=8000&&d<13000?(d>=10000&&d<10400?.17:.06):d>=13000&&d<17000?-.05:d>=22000&&d<22200?.15:0);
    line+='<trkpt lat="'+(41+d/111200).toFixed(6)+'" lon="0.5"><ele>'+ele.toFixed(1)+'</ele></trkpt>';
  }
  const page=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block'});
  page.setDefaultTimeout(9000);
  await page.route('**/*',r=>{
    const url=r.request().url(),file=resolve(root,new URL(url).pathname.slice('/TactikVelo/'.length)||'index.html');
    return url.startsWith(base)&&file.startsWith(root+sep)?r.fulfill({path:file}):r.abort();
  });
  await page.goto(base);
  await page.locator('#file').setInputFiles({name:'muros.gpx',mimeType:'application/gpx+xml',buffer:Buffer.from('<gpx version="1.1" creator="prueba"><trk><name>Muros</name><trkseg>'+line+'</trkseg></trk></gpx>')});
  await page.locator('[data-act="go"]').click();
  await page.locator('[data-act="step-completa"]').click();
  await page.locator('[data-act="step-create"]').click();
  await page.locator('.pv-book-launch').click();
  const book=page.locator('#race-mobile[open]'),wall=book.locator('[data-rm-show="wall"]');
  assert.equal(await wall.locator('strong').innerText(),'2');
  // Sin previsión no se afirma que no haya viento.
  assert.equal(await book.locator('[data-rm-show="wind"] strong').innerText(),'—');
  await wall.click();
  const rows=book.locator('.rm-point');
  assert.equal(await rows.count(),2);
  await rows.first().click();
  assert.match(await book.locator('.rm-detail').innerText(),/% del trabajo hecho/);
  await book.locator('[data-rm-edit="climb-zone"]').selectOption('tempo');
  await book.locator('.rm-point.rm-wall[aria-expanded="true"]').filter({hasText:/21\d\sW/}).waitFor();
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage['tv-ultima']).pace.climbs.map(c=>c.k)),['tempo']);
  await page.close();
  console.log('Muros y viento de un vistazo');
}finally{await browser.close()}
