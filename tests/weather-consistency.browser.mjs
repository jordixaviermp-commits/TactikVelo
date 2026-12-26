import assert from 'node:assert/strict';
import {resolve,sep} from 'node:path';
import {chromium} from 'playwright';
import {confirmStrategy} from './strategy-flow.mjs';
import {closeSheet} from './ventanas.mjs';

const root=resolve(import.meta.dirname,'..');
const base='http://localhost/TactikVelo/';
const track=Array.from({length:201},(_,i)=>
  '<trkpt lat="'+(41+i*.00045)+'" lon="1"><ele>'+(100+i/10)+'</ele></trkpt>').join('');
const gpx='<gpx version="1.1"><trk><name>Prueba de viento</name><trkseg>'+track+'</trkseg></trk></gpx>';

// Todas las muestras y horas de ambos escenarios tienen el mismo viento y
// sensación. El aire sube de 10 a 12 °C entre la salida y la llegada.
function forecast(params){
  const first=Date.parse(params.get('start_date'))/1000;
  const last=Date.parse(params.get('end_date'))/1000;
  const days=Array.from({length:1+(last-first)/86400},(_,i)=>first+86400*i);
  const time=days.flatMap(day=>Array.from({length:24},(_,i)=>day+3600*i));
  const series=n=>time.map(()=>n);
  // La ruta está en la zona de AROME: el viento que se ve debe ser el suyo, no el de la previsión general.
  const arome=params.get('models')==='meteofrance_arome_france';
  return params.get('latitude').split(',').map((_,i,points)=>({
    hourly:{
      time,temperature_2m:series(10+2*i/Math.max(1,points.length-1)),apparent_temperature:series(1),
      wind_speed_10m:series(arome?30:12),wind_direction_10m:series(arome?90:200),wind_gusts_10m:series(arome?56:20),
      precipitation_probability:series(0),precipitation:series(0),weather_code:series(0),
      cloud_cover:series(0),relative_humidity_2m:series(60),dew_point_2m:series(4),
      uv_index:series(2),is_day:series(1)
    },
    daily:{time:days,sunrise:days.map(day=>day+6*3600),sunset:days.map(day=>day+20*3600)}
  }));
}

async function offline(route){
  const url=new URL(route.request().url());
  if(url.href.startsWith(base)){
    const path=resolve(root,url.pathname.slice(new URL(base).pathname.length)||'index.html');
    return path.startsWith(root+sep)?route.fulfill({path}):route.abort();
  }
  const headers={'access-control-allow-origin':'*'};
  if(url.hostname==='api.open-meteo.com'&&url.pathname==='/v1/forecast')
    return route.fulfill({headers,json:forecast(url.searchParams)});
  if(url.pathname.endsWith('/interpreter'))return route.fulfill({headers,json:{elements:[]}});
  return route.abort();
}

/** Las horas de la ventana Tiempo: cada una con su km, su aire, su viento y sus rachas. Devuelve los textos. */
async function checkHours(sheet,width){
  const hours=sheet.locator('details.wx-hour');await hours.first().waitFor();
  await hours.evaluateAll(l=>l.forEach(d=>{d.open=true}));
  const rows=await sheet.locator('button.wx-line[data-wx-at]').evaluateAll(l=>l.map(e=>({text:e.innerText.replace(/\s+/g,' '),x:[...e.children].map(c=>Math.round(c.getBoundingClientRect().left)),over:e.scrollWidth-e.clientWidth})));
  assert.ok(rows.length>1);
  assert.ok(rows.every(r=>r.over<=1&&r.x.join()===rows[0].x.join()),'Columnas de las horas alineadas a '+width+'px');
  assert.match(rows[0].text,/\b10°/);assert.match(rows.at(-1).text,/\b12°/);
  for(const {text} of rows){assert.match(text,/\d{1,2}:\d{2}/);assert.match(text,/km \d/);assert.match(text,/sens\. 1°/);assert.match(text,/\b30 /);assert.match(text,/56/)}
  return rows.map(r=>r.text).join('|');
}

const browser=await chromium.launch(process.env.CHROMIUM_PATH
  ? {executablePath:process.env.CHROMIUM_PATH} : {channel:'chrome'});
