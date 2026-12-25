// Nutrición: resumen con mapa y gráfica, y todo lo que ofrecían las páginas anteriores. Cada cambio llega al plan guardado.
import assert from 'node:assert/strict';
import {launch,openPlan} from './detalle.mjs';
const browser=await launch();
async function run(width){
  const {page,errors,plan:F,over,shot,box}=await openPlan(browser,{width});
  const N=page.locator('#race-mobile[data-nutri][open]'),tab=k=>N.locator(`[data-nt-tab="${k}"]`).click(),opens=()=>page.waitForFunction(()=>document.querySelectorAll('dialog[open]').length===2);
  const state=N.locator('.nt-state'),tiles=N.locator('.nt-tiles'),undo=N.locator('.nt-back [data-nt-op="undo"]'),meals=N.locator('.nt-body .rm-point.rm-food'),chips=N.locator('.nt-plot .nt-chip.rm-food');
  const fits=async n=>{assert.deepEqual(await over(),[],n+' se sale a '+width);await shot('nutri-'+n)};
  const type=async(sel,v)=>{await N.locator(sel).fill(String(v));await N.locator(sel).blur()};
  // Mover el cursor en un solo paso: entre dos, un redibujo puede cambiar el control por otro igual.
  const cursor=d=>page.evaluate(d=>{const e=document.querySelector('#race-mobile [data-nt-cursor]');e.value=d;e.dispatchEvent(new Event('input',{bubbles:true}))},d);
  const automatic=()=>state.filter({hasText:/Automático/}).waitFor(),mine=()=>state.filter({hasText:/Editado por ti/}).waitFor();
  const closeDialog=async()=>{await opens();await page.keyboard.press('Escape');await page.waitForFunction(()=>document.querySelectorAll('dialog[open]').length===1)};
  await page.locator('.pv-book-launch').waitFor();const home=await page.evaluate(()=>document.querySelector('#toast').parentElement.tagName);
  await page.locator('#top [data-pv="sec-avit"]').first().click();await N.waitFor();await tiles.filter({hasText:/%/}).waitFor();

  // Resumen fijo y automático. La previsión no cuenta como cambio.
  await automatic();const n=await meals.count();
  assert.ok(n>=3);assert.match(await tiles.innerText(),/hidratos[\s\S]*objetivo[\s\S]*llevar/i);
  assert.equal(await chips.count(),n);assert.equal(await undo.count(),0);await fits('tomas');
  // El agua tiene su propia cara: aquí no hay bidones, bebida, sudoración ni sodio.
  for(const k of ['ajustes','despensa','llevar','tomas']){await tab(k);assert.equal(await N.locator('.nt-body :is([data-act^="bottle-"],[data-bottle],[data-fuel],[data-water-sweat],[data-sweat-salt])').count(),0,k)}

  // Tocar una toma la abre en el sitio, y editarla pasa el plan a tus tomas.
  await meals.nth(1).click();const field=N.locator('.nt-detail input[type=number]').first();await field.waitFor();await fits('editor');
  await field.fill('2');await field.blur();await mine();
  assert.match(await state.innerText(),/El motor propone/);assert.ok((await F()).fuel.tomas.length>=n);assert.ok(await meals.locator('.nt-tag.is-own').count()>=1);
  await undo.click();await automatic();assert.equal((await F()).fuel.tomas??null,null);
  // Arrastrar en la gráfica y quitar desde ella.
  await page.evaluate(()=>document.querySelector('#race-mobile .rm-grid').scrollTo(0,0));
  const pin='.nt-plot .nt-chip.rm-food',b=await box(pin);
  await page.mouse.move(b.x+13,b.y+13);await page.mouse.down();await page.mouse.move(b.x+53,b.y+13,{steps:6});await page.mouse.up();await mine();
  assert.ok((await box(pin)).x>b.x+20,'la toma se ha movido');
  await state.locator('[data-act="fuel-auto"]').click();await automatic();
  await cursor(30000);await N.locator('[data-nt-add="meal"]').click();await mine();assert.equal(await meals.count(),n+1);
  await N.locator('.rm-bottom .is-drop').click();await page.waitForFunction(n=>document.querySelectorAll('#race-mobile .nt-body .rm-point.rm-food').length===n,n);
  await state.locator('[data-act="fuel-auto"]').click();await automatic();

  // Ajustes: lo que propone el motor frente a lo que decide el ciclista.
  await tab('ajustes');await fits('ajustes');
  await N.locator('.nt-who').filter({hasText:/Sigues al motor en todo/}).waitFor();
  const proposal=(await F()).gph;await type('[data-nt-gph]',80);await N.locator('.nt-duo .is-own').filter({hasText:/Tú decides/i}).waitFor();
  const duo=async()=>[+(await N.locator('.nt-duo').innerText()).match(/\d+/)[0],+await N.locator('[data-nt-gph]').inputValue()];
  assert.deepEqual(await duo(),[proposal,80]);assert.match(await N.locator('.nt-guide').innerText(),/entrenamiento/);
  assert.equal((await F()).gphAuto,false);await fits('tuyo');
  await N.locator('[data-nt-op="gph-auto"]').click();await N.locator('.nt-duo .is-own').waitFor({state:'detached'});assert.equal((await F()).gph,proposal);
  await N.locator('[data-nt-spread]').selectOption('manual');await N.locator('#every').selectOption('45');assert.equal((await F()).every,45);
  // «Mi hora tipo» se edita aquí, sin salir de la ventana.
  await N.locator('[data-nt-spread]').selectOption('hour');const slots=N.locator('.nt-body .nt-slot');
  while(await slots.count())await N.locator('[data-act="hour-del-slot"]').first().click();
  await N.locator('[data-act="hour-add-slot"]').click();await N.locator('[data-hadd="0"]').selectOption({index:1});
  await N.locator('[data-act="hour-step"][data-d="1"]').first().click();await N.locator('[data-hmin="0"]').selectOption('25');await fits('hora');
  assert.ok((await F()).fuel.hourOn);
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage['tv-horatipo']).slots.map(s=>[s.min,s.items[0].n])),[[25,2]],'dos unidades a los 25 min');
  assert.ok(await N.isVisible(),'la hora tipo no saca de Nutrición');
  await N.locator('[data-act="hour-del-slot"]').click();await slots.waitFor({state:'detached'});
  await N.locator('[data-nt-spread]').selectOption('smart');
  const adv=N.locator('[data-nt-open="adv"]');await adv.locator('summary').click();
  await N.locator('[data-nt-work="mode"]').selectOption('time');await type('[data-nt-work="everyMin"]',35);
  await page.waitForFunction(()=>JSON.parse(localStorage['tv-ultima']).fuel.strategy?.everyMin===35);assert.ok(await adv.evaluate(e=>e.open),'Avanzado sigue abierto');
  await type('[data-nt-work="budget"]',1500);assert.equal((await F()).fuel.strategy.budget,1500);await fits('avanzado');
  await N.locator('[data-nt-op="work-remember"]').click();
  await N.locator('[data-nt-op="engine"]').click();await N.locator('.nt-who').filter({hasText:/Sigues al motor/}).waitFor();

  // Llevar. Los editores de siempre se abren encima y devuelven aquí.
  await tab('llevar');await fits('llevar');
  const progress=await N.locator('[data-briefing-progress]').innerText();await N.locator('[data-inv]').first().check();
  await page.waitForFunction(c=>document.querySelector('#race-mobile [data-briefing-progress]').textContent!==c,progress);
  await N.locator('[data-inv-pockets]').check();await N.locator('.nt-group').filter({hasText:/Izquierdo|Derecho|Central/i}).first().waitFor();
