import assert from 'node:assert/strict';
import {launch,openPlan} from './detalle.mjs';
import {confirmStrategy} from './strategy-flow.mjs';

// Las cuatro etapas comparten nombre de archivo y título. Cambian el trazado y el puesto.
const name='XCM del Valle',stations=['Avit. Pinar','Avit. Ermita','Avit. Fuente','Avit. Mirador'];
function stage(i){
  const at=j=>'lat="'+(41+j*.00045)+'" lon="'+(1+i*.1)+'"';
  const n=200+i*40,track=Array.from({length:n+1},(_,j)=>
    '<trkpt '+at(j)+'><ele>'+(310+Math.min(j,n-j))+'</ele></trkpt>').join('');
  const point='<wpt '+at(40+i*40)+'><name>'+stations[i]+'</name></wpt>';
  const xml='<gpx version="1.1">'+point+'<trk><name>'+name+'</name><trkseg>'+track+'</trkseg></trk></gpx>';
  return {name:'Etapa.gpx',mimeType:'application/gpx+xml',buffer:Buffer.from(xml)};
}

async function check(browser){
  const phone={width:320,height:568},desktop={width:1280,height:800};
  const {page,plan,errors,shot}=await openPlan(browser,{...phone,touch:true,water:[]});
  const home=async()=>{
    await page.locator('#homebtn').click();
    await page.locator('.welcome').waitFor();
  };
  const dialog=page.locator('#multi-day[open]');
  const enter=async()=>{
    await page.locator('.hub-toolbar [data-act="recent"]').click();
    await page.locator('#dialog[open] [data-act="multi-open"]').click();
    await dialog.waitFor();
  };
  const fits=async()=>assert.ok(await dialog.evaluate(el=>
    el.scrollWidth<=el.clientWidth+1&&document.documentElement.scrollWidth<=innerWidth+1),
    'Varios días cabe sin desplazamiento horizontal');
  const summary=async order=>{
    await dialog.locator('[data-md-edit]').waitFor();
    const ids=await dialog.locator('[data-md-open]').evaluateAll(buttons=>buttons.map(b=>b.dataset.mdOpen));
    assert.deepEqual(ids,order.map(r=>r.id),'El orden de etapas es el elegido, aunque los nombres coincidan');
    await fits();
  };
  const routes=[];
  for(const [i,station] of stations.entries()){
    await home();
    await page.locator('#file').setInputFiles(stage(i));
    assert.equal(await page.locator('.setup-page .nr-name').innerText(),name);
    await page.locator('.nr-type [data-profile="mtb"]').click();
    await page.locator('select[data-goal]').selectOption('competir');
    await page.locator('[data-act="go"]').click();
    const saved=await confirmStrategy(page,{mode:'completa'});
    assert.deepEqual(saved.wps.map(w=>w.name),[station]);
    assert.ok(Math.abs(saved.wps[0].d-2000*(i+1))<25);
    routes.push(saved);
  }
  assert.equal(new Set(routes.map(r=>r.id)).size,4);
  await home();
  await enter();
  const group='XCM · Cuatro días en la sierra del Valle y el Coll';
  await dialog.locator('[data-md-name]').fill(group);
  const order=[routes[2],routes[0],routes[3],routes[1]];
  for(const r of order)await dialog.locator('[data-md-pick="'+r.id+'"]').click();
  await fits();
  await dialog.locator('[data-md-save]').click();
  await summary(order);
  await shot('varios-dias');

  // El objetivo debe seguir a su ruta aunque cambie de posición tras marcarlo.
  await page.setViewportSize(desktop);
  await dialog.locator('[data-md-edit]').click();
  const target=order[2].id;
  await dialog.locator('[data-md-key="'+target+'"]').click();
  await dialog.locator('[data-md-up="'+target+'"]').click();
  [order[1],order[2]]=[order[2],order[1]];
  await dialog.locator('[data-md-save]').click();
  await summary(order);
  await dialog.locator('[data-md-close]').click();
  await dialog.waitFor({state:'hidden'});
  await page.reload();
  await enter();
  await dialog.locator('[data-md-group]').filter({hasText:group}).click();
  await summary(order);
  assert.match(await dialog.locator('[data-md-day="'+target+'"]').innerText(),/Objetivo/);
  assert.match(await dialog.locator('.md-keyline').innerText(),/Etapa 2/);

  for(const [i,route] of order.entries()){
    if(i===2)await page.setViewportSize(phone);
    await dialog.locator('[data-md-open="'+route.id+'"]').click();
    await dialog.waitFor({state:'hidden'});
    await page.locator('#top .pv-board').waitFor();
    const restored=await plan();
    assert.equal(restored.id,route.id);
    assert.deepEqual(restored.wps,route.wps);
    assert.deepEqual(restored.strategyRevision,route.strategyRevision);
    // Alternar el regreso desde el Planner y desde el Brífing de la propia etapa.
    if(i%2){
      await page.locator('#top .pv-end [data-pv="briefing"]').click();
      const card=page.locator('#top .bf-xcm');
      await card.locator('summary').click();
      const text=await card.locator('[data-pv="f-paradas"]').innerText();
      assert.deepEqual(stations.filter(s=>text.includes(s)),[route.wps[0].name]);
    }
    const current=page.locator('#top [data-act="multi-current"]');
    assert.ok((await current.innerText()).includes('Etapa '+(i+1)+' de 4'));
    await current.press('Enter');
    await summary(order);
  }
  await dialog.locator('[data-md-close]').click();
  await dialog.waitFor({state:'hidden'});
  assert.equal((await plan()).id,order.at(-1).id);
  // Importar dos archivos de una vez crea dos rutas nuevas, aunque se llamen igual.
  await home();
  await enter();
  await dialog.locator('[data-md-new]').click();
  await dialog.locator('[data-md-kind="tour"]').click();
  await dialog.locator('[data-md-name]').fill('Por la vía verde');
  await dialog.locator('[data-md-file]').setInputFiles([stage(0),stage(1)]);
  await dialog.locator('[data-md-start]').fill('2028-04-04T08:30');
  await dialog.locator('[data-md-save]').click();
  await dialog.locator('[data-md-edit]').waitFor();
  await fits();
  assert.equal(await dialog.locator('[data-md-open]').count(),2);
  assert.match(await dialog.locator('.md-day-head').last().innerText(),/5 abr.*08:30/);
  await dialog.locator('[data-md-open]').last().click();
  assert.equal(await page.locator('[data-intent]').first().inputValue(),'z2');
  assert.deepEqual(errors,[]);
  await page.close();
  console.log('Cuatro etapas del mismo nombre, edición y reapertura · 320 y 1280 px');
}
const browser=await launch();
try{
  await check(browser);
}finally{await browser.close()}
