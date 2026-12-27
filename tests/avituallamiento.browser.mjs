// Avituallamiento, la otra cara de la ventana de Nutrición: bidones, rellenos, paradas, fuentes y modo «solo oficiales».
import assert from 'node:assert/strict';
import {launch,openPlan,springs} from './detalle.mjs';
import {closeSheet} from './ventanas.mjs';
const browser=await launch(),water=await springs();
async function run(width){
  const {page,errors,plan:F,saved,over,shot,box,settle}=await openPlan(browser,{width,water});
  const A=page.locator('#race-mobile[data-agua][open]'),body=A.locator('.nt-body'),undo=A.locator('.nt-back [data-nt-op="undo"]'),tab=k=>A.locator(`[data-nt-tab="${k}"]`).click();
  const fits=async n=>{assert.deepEqual(await over(),[],n+' se sale a '+width);await shot('agua-'+n)};
  const type=async(sel,v)=>{await A.locator(sel).fill(String(v));await A.locator(sel).blur()};
  const cursor=d=>page.evaluate(d=>{const e=document.querySelector('#race-mobile [data-nt-cursor]');e.value=d;e.dispatchEvent(new Event('input',{bubbles:true}))},d);
  const picked=k=>A.locator(`.nt-body .rm-point.rm-${k}[aria-expanded="true"]`);
  const drag=async(pin,dx)=>{const b=await box(pin);await page.mouse.move(b.x+13,b.y+13);await page.mouse.down();await page.mouse.move(b.x+13+dx,b.y+13,{steps:6});await page.mouse.up()};
  const toTop=async()=>{await settle();await page.evaluate(()=>document.querySelector('#race-mobile .rm-grid').scrollTo(0,0));await settle()};

  // Cada enlace del Planner abre su sitio.
  const links=page.locator('.pv-board');
  for(const [id,k] of [['f-serv','fuentes'],['f-paradas','paradas'],['f-bidones','bidones']]){
    await links.locator(`.pv-links [data-pv="${id}"]`).click();await A.waitFor();assert.equal(await A.locator('[data-nt-tab][aria-selected="true"]').getAttribute('data-nt-tab'),k,id);
    if(k!=='bidones')await closeSheet(page);
  }

  // Un bidón se añade y se quita: con el contador, con su papelera y desde la gráfica.
  const cells=A.locator('.nt-cell'),n=await cells.count(),count=k=>page.waitForFunction(k=>document.querySelectorAll('#race-mobile .nt-cell').length===k,k);
  assert.ok(n>=1);await fits('bidones');
  await A.locator('[data-act="bottle-add"]').click();await count(n+1);await A.locator('.nt-cell .nt-del').last().click();await count(n);
  await A.locator('[data-act="bottle-add"]').click();await count(n+1);await A.locator('.nt-steps [data-act="bottle-del"]').click();await count(n);
  assert.equal((await F()).fuel.bottles.length,n);
  await A.locator('[data-act="bottles-smart"]').click();await saved(p=>p.fuel.bottlesMode==='smart');
  await A.locator('.nt-cell button').first().click();await type('[data-bottle="hc"][data-i="0"]',47);assert.equal((await F()).fuel.bottles[0].hc,47);await fits('bidon');
  await A.locator('[data-bpick="0"]').selectOption('km');await type('[data-bpickkm="0"]',22);assert.equal((await F()).fuel.bottles[0].pick.d,22000);
  await A.locator('[data-nt-all]').selectOption('60');assert.ok((await F()).fuel.bottles.every(b=>b.hc===60));
  await A.locator('[data-fuel="holders"]').selectOption('3');assert.equal((await F()).fuel.holders,3);
  await A.locator('[data-fuel="refillWith"]').selectOption('igual');assert.equal((await F()).fuel.refillWith,'igual');
  await A.locator('[data-nt-op="refill-auto"]').click();assert.equal((await F()).fuel.refillWith,'agua');
  await A.locator('[data-act="bottles-smart"]').click();await saved(p=>p.fuel.bottlesMode==='smart');
  await A.locator('[data-fuel="bottleSize"]').selectOption('750');assert.equal((await F()).fuel.bottleSize,750);
  // Bebida y sodio: la propuesta del motor sigue a la vista y se recupera con un toque.
  for(const [sel,v,read] of [['[data-fuel="mlh"]',720,f=>f.fuel.mlh],['[data-fuel="naTarget"]',610,f=>f.fuel.naTarget]]){
    await type(sel,v);const back=A.locator(`.nt-use[data-act="${sel.includes('mlh')?'fluid-auto':'na-auto'}"]`);await back.waitFor();assert.equal(read(await F()),v);await back.click();await back.waitFor({state:'detached'});
  }
  await A.locator('[data-water-sweat]').selectOption('high');await A.locator('[data-sweat-salt]').selectOption('high');
  await A.locator('[data-nt-work="drinkPortion"]').selectOption('1');await A.locator('[data-nt-open="sips"] summary').click();await A.locator('.nt-body .rm-point.rm-drink').first().waitFor();await fits('avisos');
  assert.equal((await F()).fuel.strategy.drinkPortion,1);
  // Cada trago es una gota en la gráfica, con su parte del bidón, y un corte en la barra de ese bidón.
  const sips=A.locator('.nt-plot .nt-sipat'),many=await sips.count();assert.ok(many>=4);assert.equal(await A.locator('.nt-plot .nt-cut').count(),many);
  assert.match(await A.locator('.nt-key').textContent(),/Bebes ¼ de bidón/);assert.match(await sips.first().textContent(),/¼|1\/4/);
  await A.locator('[data-nt-work="drinkPortion"]').selectOption('2');await page.waitForFunction(n=>{const k=document.querySelectorAll('#race-mobile .nt-sipat').length;return k>0&&k<n},many);await A.locator('[data-nt-work="drinkPortion"]').selectOption('1');
  await A.locator('[data-act="water-compare"]').click();await page.locator('dialog[open] .wm-compare').waitFor();await page.keyboard.press('Escape');await page.waitForFunction(()=>document.querySelectorAll('dialog[open]').length===1);
  await type('[data-fuel="mlh"]',710);await A.locator('[data-nt-op="engine"]').click();await A.locator('.nt-who').filter({hasText:/Sigues al motor/}).waitFor();

  // Rellenos y paradas: en el km de la gráfica, escribiéndolos, arrastrando y quitando.
  await tab('paradas');await fits('paradas');await toTop();await cursor(20000);
  await A.locator('[data-nt-add="water"]').click();await picked('water').waitFor();const at=(await F()).fuel.refills.find(r=>Math.abs(r.d-20000)<100).d;
  assert.equal(await A.locator('[data-nt-refill-min]').inputValue(),'0');
  await type('[data-nt-refill-min]',7);
  await saved(p=>p.wps.some(w=>w.stop===7&&w.water&&w.d===at)&&!p.fuel.refills.some(r=>r.d===at));
  await picked('stop').waitFor();
  await type('[data-ststop]',0);await saved(p=>p.wps.some(w=>w.d===at&&w.stop===0));
  await undo.click();await saved(p=>p.wps.some(w=>w.d===at&&w.stop===7));
  await undo.click();await saved(p=>p.fuel.refills.some(r=>r.d===at));
  if(!await picked('water').count())await A.locator('.nt-body [data-nt-pick^="water-"]').first().click();
  await toTop();await drag('.nt-plot .nt-chip.rm-water.is-on',36);await saved(p=>p.fuel.refills.some(r=>r.d>at+500&&r.d<at+9000));
  await undo.click();await saved(p=>p.fuel.refills.some(r=>r.d===at));
  await A.locator('.nt-body [data-act="refill-del"]').first().click();await saved(p=>!p.fuel.refills.some(r=>r.d===at));
  await cursor(30000);await A.locator('[data-nt-add="stop"]').click();await picked('stop').waitFor();await fits('parada');
  assert.equal(await A.locator('[data-ststop]').inputValue(),'0');
  await A.locator('[data-stfood]').selectOption('trae');
  assert.equal(await A.locator('[data-ststop]').inputValue(),'0','La comida no implica una pausa');
  await A.locator('[data-stfood]').selectOption('no');
  await type('[data-ststop]',10);assert.equal((await F()).wps.find(w=>w.type==='oficial').stop,10);
  await A.locator('[data-stfood]').selectOption('trae');await A.locator('[data-act="bring-add"]').first().waitFor();await fits('traen');
  await A.locator('.nt-detail [data-act="del-wp"]').click();await picked('stop').waitFor({state:'detached'});
  await cursor(26000);await A.locator('[data-nt-add="bottle"]').click();await saved(p=>p.fuel.bottles.some(b=>b.pick));
  await toTop();await A.locator('.rm-bottom .is-drop').click();await saved(p=>!p.fuel.bottles.some(b=>b.pick));
  await A.locator('[data-nt-kms]').fill('12, 44');await A.locator('[data-nt-op="refills"]').click();await saved(p=>[12000,44000].every(d=>p.fuel.refills.some(r=>r.d===d)));
  await A.locator('[data-nt-kms]').fill('33');await A.locator('[data-nt-op="stops"]').click();await saved(p=>p.wps.some(w=>w.d===33000));
  await A.locator('[data-act="drinkmode"]').click();await saved(p=>p.fuel.drinkMode==='smart');

  // Fuentes: buscarlas, anotar su estado, no usarlas, rellenar y guardarlas como parada.
  await tab('fuentes');const src=A.locator('.nt-body [data-nt-src]');
  if(!await src.count())await A.locator('[data-act="fuentes-reload"]').click();
  await page.waitForFunction(()=>document.querySelectorAll('#race-mobile .nt-body [data-nt-src]').length===3);await fits('fuentes');
  await src.nth(1).click();await A.locator('[data-nt-state]').selectOption('dry');await src.nth(1).filter({hasText:/Sin agua/}).waitFor();
  await A.locator('[data-nt-state]').selectOption('unknown');await A.locator('[data-nt-avoid]').click();await src.nth(1).filter({hasText:/No usar/}).waitFor();await A.locator('[data-nt-avoid]').click();
  await A.locator('.nt-body [data-act="poi-edit"]').click();await page.waitForFunction(()=>document.querySelectorAll('dialog[open]').length===2);await page.keyboard.press('Escape');await page.waitForFunction(()=>document.querySelectorAll('dialog[open]').length===1);
  await A.locator('[data-nt-what="service"]').click();await A.locator('.nt-who').filter({hasText:/de la ruta|consultar|buscar/i}).waitFor();await fits('servicios');

  // Solo avituallamientos oficiales: puestos con km al metro, consumo y capacidad propios.
  await tab('paradas');await A.locator('[data-official-only]').check();await A.locator('.nt-leg').first().waitFor();await fits('oficial');
  await A.locator('.nt-body [data-nt-pick^="stop"]').first().click();await type('[data-ststop]',7);await saved(p=>p.wps.some(w=>w.stop===7));
  await type('[data-official-km]','31.234');await saved(p=>p.wps.some(w=>w.d===31234));
  await tab('bidones');await type('[data-official-rate="officialMlh"]',575);await type('[data-official-rate="officialCapacity"]',900);
  const official=(await F()).fuel;assert.deepEqual([official.officialMlh,official.officialCapacity],[575,900]);assert.equal(await A.locator('[data-water-sweat]').count(),1);await fits('consumo');
  await tab('paradas');await A.locator('[data-official-only]').uncheck();await saved(p=>!p.fuel.officialOnly);
  await page.keyboard.press('Escape');await A.waitFor({state:'detached'});
  assert.deepEqual(errors,[]);await page.close();
}
try{await Promise.all([320,390,1280].map(run));console.log('Avituallamiento: correcto a 320, 390 y 1280 px.')}
finally{await browser.close()}
