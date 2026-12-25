import {firstChoice} from '../work-settings.js';
import {confirmStrategy} from './strategy-flow.mjs';
import {openOldWater,openOldRoute,oldRoute,leaveOld,closeSheet} from './nutri-anterior.mjs';
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { COURSE_POINT } from '../fit.js';
import { resolve, sep } from 'node:path';
import { chromium } from 'playwright';
import { decodeRacePlan } from '../race-plan.js';
import { decodeDisplay } from '../display-studio.js';

// Leer los tipos de punto de curso de los bytes reales guardados para compartir.
function coursePointTypes(bytes) {
  const b=Buffer.from(bytes), types=[], defs=[];
  assert.equal(b.toString('ascii',8,12),'.FIT');
  for(let i=b[0],end=i+b.readUInt32LE(4);i<end;){
    const header=b[i++],key=header&15;
    if(header&64) {
      const row=defs[key]={number:b.readUInt16LE(i+2),fields:[]};
      const count=b[i+4];
      i+=5;
      for(let j=0;j<count;j++,i+=3)row.fields.push([b[i],b[i+1]]);
    } else {
      const row=defs[key];
      for(const [field,size] of row.fields){
        if(row.number===32&&field===5)types.push(b[i]);
        i+=size;
      }
    }
  }
  return types;
}

