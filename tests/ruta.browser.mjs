// Ruta (ruta.js), con la app real: aviso y cifras, subidas, color del recorrido, capas, giros y puntos, tramo, sentido, altitud,
// objetivos, tramo arrastrado en la gráfica, viento animado, perfil a pantalla completa y paso a Ritmo. A 320, 390 y 1280 px. Con CHROMIUM_PATH se usa ese navegador en vez de Chrome instalado.
import assert from 'node:assert/strict';
import {launch,openPlan,springs} from './detalle.mjs';

const browser=await launch(),water=await springs(),relief=(a,o)=>300+200*Math.sin(a*40)*Math.cos(o*40);
async function run(width,height){
  const o=await openPlan(browser,{width,height,water,relief}),{page,errors,saved,plan}=o;
  const P=page.locator('#race-mobile[open]'),tab=k=>P.locator(`[data-nt-tab="${k}"]`).click(),undo=P.locator('[data-nt-op="undo"]');
  const fits=async n=>{const x=await o.over();assert.deepEqual(x,[],`${width} · ${n}: se sale`);await o.shot('ruta-'+n)};
  const text=sel=>P.locator(sel).first().innerText();
  await page.locator('#top [data-pv="ruta"]').first().click();await P.waitFor();await fits('inicio');
  assert.equal(await P.getAttribute('data-ruta')!==null,true);
  const tiles=await text('.nt-tiles');for(const t of ['DISTANCIA','DESNIVEL','LLEGADA'])assert.ok(tiles.toUpperCase().includes(t),tiles);

  // Subidas: filtro, ficha, nombre propio y paso a sus vatios en Ritmo.
  await tab('subidas');await P.locator('[data-climbview="grandes"]').click();await saved(p=>p.climbView==='grandes');
  assert.equal(await P.locator('.nt-body .rm-climb').count(),1);
  await P.locator('[data-climbview="todas"]').click();await saved(p=>p.climbView==='todas');
  await P.locator('.nt-body .rm-climb').first().click();await P.locator('.ru-card .climbsvg').waitFor();await fits('subida');
  await P.locator('.ru-name').fill('Puerto de prueba');await P.locator('.ru-name').press('Enter');await saved(p=>Object.values(p.cnames||{}).includes('Puerto de prueba'));
  await P.locator('.nt-body .rm-climb',{hasText:'Puerto de prueba'}).waitFor();
  await P.locator('.nt-detail [data-nt-cross]').click();await P.locator('[data-nt-face="ritmo"][aria-pressed="true"],[data-nt-face="ritmo"][aria-selected="true"]').waitFor();
  await P.locator('[data-nt-face="ruta"]').click();

  // Análisis: kJ por tramo, motor y confianza, cada uno con su enlace.
  await tab('analisis');
  for(const [k,re] of [['trabajo',/kJ/],['motor',/motor/i],['confianza',/confianza/i]]){await P.locator(`[data-an="${k}"]`).click();await P.locator(`[data-an="${k}"][aria-pressed="true"]`).waitFor();assert.match(await text('.nt-body'),re);await fits('analisis-'+k)}
  await P.locator('[data-an="trabajo"]').click();assert.ok(await P.locator('.nt-plot .ax-kj').count()>2,'los kJ de cada tramo están en la gráfica');

  // Mapa: una pestaña propia, sin repetirse en las demás. Los ajustes se abren encima del mapa y todo se guarda.
  assert.equal(await P.locator('.rm-mapbox:visible').count(),0,'Ruta no repite el mapa');
  await P.locator('[data-nt-face="mapa"]').click();await P.locator('.rm-mapbox').waitFor();await fits('mapa');
  const settings=async k=>{if(!await P.evaluate(e=>e.classList.contains('mp-open')))if(await P.locator('.mp-set').isVisible())await P.locator('.mp-set').click();await P.locator(`[data-nt-tab="${k}"]`).click();await o.settle()},done=async()=>{if(await P.locator('.mp-done').isVisible())await P.locator('.mp-done').click()};
  await settings('color');
  for(const [k,legend] of [['track',''],['viento','De cara'],['rachas','km/h'],['temp','°C'],['superficie','Pista|Firme sin buscar'],['precision','']]){
    await P.locator(`.ru-mode[data-ru-mode="${k}"]`).click();await P.locator(`.ru-mode[data-ru-mode="${k}"][aria-checked="true"]`).waitFor();
    if(legend)assert.match(await P.locator('.rm-legend').textContent(),new RegExp(legend),k);
  }
  await fits('color');await settings('capas');await fits('capas');
  const kms=P.locator('[data-ru-layer="showKm"]'),was=await kms.isChecked();await kms.click();await saved(new Function('p','return p.showKm==='+!was));
  await P.locator('[data-ru-all="0"]').click();await saved(p=>!p.showKm&&!p.mapClimbs&&!p.mapArrows);assert.equal(await P.locator('.rm-sign').count(),0);
  await P.locator('[data-ru-all="1"]').click();await saved(p=>p.showKm&&p.mapClimbs&&p.mapArrows);assert.ok(await P.locator('.rm-sign').count()>0,'flechas y kilómetros en el mapa');
  await P.locator('[data-ru-set="arrowsKm"]').selectOption('9');await page.waitForFunction(()=>document.querySelector('[data-ru-set="arrowsKm"]').value==='9');
  await P.locator('[data-ru-anim]').check();await saved(p=>p.windAnim!==false&&p.mapArrows);await P.locator('.windanim').waitFor({state:'attached'});
  await P.locator('[data-ru-anim]').uncheck();await P.locator('.windanim').waitFor({state:'detached'});await done();

  // Un giro y un punto donde está la línea; en Ruta se quitan y se deshace.
  await page.evaluate(()=>{const e=document.querySelector('#race-mobile [data-nt-cursor]');e.value=20000;e.dispatchEvent(new Event('input',{bubbles:true}))});
  await P.locator('[data-ru-put="point"]').click();
  const form=page.locator('dialog[open]:not(#race-mobile)').last();await form.waitFor();await o.shot('ruta-punto');
  await form.locator('#wpname').fill('Mirador');await form.locator('[type=submit]').click();
  await saved(p=>p.wps.some(w=>w.name==='Mirador'));await P.locator('[data-nt-face="ruta"]').click();await tab('datos');await P.locator('.nt-pair',{hasText:'Mirador'}).waitFor();await fits('puntos');
  await P.locator('.nt-pair',{hasText:'Mirador'}).locator('[data-act="del-wp"]').click();await saved(p=>!p.wps.some(w=>w.name==='Mirador'));
  await undo.click();await saved(p=>p.wps.some(w=>w.name==='Mirador'));
  await P.locator('[data-ru-set="profAxis"]').selectOption('horas');await saved(p=>p.profAxis==='horas');
  await P.locator('[data-ru-set="profColor"]').selectOption('pendiente');await saved(p=>p.profColor==='pendiente');
  await P.locator('[data-ru-set="profAxis"]').selectOption('km');

  // Datos: tramo, ruta entera, sentido, altitud y objetivos.
  await tab('datos');await fits('datos');
  const full=(await plan()).range;assert.ok(!full);
  await P.locator('[data-ru-range="1"]').fill('40');await P.locator('[data-ru-range="1"]').press('Enter');await saved(p=>p.range&&Math.abs(p.range[1]-40000)<200);
  await P.waitFor();assert.match(await text('.nt-tiles'),/40,0|39,9/);await fits('tramo');
  await P.locator('[data-ru-whole]').click();await saved(p=>!p.range);await P.waitFor();
  // El tramo también se elige arrastrando sus dos marcas en la gráfica. Hasta confirmarlo no cambia nada.
  await P.locator('[data-ru-cut]').click();const first=P.locator('.nt-plot [data-nt-pick="from"]');await first.waitFor();await page.waitForTimeout(450);
  const b=await o.box('.nt-plot [data-nt-pick="from"]');await page.mouse.move(b.x+b.width/2,b.y+b.height/2);await page.mouse.down();
  for(let k=1;k<=10;k++){await page.mouse.move(b.x+b.width/2+k*8,b.y+b.height/2);await page.waitForTimeout(16)}await page.mouse.up();
  await P.locator('[data-ru-cut-ok]',{hasNotText:'km 0,0 '}).waitFor();assert.ok(await first.isVisible(),'la gráfica sigue a la vista mientras se elige');assert.ok(!(await plan()).range);await fits('recorte');
  await P.locator('[data-ru-cut-off]').click();await first.waitFor({state:'detached'});assert.ok(!(await plan()).range);
  await P.locator('[data-ru-reverse]').click();await saved(p=>p.reversed);await P.waitFor();await P.locator('[data-ru-reverse]').click();await saved(p=>!p.reversed);await P.waitFor();
  await P.locator('[data-elesrc="dem"]').click();await saved(p=>p.eleSrc==='dem');await P.locator('[data-elesrc="file"]').click();await saved(p=>p.eleSrc==='file');
  await P.locator('[data-act="deadlines"]').click();await form.waitFor();await form.locator('[data-act="close"]').first().click();await P.waitFor();
  await P.locator('.nt-body [data-nt-cross="ritmo:llegada"]').click();await P.locator('[data-rt-start]').waitFor();
  await P.locator('[data-nt-face="ruta"]').click();

  // El perfil completo se abre encima, y en Opciones no queda ninguna vista anterior.
  await tab('datos');await P.locator('[data-act="prof-full"]').click();const full2=page.locator('#pfull[open]');await full2.waitFor();await o.shot('ruta-perfil');await page.keyboard.press('Escape');await full2.waitFor({state:'detached'});assert.ok(await P.isVisible());
  await P.locator('[data-rm-options]').click();await fits('opciones');assert.equal(await P.locator('.rm-settings [data-nt-link]').count(),0);await P.locator('[data-rm-back]').click();
  await P.locator('[data-rm-back]').click();await P.waitFor({state:'detached'});
  assert.deepEqual(errors,[]);await page.close();console.log(width+' px: bien');
}
/** Con el dedo: el tramo se marca pasándolo por el perfil, y el botón «Mapa» del Planner abre el mapa. */
async function finger(width){
  const o=await openPlan(browser,{width,height:720,touch:true}),{page,errors,plan,saved}=o,P=page.locator('#race-mobile[open]'),cdp=await page.context().newCDPSession(page);
  const send=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
  await page.locator('.pv-tools [data-pv="mapcard"]').tap();await P.waitFor();assert.ok(await P.getAttribute('data-mapa')!==null);assert.ok((await o.box('.rm-mapbox')).height>300,'el mapa ocupa la pantalla');
  assert.equal(await P.evaluate(e=>e.classList.contains('mp-open')),false,'sin los ajustes delante');
  await P.locator('[data-nt-face="ruta"]').tap();await P.locator('[data-nt-tab="datos"]').tap();await P.locator('[data-ru-cut]').tap();await P.locator('[data-ru-cut-off]').waitFor();await o.settle();await page.waitForTimeout(300);
  const b=await o.box('.nt-plot'),y=b.y+b.height/2;await send('touchStart',b.x+b.width*.3,y);
  for(let i=1;i<=10;i++){await send('touchMove',b.x+b.width*(.3+.035*i),y);await page.waitForTimeout(16)}await send('touchEnd');
  await P.locator('[data-ru-cut-ok]',{hasNotText:'km 0,0 '}).waitFor();await o.shot('ruta-dedo');await page.waitForTimeout(400);assert.ok(!(await plan()).range);
  await P.locator('[data-ru-cut-ok]').tap();await saved(p=>p.range&&p.range[0]>5000&&p.range[1]-p.range[0]>5000);
  assert.deepEqual(errors,[]);await page.close();
}
try{await Promise.all([run(320,640),run(390,844),run(1280,800),finger(360)])}finally{await browser.close()}
