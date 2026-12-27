// Confirmar deja la estrategia disponible en la misma portada, sin ventanas intermedias.
import assert from 'node:assert/strict';
import {launch,openPlan,springs} from './detalle.mjs';

const browser=await launch();
try{
  const water=await springs();
  for(const [width,height] of [[320,568],[1280,800]]){
    const {page,errors}=await openPlan(browser,{width,height,water,touch:width<600});
    const result=page.locator('#top .pv-result'),buttons=result.locator('.pv-result-buttons');
    const why=result.locator('.pv-reasons');
    await result.waitFor();
    await page.evaluate(()=>document.fonts.ready);
    assert.deepEqual(await buttons.locator('button').allTextContents(),['Modificar','Brífing','Llevar al Garmin']);
    assert.equal(await page.locator('#top [data-act="step-configure"]').count(),1);
    assert.equal(await page.locator('#top .pv-arrival').count(),1);
    assert.equal(await page.locator('#top [data-glance="planner"]').count(),1);
    assert.equal(await result.locator('.pv-result-line').count(),2);
    assert.match(await result.innerText(),/Potencia NP\s*\d+ W[\s\S]*Bebida prevista[\s\S]*Hidratos\s*\d+ g[\s\S]*Recargas/);
    assert.ok(await buttons.evaluate(el=>[...el.children].every(btn=>{
      const b=btn.getBoundingClientRect();
      return b.height>=44&&b.left>=0&&b.right<=innerWidth+1&&b.bottom<=document.querySelector('.pv-end').getBoundingClientRect().top+1&&
        btn.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));
    })),'Los botones se pueden tocar sin desplazarse a '+width);
    const arrival=await result.locator('.pv-arrival strong').innerText();
    await why.locator('summary').click();
    await why.locator('p').first().waitFor();
    assert.match(await why.innerText(),/Selección automática[\s\S]*Ritmo[\s\S]*Agua/);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    await why.locator('summary').click();
    await buttons.locator('[data-pv="result-brief"]').press('Enter');
    assert.equal(await page.locator('.bf-times b').nth(1).innerText(),arrival);
    await page.locator('#top [data-pv="back"]').press('Enter');
    await result.waitFor();
    assert.equal(await page.evaluate(()=>document.activeElement?.dataset.pv),'result-brief');
    await buttons.locator('[data-act="nav-garmin"]').click();
    const codes=page.locator('#dialog[open] [data-studio-step="3"]');
    await codes.locator('[data-act="studio-copy"]').waitFor();
    assert.match(await codes.locator('#studio-code').inputValue(),/^TD2/);
    assert.equal(await codes.locator('#studio-code').count(),1);
    assert.ok(await codes.locator('[data-act="edge-fit"]').isVisible());
    await page.keyboard.press('Escape');
    await codes.waitFor({state:'hidden'});
    await buttons.locator('[data-act="step-configure"]').click();
    await page.locator('[data-act="step-back"]').click();
    assert.equal(await result.locator('.pv-arrival strong').innerText(),arrival);
    await page.locator('#view [data-view="rapida"]').click();
    await result.waitFor();
    assert.match(await result.innerText(),/Hidratos/);
    assert.doesNotMatch(await result.innerText(),/Recargas/);
    await page.locator('#view [data-view="sencilla"]').click();
    await result.waitFor();
    assert.match(await result.innerText(),/Llano[\s\S]*Subida/);
    assert.doesNotMatch(await result.innerText(),/Bebida prevista|Hidratos|Recargas/);
    assert.deepEqual(errors,[]);
    await page.close();
  }
}finally{await browser.close()}
console.log('Resultado de la estrategia y regreso a 320 y 1280 px');