try{
  for(const width of [320,390,1280]){
    const page=await browser.newPage({viewport:{width,height:844},timezoneId:'UTC',serviceWorkers:'block'});
    page.setDefaultTimeout(15000);
    const errors=[];
    page.on('pageerror',err=>errors.push(err.message));
    await page.route('**/*',offline);
    await page.route('**/config.js',route=>route.fulfill({
      contentType:'text/javascript',body:'export const PACING_URL=null, GARMIN_STORE_ID=null;'
    }));
    await page.goto(base);
    await page.locator('#file').setInputFiles({
      name:'Prueba de viento.gpx',mimeType:'application/gpx+xml',buffer:Buffer.from(gpx)
    });
    await page.locator('[data-act="go"]').click();
    await page.locator('.strategy-step [data-act="step-weather"]').click();
    const setup=page.locator('#dialog [data-step-panel="weather"]');
    const report=setup.locator('.step-stat.is-ok small');
    await report.waitFor();
    assert.match(await report.textContent(),/Aire 10–12 °C · Sensación mín\. 1 °C · Viento máx\. 30 km\/h · Rachas máx\. 56 km\/h/);
    assert.ok(await setup.locator('[name="weather"]').isChecked());
    await setup.locator('[type="submit"]').click();
    const saved=await confirmStrategy(page,{mode:'sencilla'});
    await page.evaluate(()=>document.fonts.ready);

    const top=page.locator('#top');
    const sky=top.locator('.pv-sky');
    for(const [label,value] of [
      [/^(Aire|Temperatura)/i,/10\s*[–-]\s*12\s*°C/i],
      [/^Sensación/i,/^1\s*°C/i],
      [/^Viento/i,/^30\s*km\/h/i],
      [/^Rachas/i,/^56\s*km\/h/i]
    ]){
      const metric=sky.locator('.pv-stat').filter({has:page.locator('small').filter({hasText:label})});
      assert.ok(await metric.isVisible(),'Dato visible en la portada '+label+' a '+width+'px');
      assert.match((await metric.locator('strong').textContent()).trim(),value);
    }
    assert.ok(await sky.evaluate(el=>[el,...el.querySelectorAll('.pv-stat')].every(node=>
      node.scrollWidth<=node.clientWidth+1&&node.getBoundingClientRect().right<=innerWidth+1)),
      'Previsión sin desbordamientos a '+width+'px');

    await top.locator('[data-act="notice-open"]').click();
    const notices=page.locator('#race-mobile[data-avisos][open]');
    await notices.waitFor();
    const weather=notices.locator('.av-theme[data-source="clima"]');
    assert.equal(await weather.count(),1,'Todos los avisos moderados del tiempo se leen una sola vez');
    assert.match(await weather.getAttribute('class'),/\blv-warn\b/);
    assert.match(await weather.locator('summary em').textContent(),/Aviso/);
    assert.equal(await weather.evaluate(el=>el.open),false,'Un aviso que no es crítico empieza plegado');
    await weather.locator(':scope > summary').click();
    for(const [event,value] of [['cold',/\b1\s*°C/i],['wind',/\b56\s*km\/h/i]]){
      const row=weather.locator('.av-row').filter({has:page.locator('.rm-'+event)});
      assert.equal(await row.count(),1);
      const text=await row.innerText();
      for(const field of [value,/Road 2\.0/i,/Conservador/i,/\bkm\s*\d/i,/\d{1,2}:\d{2}/])assert.match(text,field);
    }
    await weather.locator('[data-av-read]').click();
    await weather.waitFor({state:'detached'});
    await notices.locator('[data-nt-tab="vistos"]').click();
    await weather.getByText('Leído · vigente',{exact:true}).waitFor();
    assert.equal(await notices.locator('.av-theme.lv-bad[data-source="clima"]').count(),0);
    await closeSheet(page);
    await sky.locator('.pv-head[data-pv="tiempo"]').click();
    const sheet=page.locator('#race-mobile[data-tiempo][open]');await sheet.waitFor();
    const summary=(await sheet.locator('.nt-tiles').innerText()).replace(/\s+/g,' ');
    for(const value of [/10–12/,/\b1 ?°/,/\b30\b/,/\b56\b/])assert.match(summary,value,value+' en Tiempo');
    const scenario=sheet.locator('select[data-wx-mode]');
    await scenario.selectOption('road');
    const central=await checkHours(sheet,width);
    if(await scenario.locator('option[value="precision"]').count()){await scenario.selectOption('precision');await checkHours(sheet,width)}
    await scenario.selectOption('slow');
    assert.notEqual(await checkHours(sheet,width),central,'La hora de llegada refleja el cambio de escenario');
    assert.ok(await sheet.evaluate(e=>e.scrollWidth<=e.clientWidth+1),'Tiempo sin desbordar a '+width+'px');
    await closeSheet(page);
    await sky.waitFor();
    assert.match(await sky.locator('.pv-head small').textContent(),/Road 2\.0/);
    const reference=await page.evaluate(()=>JSON.parse(localStorage.getItem('tv-ultima')).exp.reference);
    assert.equal(reference,saved.exp.reference,'Consultar otro horario mantiene la referencia guardada');
    assert.deepEqual(errors,[]);
    await page.close();
  }
}finally{
  await browser.close();
}
