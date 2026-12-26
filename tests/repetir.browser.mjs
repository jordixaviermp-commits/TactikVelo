// Biblioteca local, sin datos personales ni servicios externos.
import assert from 'node:assert/strict';
import {launch,openPlan} from './detalle.mjs';
const browser=await launch();
try {
  for(const width of [320,390,1280]){
    const {page,plan,errors}=await openPlan(browser,{width,height:width===320?568:844,touch:width<600,
      inject:'globalThis.TV={get S(){return S},retime,update};'});
    const old=await page.evaluate(()=>{
      const {S}=TV,d=new Date();d.setDate(d.getDate()-2);d.setHours(8,35,0,0);
      S.start=d.getTime();TV.retime();TV.update();
      return {id:S.id,start:S.start,date:d.toLocaleDateString('es-ES')};
    });
    const lib=page.locator('#dialog[open] .library-dlg');
    const original=lib.locator('.recent-list li').filter({has:page.locator('[data-act="open-rec"][data-id="'+old.id+'"]')});
    const list=async()=>{
      await page.locator('#homebtn').click();
      await page.locator('.hub-toolbar [data-act="recent"]').click();
      await original.waitFor();
    };
    const pick=async action=>{
      await original.locator('.library-more').click();
      await original.locator('[data-act="'+action+'"]').click();
    };
    await list();
    assert.ok((await original.locator('.library-route-name').innerText()).includes(old.date+' · 08:35'));
    await pick('lib-plan');
    await page.locator('.pv-book-launch').waitFor();
    assert.equal((await plan()).start,old.start,'abrir el original no cambia el día aunque hayan pasado dos días');
    await page.evaluate(()=>{
      const {S}=TV;S.arrivalGoal=S.start+6*3600000;
      S.cutoffs=[{id:'prueba',name:'Control',d:30000,at:S.start+3*3600000,reversed:false}];
      TV.update();
    });
    await list();
    const before=await plan(),picker=page.locator('#race-mobile[data-salida]');
    await pick('lib-repeat');
    await picker.waitFor();
    assert.match(await picker.innerText(),/hora límite/);
    await picker.locator('[data-rm-back]').click();
    await picker.waitFor({state:'detached'});
    assert.equal(await lib.locator('.recent-list li').count(),1);
    assert.deepEqual(await plan(),before,'cancelar conserva plan y biblioteca');
    await pick('lib-repeat');
    assert.equal(await picker.locator('#start-hour').inputValue(),'08');
    assert.equal(await picker.locator('#start-minute').inputValue(),'35');
    const date=Number(await picker.locator('.sd-grid button[aria-pressed=true]').getAttribute('data-sd-day'));
    const chosen=new Date(date);chosen.setHours(8,35,0,0);
    await picker.locator('[data-sd-apply]').click();
    await page.locator('.pv-book-launch').waitFor();
    const copy=await plan();
    assert.notEqual(copy.id,old.id);assert.equal(copy.start,chosen.getTime(),'acepta la sugerencia sin editarla');
    assert.equal(copy.strategyRevision,null);assert.equal(copy.exported,null);
    assert.deepEqual(copy.cutoffs,[]);assert.equal(copy.arrivalGoal,null);
    assert.deepEqual(await page.evaluate(id=>JSON.parse(localStorage['tv-plan-ruta-'+id]),old.id),before);
    await list();
    assert.equal(await lib.locator('.recent-list li').count(),2);
    await pick('lib-compare');
    await page.locator('#sec-compare [data-act="ride-pick"]').waitFor();
    const target=await plan();
    assert.equal(target.id,old.id,'compara la elegida, aunque la última abierta sea la copia');
    assert.equal(target.start,old.start);assert.deepEqual(target.cutoffs,before.cutoffs);
    assert.deepEqual(errors,[]);await page.close();
  }
}finally{await browser.close()}
