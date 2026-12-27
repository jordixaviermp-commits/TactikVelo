// Rutómetro: capas del mapa ampliado y cambios hechos desde él. OpenStreetMap y la previsión son simulados.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve,sep} from 'node:path';
import {chromium} from 'playwright';
const root=resolve(import.meta.dirname,'..'),base='http://localhost/TactikVelo/',shots=process.env.SHOTS;
const gpx=await readFile(resolve(root,'ejemplo.gpx'));
const pts=[...gpx.toString().matchAll(/<trkpt[^>]*lat="([^"]+)"[^>]*lon="([^"]+)"/g)].map(m=>({lat:+m[1],lon:+m[2]}));
const part=(a,b)=>pts.slice(Math.floor(a*(pts.length-1)),Math.ceil(b*(pts.length-1))+1);
const way=(id,a,b,tags)=>({type:'way',id,tags,geometry:part(a,b),nodes:part(a,b).map((_,i)=>id*1e5+i)});
// La ruta de ejemplo va y vuelve por el mismo sitio.
const ways=[way(1,0,.15,{highway:'secondary',surface:'asphalt'}),way(2,.15,.35,{highway:'track',surface:'gravel'}),
  way(3,.35,.5,{highway:'path',surface:'ground'})];
const node=(id,f,tags)=>({type:'node',id,...pts[Math.round(f*(pts.length-1))],tags});
const nodes=[node(11,.2,{amenity:'drinking_water',name:'Fuente Vieja'}),node(12,.5,{amenity:'drinking_water'}),node(13,.05,{amenity:'drinking_water',name:'Fuente Nueva'}),node(21,.4,{amenity:'bar',name:'Bar del Puente'})];
// Viento fijo para comprobar los tramos de cara.
function forecast(q){
  const a=Date.parse(q.get('start_date'))/1000,b=Date.parse(q.get('end_date'))/1000;
  const time=Array.from({length:24*(1+(b-a)/86400)},(_,i)=>a+3600*i),fill=v=>time.map(()=>v);
  return q.get('latitude').split(',').map(()=>({hourly:{time,temperature_2m:fill(14),apparent_temperature:fill(13),wind_speed_10m:fill(37),
    wind_direction_10m:fill(290),wind_gusts_10m:fill(47),precipitation_probability:fill(5),precipitation:fill(0),weather_code:fill(1),
    cloud_cover:fill(20),relative_humidity_2m:fill(50),dew_point_2m:fill(4),uv_index:fill(2),is_day:fill(1)}}));
}
const browser=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{channel:'chrome'});
async function run(width){
  const page=await browser.newPage({viewport:{width,height:844},serviceWorkers:'block',deviceScaleFactor:shots?2:1});
  page.setDefaultTimeout(12000);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  // La prueba abre «Comparar» con un firme que llega después de guardar el plan.
  let releaseSurface;
  const planReady=new Promise(resolve=>{releaseSurface=resolve});
  await page.route('**/*',async r=>{
    const url=new URL(r.request().url()),headers={'access-control-allow-origin':'*'};
    if(url.hostname==='api.open-meteo.com'&&url.pathname==='/v1/forecast')return r.fulfill({headers,json:forecast(url.searchParams)});
    if(/overpass|interpreter/.test(url.href)){
      const q=decodeURIComponent(r.request().postData()||url.search);
      const surface=/way\["highway"\]/.test(q);
      if(surface)await planReady;
      return r.fulfill({headers,json:{elements:surface?ways:nodes}});
    }
    if(!url.href.startsWith(base))return r.abort();
    const file=resolve(root,url.pathname.slice('/TactikVelo/'.length)||'index.html');
    return file.startsWith(root+sep)?r.fulfill({path:file}):r.abort();
  });
  await page.goto(base);
  await page.locator('#file').setInputFiles({name:'r.gpx',mimeType:'application/gpx+xml',buffer:gpx});
  await page.locator('[data-act="go"]').click();
  await page.locator('[data-act="step-completa"]').click();
  await page.locator('[data-act="step-create"]').click();
  await page.locator('#top .pv-board').waitFor();releaseSurface();await page.waitForTimeout(1500);
  await page.locator('.pv-book-launch').click();
  const book=page.locator('#race-mobile[open]');await book.waitFor();
  const shot=async n=>{if(shots){await page.waitForTimeout(300);await page.screenshot({path:shots+'/mapa-'+width+'-'+n+'.png'})}};
  const layer=k=>book.locator('[data-rm-layer="'+k+'"]'),legend=book.locator('.rm-legend'),here=book.locator('.rm-here'),peek=book.locator('.rm-peek');
  const plan=()=>page.evaluate(()=>JSON.stringify(Object.entries(localStorage).filter(([k])=>k!=='tv-analytics')));
  const tools=book.locator('[data-rm-layers]'),menu=book.locator('.rm-layers'),more=book.locator('.rm-layer-info');
  const pick=async k=>{await tools.click();await layer(k).click();assert.ok(await menu.isHidden())};
  // Mapa limpio: un botón en el pequeño y dos en el ampliado. Todo lo demás está en el desplegable.
  const buttons=()=>book.locator('.rm-mapbox button:visible').count();
  assert.equal(await buttons(),1);await shot('0-inicio');
  await book.locator('[data-rm-fit]').click();
  assert.equal(await buttons(),2);
  await tools.click();await menu.waitFor();
  assert.equal(await layer('wind').getAttribute('aria-pressed'),'true');
  assert.match(await more.innerText(),/De cara\s*\d+,\d km/);await shot('1-ajustes');
  await page.keyboard.press('Escape');assert.ok(await menu.isHidden());
  await pick('surface');
  await legend.filter({hasText:'Sendero'}).waitFor();
  const colors=()=>book.locator('.rm-map .leaflet-overlay-pane path').evaluateAll(els=>[...new Set(els.map(e=>e.getAttribute('stroke')))]);
  for(const c of ['#4b5563','#b5651d','#2e7d32'])assert.ok((await colors()).includes(c),'firme '+c);
  await shot('2-firme');await tools.click();
  for(const text of ['Carretera','Pista','Sendero'])assert.match(await more.innerText(),new RegExp(text+'\\s*\\d+,\\d km'));
  assert.match(await more.innerText(),/Comparar/);await shot('3-firme-ajustes');await tools.click();
  await pick('grade');assert.match(await legend.innerText(),/6–9 %/);
  await pick('wind');assert.match(await legend.innerText(),/De cara/);
  assert.ok((await colors()).includes('#d92d20'));
  // Tocar el recorrido enseña todo lo de ese punto. Se toca donde el mapa pinta el km pedido.
  const box=await book.locator('.rm-map').boundingBox();
  const line=await book.locator('.rm-map .leaflet-overlay-pane path').first().evaluate(el=>{
    const m=el.getScreenCTM(),n=el.getTotalLength(),at=f=>{const p=el.getPointAtLength(n*f).matrixTransform(m);return {x:p.x,y:p.y}};
    return [.08].map(at);
  });
  for(const p of line)assert.ok(p.x>box.x&&p.y>box.y&&p.x<box.x+box.width);
  await page.mouse.click(line[0].x,line[0].y);
  await here.waitFor();
  const text=await here.innerText();
  for(const word of ['Viento','Firme','Carretera','Pendiente','Vuelves a pasar','Vatios previstos','Parada','Toma'])assert.ok(text.includes(word),word+' en '+text);
  assert.match(await peek.innerText(),/^Km \d+,\d · \d\d:\d\d/);
  await shot('4-punto');
  // Desde el tramo de firme se llega a su ficha y se vuelve al mapa.
  await here.locator('[data-rm-edit="go-surf"]').click();
  assert.match(await book.locator('.rm-point[aria-expanded=true]').innerText(),/Carretera hasta km/);
  assert.equal(await book.locator('.rm-point:visible').count(),1);
  await peek.click();await peek.waitFor({state:'hidden'});
  // Parada y toma creadas en el mapa.
  await page.mouse.click(line[0].x,line[0].y);await here.waitFor();
  const before=await plan();
  await here.locator('[data-rm-edit="stop-add"]').selectOption('10');
  await book.locator('[data-rm-edit="stop"]').waitFor();
  assert.notEqual(await plan(),before);
  assert.match(await book.locator('.rm-status').innerText(),/Plan actualizado/);await shot('5-parada');
  await book.locator('[data-rm-edit="stop"]').selectOption('0');
  await book.locator('[data-rm-edit="stop"]').waitFor({state:'detached'});
  assert.equal(await page.evaluate(()=>JSON.stringify(localStorage).includes('Parada\\\\\\"')||false),false);
  // Sin pausas predeterminadas, una toma puede tapar el pin de la subida. Aislar su capa antes de editarla.
  const filterMap=async kind=>{
    const fit=book.locator('[data-rm-fit]');
    await fit.click();
    await book.locator('.rm-sheet select').first().selectOption(kind);
    await fit.click();
  };
  await filterMap('climb');
  await book.locator('.rm-pin.rm-climb').first().click({force:true});
  await book.locator('[data-rm-edit="climb-zone"]').selectOption('sweet');
  await book.locator('.rm-point.rm-climb[aria-expanded=true]').filter({hasText:'Sweet Spot'}).waitFor();
  assert.ok(await book.evaluate(el=>el.classList.contains('rm-bigmap')));await shot('6-subida');
  await peek.click();
  await filterMap('all');
  // Fuentes y servicios: se ven y se añaden a la ruta.
  await tools.click();
  await book.locator('[data-rm-poi="water"]').click();await book.locator('[data-rm-poi="service"]').click();await tools.click();
  const fountain=book.locator('.rm-poi.rm-water').first();await fountain.waitFor();await shot('7-fuentes');
  const count=await book.locator('.rm-poi').count();
  page.on('dialog',d=>d.accept());
  await fountain.click({force:true});await here.waitFor();
  assert.match(await here.innerText(),/Junto al recorrido/);await shot('8-fuente');
  await here.locator('[data-rm-edit="poi-water"]').selectOption('1');
  await book.locator('.rm-point.rm-water[aria-expanded=true]').waitFor();
  assert.ok(await book.locator('.rm-poi').count()<=count);
  await shot('9-anadida');
  await book.locator('[data-rm-fit]').click();
  assert.ok(await here.isHidden());assert.ok(await book.locator('.rm-sheet').isVisible());
  // La lista también enseña los tramos de firme.
  await book.locator('.rm-sheet select').first().selectOption('surf');
  assert.equal(await layer('surface').getAttribute('aria-pressed'),'true');
  const rows=await book.locator('.rm-point').allInnerTexts();
  assert.ok(rows.some(t=>/Sendero hasta km/.test(t)),rows.join('|'));await shot('10-lista');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.deepEqual(errors,[]);
  await page.close();
  console.log('Mapa del rutómetro a '+width+' px');
}
try{await Promise.all([320,390,1280].map(run))}finally{await browser.close()}
