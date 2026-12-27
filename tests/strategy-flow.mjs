import assert from 'node:assert/strict';

// El motor se elige en el Planner: compartir, FIT y Race Display usan siempre ese.
export async function chooseEngine(page,key){
  await page.locator('#top [data-act="step-engine"]').first().click();
  const dialog=page.locator('#dialog[open]');
  await dialog.locator('[name=conservative]').setChecked(key==='slow');
  if(key!=='slow')await dialog.locator('[name="scenario"][value="'+key+'"]').check();
  await dialog.locator('button.is-primary[type="submit"]').click();
  await page.locator('#dialog').waitFor({state:'hidden'});
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('tv-ultima')).exp.engine),key);
}

// En «Actualiza tu estrategia», los motores y la confianza son ventanas de la propia pantalla.
export async function openWindow(page,key){
  const box=page.locator('[data-sec="step-'+key+'"]');
  if(!await box.evaluate(el=>el.open))await box.locator(':scope > summary').click();
  if(key==='scenarios'){
    const compare=box.locator('[data-act=step-list]');
    await compare.waitFor();
    if(await compare.getAttribute('aria-expanded')==='false')await compare.click();
  }
  await box.locator(key==='scenarios'?'.engine-choices':'.confidence-list').waitFor();
  return box;
}

const labels={sencilla:'Sencilla',rapida:'Rápida',completa:'Completa'};
export async function assertPlannerMode(page,mode){
  const settings=page.locator('#top [data-act="step-configure"]');
  await settings.waitFor();
  assert.equal(await page.locator('#top #view,#top [data-view]').count(),0,'El modo se elige solo en Ajustes');
  assert.equal((await settings.locator('span').textContent()).trim(),labels[mode]);
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('tv-ultima')).view),mode);
}

export async function editPlannerMode(page,mode){
  await page.locator('#top [data-act="step-configure"]').click();
  const choice=page.locator('[data-act="step-'+mode+'"]');
  await choice.click();
  assert.equal(await choice.getAttribute('aria-pressed'),'true');
  await page.locator('[data-act="step-create"]').click();
  await assertPlannerMode(page,mode);
}

// Un plan antiguo puede tener elegida la vista completa sin haber calculado
// la nutrición. Reabrir esa ficha conserva el estado de «Crear estrategia».
export async function openLegacyMode(page,mode){
  const plan=await page.evaluate(()=>JSON.parse(localStorage.getItem('tv-ultima')));
  assert.ok(!plan.strategyRevision,'La ficha de compatibilidad aún no tiene estrategia');
  if(plan.view!==mode){
    await page.evaluate(async selected=>{
      const db=await import(new URL('analytics-store.js',document.baseURI).href);
      const legacy=JSON.parse(localStorage.getItem('tv-ultima'));
      legacy.view=selected;
      await db.put('strategies',legacy);
      localStorage.setItem('tv-ultima',JSON.stringify(legacy));
      localStorage.setItem('tv-plan-ruta-'+legacy.id,JSON.stringify(legacy));
    },mode);
    await page.reload();
    await page.locator('.welcome [data-act="resume"]').click();
  }
  await assertPlannerMode(page,mode);
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('tv-ultima')).feeding),plan.feeding);
}

// Usa los mismos controles que el ciclista. Los recorridos que prueban un
// plan antiguo sin estrategia vuelven a ese estado mediante Deshacer.
export async function confirmStrategy(page, {mode='sencilla', undo=false}={}) {
  const choice=page.locator('[data-act="step-'+mode+'"]');
  if(await choice.getAttribute('aria-pressed')!=='true')await choice.click();
  await page.locator('[data-act="step-create"]').click();
  await page.locator('#top .pv-board').waitFor();
  const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('tv-ultima')));
  const plan=await saved();
  assert.ok(plan.strategyRevision?.stamp,'El plan se guarda al confirmar la estrategia');
  assert.equal(plan.feeding,mode!=='sencilla');
  await assertPlannerMode(page,mode);
  if(undo){
    await page.locator('#top [data-act="strategies"]').click();
    await page.locator('#race-mobile [data-act="smart-undo"]').click();
    const previous=await saved();
    assert.equal(previous.strategyRevision??null,null);
    assert.equal(previous.feeding,false);
    assert.equal(previous.exp.tomas,false);
    assert.equal(await page.locator('#top .dash-tac-btn').getAttribute('aria-label'),'Crear estrategia');
    // Deshacer restituye también la vista que había en Nueva ruta.
    await assertPlannerMode(page,previous.view);
    if(previous.view!==mode)await openLegacyMode(page,mode);
  }
  return plan;
}
