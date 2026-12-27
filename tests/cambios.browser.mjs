// «Tus cambios»: lo que ha decidido el ciclista frente al motor, desde cualquier ventana, y cómo se devuelve.
import assert from 'node:assert/strict';
import {launch,openPlan} from './detalle.mjs';
import {closeSheet} from './ventanas.mjs';
const browser=await launch(),TWO='#race-mobile[open]';
async function run(size){
  const {page,errors,settle}=await openPlan(browser,size),N=page.locator(TWO),list=N.locator('.cb-list'),count=()=>N.locator('.rm-top [data-rm-options]').getAttribute('data-count');
  const names=async()=>(await list.locator('.cb-go>b').allInnerTexts()).map(x=>x.trim());
  const open=async()=>{if(await N.locator('.rm-settings').isHidden())await N.locator('.rm-top [data-rm-options]').click();await list.waitFor();await settle()},shut=()=>N.locator('[data-rm-done]').click();
  const wide=()=>N.evaluate(el=>[...el.querySelectorAll('.rm-settings,.rm-top')].every(x=>x.scrollWidth<=x.clientWidth+1));
  const front=page.locator('#top .dp-review .dp-mine[data-pv="cambios"]');
  assert.ok(await front.isVisible(),'El historial queda a mano aunque no haya cambios');
  assert.equal(await front.locator('strong b').count(),0);

  // El motor que se sigue, con su nombre, y de ahí al comparador.
  await page.locator('#top [data-pv="pace"]').first().click();await N.waitFor();await settle();assert.equal(await count(),null);
  const strip=N.locator('.rt-motor');await strip.filter({hasText:/Sigues al motor \S+/}).waitFor();await strip.click();
  await page.locator('#race-mobile[data-ruta][open] [data-act="step-compare"]').waitFor();assert.equal(await N.locator('[data-an="motor"]').getAttribute('aria-pressed'),'true');
  await open();await list.filter({hasText:/en todo/}).waitFor();assert.deepEqual(await names(),[]);await shut();

  // Una subida a su propia potencia y otros vatios en llano.
  await N.locator('[data-nt-face="ritmo"]').click();await N.locator('[data-nt-tab="ritmo"]').click();await settle();
  const flat=N.locator('[data-rt-slide="flat"]'),was=await flat.inputValue();await flat.focus();await page.keyboard.press('ArrowRight');await page.keyboard.press('ArrowRight');await page.waitForTimeout(600);
  await N.locator('[data-nt-tab="tramos"]').click();await settle();await N.locator('.nt-body .rm-point.rm-climb').first().click();
  await N.locator('.nt-detail select').first().waitFor();const own=N.locator('.nt-detail [data-rm-edit="climb-w"]');await own.fill('231');await own.press('Enter');await page.waitForTimeout(600);
  await open();assert.equal(await count(),'2');assert.equal((await names())[0],'Vatios en llano');assert.ok(await wide(),'cabe');
  assert.match(await list.locator('.cb-go').first().innerText(),/Tú\s*\d+ W[\s\S]*Motor\s*\d+ W/);
  // Tocar la subida lleva a ella.
  await list.locator('.cb-go').nth(1).click();await N.locator('.rm-settings').waitFor({state:'hidden'});await N.locator('.nt-detail select').first().waitFor();
  await open();await list.locator('.cb-back').first().click();await page.waitForFunction(()=>document.querySelectorAll('.cb-list .cb-go').length===1);
  await shut();await N.locator('[data-nt-tab="ritmo"]').click();assert.equal(await flat.inputValue(),was);
  await closeSheet(page);

  // Comida: una toma más. El resto de tomas no cuenta como cambio.
  await page.locator('#top [data-pv="nutri"],#top [data-pv="sec-avit"]').first().click();await N.waitFor();await settle();
  await page.evaluate(()=>document.querySelector('#race-mobile [data-nt-aim]')?.scrollIntoView({block:'center'}));
  await N.locator('.nt-tomap:visible,.mp-wide:visible').first().click();await settle();
  const put=async(kind,x)=>{
    await page.locator('#toast.show').waitFor({state:'hidden',timeout:8000}).catch(()=>{});
    await N.locator('[data-mp-add]').click();await settle();await page.waitForTimeout(250);await page.evaluate(x=>{const e=document.querySelector('#race-mobile [data-nt-cursor]');e.value=e.max*x;e.dispatchEvent(new Event('input',{bubbles:true}))},x);await settle();
    await N.locator(`[data-mp-put="${kind}"]`).first().click();await page.waitForTimeout(900);await settle();
  };
  // La parada, primero: añadirla con minutos rehace las tomas.
  await put('stop',.8);await put('food',.33);await open();
  assert.equal((await names()).filter(x=>x==='Toma añadida').length,1);assert.equal((await names()).filter(x=>/Toma/.test(x)).length,1,'solo la que he añadido');await shut();
  await put('water',.6);await open();const all=await names();if(process.env.OUT)console.log(size.width,await list.locator('.cb-go').allInnerTexts());
  assert.deepEqual(all,['Subida 1','Toma añadida','Relleno añadido','Parada 1'],'el relleno no inventa tomas movidas');assert.ok(await wide());
  if(process.env.OUT)await page.screenshot({path:process.env.OUT+`/cb-${size.width}.png`});
  // Se quita desde la lista y «Deshacer» lo devuelve.
  const left=async n=>page.waitForFunction(n=>document.querySelectorAll('.cb-list .cb-go').length===n,n);
  await list.locator('.cb-row').filter({hasText:'Toma añadida'}).locator('.cb-back').click();await page.waitForTimeout(500);
  assert.ok(!(await names()).includes('Toma añadida'));await list.locator('[data-nt-op="undo"]').click();await left(all.length);assert.deepEqual(await names(),all);
  await shut();await N.locator('[data-nt-face="nutri"]').click();await closeSheet(page);
  // En el Planner sale el resumen y abre la lista.
  assert.match(await front.innerText(),/Tus cambios/i);
  assert.equal(Number(await front.locator('strong b').textContent()),all.length);
  if(process.env.OUT){await page.waitForTimeout(500);await page.screenshot({path:process.env.OUT+`/cbp-${size.width}.png`});}
  await front.click();await N.waitFor();await list.waitFor();assert.deepEqual(await names(),all);
  if(size.width===390){await list.locator('.cb-go').filter({hasText:'Toma añadida'}).click();await page.locator('#race-mobile[data-nutri][open] [data-nt-pick][aria-expanded="true"]').waitFor();
    // Al cerrar la toma se vuelve a la lista, para seguir repasando.
    await page.locator('#race-mobile [data-rm-back]').click();await page.locator('#race-mobile[data-ritmo][open]').waitFor();await list.waitFor();}
  await closeSheet(page);assert.deepEqual(errors,[]);await page.close();
}
try{for(const r of await Promise.allSettled([{width:390,height:664,touch:true},{width:320,height:568,touch:true},{width:1280,height:800}].map(run)))if(r.status==='rejected')throw r.reason}finally{await browser.close()}
console.log('tus cambios ok');
