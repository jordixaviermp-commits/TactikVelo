// Portada del Planner: la barra de abajo siempre a mano, la gráfica se lee con el dedo y no falta ningún acceso.
import assert from 'node:assert/strict';
import {launch,openPlan} from './detalle.mjs';
import {closeSheet} from './ventanas.mjs';
const browser=await launch();
async function run(size){
  const {page,errors}=await openPlan(browser,size),top=page.locator('#top'),dock=top.locator('.pv-end');
  // Las descargas del principio repintan la portada: se espera a que acaben.
  await page.waitForLoadState('networkidle').catch(()=>{});await page.evaluate(()=>new Promise(done=>{let t=setTimeout(done,1200);new MutationObserver(()=>{clearTimeout(t);t=setTimeout(done,1200)}).observe(document.querySelector('#top'),{childList:true,subtree:true})}));
  const inside=()=>dock.evaluate(e=>{const b=e.getBoundingClientRect();return b.top>0&&b.bottom<=innerHeight+1&&b.left>=0&&b.right<=innerWidth+1});
  assert.ok(await inside(),'la barra se ve al abrir');
  assert.equal(await dock.locator('button').count(),5);
  for(const b of await dock.locator('button').all()){const x=await b.boundingBox();assert.ok(x.width>=44&&x.height>=44,'botón cómodo');assert.ok(await b.evaluate(e=>[...e.querySelectorAll('span,b')].every(t=>t.scrollWidth<=e.clientWidth+1)),'texto entero')}
  assert.ok(await top.locator('#view button').evaluateAll(n=>n.every(e=>e.scrollWidth<=e.clientWidth+1)),'modos sin cortar');
  // Todos los accesos que tenía la portada.
  const has=await top.evaluate(n=>new Set([...n.querySelectorAll('[data-pv],[data-act]')].map(e=>e.dataset.pv||e.dataset.act)).size&&[...n.querySelectorAll('[data-pv],[data-act]')].map(e=>e.dataset.pv||e.dataset.act));
  for(const k of ['roadbook','mapcard','briefing','llevar','er-open','step-configure','tactica-info','view-info','!start-calendar','tiempo','pace','step-engine','f-bidones','f-paradas','f-serv','f-tomas','f-lista','!pantry-edit','!work-settings'])assert.ok(has.includes(k),'falta '+k);
  assert.ok(await top.evaluate(n=>n.scrollWidth<=n.clientWidth+1),'sin desbordar');
  // La gráfica dice qué hay en cada km.
  const range=top.locator('[data-glance="planner"]'),read=top.locator('[data-glance-out="planner"]');
  const before=await read.innerText(),box=await range.boundingBox();
  await page.mouse.click(box.x+box.width*.7,box.y+box.height/2);await page.waitForFunction(t=>document.querySelector('[data-glance-out="planner"]').innerText!==t,before);assert.match(await read.innerText(),/km \d/);
  // Al final de la página la barra no tapa nada y sigue en su sitio.
  await page.evaluate(()=>scrollTo(0,document.documentElement.scrollHeight));await page.waitForTimeout(150);assert.ok(await inside());
  assert.ok(await page.evaluate(()=>document.querySelector('.pv-board').getBoundingClientRect().bottom<=document.querySelector('.pv-end').getBoundingClientRect().top+1),'la última tarjeta queda libre');
  // Desde abajo del todo, cada botón abre lo suyo.
  await dock.locator('[data-pv="roadbook"]').click();await page.locator('#race-mobile[open] .rm-point').first().waitFor();await page.locator('#race-mobile [data-rm-back]').click();await page.locator('#race-mobile[open]').waitFor({state:'detached'});
  await dock.locator('[data-pv="mapcard"]').click();await page.locator('#race-mobile[data-mapa][open]').waitFor();await closeSheet(page);
  await dock.locator('[data-act="llevar"]').click();await page.locator('dialog[open] .share-list').first().waitFor();await page.locator('#dialog [data-act="close"]').first().click();
  await dock.locator('[data-pv="briefing"]').click();await top.locator('.pv-detail').waitFor();assert.equal(await dock.count(),0,'la barra es de la portada');await top.locator('[data-pv="back"]').click();await dock.waitFor();
  assert.deepEqual(errors,[]);await page.close();
}
try{for(const r of await Promise.allSettled([{width:390,height:664,touch:true},{width:320,height:568,touch:true},{width:768,height:900,touch:true},{width:1280,height:800}].map(run)))if(r.status==='rejected')throw r.reason}finally{await browser.close()}
console.log('portada ok');
