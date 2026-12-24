// Nutrición en el móvil: el detalle sube por encima del mapa y del perfil; las cifras y las pestañas se quedan arriba.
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
async function open(width,height){
  const page=await browser.newPage({viewport:{width,height},serviceWorkers:'block',hasTouch:true,isMobile:true}),errors=[];
  page.setDefaultTimeout(9000);page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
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
  await page.locator('.pv-book-launch').waitFor();
  await page.locator('#top [data-pv="sec-avit"]').first().click();
  const N=page.locator('#race-mobile[data-nutri][open]');
  await N.waitFor();await N.locator('.nt-tiles').filter({hasText:/%/}).waitFor();
  const cdp=await page.context().newCDPSession(page);
  const send=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
  return {page,N,errors,
    /** Dónde está cada pieza. `room` es el alto que queda para el detalle. */
    at:()=>page.evaluate(()=>{
      const q=s=>document.querySelector('#race-mobile '+s),r=s=>q(s).getBoundingClientRect(),bottom=q('.rm-bottom');
      return {scroll:Math.round(q('.rm-grid').scrollTop),top:r('.rm-top').bottom,tiles:r('.nt-tiles').top,tilesEnd:r('.nt-tiles').bottom,plot:r('.nt-plot').top,read:r('.rm-read').bottom,
        bar:r('.nt-bar').top,room:(bottom.hidden?innerHeight:bottom.getBoundingClientRect().top)-r('.nt-bar').bottom,state:r('.nt-state').top,barEnd:r('.nt-bar').bottom,wide:document.documentElement.scrollWidth};
    }),
    /** Un dedo que se desliza `dy` píxeles, o `dx` hacia un lado. */
    async swipe(x,y,dy,dx=0){await send('touchStart',x,y);for(let i=1;i<=10;i++){await send('touchMove',x+dx*i/10,y+dy*i/10);await page.waitForTimeout(16)}await send('touchEnd');await page.waitForTimeout(700)},
    /** Espera a que termine el desplazamiento: tres lecturas iguales seguidas. */
    async settle(){let last=NaN,same=0;while(same<2){await page.waitForTimeout(70);const y=await page.evaluate(()=>document.querySelector('#race-mobile .rm-grid').scrollTop);same=y===last?same+1:0;last=y}},
    /** Caja de una pieza, leída de una vez: la previsión puede repintar la pantalla entre dos consultas. */
    box:(sel,last=false)=>page.evaluate(([sel,last])=>{const all=[...document.querySelectorAll('#race-mobile '+sel)],r=all[last?all.length-1:0].getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height}},[sel,last]),
    shot:n=>shots?page.screenshot({path:`${shots}/${width}x${height}-${n}.png`}):0};
}
const near=(a,b,text)=>assert.ok(Math.abs(a-b)<=2,`${text}: ${a} y ${b}`);