await N.locator('[data-act="pack-copy"]').click();

  // Despensa: qué llevas, sus gramos y cuántas unidades, sin una segunda ventana.
  await N.locator('[data-nt-op="larder"]').click();assert.equal(await N.locator('[data-nt-tab="despensa"]').getAttribute('aria-selected'),'true');await fits('despensa');
  assert.ok(await N.locator('.nt-tabs button').evaluateAll(n=>n.every(e=>e.scrollWidth<=e.clientWidth)),'ninguna pestaña se corta');
  const saved=()=>page.evaluate(()=>JSON.parse(localStorage['tv-despensa']||'{}'));
  await N.locator('[data-nt-food="gel"]').click();await type('[data-pf="gel"][data-k="hc"]',40);await type('[data-pf="gel"][data-k="name"]','Mi gel');
  assert.deepEqual((await saved()).edits.gel,{hc:40,name:'Mi gel'});assert.match(await N.locator('[data-nt-food="gel"]').innerText(),/Mi gel[\s\S]*40 g/);await fits('alimento');
  await type('[data-pf="gel"][data-k="hc"]',900);assert.equal((await saved()).edits.gel.hc,150,'no pasa del máximo');
  await N.locator('[data-act="pantry-factory"]').click();await N.locator('[data-nt-food="gel"]').filter({hasText:/25 g/}).waitFor();assert.equal((await saved()).edits.gel,undefined);
  await N.locator('[data-nt-food="isot"]').click();await N.locator('[data-pf="isot"][data-k="ml"]').waitFor();
  await N.locator('[data-nt-open="newfood"]>summary').click();await N.locator('#pn-name').fill('Membrillo');await N.locator('#pn-hc').fill('33');await N.locator('[data-act="pantry-add"]').click();
  const propio=N.locator('[data-nt-food^="mio-"]');await propio.filter({hasText:/Membrillo[\s\S]*33 g/}).waitFor();assert.equal((await saved()).own.length,1);
  await propio.click();await N.locator('[data-act="pantry-del"]').click();await propio.waitFor({state:'detached'});assert.equal((await saved()).own.length,0);
  await N.locator('#onlystock').check();await N.locator('[data-act="stock"][data-n="1"]').first().click();await fits('stock');
  assert.equal((await F()).fuel.onlyStock,true);await N.locator('#onlystock').uncheck();
  await N.locator('[data-nt-open="habits"]>summary').click();await N.locator('[data-hb="ml"]').waitFor();await fits('bidón y geles');await N.locator('[data-nt-open="habits"]>summary').click();
  const food=N.locator('[data-pon]').first(),was=await food.isChecked();await food.setChecked(!was);await food.setChecked(was);

  // Solo oficiales.
  await tab('tomas');await N.locator('[data-nt-face="agua"]').click();const A=page.locator('#race-mobile[data-agua][open]');await A.waitFor();
  await A.locator('[data-official-only]').check();await A.locator('.nt-leg').first().waitFor();await A.locator('[data-nt-face="nutri"]').click();await N.waitFor();
  await N.locator('.nt-leg').first().waitFor();await fits('oficial');await tab('ajustes');await N.locator('[data-official-rate="officialGph"]').waitFor();
  await N.locator('[data-nt-face="agua"]').click();await A.waitFor();await A.locator('[data-nt-tab="paradas"]').click();await A.locator('[data-official-only]').uncheck();
  await A.locator('[data-nt-face="nutri"]').click();await N.waitFor();await tab('tomas');await meals.first().waitFor();

  // Cambiar el ritmo no toca los g/h del ciclista: cambia la propuesta. Y al cerrar Ritmo se vuelve aquí.
  await tab('ajustes');await type('[data-nt-gph]',62);await N.locator('.nt-duo .is-own').waitFor();
  await N.locator('[data-nt-link="pace"]').click();const P=page.locator('#race-mobile[data-ritmo][open]');await P.waitFor();
  await P.locator('[data-nt-open="plans"] summary').click();await P.locator('[data-rt-int="tempo"]').click();await page.waitForFunction(()=>JSON.parse(localStorage['tv-ultima']).pace.intent==='tempo');
  await P.locator('[data-rm-back]').click();await N.waitFor();assert.equal(await N.locator('[data-nt-tab="ajustes"]').getAttribute('aria-selected'),'true');
  assert.equal((await F()).gph,62);assert.deepEqual(await duo(),[75,62]);
  // Con otra duración pide revisar las tomas, hasta que se dice que está visto.
  await tab('tomas');const ask=N.locator('[data-nt-op="reviewed"]');await ask.click();await ask.waitFor({state:'detached'});

  // Opciones y quitar el plan.
  await N.locator('[data-rm-options]').click();await fits('opciones');assert.equal(await N.locator('.rm-settings [data-nt-link]').count(),0,'nada lleva a una vista anterior');
  await N.locator('[data-act="feed-off"]').click();
  if(!await N.count())await page.locator('#top [data-pv="sec-avit"]').first().click();
  await N.waitFor();if(await N.locator('.rm-settings').isVisible())await N.locator('[data-rm-back]').click();
  await N.locator('.nt-empty').waitFor();await fits('vacio');
  await N.locator('[data-nt-op="start"]').click();await meals.first().waitFor();
  await page.keyboard.press('Escape');await N.waitFor({state:'detached'});
  await page.waitForFunction(h=>document.querySelector('#toast').parentElement.tagName===h,home);
  assert.deepEqual(errors,[]);await page.close();
}
try{await Promise.all([320,390,1280].map(run));console.log('Nutrición: correcto a 320, 390 y 1280 px.')}
finally{await browser.close()}
