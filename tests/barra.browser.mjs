// La barra de la ventana de detalle: los cinco apartados del Planner siempre a mano, «Atrás» a la derecha (abajo en el móvil) y
// vuelta al sitio anterior desde el Mapa, los Avisos y los enlaces.
import assert from 'node:assert/strict';
import {launch,openPlan} from './detalle.mjs';
const browser=await launch(),FACES=['ruta','ritmo','tiempo','agua','nutri'];
async function run(width,height,phone){
  const o=await openPlan(browser,{width,height,touch:phone,inject:"globalThis.TV={rutómetro:()=>openBook(),estrategias:()=>openMyStrategies('lista'),bicis:()=>myGarage('bicis'),salida:()=>startPickerOpen()};"}),{page,errors,settle}=o,N=page.locator('#race-mobile[open]');
  const face=()=>N.evaluate(e=>['ruta','ritmo','tiempo','agua','nutri','mapa','avisos'].find(k=>e.dataset[k]!==undefined)),back=N.locator('[data-rm-back]'),go=async k=>{await N.locator(`[data-nt-face="${k}"]`).click();await settle()};
  await page.locator('.pv-route-title [data-pv=ruta]').click();await N.waitFor();
  for(const k of FACES){
    await go(k);assert.equal(await face(),k);assert.deepEqual(await N.locator('[data-nt-face]').evaluateAll(n=>n.map(e=>e.dataset.ntFace)),FACES);
    assert.deepEqual(await N.locator('.rm-top button:visible').evaluateAll(n=>n.filter(e=>e.scrollWidth>e.clientWidth+1||e.getBoundingClientRect().right>innerWidth+1||e.offsetHeight<42).map(e=>e.outerHTML.slice(0,80))),[],width+' '+k+': barra sin cortar');
    const b=await back.boundingBox();assert.ok(b.x+b.width/2>width*.8,'«Atrás», a la derecha');assert.equal(b.y>height/2,phone,'abajo solo en el móvil');
  }
  // Con «Tus cambios» abierto, la barra lleva al apartado que se toca, aunque sea el mismo.
  for(const k of ['tiempo','tiempo','ruta']){await N.locator('[data-rm-options]').click();await N.locator('.rm-settings').waitFor();await go(k);assert.equal(await face(),k);assert.equal(await N.locator('.rm-settings').isVisible(),false,'el panel se cierra')}
  // Al Mapa y vuelta, sin perder la pestaña.
  await go('nutri');await N.locator('[data-nt-tab="despensa"]').click();await settle();await N.locator('.nt-tomap:visible,.mp-wide:visible').first().evaluate(e=>e.click());await settle();assert.equal(await face(),'mapa');
  await back.click();await settle();assert.equal(await face(),'nutri');assert.equal(await N.locator('[data-nt-tab="despensa"]').getAttribute('aria-selected'),'true');
  // También con el botón de atrás del teléfono.
  await N.locator('.nt-tomap,.mp-wide').first().evaluate(e=>e.click());await settle();await page.evaluate(()=>history.back());await page.waitForFunction(()=>document.querySelector('#race-mobile[open]')?.dataset.nutri!==undefined);
  // Un punto elegido no mueve «Atrás» de su sitio.
  await N.locator('[data-nt-tab="tomas"]').click();await settle();const was=await back.boundingBox();await N.locator('.nt-body [data-nt-pick]').first().click();await settle();const now=await back.boundingBox();
  assert.ok(Math.abs(was.x+was.width-now.x-now.width)<2&&Math.abs(was.y+was.height-now.y-now.height)<8,'«Atrás» no se mueve');
  // Cambiar de apartado en la barra no deja rastro: «Atrás» cierra. Deshacer sirve para lo cambiado en cualquiera.
  if(phone)await N.locator('[data-nt-done]').click();await go('agua');await back.click();await page.locator('#race-mobile').waitFor({state:'detached'});
  // Del aviso al sitio donde se arregla, y vuelta a los avisos.
  await page.locator('#top [data-act="notice-open"]').first().click();await N.waitFor();await settle();assert.equal(await face(),'avisos');
  await N.locator('.nt-body [data-nt-link]:visible').first().click();await settle();assert.ok(FACES.includes(await face()));await back.click();await settle();assert.equal(await face(),'avisos');
  await back.click();await page.locator('#race-mobile').waitFor({state:'detached'});
  // Las demás ventanas tienen «Atrás» en la misma esquina, y ningún aviso flotante lo tapa.
  const corner=async(name)=>{
    await N.waitFor();await page.waitForTimeout(250);const b=await back.boundingBox();assert.ok(b.x+b.width>width-(phone?3:20),name+': a la derecha');assert.equal(b.y>height/2,phone,name+': abajo solo en el móvil');
    assert.ok(await back.evaluate(e=>{const r=e.getBoundingClientRect(),t=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return e.contains(t)}),name+': nada lo tapa');
    assert.equal(await back.locator('span').isVisible(),phone,name+': con nombre en el móvil');assert.ok(await N.evaluate(e=>e.scrollWidth<=e.clientWidth+1),name+': cabe');
  };
  for(const k of ['rutómetro','estrategias','bicis','salida']){await page.evaluate(k=>{document.getElementById('toast')?.classList.add('show');TV[k]()},k);await corner(k);await back.click();await page.locator('#race-mobile').waitFor({state:'detached'})}
  // En ruta: sus dos modos, el GPS, los ajustes y «Salir» en una sola fila. Con el GPS en marcha, «Salir» pide confirmarlo.
  await page.context().grantPermissions(['geolocation']);await page.context().setGeolocation({latitude:42,longitude:0});
  await page.locator('.pv-end [data-act="er-open"]').click();await corner('en ruta');
  if(phone){const y=await N.locator('.rm-tabs>button,.rm-top>button').evaluateAll(n=>n.map(e=>[Math.round(e.getBoundingClientRect().top),e.scrollWidth<=e.clientWidth+1]));assert.equal(y.length,5);assert.ok(y.every(v=>v[0]===y[0][0]&&v[1]),'una fila sin cortar')}
  await N.locator('[data-rm-gps]').click();await N.locator('[data-rm-gps][aria-pressed="true"]').waitFor();await back.click();await page.waitForTimeout(300);assert.equal(await N.count(),1,'el primer toque no sale');
  await back.click();await page.locator('#race-mobile').waitFor({state:'detached'});
  assert.deepEqual(errors,[]);await page.close();
}
try{await Promise.all([run(320,568,true),run(390,664,true),run(1280,800,false)])}finally{await browser.close()}
console.log('Barra de apartados y «Atrás» de todas las ventanas comprobados a 320, 390 y 1280 px.');