async function phone(width,height,share){
  const {page,N,errors,at,swipe,settle,box,shot}=await open(width,height),fold=N.locator('[data-nt-fold]'),tab=k=>N.locator(`[data-nt-tab="${k}"]`).tap();
  const start=await at();
  assert.equal(start.scroll,0,'se abre por el resumen');assert.equal(await fold.getAttribute('aria-expanded'),'false');
  assert.ok(start.bar<height-90,'las pestañas y la primera línea del detalle se ven al entrar');await shot('resumen');
  // Tocar una pestaña le da casi toda la pantalla, con las cifras a la vista.
  await tab('ajustes');await settle();
  let now=await at();
  near(now.tiles,now.top,'cifras bajo la cabecera');near(now.bar,now.tilesEnd,'pestañas bajo las cifras');near(now.state,now.barEnd,'el detalle empieza por el principio');
  assert.ok(now.room>=height*share,`Ajustes tiene ${now.room} de ${height} px`);assert.ok(now.wide<=width);
  assert.equal(await fold.getAttribute('aria-expanded'),'true');await shot('ajustes');
  // Un cambio hecho más abajo no mueve la página, y las cifras responden sin volver al resumen.
  const salt=N.locator('[data-fuel="naTarget"]');await salt.scrollIntoViewIfNeeded();
  const before=(await at()).scroll;await salt.fill('610');await salt.blur();await N.locator('.nt-tiles').filter({hasText:/de 610/}).waitFor();
  near((await at()).scroll,before,'la página sigue donde estaba');
  const undo=N.locator('[data-nt-op="undo"]');await undo.waitFor();assert.ok((await box('[data-nt-op="undo"]')).y<now.barEnd,'Deshacer sigue a mano');
  await undo.tap();await N.locator('.nt-tiles').filter({hasText:/de 450/}).waitFor();
  // Con el teclado, ningún control queda debajo de lo que está pegado.
  await page.keyboard.press('Tab');
  for(let i=0;i<14;i++){
    await page.keyboard.press('Tab');
    const hidden=await page.evaluate(()=>{const e=document.activeElement,r=e.getBoundingClientRect(),b=document.querySelector('#race-mobile .nt-bar').getBoundingClientRect();return e.closest('.nt-body')&&!e.matches('.nt-body')&&r.height&&(r.top<b.bottom-1||r.bottom>innerHeight+1)?e.outerHTML.slice(0,90):''});
    assert.equal(hidden,'','control tapado');
  }
  // Otra pestaña empieza por el principio; la flecha devuelve el mapa y el perfil.
  await tab('llevar');await settle();now=await at();near(now.state,now.barEnd,'Llevar empieza por el principio');
  await fold.tap();await settle();assert.equal((await at()).scroll,0);
  // Un dedo sobre el mapa pequeño o sobre el perfil mueve la página. Ni el mapa ni el cursor se mueven solos.
  await tab('tomas');await settle();await fold.tap();await settle();
  const map=await box('.rm-mapbox');await swipe(width/2,map.y+map.height-25,-90);assert.ok((await at()).scroll>50,'el mapa deja pasar el dedo');
  await swipe(width/2,height-150,400);
  const plot=await box('.nt-plot'),cursor=N.locator('[data-nt-cursor]'),km=await cursor.inputValue();
  await swipe(60,plot.y+plot.height-12,-90);assert.ok((await at()).scroll>50);assert.equal(await cursor.inputValue(),km,'el cursor no se mueve al deslizar');
  await swipe(width/2,height-150,400);
  // Sobre una toma, el dedo vertical mueve la página y el horizontal mueve la toma.
  const pin=()=>box('.nt-plot .rm-pin.rm-food'),hour=()=>N.locator('.nt-body .rm-point.rm-food strong').first().innerText(),was=await hour();
  let p=await pin();await swipe(p.x+p.width/2,p.y+p.height/2,-90);assert.ok((await at()).scroll>50);assert.equal(await hour(),was);
  await swipe(width/2,height-150,400);
  p=await pin();await swipe(p.x+p.width/2,p.y+p.height/2,0,30);await settle();
  assert.notEqual(await hour(),was,'la toma se ha movido con el dedo');await undo.tap();await page.waitForFunction(t=>document.querySelector('#race-mobile .nt-body .rm-point.rm-food strong').textContent===t,was);
  // Con el detalle ampliado, añadir enseña el perfil: primero para elegir el sitio y luego con lo añadido.
  await tab('ajustes');await tab('tomas');await settle();
  const count=await N.locator('.nt-body .rm-point.rm-food').count();
  if(!await N.locator('[data-nt-aim]').count()){await page.evaluate(()=>{const e=document.querySelector('#race-mobile[data-nutri] [data-nt-cursor]');e.value=0;e.dispatchEvent(new Event('input',{bubbles:true}))})}
  await N.locator('[data-nt-aim]').tap();await settle();now=await at();
  assert.ok(now.plot>=now.tilesEnd-1&&now.read<height,'el perfil se ve para elegir');await shot('elegir');
  await N.locator('[data-nt-add="meal"]').tap();await N.locator('.rm-point.rm-food[aria-expanded="true"]').waitFor();await settle();now=await at();
  assert.equal(await N.locator('.nt-body .rm-point.rm-food').count(),count+1);
  const added=await box('.rm-point[aria-expanded="true"]');assert.ok(added.y>=now.barEnd-1&&added.y+added.height<=height-40,'lo añadido se ve');
  if(height>=600)near(now.plot,now.tilesEnd,'y también en el perfil');
  await shot('anadida');await undo.tap();await page.waitForFunction(n=>document.querySelectorAll('#race-mobile .nt-body .rm-point.rm-food').length===n,count);
  if(await fold.getAttribute('aria-expanded')==='true'){await fold.tap();await settle()}
  assert.equal((await at()).scroll,0);
  // Elegir una toma en el perfil: el perfil se queda y su editor sale debajo.
  await N.locator('.nt-plot .rm-pin.rm-food').last().tap();await settle();now=await at();
  const row=await box('.rm-point[aria-expanded="true"]');
  assert.ok(row.y>=now.barEnd-1&&row.y<height-120,'la toma elegida se ve');
  if(height>=600){near(now.plot,now.tilesEnd,'el perfil sigue a la vista');near(now.bar,now.read,'las pestañas van bajo el perfil')}
  await shot('toma');
  await N.locator('.rm-point[aria-expanded="true"]').tap();await settle();now=await at();near(now.bar,now.tilesEnd,'sin toma elegida se recupera el sitio');
  // El mapa ampliado sigue igual y vuelve al resumen.
  await fold.tap();await settle();await N.locator('[data-rm-fit]').tap();assert.ok((await box('.rm-mapbox')).height>height*.8);
  await N.locator('[data-rm-fit]').tap();await settle();near((await at()).tiles,start.tiles,'vuelve al resumen');
  assert.deepEqual(errors,[]);await page.close();
}
/** Con sitio a los lados, resumen y detalle van en dos columnas y no hay nada que ampliar. */
async function columns(width,height){
  const {page,N,errors,box,shot}=await open(width,height);
  await N.locator('[data-nt-tab="ajustes"]').tap();
  const view=await box('.nt-plot'),body=await box('.nt-body');
  assert.ok(body.x>=view.x+view.width-1,'el detalle va al lado');assert.equal(await N.locator('[data-nt-fold]').isVisible(),false);
  assert.ok(await N.locator('.nt-body').evaluate(e=>e.scrollHeight>e.clientHeight));await shot('columnas');
  assert.deepEqual(errors,[]);await page.close();
}
try{
  await Promise.all([phone(390,664,.72),phone(320,568,.68),phone(390,844,.76),columns(844,390),columns(1280,800)]);
  console.log('Nutrición deslizante: correcto a 320, 390, 844 y 1280 px.');
}finally{await browser.close()}
