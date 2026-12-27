// Historial de la ruta: cada cambio se apunta con su hora y su km, venga de la ventana que venga, y sobrevive a cerrar la app.
import assert from 'node:assert/strict';
import {launch,openPlan} from './detalle.mjs';
import {closeSheet} from './ventanas.mjs';
const inject='globalThis.TV={update,retime,goTo,fuel,own,get S(){return S}};';
const browser=await launch();
try{
  await Promise.all([[320,664],[390,844],[1280,800]].map(async([width,height])=>{
    const {page,errors,shot,settle}=await openPlan(browser,{width,height,inject}),N=page.locator('#race-mobile[open]');
    const log=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('tv-ultima')).history.map(r=>r.name+'|'+r.was+'|'+r.now));
    assert.deepEqual(await log(),['Estrategia creada||'],'crear no son cambios');
    const row=page.locator('#top .dp-review .dp-mine[data-pv="cambios"]');
    assert.equal(await row.count(),1);
    assert.equal(await row.locator('strong b').count(),0,'Crear la estrategia no suma cambios');
    // Ritmo: vatios de una subida, desde su ventana.
    await page.locator('#top [data-pv="pace"]').first().click();await N.waitFor();await settle();
    await N.locator('[data-nt-tab="tramos"]').click();await settle();await N.locator('.nt-body .rm-point.rm-climb').first().click();
    const w=N.locator('.nt-detail [data-rm-edit="climb-w"]');await N.locator('.nt-detail select').first().waitFor();await w.fill('231');await w.press('Enter');
    await page.waitForFunction(()=>JSON.parse(localStorage.getItem('tv-ultima')).history.some(r=>/^Vatios en/.test(r.name)&&r.now==='231 W'));
    await closeSheet(page);
    // Comida, agua y paradas, por el mismo camino que usa cualquier pantalla.
    const change=(fn)=>page.evaluate(f=>{const S=TV.S;(0,eval)('('+f+')')(S,TV);TV.retime();TV.update()},fn.toString());
    await change((S,T)=>{T.own()[0].items[0].n++});
    await change(S=>{S.wps.push({d:50000,type:'otro',name:'Bar de l\'Alp',stop:10,water:true,food:'no'})});
    await change((S,T)=>{Object.assign(T.fuel(),{drinkMode:'manual',refills:[{d:40000}]})});
    await change((S,T)=>{T.fuel().bottles.push({ml:600,hc:0,na:0,pick:{d:22000}})});
    const rows=await log();
    for(const re of [/^Toma cambiada\|/,/^Parada añadida\|\|Bar de l’Alp, 10 min · km 50,0/,/^Bidón en ruta añadido\|\|600 ml · km 22,0/,/Relleno/])assert.ok(rows.some(r=>re.test(r)),re+'\n'+rows.join('\n'));
    assert.ok(rows.length<=8,'un cambio, una línea:\n'+rows.join('\n'));
    // Planner: lo último, y de ahí a la lista.
    assert.match(await row.innerText(),/Bidón en ruta añadido/);
    assert.match(await row.getAttribute('aria-label'),/Bidón en ruta añadido · km 22,0/);
    assert.ok(await row.evaluate(e=>e.scrollWidth<=e.clientWidth+1));await shot('historial-planner');
    await row.click();const H=N.locator('.hs');await H.waitFor();await H.scrollIntoViewIfNeeded();await settle();await shot('historial-hora');
    assert.match(await H.locator('.hs-last').innerText(),/km 50,0 de 69,6/);
    assert.ok(await N.evaluate(el=>[...el.querySelectorAll('.hs *')].every(e=>e.getBoundingClientRect().right<=innerWidth+1)),'cabe');
    await H.locator('.hs-by span').nth(1).click();await H.locator('.hs-km').waitFor();assert.equal(await H.locator('.hs-time').isVisible(),false);
    const kms=(await H.locator('.hs-km time').allInnerTexts()).map(x=>+x.replace(',','.'));assert.deepEqual(kms,[...kms].sort((a,b)=>a-b));await shot('historial-km');
    // Tocar una línea lleva a ese punto.
    await H.locator('.hs-km .hs-row').filter({hasText:'Parada añadida'}).click();await page.locator('#race-mobile[data-agua][open], #race-mobile[data-nutri][open]').first().waitFor();
    await page.waitForFunction(()=>/Bar de l'Alp/.test(document.querySelector('#race-mobile')?.textContent));
    // Al cerrar ese punto se vuelve a la lista, para seguir repasando.
    await page.locator('#race-mobile [data-rm-back]').click();await H.waitFor();await closeSheet(page);
    // La campana: pestaña propia, con lo que sigue en el plan marcado en la gráfica. No cuenta como aviso.
    const bell=page.locator('#top [data-act="notice-open"]'),A=page.locator('#race-mobile[data-avisos][open]');
    await bell.click();await A.waitFor();const news=await A.locator('[data-nt-tab="pendiente"]').innerText();
    await A.locator('[data-nt-tab="historial"]').click();await settle();assert.equal(await A.locator('[data-nt-tab="pendiente"]').innerText(),news);
    assert.ok(await A.locator('.nt-tabs').evaluate(e=>[...e.children].every(b=>b.scrollWidth<=b.clientWidth+1)&&e.scrollWidth<=e.clientWidth+1),'las cuatro pestañas caben');
    assert.ok(await A.locator('.nt-body .hs-row.is-pin').count()>=4);await page.waitForTimeout(700);assert.equal(await A.locator('.nt-plot [data-nt-pick]').count(),4,'lo que sigue en el plan, en la gráfica');assert.ok(await A.locator('.nt-plot').evaluate(e=>{const r=e.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight+1}),'se entra viendo la gráfica');await shot('historial-avisos');
    await A.locator('.nt-body .hs-by span').nth(1).click();await A.locator('.nt-body .hs-km .hs-row').filter({hasText:'Parada añadida'}).click();await settle();
    assert.match(await A.locator('.rm-read').innerText(),/50,0 km/);assert.ok(await A.locator('.nt-body .hs-km').isVisible(),'sigue por km');await shot('historial-avisos-punto');
    await A.locator('.nt-body .hs-km .hs-go button').click();await page.locator('#race-mobile[data-agua][open], #race-mobile[data-nutri][open]').first().waitFor();
    await page.locator('#race-mobile [data-rm-back]').click();await A.waitFor();await closeSheet(page);
    // Solo cambiar la hora no apunta tomas movidas.
    const before=(await log()).length;await change(S=>{S.start+=3600000});assert.deepEqual((await log()).slice(before).map(r=>r.split('|')[0]),['Salida']);
    await page.reload();assert.equal((await log()).length,before+1);
    assert.deepEqual(errors,[]);console.log(width,'bien');
  }));
}finally{await browser.close()}
