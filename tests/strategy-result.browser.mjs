// Confirmar deja la estrategia disponible en la misma portada, sin ventanas intermedias.
import assert from 'node:assert/strict';
import {assertPlannerMode,editPlannerMode} from './strategy-flow.mjs';
import {launch,openPlan,springs} from './detalle.mjs';

const browser=await launch();
try{
  const water=await springs();
  for(const [width,height] of [[320,568],[1280,800]]){
    const {page,errors}=await openPlan(browser,{width,height,water,touch:width<600});
    const result=page.locator('#top .pv-result'),bar=page.locator('#top .tv-strategy-bar');
    const edit=bar.getByRole('button',{name:'Modificar estrategia'});
    const why=result.locator('.pv-reasons'),values=why.locator('.pv-result-values');
    await result.waitFor();
    await page.evaluate(()=>document.fonts.ready);
    const plans=page.locator('#top .pv-intro [data-act="strategies"]');
    assert.equal(await plans.textContent(),'Mis estrategias');
    assert.equal(await page.locator('#top [data-act="strategies"]').count(),1);
    assert.ok(await plans.evaluate(b=>{
      const rect=b.getBoundingClientRect(),actions=b.closest('.pv-intro').querySelector('.tv-strategy-bar').getBoundingClientRect();
      return rect.height>=44&&rect.right<=actions.left+1&&b.contains(document.elementFromPoint(rect.x+rect.width/2,rect.bottom-6));
    }),'Toda la zona del nombre de ruta abre las estrategias sin tapar los ajustes');
    assert.deepEqual(await bar.locator('button').evaluateAll(nodes=>nodes.map(b=>b.dataset.act)),['tactica','step-configure']);
    assert.ok(await edit.isVisible());
    assert.equal(await result.locator('button').count(),0);
    assert.equal(await page.locator('#top [data-act="step-configure"]').count(),1);
    assert.equal(await page.locator('#top .pv-arrival').count(),1);
    assert.equal(await page.locator('#top [data-glance="planner"]').count(),1);
    assert.equal(await result.locator('.pv-result-line').count(),2);
    assert.ok(await values.isHidden(),'Al entrar solo se muestra el acceso a la explicación del plan');
    assert.doesNotMatch(await result.innerText(),/Duración|Llegada|Potencia NP|Bebida prevista|Hidratos/);
    assert.ok(await bar.evaluate(el=>[...el.children].every(btn=>{
      const b=btn.getBoundingClientRect();
      return b.height>=44&&b.width>=44&&b.left>=0&&b.right<=innerWidth+1&&b.bottom<=document.querySelector('.pv-end').getBoundingClientRect().top+1&&
        btn.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));
    })),'Los botones se pueden tocar sin desplazarse a '+width);
    await assertPlannerMode(page,'completa');
    const times=page.locator('#top .dp-time');
    assert.deepEqual(await times.locator('button').evaluateAll(nodes=>nodes.map(b=>b.dataset.pv)),
      ['!start-calendar','confianza','ruta','vatios']);
    assert.ok(await times.evaluate(el=>el.scrollWidth<=el.clientWidth+1&&
      el.getBoundingClientRect().top>=document.querySelector('.pv-intro').getBoundingClientRect().bottom-1));
    await why.locator('summary').click();
    await why.locator('div p').first().waitFor();
    assert.match(await values.innerText(),/Potencia NP\s*\d+ W[\s\S]*Bebida prevista[\s\S]*Hidratos\s*\d+ g[\s\S]*Recargas/);
    const arrival=await times.locator('.dp-arr strong').innerText();
    assert.match(await why.innerText(),/Selección automática[\s\S]*Ritmo[\s\S]*Agua/);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    await why.locator('summary').click();
    assert.ok(await values.isHidden());
    await page.locator('#top .pv-end [data-pv="briefing"]').press('Enter');
    assert.equal(await page.locator('.bf-times b').nth(1).innerText(),arrival);
    await page.locator('#top [data-pv="back"]').press('Enter');
    await result.waitFor();
    assert.equal(await page.evaluate(()=>document.activeElement?.dataset.pv),'briefing');
    await page.locator('#change').click();
    await page.locator('#dialog[open] .share-list [data-act="race-open"]').click();
    await page.locator('#dialog[open] .rd-step[data-step="2"]').click();
    await page.locator('#dialog[open] .rd-step[data-step="3"]').click();
    const codes=page.locator('#dialog[open] [data-studio-step="3"]');
    await codes.locator('[data-act="studio-copy"]').waitFor();
    assert.match(await codes.locator('#studio-code').inputValue(),/^TD2/);
    assert.equal(await codes.locator('#studio-code').count(),1);
    assert.ok(await codes.locator('[data-act="edge-fit"]').isVisible());
    await page.keyboard.press('Escape');
    await codes.waitFor({state:'hidden'});
    await edit.click();
    await page.locator('[data-act="step-back"]').click();
    assert.ok(await values.isHidden());
    assert.equal(await times.locator('.dp-arr strong').textContent(),arrival);
    assert.equal(await page.evaluate(()=>document.activeElement?.dataset.act),'step-configure');
    await editPlannerMode(page,'rapida');
    await result.waitFor();
    await why.locator('summary').click();
    assert.match(await values.innerText(),/Hidratos/);
    assert.doesNotMatch(await values.innerText(),/Recargas/);
    await why.locator('summary').click();
    await editPlannerMode(page,'sencilla');
    await result.waitFor();
    await why.locator('summary').click();
    assert.match(await values.innerText(),/Llano[\s\S]*Subida/);
    assert.doesNotMatch(await values.innerText(),/Bebida prevista|Hidratos|Recargas/);
    assert.deepEqual(errors,[]);
    await page.close();
  }
}finally{await browser.close()}
console.log('Resultado de la estrategia y regreso a 320 y 1280 px');
