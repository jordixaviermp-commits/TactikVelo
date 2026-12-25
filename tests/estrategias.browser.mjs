// Varias estrategias para la misma ruta: volver a crearla empieza limpia, la anterior se guarda y las dos se comparan y se recuperan.
import assert from 'node:assert/strict';
import {launch,openPlan} from './detalle.mjs';
const inject='globalThis.TV={update,retime,get S(){return S}};';
const browser=await launch();
try{
  await Promise.all([[320,664],[390,664],[1280,800]].map(async([width,height])=>{
    const {page,errors,shot}=await openPlan(browser,{width,height,inject}),W=page.locator('#race-mobile[data-estrategias]');
    const act=a=>page.locator(`[data-act="${a}"]:visible`).first();
    const plan=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('tv-ultima')));
    const fits=async()=>assert.deepEqual(await page.evaluate(()=>[...document.querySelectorAll('#race-mobile *, .strategy-step *')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&r.right>innerWidth+1}).map(e=>e.className||e.tagName).slice(0,4)),[],width+' px');
    const id=(await plan()).id;
    // Se toca la estrategia: vatios de una subida, una parada, un control y las tomas a mano.
    await page.evaluate(()=>{const S=TV.S;
      S.pace.climbs=[{d0:26500,d1:32000,rev:false,w:231}];S.wps.push({d:30000,type:'otro',name:'Bar',stop:20,water:true,food:'no'});S.cutoffs=[{d:20000,at:S.start+9e6,name:'Corte'}];S.feedMode='manual';S.every=20;TV.retime();TV.update();
    });
    await act('step-configure').click();
    assert.equal(await act('step-keep').getAttribute('aria-pressed'),'true','por defecto se actualiza la misma');
    await act('step-back').click();
    const before=await plan();assert.equal(before.wps.length,1);assert.equal(before.feedMode,'manual');
    await act('strategies').click();await W.waitFor();await fits();
    assert.match(await W.innerText(),/Aún no hay otra/);
    await W.locator('[data-es-name=""]').fill('Tranquila');await W.locator('[data-es-name=""]').blur();
    await page.waitForFunction(()=>JSON.parse(localStorage.getItem('tv-ultima')).strategyName==='Tranquila');
    await W.locator('[data-es="fresh"]').click();await W.waitFor({state:'detached'});
    await act('step-fresh').waitFor();
    assert.equal(await act('step-fresh').getAttribute('aria-pressed'),'true');
    assert.match(await page.locator('.ss-which').innerText(),/«Tranquila» queda en Mis estrategias/);
    assert.match(await act('step-create').innerText(),/Crear estrategia/);
    await fits();await shot('estrategia-de-cero');
    await act('step-create').click();await act('strategies').waitFor();
    const made=await plan();
    assert.equal(made.versions.length,1);assert.equal(made.versions[0].name,'Tranquila');assert.equal(made.strategyName,'Estrategia 1');
    assert.equal(made.fuel?.tomas??null,null);assert.equal(made.pace.climbs,undefined);assert.deepEqual(made.cutoffs,[]);assert.equal(made.wps.filter(w=>!w.file).length,0);
    assert.equal(made.start,before.start,'la salida no cambia');
    // Deshacer sigue llevando al plan de antes aunque se pulse el rayo, que solo vuelve a calcular.
    const bolt=page.locator('#top .tv-strategy-bar [data-act="tactica"]');
    assert.equal((await bolt.innerText()).trim(),'','al día, solo el icono');const seen=await plan();
    await bolt.click();await page.waitForFunction(()=>/Recalculado, sin cambios|Llegas \d+ min/.test(document.getElementById('toast')?.textContent));
    const twice=await plan();for(const k of ['wps','cutoffs','versions','feedMode','start'])assert.deepEqual(twice[k],seen[k],k);assert.deepEqual(twice.fuel.tomas,seen.fuel.tomas);
    await act('strategies').click();await W.locator('[data-act="smart-undo"]').click();await W.waitFor({state:'detached'});
    await page.waitForFunction(()=>{const p=JSON.parse(localStorage.getItem('tv-ultima'));return p.strategyName==='Tranquila'&&!p.versions.length&&p.pace.climbs?.[0]?.w===231});
    assert.deepEqual((await plan()).wps,before.wps);
    await act('step-configure').click();await act('step-fresh').click();await act('step-create').click();await act('strategies').waitFor();
    // Se cambia la intensidad de la nueva y se comparan.
    await page.locator('[data-pv="pace"]:visible').first().click();
    const M=page.locator('#race-mobile[data-ritmo]');await M.waitFor();
    const plans=M.locator('[data-nt-open="plans"] summary');if(!await M.locator('[data-rt-int="tempo"]').isVisible())await plans.click();
    await M.locator('[data-rt-int="tempo"]').click();await page.waitForFunction(()=>JSON.parse(localStorage.getItem('tv-ultima')).pace.intent==='tempo');
    await M.locator('[data-rm-back]').first().click();await M.waitFor({state:'detached'});
    await act('strategies').click();await W.waitFor();await fits();await shot('estrategias-comparar');
    assert.match(await W.locator('.es-table .is-diff').allInnerTexts().then(x=>x.join(' ')),/Duración[\s\S]*Intensidad/i);
    // Usar la guardada: vuelve la de antes y la nueva queda guardada.
    await W.locator('[data-es="use"]').click();await W.waitFor({state:'detached'});
    await page.waitForFunction(()=>{const p=JSON.parse(localStorage.getItem('tv-ultima'));return p.strategyName==='Tranquila'&&p.pace.intent==='z2'&&p.versions[0].plan.pace.intent==='tempo'});
    const back=await plan();
    assert.equal(back.id,id);assert.equal(back.versions.length,1);assert.equal(back.versions[0].name,'Estrategia 1');assert.equal(back.stage,'plan');
    assert.deepEqual(back.wps,before.wps);
    // Cancelar «de cero» no toca nada, y borrar pide permiso (openPlan lo acepta).
    await act('step-configure').click();await act('step-fresh').click();await act('step-back').click();await act('strategies').waitFor();
    assert.equal((await plan()).versions.length,1);
    await act('strategies').click();await W.waitFor();await W.locator('[data-es="copy"]').click();
    await page.waitForFunction(()=>JSON.parse(localStorage.getItem('tv-ultima')).versions.length===2);
    await W.locator('[data-es="del"]').click();
    await page.waitForFunction(()=>JSON.parse(localStorage.getItem('tv-ultima')).versions.length===1);
    // Sobrevive a recargar la página.
    await page.reload();
    assert.equal((await plan()).versions.length,1);
    assert.deepEqual(errors,[]);console.log(width,'bien');
  }));
}finally{await browser.close()}