const root=resolve(import.meta.dirname,'..');
const base='http://localhost/TactikVelo/';
const browser=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{channel:'chrome'});
try {
  for(const width of [320,390,1280]){
    const page=await browser.newPage({viewport:{width,height:width===1280?1000:844},serviceWorkers:'block'});
    page.setDefaultTimeout(7500);
    const errors=[];
    page.on('pageerror',err=>{errors.push(err.message);console.error(err.message);});
    await page.route('**/*',r=>{
      const url=r.request().url();
      if(!url.startsWith(base))return r.abort();
      const f=resolve(root,url.slice(base.length)||'index.html');
      if(!f.startsWith(root+sep))return r.abort();
      return r.fulfill({path:f});
    });
    await page.goto(base);
    const ui=page.locator('#dialog[open]');
    const act=(name,root=page)=>root.locator('[data-act="'+name+'"]').click();
    const shot=async(name,node=page)=>{
      if(process.env.WORK_IMAGES && width!==320)await node.screenshot({path:resolve(process.env.WORK_IMAGES,name+'-'+width+'.png')});
    };
    await page.locator('#welcome-title').waitFor();
    const picker=await page.locator('#file').elementHandle();
    await picker.setInputFiles(resolve(root,'ejemplo.gpx'));
    await act('go');
    const created=await confirmStrategy(page,{mode:'completa'});
    assert.ok(await picker.evaluate(el=>el.isConnected && !el.value),'El selector sobrevive al cambio de vista y admite repetir el mismo archivo');
    await page.locator('#top [data-act="tactica-info"]').click();
    assert.match(await ui.locator('.tactic-work').innerText(),/Trabajo de la ruta.*kJ previstos/s);
    assert.ok(await ui.locator('[data-act="tactica-work-settings"]').isVisible());
    await act('strategy-details',ui);
    await ui.locator('.strategy-kpis').waitFor({timeout:20000});
    assert.ok(await ui.locator('.strategy-dlg').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    await act('close',ui.locator('.strategy-dlg h3'));
    await ui.waitFor({state:'hidden'});
    // Sin cambios, la acción principal es usar el plan. Al cambiar la hora vuelve Actualizar estrategia.
    const main=page.locator('#top .dash-tac-btn');
    assert.equal(await main.getAttribute('aria-label'),'Llevar y compartir');
    await page.locator('.pv-intro [data-pv="!start-calendar"]').click();
    const hour=ui.locator('#start-hour');
    await hour.fill(String((Number(await hour.inputValue())+1)%24).padStart(2,'0'));
    await act('start-apply',ui);
    await ui.waitFor({state:'hidden'});
    assert.equal(await main.getAttribute('aria-label'),'Actualizar estrategia');
    await act('tactica',page.locator('#top'));
    await page.waitForFunction(previous=>{
      const revision=JSON.parse(localStorage.getItem('tv-ultima'))?.strategyRevision;
      return !!revision?.stamp && revision.at!==previous;
    },created.strategyRevision.at,{timeout:20000});
    assert.equal(await ui.count(),0);
    await page.locator('#top .dash-tac-btn[aria-label="Llevar y compartir"]').waitFor();
    const showRoute=()=>oldRoute(page);
    const back=async()=>page.locator('.pv-pagehead [data-pv="back"]').click();
    await showRoute();
    const box=page.locator('#tp-ruta');
    const noOverflow=async element=>assert.ok(await element.evaluate(el=>el.scrollWidth<=el.clientWidth+1),'Ancho de trabajo a '+width);
    await noOverflow(box);
    const cards=box.locator(':scope > details');
    assert.equal(await cards.count(),4);
    await page.evaluate(()=>document.fonts.ready);
    const rows=await cards.evaluateAll(nodes=>nodes.map(el=>{
      const head=el.querySelector(':scope > summary'), title=head.querySelector('b'), tab=head.querySelector(':scope > span');
      const style=getComputedStyle(el), tabBox=tab.getBoundingClientRect();
      const note=head.querySelector(':scope > .planner-note'), noteBox=note.getBoundingClientRect();
      return {open:el.open, border:style.borderLeftWidth, height:el.getBoundingClientRect().height,
        note:note.textContent, fits:head.scrollWidth<=head.clientWidth+1 && title.getBoundingClientRect().right<=tabBox.left+1 &&
          noteBox.height>0 && noteBox.right<=tabBox.left+1 && noteBox.top>=title.getBoundingClientRect().bottom-1,
        tab:tab.textContent, right:tabBox.right, sign:getComputedStyle(tab,'::after').content};
    }));
    assert.ok(await cards.nth(0).evaluate(el=>el.matches('.confidence')),'La confianza precede al detalle del cálculo');
    assert.ok(await cards.nth(1).evaluate(el=>el.matches('.precision-panel')),'El motor del plan se explica en una sola tarjeta');
    assert.ok(await cards.nth(2).evaluate(el=>el.matches('.tv-work')));
    assert.match(rows[2].note,/kJ\/km de media/);
    assert.match(rows[1].note,/^Automático · .* h$/);
    for (const row of rows) {
      assert.ok(row.note.trim());
      assert.ok(!row.open && row.fits && row.height<=44 && row.border==='1px',JSON.stringify(row));
      assert.ok(Math.abs(row.right-rows[0].right)<1);
      assert.equal(row.tab,'Detalles');
      assert.match(row.sign,/\+/);
    }
    assert.equal(await box.locator('[data-act="work-settings"]').isVisible(),false);
    const workFold=box.locator('.tv-work');
    assert.equal(await workFold.evaluate(el=>el.open),false);
    await workFold.locator(':scope > summary').click();
    assert.ok(await workFold.locator('[data-act="work-settings"]').isVisible());
    assert.match(await workFold.locator(':scope > summary > span').evaluate(el=>getComputedStyle(el,'::after').content),/−/);
    await workFold.getByText('¿Cómo se calculan los kJ?').click();
    assert.ok(await workFold.getByText(/Un minuto a 300 W/).isVisible());
    await noOverflow(workFold);
    await page.waitForFunction(()=>JSON.parse(localStorage['tv-open']||'{}')['work-plan']===true);
    // Escape vuelve a la ventana de Ruta; al cerrarla, el acceso del Planner recupera el foco.
    await workFold.locator(':scope > summary').press('Escape');
    await closeSheet(page);
    await page.locator('.pv-route-title [data-pv="ruta"]').waitFor();
    await page.waitForFunction(()=>document.activeElement?.matches('.pv-route-title [data-pv="ruta"]'));
    await page.keyboard.press('Enter');
    await openOldRoute(page);
    assert.equal(await workFold.evaluate(el=>el.open),true);
    await workFold.locator(':scope > summary').click();
    await page.waitForFunction(()=>JSON.parse(localStorage['tv-open']||'{}')['work-plan']===false);
    await leaveOld(page);
    await page.locator('#top [data-act="tactica-info"]').click();
    await act('tactica-work-settings',ui);
    const form=ui.locator('#wk-form');
    await form.waitFor();
    await noOverflow(ui);
    assert.ok(await form.locator('[value="kj"]').isChecked());
    await form.locator('[name=live]').check();
    await form.locator('[name=remember]').check();
    await form.locator('[name=budget]').fill('1500');
    await form.locator('[name=reserve]').fill('75');
    await ui.evaluate(el=>el.scrollTop=0);
    await shot('settings-kj');
    assert.match(await form.locator('output').innerText(),/Central · [1-9][0-9]* tomas/);
    const submit=async()=>{
      await form.locator('[type="submit"]').click();
      await form.waitFor({state:'hidden'});
    };
    await submit();
    await ui.locator('.tactic-work').waitFor();
    assert.match(await ui.locator('.tactic-work').innerText(),/tomas previstas/);
    await act('tactica-review-tomas',ui);
    await page.locator('#sec-avit [data-sec="f-tomas"][open]').waitFor();
    // Los datos de los tres antiguos grupos ahora están repartidos entre editores.
    const note=id=>page.locator('#sec-avit [data-sec="f-'+id+'"][open] > summary .fsum').textContent();
    assert.match(await note('tomas'),/\d+ tomas?/);
    await page.locator('.pv-local [data-pv="f-totales"]').click();
    assert.match(await note('totales'),/\d+ g de hidratos/);
    await page.locator('.pv-local [data-pv="f-hidratos"]').click();
    assert.match(await note('hidratos'),/\d+ g\/h/);
    await back();
    assert.match(await page.locator('.pv-head[data-pv="f-paradas"] small').textContent(),/\d+ paradas?/);
    assert.ok(await page.locator('.pv-stat[data-pv="f-paradas"]').getByText('1ª recarga').isVisible());
    await page.locator('.pv-links [data-pv="f-bidones"]').click();await openOldWater(page);
    assert.ok(Number(await page.locator('#sec-avit [data-fuel="mlh"]').inputValue())>0);
    await page.locator('#top [data-pv="back"]').click();await closeSheet(page);
    await showRoute();
    assert.match(await workFold.locator(':scope > summary > .planner-note').innerText(),/de margen|Faltan|Sin margen/);
    const [strategy,pref]=await page.evaluate(()=>[JSON.parse(localStorage['tv-ultima']).fuel.strategy,JSON.parse(localStorage['tv-work-profile-road'])]);
    assert.equal(strategy.budget,1500);
    assert.equal(pref.budget,0);
    assert.equal(pref.reserve,0);
    assert.equal(pref.mode,'kj');
    assert.ok(pref.live && pref.enabled);
    const stored=()=>page.evaluate(async()=>{
      const record=await (await import('./race-event.js')).savedRace(JSON.parse(localStorage['tv-ultima']).id);
      return {fit:[...new Uint8Array(await record.fit.blob.arrayBuffer())],total:record.route.work.total,
        meals:record.route.meals,code:record.transfer.code,mode:record.route.strategy.mode};
    });
    const prepare=async()=>{
      await page.locator('#change').click();
      await act('race-open',ui);
      await ui.locator('.race-dlg').waitFor();
    };
    const screen=async()=>{
      const tv=await ui.locator('#race-code-text').inputValue(),code=await ui.locator('#studio-code').inputValue();
      return {code,...decodeDisplay(code,decodeRacePlan(tv))};
    };
    await prepare();
    await noOverflow(ui);
    const display=await screen();
    const saved=await stored();
    assert.equal(display.code,saved.code);
    assert.equal(display.work.count,0,'El campo no lleva un contador propio');
    assert.ok(saved.meals.length>0);
    assert.equal(display.work.mode,'off');
    assert.equal(display.work.budget,1500);
    assert.equal(display.work.samples.at(-1).kj,Math.round(saved.total));
    // El FIT avisa de todas las tomas y la pantalla muestra esas mismas posiciones.
    const foodPoints=fit=>coursePointTypes(fit).filter(x=>x===COURSE_POINT.food).length;
    assert.equal(foodPoints(saved.fit),saved.meals.length);
    assert.deepEqual(display.cues.filter(c=>c.type==='F').map(c=>c.d),saved.meals.map(m=>Math.round(m.d)));
    await ui.locator('.rd-step[data-step="2"]').click();
    await ui.locator('.rd-step[data-step="3"]').click();
    await shot('prepare');
    await act('race-sim',ui);
    const sim=page.locator('#race-simulator[open]');
    await sim.locator('[data-sim-effort]').selectOption('attack');
    await page.waitForFunction(()=>!document.querySelector('#race-simulator').hasAttribute('aria-busy'));
    await sim.locator('input[type=range]').evaluate(el=>{el.value=String(Math.floor(el.max*.60/10)*10+6);el.dispatchEvent(new Event('input'));});
    await noOverflow(sim);
    if (process.env.WORK_IMAGES && width===390) {
      const canvas=await sim.locator('.sim-bezel canvas').evaluate(el=>el.toDataURL('image/png'));
      await writeFile(resolve(process.env.WORK_IMAGES,'edge-v53.png'),Buffer.from(canvas.split(',')[1],'base64'));
    }
    await shot('simulator');
    await shot('sim-detail',sim.locator('.sim-energy'));
    assert.equal(await sim.locator('.sim-fuel').isVisible(),false);
    await sim.locator('[data-sim-back]').click();
    await act('close',ui);
    if (process.env.WORK_IMAGES) {
      await page.locator('#toast.show').waitFor({state:'hidden',timeout:6000});
      await box.locator('.tv-work:not([open]) > summary').click();
      await shot('planner',box.locator('.tv-work'));
    }
    // Los avisos se eligen en la misma ventana en la que se descarga el FIT.
    const openFit=()=>page.evaluate(()=>{const b=document.createElement('button');b.dataset.act='fit-menu';document.body.append(b);b.click();b.remove();});
    await openFit();
    const alerts=ui.locator('[data-fit-alerts]'),total=async()=>Number((await alerts.locator('[role=status]').innerText()).match(/^(\d+) de 200 avisos/)[1]);
    await alerts.waitFor();
    assert.equal(await alerts.locator('details').evaluate(el=>el.open),false,'Plegado de serie');
    await shot('fit-plegado');
    await alerts.locator('summary').click();
    assert.equal(await alerts.locator('input:not(:disabled):not(:checked)').count(),0,'Todo lo del Planner viene marcado');
    await noOverflow(ui);
    const before=await total(),food=alerts.locator('[data-exp=tomas]');
    assert.equal(await ui.locator('.race-update').isVisible(),false);
    await shot('fit-avisos');
    await food.uncheck();
    assert.ok(await total()<before);
    assert.ok(await food.evaluate(el=>el===document.activeElement),'Conserva el foco');
    assert.ok(await ui.locator('.race-update').isVisible(),'El trayecto vinculado pide actualizarse');
    await food.check();
    assert.equal(await total(),before);
    assert.equal(await ui.locator('.race-update').isVisible(),false);
    await act('close',ui);
    // Una revisión debe dejar intactos el FIT y el TD hasta que se acepte.
    const revise=async(live)=>{
      if (!await workFold.evaluate(el=>el.open)) await workFold.locator(':scope > summary').click();
      await act('work-settings',box);
      await form.locator('[value="time"]').check();
      await form.locator('[name=firstMin]').fill('21');
      await form.locator('[name=everyMin]').fill('24');
      await form.locator('[name=live]').setChecked(live);
      await submit();
      await prepare();
      const old=await stored();
      assert.equal((await screen()).code,old.code);
      if(live)assert.deepEqual(saved.fit,old.fit);
      await act('rd-compare',ui);
      await page.locator('dialog[open] [data-accept]').click();
      await page.locator('dialog.rd-diff').waitFor({state:'hidden'});
      const next=await screen();
      assert.notEqual(next.code,old.code);
      return next;
    };
    const byTime=await revise(true);
    assert.equal(byTime.work.mode,'off');
    assert.equal(byTime.work.firstMin,21);
    assert.equal(byTime.work.everyMin,24);
    assert.equal(byTime.cues.filter(c=>c.type==='F').length,saved.meals.length);
    assert.equal(foodPoints((await stored()).fit),saved.meals.length);
    assert.equal((await stored()).mode,'time');
    await act('close',ui);
    const classic=await revise(false);
    assert.equal(classic.work,undefined);
    assert.equal(classic.cues.filter(c=>c.type==='F').length,saved.meals.length);
    const conventional=await stored();
    assert.equal(foodPoints(conventional.fit),saved.meals.length);
    const others=fit=>coursePointTypes(fit).filter(x=>x!==COURSE_POINT.food);
    assert.deepEqual(others(conventional.fit),others(saved.fit));
    await act('close',ui);
    await page.reload();
    await act('hub-race',page.locator('.welcome'));
    await ui.locator('.race-actions').waitFor();
    assert.equal((await stored()).code,classic.code);
    assert.equal(await ui.locator('.race-update').isVisible(),false,'La ruta recién guardada sigue al día');
    if (width===390) {
      // La preferencia marcada en la primera configuración es solo de carretera.
      await act('close',ui);
      await page.locator('#file').setInputFiles(resolve(root,'ejemplo.gpx'));
      const profile=async key=>{
        const advanced=page.locator('.setup-page [data-sec="setup-advanced"]');
        await advanced.waitFor();
        if(!(await advanced.evaluate(el=>el.open)))await advanced.locator('summary').first().click();
        await advanced.locator('[data-profile="'+key+'"]').click();
        return page.evaluate(()=>JSON.parse(localStorage['tv-ultima']).fuel?.strategy);
      };
      // MTB no la hereda: recibe la opción por defecto, por kilojulios.
      assert.deepEqual(await profile('mtb'),firstChoice());
      assert.deepEqual(await profile('road_aero'),pref);
    }
    assert.deepEqual(errors,[]);
    await page.close();
    console.log('Planner, códigos, FIT y reapertura de kJ, minutos y modo clásico a '+width+' px.');
  }
} finally { await browser.close(); }
