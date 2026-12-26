// Menú del logo: buscador, teclado del móvil y página «Después de la salida».
import assert from 'node:assert/strict';
import {launch,openPlan} from './detalle.mjs';
const browser=await launch();
async function run(width,height,touch){
  const o=await openPlan(browser,{width,height,touch}),{page,errors}=o,M=page.locator('#menu'),open=()=>page.locator('#menubtn').click(),field=M.locator('#pv-search'),shown=()=>M.locator('.mn-item:not([hidden])').count();
  const fits=async n=>{assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false,width+' '+n);await o.shot?.('menu-'+n)};
  await open();await M.waitFor();assert.equal(await page.evaluate(()=>document.activeElement.id),'', 'el teclado no se abre solo');await fits('abierto');
  await M.locator('.mn-index details:not(.mn-mine) summary').first().click();assert.ok(await M.locator('details:not(.mn-mine) [data-pv="ruta"]').isVisible());await M.locator('.mn-index details:not(.mn-mine) summary').nth(1).click();assert.equal(await M.locator('.mn-index details[open]').count(),1);
  // El teclado encoge la pantalla: el menú sigue abierto y conserva lo escrito.
  await field.click();await page.setViewportSize({width,height:height-260});await page.waitForTimeout(150);assert.ok(await M.isVisible(),'sigue abierto con el teclado');
  await field.fill('garmin');assert.ok(await shown()>=1);assert.ok(await M.locator('[data-pv="!fit"]').isVisible());assert.equal(await M.locator('.mn-rest').isVisible(),false);await fits('buscar');
  for(const [q,act] of [['Garmin','nav-garmin'],['GPS','er-open'],['Subir mi salida','ride-pick'],['Códigos','nav-garmin'],['Mis rutas','recent']]){
    await field.fill(q);
    const first=M.locator('.mn-item:not([hidden]) button').first();
    assert.ok(await first.isVisible(),q);
    assert.equal(await first.getAttribute('data-act'),act,q);
    assert.equal(await M.locator('.mn-item [data-act="'+act+'"]').count(),1,'sin duplicar la acción');
  }
  await field.fill('zzz');assert.equal(await shown(),0);assert.ok(await M.locator('#pv-empty').isVisible());
  await field.fill('');assert.equal(await M.locator('.mn-index details[open]').count(),0);assert.ok(await M.locator('.mn-rest').isVisible());
  await page.setViewportSize({width,height});
  await field.fill('gps');await field.press('Enter');
  const live=page.locator('#race-mobile[open] [data-rm-gps]');await live.waitFor();
  assert.equal(await live.getAttribute('aria-pressed'),'false','buscar GPS solo abre Consulta');
  await page.locator('#race-mobile [data-rm-back]').click();await live.waitFor({state:'detached'});
  await open();await field.fill('Garmin');await field.press('Enter');
  const codes=page.locator('#dialog[open] [data-studio-step="3"]');await codes.waitFor();
  assert.ok(await codes.locator('[data-act="race-copy"]').isVisible());
  await page.keyboard.press('Escape');await codes.waitFor({state:'hidden'});
  await open();await field.fill('Subir mi salida');
  const [chooser]=await Promise.all([page.waitForEvent('filechooser'),field.press('Enter')]);
  assert.equal(await chooser.element().getAttribute('id'),'ridefile');
  await chooser.setFiles([]);await open();
  await field.fill('invertir');await page.keyboard.press('Enter');const N=page.locator('#race-mobile[data-ruta][open]');await N.locator('[data-ru-reverse]').waitFor();assert.equal(await M.isVisible(),false);await N.locator('[data-rm-back]').click();await N.waitFor({state:'detached'});
  // Las acciones que abren un diálogo propio.
  for(const [q,act] of [['mis datos','rider-edit'],['mi garaje','garage-open']]){await open();await field.fill(q);await M.locator(`.mn-item [data-act="${act}"]`).click();const d=page.locator('#race-mobile[data-garaje][open]');await d.waitFor();assert.equal(await d.locator('[aria-selected="true"]').innerText().then(x=>x.toLowerCase()),q);await d.locator('[data-rm-back]').click();await d.waitFor({state:'detached'})}
  await open();await field.fill('habituales');await M.locator('.mn-item [data-act="habits-edit"]:not([data-tab])').click();const F=page.locator('#race-mobile[data-comida][open]');await F.waitFor();await F.locator('[data-rm-back]').click();await F.waitFor({state:'detached'});
  await open();await field.fill('motor');await M.locator('[data-pv="!engine"]').click();const d=page.locator('#dialog[open]');await d.waitFor();await page.keyboard.press('Escape');await d.waitFor({state:'detached'});
  await open();await M.locator('.mn-rest [data-pv="sec-compare"]').click();const C=page.locator('#sec-compare');await C.waitFor();for(const a of ['ride-pick','analytics-open','analytics-save','analytics-legacy'])assert.ok(await C.locator(`[data-act="${a}"]`).isVisible(),a);await fits('salida');
  await page.locator('[data-pv="back"]').click();await page.locator('#top .pv-overview').waitFor();
  await open();await page.setViewportSize({width:width+60,height});await M.waitFor({state:'hidden'});
  assert.deepEqual(errors,[]);await page.close();console.log(width+' px: bien');
}
try{await Promise.all([run(320,568,true),run(390,844,true),run(1280,800,false)])}finally{await browser.close()}
