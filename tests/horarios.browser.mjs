// Ruta › Horarios: hora límite de llegada, controles de paso y última salida, sin ventana aparte.
import assert from 'node:assert/strict';
import {launch,openPlan} from './detalle.mjs';
const browser=await launch();
async function run(width,height,touch){
  const o=await openPlan(browser,{width,height,touch}),{page,errors,plan,saved}=o,N=page.locator('#race-mobile[data-ruta][open]'),B=N.locator('.rm-bottom');
  const local=ms=>page.evaluate(ms=>{const d=new Date(ms);return new Date(ms-d.getTimezoneOffset()*6e4).toISOString().slice(0,16)},ms),who=()=>N.locator('.nt-who b').innerText();
  const whole=async()=>{
    assert.deepEqual(await o.over(),[]);
    assert.ok(await N.locator('.nt-tabs').evaluate(e=>e.scrollWidth<=e.clientWidth&&[...e.children].every(x=>x.scrollWidth<=x.clientWidth)),width+': pestañas sin cortar');
    // Al mover el control se regeneran los botones. Leer y medir los actuales en la misma operación.
    const sizes=await B.evaluate(bar=>[...bar.querySelectorAll('button')].map(e=>[e.scrollWidth,e.clientWidth,e.offsetHeight]));
    assert.ok(sizes.length&&sizes.every(([content,available,height])=>content<=available&&height>=44),width+': botones de la barra '+JSON.stringify(sizes));
  };
  await page.locator('.pv-goal').click();await N.waitFor();assert.equal(await N.locator('[data-nt-tab="horarios"]').getAttribute('aria-selected'),'true');assert.match(await who(),/Sin horas/);
  // Se pone donde está la línea y la barra pasa a mover ese control.
  await N.locator('[data-nt-cursor]').evaluate(e=>{e.value=30000;e.dispatchEvent(new Event('input',{bubbles:true}))});await whole();
  await B.locator('[data-nt-add="clock"]').click();await saved(p=>p.cutoffs?.length===1);await B.locator('[data-nt-nudge="500"]').click();await saved(p=>Math.abs(p.cutoffs[0].d-30500)<2);await whole();
  await N.locator('[data-ru-cname]').fill('Coll');await N.locator('[data-ru-cname]').blur();await saved(p=>p.cutoffs[0].name==='Coll');
  await N.locator('[data-ru-ckm]').fill('28');await N.locator('[data-ru-ckm]').blur();await saved(p=>Math.abs(p.cutoffs[0].d-28000)<2);
  const was=await plan(),end=Math.floor((was.start+was.summary.total-1200000)/6e4)*6e4;
  await N.locator('[data-ru-cat]').fill(await local(end-600000));await N.locator('[data-ru-cat]').blur();await saved((p,at)=>p.cutoffs[0].at===at,end-600000);
  // Una llegada imposible se avisa, y la última salida lo arregla.
  await N.locator('[data-ru-goal]').fill(await local(end));await N.locator('[data-ru-goal]').blur();await saved((p,at)=>p.arrivalGoal===at,end);assert.match(await who(),/tarde/);
  await N.locator('[data-ru-goal]').fill('2020-01-01T10:00');await N.locator('[data-ru-goal]').blur();await N.locator('.nt-over').waitFor();assert.equal((await plan()).arrivalGoal,end,'una fecha lejana no se guarda');
  await N.locator('[data-ru-latest]').click();await N.locator('[data-ru-leave]').click();await saved((p,s)=>p.start<s,was.start);assert.match(await who(),/a tiempo/);
  await N.locator('.nt-back [data-nt-op="undo"]').click();await saved((p,s)=>p.start===s,was.start);
  // Quitar y deshacer.
  await N.locator('[data-ru-goal-off]').click();await saved(p=>p.arrivalGoal==null);await N.locator('.nt-back [data-nt-op="undo"]').click();await saved((p,at)=>p.arrivalGoal===at,end);
  if(!await B.locator('.is-drop').count())await N.locator('.nt-body .rm-clock').click();
  await B.locator('.is-drop').click();await saved(p=>!p.cutoffs?.length);
  await N.locator('[data-rm-back]').click();await page.locator('#top .deadline-compact').click();await N.waitFor();
  assert.deepEqual(errors,[]);await page.close();console.log(width+' px: bien');
}
try{await Promise.all([run(320,568,true),run(390,844,true),run(1280,800,false)])}finally{await browser.close()}
