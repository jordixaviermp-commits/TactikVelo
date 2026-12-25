// «Nueva ruta»: resumen arriba, filas, opciones plegadas y el paso siguiente siempre a la vista. No falta ningún control.
import assert from 'node:assert/strict';
import {launch,openPlan,base} from './detalle.mjs';
import {openExample} from './ventanas.mjs';
const browser=await launch();
async function run(width,height){
  const {page,errors}=await openPlan(browser,{width,height});page.setDefaultTimeout(9000);
  await page.evaluate(()=>{for(const k of Object.keys(localStorage))if(/ultima|plan/.test(k))localStorage.removeItem(k)});await page.goto(base);
  await page.evaluate(()=>localStorage.setItem('tv-rider-garage-v1',JSON.stringify({rider:{},bikes:[{id:'b-1',name:'Mi gravel de aventura con nombre largo',profile:'gravel',mass:10}]})));await page.reload();
  await openExample(page);const N=page.locator('.setup-page');await N.waitFor();
  const shot=n=>process.env.SHOTS?page.screenshot({path:`${process.env.SHOTS}/nueva-${width}-${n}.png`}):0;
  const fits=async n=>assert.ok(await N.evaluate(el=>[...el.querySelectorAll('*')].filter(e=>e.offsetWidth&&!e.closest('svg')).every(e=>e.getBoundingClientRect().right<=innerWidth+1)),width+' '+n);
  await fits('inicio');await shot('inicio');
  const seen=()=>N.locator('[data-act="go"]').evaluate(e=>{const b=e.getBoundingClientRect();return b.top>=0&&b.bottom<=innerHeight+1});
  assert.ok(await seen(),'continuar a la vista');
  for(const s of ['[data-act="home"]','[data-act="start-calendar"]','[data-act="best"]','[data-garage-select]','[data-act="garage-edit"]','[data-act="garage-open"]','[data-act="rider-edit"]','[data-intent]','[data-glance="setup"]'])assert.equal(await N.locator(s).count(),1,s);
  for(const k of ['setup-track','setup-advanced'])await N.locator(`[data-sec="${k}"] > summary`).click();
  for(const s of ['[data-act="reverse"]','[data-elesrc="dem"]','[data-elesrc="file"]','[data-pace="ftp"]','[data-pace="rider"]','[data-pace="bike"]','[data-profile="mtb"]','[data-drift-on]','[data-stopsel="refillMin"]','[data-stopsel="stopMin"]'])assert.ok(await N.locator(s).first().isVisible(),s);
  await fits('abierto');assert.ok(await seen(),'continuar a la vista con todo abierto');await shot('abierto');
  const time=()=>N.locator('.nr-tiles mark').innerText(),was=await time();await N.locator('[data-intent]').selectOption('race');await page.waitForFunction(t=>document.querySelector('.nr-tiles mark').textContent!==t,was);
  assert.equal(await time(),await N.locator('#arrive mark').innerText());
  // Todo lo que se puede elegir cambia la hora: con gravel no sale «¿Cómo vas?»; en carretera, a rueda se llega antes y se vuelve igual.
  assert.equal(await N.locator('[data-setup-outing],[data-setup-priority],[data-setup-company]').count(),0);
  await N.locator('[data-profile="road_endurance"]').click();const C=N.locator('[data-setup-company]');await C.waitFor();
  const plan=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('tv-ultima'))),alone=await plan(),total=p=>p.summary.total;
  await C.selectOption('group');const group=await plan();assert.deepEqual([group.pace.company,group.exp.engine],['group','road']);
  await C.selectOption('pack');const pack=await plan();assert.ok(total(pack)<total(group),'pelotón más rápido que grupo');assert.ok(total(group)<total(alone),'en grupo más rápido que solo');
  await C.selectOption('solo');const back=await plan();assert.deepEqual([back.pace.company,back.exp.engine,total(back)],[undefined,alone.exp.engine,total(alone)]);
  await C.selectOption('group');await N.locator('[data-profile="gravel"]').click();await C.waitFor({state:'detached'});assert.equal((await plan()).exp.engine,alone.exp.engine);
  await N.locator('[data-profile="road_endurance"]').click();await C.selectOption('group');await C.scrollIntoViewIfNeeded();await shot('grupo');
  await N.locator('[data-glance="setup"]').evaluate(e=>{e.value=20000;e.dispatchEvent(new Event('input',{bubbles:true}))});assert.match(await N.locator('[data-glance-out="setup"]').innerText(),/km 20,0 · \d\d:\d\d · [\d.]+ m/);
  await page.evaluate(()=>scrollTo(0,0));await N.locator('[data-act="go"]').click();await page.locator('#strategy-step-title').waitFor();{const s=await plan();assert.deepEqual([s.pace.company,s.exp.engine],['group','road'],'la compañía llega a la estrategia')}
  assert.deepEqual(errors,[]);await page.close();console.log(width,'bien');
}
try{await Promise.all([run(320,568),run(390,780),run(768,1024),run(1280,800)])}finally{await browser.close()}
