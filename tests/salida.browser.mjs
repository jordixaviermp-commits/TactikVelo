// Calendario de salida, pestaña «Detalles» de Mis estrategias y avisos de comida en la campana. A 320, 390, 768 y 1280 px.
import assert from 'node:assert/strict';
import {launch,openPlan} from './detalle.mjs';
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
try{await Promise.all([[320,568],[390,664],[768,1024],[1280,800]].map(x=>run(...x)))}finally{await browser.close()}
