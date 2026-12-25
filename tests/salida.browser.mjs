// Calendario de salida, pestaña «Detalles» de Mis estrategias y avisos de comida en la campana. A 320, 390, 768 y 1280 px.
import assert from 'node:assert/strict';
import {launch,openPlan,base} from './detalle.mjs';
import {openExample} from './ventanas.mjs';
const inject='globalThis.TV={update,retime,fuel,get S(){return S}};',browser=await launch();
async function run(width,height){
  const {page,errors}=await openPlan(browser,{width,height,inject}),W=page.locator('#race-mobile[open]'),C=page.locator('#race-mobile[data-salida][open]'),E=page.locator('#race-mobile[data-estrategias][open]');
  const plan=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('tv-ultima'))),date=page.locator('.pv-intro [data-pv="!start-calendar"]');
  const fits=async n=>{assert.deepEqual(await W.evaluate(el=>[...el.querySelectorAll('*')].filter(e=>e.offsetWidth&&!e.closest('.nt-ribbon,.nt-strip')&&e.getBoundingClientRect().right>innerWidth+1).map(e=>e.className||e.tagName).slice(0,3)),[],width+' '+n);await page.waitForTimeout(60);if(process.env.SHOTS)await page.screenshot({path:`${process.env.SHOTS}/salida-${width}-${n}.png`})};
  // Calendario: mirar no cambia nada; se aplica con el botón y una hora imposible no se acepta.
  await page.waitForTimeout(3500);const was=(await plan()).start;await date.click();await C.waitFor();await fits('calendario');
  await C.locator('.sd-quick button').nth(1).click();const other=await C.locator('.sd-quick [aria-pressed=true]').getAttribute('data-sd-day');await C.locator('#start-hour').fill('25');await C.locator('[data-sd-apply]').click();
  assert.ok(await C.locator('#start-error').isVisible());assert.equal((await plan()).start,was);await C.locator('#start-hour').fill('8');await C.locator('#start-minute').fill('50');assert.ok(await C.locator('#start-error').isHidden());
  await C.locator('[data-sd-min="15"]').click();assert.equal(await C.locator('#start-hour').inputValue(),'09');assert.equal(await C.locator('#start-minute').inputValue(),'05');
  await C.locator('[data-sd-month="1"]').click();await C.locator('[data-sd-month="-1"]').click();assert.match(await C.locator('.sd-sum').innerText(),/Llegarías hacia las/);await fits('elegida');
  const apply=await C.locator('[data-sd-apply]').boundingBox();assert.ok(apply.y+apply.height<=height,'el botón siempre a la vista');
  await C.locator('[data-rm-back]').click();await C.waitFor({state:'detached'});assert.equal((await plan()).start,was,'volver no cambia la salida');
  await date.click();await C.locator(`.sd-grid [data-sd-day="${other}"]`).click();await C.locator('#start-hour').fill('9');await C.locator('#start-minute').press('Enter');await C.waitFor({state:'detached'});
  {const d=new Date((await plan()).start);assert.equal(new Date(d.getFullYear(),d.getMonth(),d.getDate()).getTime(),+other);assert.equal(d.getHours(),9);}
  // Detalles: sin guardar nada, con cada aviso enlazado a su sitio.
  const mine=async()=>{await page.locator('#top [data-act="strategies"]').click();await E.locator('[data-es-tab="detalles"]').click();await E.locator('.es-kpis').waitFor()};
  const kept=await plan();await mine();await fits('detalles');await E.locator('[data-es-lock]').uncheck();await E.locator('.es-kpis').waitFor();assert.equal(await E.locator('[data-es-lock]').isChecked(),false);
  assert.deepEqual(await plan(),kept);for(const s of await E.locator('.nt-adv summary').all())await s.click();await E.locator('.es-hours').scrollIntoViewIfNeeded();await fits('desplegados');
  const go=E.locator('[data-es-go]').first();if(await go.count()){await go.click();await E.waitFor({state:'detached'});await W.waitFor();await W.locator('[data-rm-back]').first().click();await W.waitFor({state:'detached'})}
  // Rehacer avisa de lo que se pierde (openPlan acepta) y deja el plan sin lo puesto a mano.
  await page.evaluate(()=>{const F=TV.fuel();F.bottlesMode='manual';TV.update()});await mine();assert.match(await E.locator('[data-es="todo"]').innerText(),/tus bidones/);await E.locator('[data-es="todo"]').click();await E.waitFor({state:'detached'});
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('tv-ultima')).fuel.bottlesMode==='smart');
  // Campana: los hidratos que faltan salen también allí, y llevan a Nutrición.
  await page.evaluate(()=>{TV.fuel().tomas=[{ms:3.6e6,items:[{id:'gel',n:1}]}];TV.update()});await page.waitForTimeout(3500);
  await page.locator('#top [data-act="notice-open"]').click();await W.waitFor();const T=W.locator('.av-theme[data-source="avituallamiento"]');await T.waitFor();assert.match(await T.innerText(),/Faltan [\d.]+ g de hidratos/);
  if(await T.getAttribute('open')===null)await T.locator('summary').first().click();await fits('campana');await T.locator('[data-nt-link]').first().click();await page.locator('#race-mobile[data-nutri][open]').waitFor();
  assert.deepEqual(errors,[]);await page.close();console.log(width,'bien');
}
/** Antes de crear el plan, «Mejor hora» es la otra pestaña del calendario: por la tarde sopla más y llueve. */
async function before(width,height){
  const sky=h=>({wind_speed_10m:h<12?6:30,wind_gusts_10m:h<12?10:48,precipitation_probability:h<12?0:70,temperature_2m:12+h/2});
  const {page,errors}=await openPlan(browser,{width,height,sky,inject:'globalThis.TV={get S(){return S},retime,update,fetchWeather};'}),C=page.locator('#race-mobile[data-salida][open]'),N=page.locator('.setup-page');
  await page.evaluate(()=>{for(const k of Object.keys(localStorage))if(/ultima|plan/.test(k))localStorage.removeItem(k)});await page.goto(base);await openExample(page);await N.waitFor();
  await page.evaluate(()=>{const d=new Date();d.setDate(d.getDate()+2);d.setHours(14,0,0,0);TV.S.start=+d;TV.retime();TV.update();TV.fetchWeather()});
  const start=()=>page.evaluate(()=>TV.S.start),was=await start(),shot=n=>process.env.SHOTS?page.screenshot({path:`${process.env.SHOTS}/mejor-${width}-${n}.png`}):0;
  const fits=async n=>assert.deepEqual(await C.evaluate(el=>[...el.querySelectorAll('*')].filter(e=>e.offsetWidth&&!e.closest('.wx-days,.wx-day')&&e.getBoundingClientRect().right>innerWidth+1).map(e=>e.className||e.tagName).slice(0,3)),[],width+' '+n);
  const go=C.locator('[data-sd-apply]'),said=C.locator('[data-wx-said]'),motor=C.locator('.nt-guide [data-wx-try]');
  const t0=Date.now();await N.locator('[data-act="best"]').click();await C.locator('[data-sd-tab="mejor"][aria-selected="true"]').waitFor();
  await motor.waitFor();await C.locator('.wx-days [data-wx-day]').nth(3).waitFor({timeout:40000});if(process.env.SHOTS)console.log(width,'días en',Date.now()-t0,'ms');assert.equal(await C.locator('.wx-days [data-wx-day]').count(),8);await fits('mejor');await shot('mejor');
  await motor.click();assert.equal(await motor.count(),0);assert.match(await go.innerText(),/a las (0\d|1[01]):/);assert.equal(await start(),was,'probar no cambia la salida');
  // La hora probada es la misma en «Elegir», y al revés.
  const hour=(await go.innerText()).match(/(\d\d):(\d\d)$/);await C.locator('[data-sd-tab="elegir"]').click();assert.equal(await C.locator('#start-hour').inputValue(),hour[1]);await C.locator('#start-hour').fill('10');
  await C.locator('[data-sd-tab="mejor"]').click();assert.match(await said.innerText(),/Salida 10:/);
  // Arrastrar la ruta por el día.
  const ride=C.locator('[data-wx-start]');await ride.scrollIntoViewIfNeeded();const b=await ride.boundingBox(),x=+(await ride.inputValue()),at=h=>b.x+14+(b.width-28)*h/24;
  await page.mouse.move(at(10.1),b.y+60);await page.mouse.down();await page.mouse.move(at(13),b.y+60,{steps:4});await page.mouse.move(at(16),b.y+60,{steps:4});await page.mouse.up();
  assert.notEqual(+(await ride.inputValue()),x);assert.match(await go.innerText(),/a las 1[4-7]:/);await shot('tarde');
  // Otro día trae su hora; una hora de la lista se elige igual; volver no cambia nada.
  const days=C.locator('.wx-days [data-wx-day]:not(.is-none)');await days.nth(3).click();assert.equal(await C.locator('.wx-days [aria-pressed="true"]').count(),1);await C.locator('.wx-deps [data-wx-try]').first().waitFor();
  await C.locator('.wx-deps [data-wx-try]').nth(1).click();assert.equal(await C.locator('.wx-deps [aria-pressed="true"]').count(),1);await C.locator('.wx-deps').scrollIntoViewIfNeeded();await shot('horas');
  await C.locator('[data-rm-back]').click();await C.waitFor({state:'detached'});assert.equal(await start(),was);assert.equal(await page.evaluate(()=>document.activeElement?.dataset.act),'best');
  await N.locator('[data-act="best"]').click();await motor.click();const st=await go.innerText();await go.click();await C.waitFor({state:'detached'});assert.notEqual(await start(),was);
  assert.ok((await N.locator('[data-act="start-calendar"]').innerText()).includes(st.slice(-5)));
  // Sin previsión: se activa desde allí.
  await page.evaluate(()=>{TV.S.sources.weather=false;TV.S.wx=null;TV.S.wxKey='';TV.update()});await N.locator('[data-act="best"]').click();await C.locator('[data-act="best-enable"]').click();await C.locator('.wx-deps').waitFor();
  assert.deepEqual(errors,[]);await page.close();console.log(width,'mejor hora bien');
}
try{await Promise.all([[320,568],[390,664],[768,1024],[1280,800]].map(x=>before(...x)));await Promise.all([[320,568],[390,664],[768,1024],[1280,800]].map(x=>run(...x)))}finally{await browser.close()}
