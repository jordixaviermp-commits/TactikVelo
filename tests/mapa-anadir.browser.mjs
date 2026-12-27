// Poner, mover y quitar desde el Mapa, tocando el mapa y la gráfica con el dedo, sin pasar por Avituallamiento ni Nutrición.
// Con CHROMIUM_PATH se usa ese navegador en vez de Chrome instalado.
import assert from 'node:assert/strict';
import {launch,openPlan,springs} from './detalle.mjs';

const browser=await launch(),water=await springs();
async function run(width,height){
  const o=await openPlan(browser,{width,height,touch:true,water,inject:'globalThis.TV={get S(){return S},foodSchedule,fuel};'}),{page,errors}=o;
  await page.locator('#top [data-pv="mapa"],#top [data-pv="mapcard"]').first().tap();
  const N=page.locator('#race-mobile[data-mapa][open]');await N.waitFor();await o.settle();
  const card=N.locator('.mp-card'),read=()=>N.locator('.rm-read strong').innerText();
  const wps=()=>page.evaluate(()=>TV.S.wps.map(w=>({d:Math.round(w.d),type:w.type})));
  /** Toca el recorrido en el mapa, a esa fracción de la línea dibujada. */
  const onMap=async f=>{const p=await page.evaluate(f=>{const el=[...document.querySelectorAll('.rm-map path.leaflet-interactive,.rm-map path')].filter(x=>x.getTotalLength()>150).sort((a,b)=>b.getTotalLength()-a.getTotalLength())[0],m=el.getPointAtLength(el.getTotalLength()*f).matrixTransform(el.getScreenCTM());return {x:m.x,y:m.y}},f);await page.touchscreen.tap(p.x,p.y);await page.waitForTimeout(200)};
  const onPlot=async f=>{const b=await N.locator('.nt-plot').boundingBox();await page.touchscreen.tap(b.x+b.width*f,b.y+b.height*.6);await page.waitForTimeout(200)};
  const put=async k=>{await N.locator('[data-mp-add]').tap();await N.locator('.mp-adding').waitFor();return N.locator(`[data-mp-put="${k}"]`)};

  // Sin moverse del mapa: se abre la lista, se toca el sitio y se elige. El km sigue al dedo.
  const stop=await put('stop'),at0=await read();await onPlot(.45);assert.notEqual(await read(),at0,'la gráfica mueve el sitio');
  const plotted=await read();await onMap(.7);assert.notEqual(await read(),plotted,'el mapa mueve el sitio');
  const where=(await read()).replace(' km','');assert.ok((await card.innerText()).includes(where),'la ficha dice el km de la línea');
  // explored() sustituye la ficha al cambiar de km. Leer la ficha actual y su
  // mapa en el mismo fotograma, sin guardar una referencia a la anterior.
  const layout=await page.waitForFunction(()=>{
    const map=document.querySelector('#race-mobile[data-mapa][open] .rm-mapbox');
    const card=map?.querySelector('.mp-adding');
    if(!card?.offsetHeight||!map.offsetHeight)return false;
    const a=card.getBoundingClientRect(),m=map.getBoundingClientRect();
    return {top:a.top-m.top,bottom:m.bottom-a.bottom,left:a.left-m.left,right:Math.min(innerWidth,m.right)-a.right};
  });
  const space=await layout.jsonValue();
  await layout.dispose();
  assert.ok(Object.values(space).every(gap=>gap>=-1),width+': la lista cabe en el mapa '+JSON.stringify(space));
  await o.shot('mapa-anadir');
  const n=(await wps()).length;await stop.tap();await page.waitForFunction(n=>TV.S.wps.length===n+1,n);
  assert.ok((await wps()).some(w=>w.type==='oficial'));await N.locator('.mp-card [data-mp-move]').waitFor();assert.match(await card.innerText(),/Parada/);

  // Moverla tocando otro sitio, y quitarla.
  const from=(await wps()).find(w=>w.type==='oficial').d;await N.locator('[data-mp-move]').tap();await onPlot(.3);await o.shot('mapa-mover');await N.locator('[data-mp-here]').tap();
  await page.waitForFunction(d=>{const w=TV.S.wps.find(w=>w.type==='oficial');return w&&Math.abs(w.d-d)>500},from);
  await card.getByRole('button',{name:'Quitar'}).tap();await page.waitForFunction(()=>!TV.S.wps.some(w=>w.type==='oficial'));

  // Una toma se pone, se mueve y se quita aquí mismo.
  const meals=()=>page.evaluate(()=>TV.foodSchedule().tomas.length),had=await meals();
  let b=await put('food');await onPlot(.62);await b.tap();await page.waitForFunction(n=>TV.foodSchedule().tomas.length===n+1,had);
  await N.locator('[data-mp-move]').tap();await onPlot(.5);await N.locator('[data-mp-here]').tap();await N.locator('.mp-card [data-mp-drop]').waitFor();assert.equal(await meals(),had+1);
  await N.locator('[data-mp-drop]').tap();await page.waitForFunction(n=>TV.foodSchedule().tomas.length===n,had);

  // Un relleno y un bidón; un punto de peligro con su nombre.
  const fills=()=>page.evaluate(()=>(TV.fuel().refills||[]).length);
  b=await put('water');await onPlot(.25);await b.tap();await page.waitForFunction(()=>(TV.fuel().refills||[]).length>0);assert.ok(await fills()>0);
  b=await put('bottle');await onPlot(.8);await b.tap();await page.waitForFunction(()=>TV.fuel().bottles.some(b=>b.pick));
  b=await put('peligro');await onPlot(.4);await b.tap();const form=page.locator('#dialog #wpform');await form.waitFor();
  assert.ok(await form.locator('[data-type="peligro"]').evaluate(el=>el.classList.contains('on')));await form.locator('button[type="submit"],[value="ok"]').first().tap();
  await page.waitForFunction(()=>TV.S.wps.some(w=>w.type==='peligro'));await N.waitFor();
  // «Cerrar» deja el mapa como estaba.
  await N.locator('[data-mp-add]').tap();await N.locator('[data-mp-close]').tap();assert.equal(await card.count(),0);
assert.deepEqual(errors,[]);await page.close();
}
/** En un ordenador el mapa acompaña a todas las ventanas y lleva hasta lo que se elige o se mueve. En un móvil tumbado, no. */
async function desk(){
  const o=await openPlan(browser,{width:1280,height:800,touch:false,water}),{page,errors}=o,N=page.locator('#race-mobile[open]'),box=N.locator('.rm-mapbox');
  const tall=()=>box.evaluate(el=>el.offsetHeight),ends=()=>N.locator('.rm-map path').first().evaluate(p=>Math.round(p.getTotalLength()));
  await page.locator('#top .pv-route-title [data-pv="ruta"]').click();await N.waitFor();
  for(const f of ['ruta','ritmo','tiempo']){await N.locator(`.nt-faces [data-nt-face="${f}"]`).click();assert.ok(await tall()>200,f+' lleva el mapa')}
  await N.locator('[data-rm-back]').click();await N.waitFor({state:'detached'});
  await page.locator('#top [data-pv="sec-avit"]').first().click();await N.waitFor();await o.settle();assert.ok(await tall()>200);
  // El mapa está centrado en la toma elegida, y la sigue cuando cambia de hora.
  const look=()=>box.evaluate(el=>{const m=el.getBoundingClientRect(),q=[...el.querySelectorAll('.leaflet-marker-icon.rm-pin')].map(p=>p.getBoundingClientRect()).map(p=>Math.hypot(p.x+p.width/2-m.x-m.width/2,p.y+p.height/2-m.y-m.height/2));return Math.min(...q)});
  await N.locator('.nt-body [data-nt-pick]').nth(1).click();await page.waitForTimeout(300);assert.ok(await look()<40,'centrado en la toma');
  await N.locator('.nt-plot [data-nt-pick][aria-pressed="true"],.nt-plot [data-nt-drag].is-on,.nt-plot [data-nt-drag]').nth(1).focus();for(let i=0;i<4;i++)await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(500);assert.ok(await look()<40,'el mapa sigue a la toma');
  await N.locator('.mp-wide').click();await page.locator('#race-mobile[data-mapa]').waitFor();
  await N.locator('.nt-faces [data-nt-face="nutri"]').click();
  await page.setViewportSize({width:932,height:430});await page.waitForTimeout(200);assert.equal(await tall(),0,'móvil tumbado: solo la gráfica');
  await page.setViewportSize({width:1280,height:800});await page.waitForTimeout(300);assert.ok(await tall()>200);assert.ok(await ends()>0);
  assert.deepEqual(errors,[]);await page.close();
}
try{await Promise.all([run(390,664),run(320,568),desk()])}finally{await browser.close()}
console.log('Poner, mover y quitar desde el Mapa comprobado a 320 y 390 px, y el mapa que acompaña a 1280 px.');
