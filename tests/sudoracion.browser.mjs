// Quien suda mucho con calor no suda igual en invierno: el perfil guarda la habitual, cada ruta lleva la suya y el motor
// propone cuál según la temperatura prevista.
import assert from 'node:assert/strict';
import {launch,openPlan} from './detalle.mjs';
const browser=await launch(),cold={temperature_2m:4,apparent_temperature:1};
async function run(width,height){
  const phone=width<861,{page,errors,plan,saved,over,shot}=await openPlan(browser,{width,height,touch:phone,sky:()=>cold,seed:{'tv-sudor-ml':'high','tv-sudor':'high'},
    inject:'globalThis.TV={setup(){S.stage="setup";renderSetup()},plan(){S.stage="plan";renderPlan()},agua:()=>openRitmo({face:"agua",tab:"bidones"}),food:()=>myFood("sudor"),rate:()=>mlPerHour(),old(){delete S.fuel.sweat;update()}};'});
  const N=page.locator('#race-mobile[open]'),rate=()=>page.evaluate(()=>TV.rate()),read=k=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),k),gone=()=>page.locator('#race-mobile').waitFor({state:'detached'});
  const close=async()=>{await N.locator('[data-rm-back]').click();await gone()},profile=async()=>assert.deepEqual([await read('tv-sudor-ml'),await read('tv-sudor')],['high','high'],'el perfil no cambia');
  // A 4 °C se propone «Media» y se bebe menos que con la habitual.
  await saved(p=>p.fuel.sweat==='auto');const advised=await rate();
  await page.evaluate(()=>TV.setup());const pick=page.locator('[data-setup-sweat]'),row=page.locator('.nr-row',{has:pick});await pick.waitFor();
  assert.equal(await pick.inputValue(),'auto');assert.match(await pick.locator('option').first().textContent(),/Motor: media$/);
  // La carga del firme puede volver a pintar la fila. Comprobar la interacción
  // con el selector actual permite que Playwright lo vuelva a localizar.
  await pick.click({trial:true});
  assert.match(await row.innerText(),/4 °C de media\. Con frío, menos que tu habitual \(alta\)/);
  const h=(await row.boundingBox()).height;
  assert.ok(h>=44&&h<=130,'fila de '+h+' px');
  await shot('sudor-nueva');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'cabe');
  await pick.selectOption('high');const mine=await rate();assert.ok(mine>advised,'la habitual pide más agua');
  await pick.selectOption('low');assert.ok(await rate()<advised,'se puede bajar más');await saved(p=>p.fuel.sweat==='low');await profile();
  // En Avituallamiento sale como decisión tuya, con la propuesta del motor a un toque.
  await page.evaluate(()=>TV.plan());await page.evaluate(()=>TV.agua());await N.waitFor();const level=N.locator('[data-water-sweat]'),back=N.locator('[data-act="sweat-auto"]');
  assert.equal(await level.inputValue(),'low');assert.match(await back.innerText(),/propone media/);await back.click({trial:true});await shot('sudor-agua');assert.deepEqual(await over(),[]);
  await back.click();await back.waitFor({state:'detached'});assert.equal(await level.inputValue(),'normal');assert.equal(await rate(),advised);
  await N.locator('[data-sweat-salt]').selectOption('low');await saved(p=>p.fuel.saltSweat==='low');await N.locator('[data-act="salt-auto"]').click();await saved(p=>!p.fuel.saltSweat);
  await profile();
  // «Tus cambios» lo cuenta y lo devuelve al motor.
  await level.selectOption('mediumHigh');await saved(p=>p.fuel.sweat==='mediumHigh');await N.locator('[data-rm-options]').click();assert.match(await N.locator('.rm-settings').innerText(),/Sudoración en esta ruta/);
  await N.locator('[data-nt-face="agua"]').click();await back.click();await saved(p=>p.fuel.sweat==='auto');await close();
  // Un plan de antes sigue con la habitual hasta que se acepte la propuesta.
  await page.evaluate(()=>TV.old());assert.equal(await rate(),mine);await page.evaluate(()=>TV.agua());await back.click();await saved(p=>p.fuel.sweat==='auto');assert.equal(await rate(),advised);await close();
  // En el perfil se edita la habitual y la ruta en automático la sigue.
  await page.evaluate(()=>TV.food());await N.waitFor();assert.equal(await level.inputValue(),'high');await shot('sudor-perfil');await level.selectOption('low');await page.waitForTimeout(150);
  assert.equal(await read('tv-sudor-ml'),'low');assert.equal((await plan()).fuel.sweat,'auto');await close();assert.ok(await rate()<advised);
  assert.deepEqual(errors,[]);await page.close();
}
await Promise.all([[320,568],[390,664],[1280,800]].map(s=>run(...s)));
// Con calor cuenta la habitual entera.
{const {page,errors}=await openPlan(browser,{sky:()=>({temperature_2m:29}),seed:{'tv-sudor-ml':'high'},inject:'globalThis.TV={setup(){S.stage="setup";renderSetup()}};'});
 await page.evaluate(()=>TV.setup());assert.match(await page.locator('[data-setup-sweat] option').first().textContent(),/Motor: alta$/);assert.deepEqual(errors,[]);}
await browser.close();
console.log('Sudoración por ruta comprobada a 320, 390 y 1280 px, con frío y con calor.');
