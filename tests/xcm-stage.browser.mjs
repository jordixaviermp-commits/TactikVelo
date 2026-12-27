import assert from 'node:assert/strict';
import {launch,openPlan} from './detalle.mjs';
import {closeSheet} from './ventanas.mjs';
import {confirmStrategy} from './strategy-flow.mjs';

// Dos etapas sintéticas. Se desplaza la cuesta y se cambia el puesto manteniendo
// el nombre, las coordenadas del track, la distancia y el desnivel positivo.
function stage(late,name){
  const start=late?360:100,loc=i=>'lat="'+(41+i*.00045)+'" lon="1"';
  const relief=i=>320+Math.max(0,Math.min(i-start,start+240-i))*4;
  const lines=Array.from({length:801},(_,i)=>'<trkpt '+loc(i)+'><ele>'+relief(i)+'</ele></trkpt>').join('');
  const point='<wpt '+loc(start-40)+'><name>Avit. '+(late?'Mirador':'Ermita')+'</name></wpt>';
  return {name:'Etapa.gpx',mimeType:'application/gpx+xml',buffer:Buffer.from('<gpx version="1.1">'+point+
    '<trk><name>'+name+'</name><trkseg>'+lines+'</trkseg></trk></gpx>')};
}

async function check(browser,width,height){
  const {page,errors,shot}=await openPlan(browser,{width,height,touch:width<600,water:[],
    inject:'globalThis.TV={get S(){return S},retime,update,cutoffResults};'});
  const briefing=page.locator('#top .pv-end [data-pv="briefing"]');
  const card=page.locator('.bf-xcm'),summary=card.locator('summary');
  const back=page.locator('#top [data-pv="back"]');
  const fits=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Anchura '+width);
  const name=width===320?'Prueba por etapas con nombre especialmente largo en montaña y un puerto final':'XCM · Etapa de prueba';
  await briefing.click();
  await back.waitFor();
  assert.equal(await card.count(),0,'El Brífing habitual se conserva');
  await back.click();
  for(const late of [false,true]){
    await page.locator('#homebtn').click();
    await page.locator('#file').setInputFiles(stage(late,name));
    await page.locator('.nr-type [data-profile="mtb"]').click();
    await page.locator('select[data-goal]').selectOption('competir');
    await page.locator('.setup-page').getByText(/Táctica XCM/).first().waitFor();
    if(late)assert.match(await page.locator('[data-xcm-import]').innerText(),/otras cotas/);
    else assert.equal(await page.locator('[data-xcm-import]').count(),0);
    await fits();
    await page.locator('[data-act="go"]').click();
    const saved=await confirmStrategy(page,{mode:late?'completa':'sencilla'});
    assert.equal(saved.pace.goal,'competir');
    if(late){
      await page.evaluate(()=>{
        const {S}=TV;
        S.cutoffs=[{id:'p1',name:'Paso del bosque',d:30000,at:S.start+TV.S.tl.total+900000,reversed:false}];
        S.arrivalGoal=S.start+6*3600000;
        TV.update();
      });
    }
    await briefing.press('Enter');
    await card.waitFor();
    assert.equal(await page.locator('.pv-pagehead h2').innerText(),'Brífing XCM');
    assert.match(await card.locator('.xcm-key').innerText(),late?/Km 1[78],/:/Km [45],/);
    const graph=page.locator('.bf-sky .gl-focus');
    assert.ok(await graph.isVisible());
    const x=Number((await graph.getAttribute('points')).split(',')[0]);
    assert.ok(late?x>135&&x<155:x>30&&x<50,'El resalte sigue el ascenso de esta etapa');
    assert.match(await page.locator('.bf-legend').innerText(),/Subida clave/);
    assert.match(await card.innerText(),/W de media/);
    assert.equal(await card.locator('.xcm-split b').count(),3);
    assert.equal(await card.locator('.xcm-points').evaluate(el=>el.open),false);
    assert.match(await summary.innerText(),/1 punto/);
    await fits();
    await summary.press('Enter');
    const limits=card.locator('[data-pv="!deadlines"]'),stations=card.locator('[data-pv="f-paradas"]');
    assert.match(await stations.innerText(),late?/Mirador/:/Ermita/);
    assert.match(await stations.innerText(),/Del archivo/);
    if(late){
      assert.doesNotMatch(await card.innerText(),/Ermita/);
      const expected=await page.evaluate(()=>TV.cutoffResults().sort((a,b)=>a.margin-b.margin)[0]);
      assert.ok((await limits.innerText()).includes(expected.goal?'Meta':expected.name));
      await page.evaluate(()=>TV.update());
      assert.ok(await summary.evaluate(el=>el===document.activeElement&&el.parentElement.open));
      await limits.click();
      await page.locator('#race-mobile[data-ruta][open] [data-ru-goal]').waitFor();
      await closeSheet(page);
      await card.waitFor();
      await stations.click();
      await page.locator('#race-mobile[open]').waitFor();
      await closeSheet(page);
      await card.waitFor();
      await page.evaluate(()=>document.fonts.ready);
      if(process.env.SHOTS)await page.locator('#toast.show').waitFor({state:'hidden'});
      await page.evaluate(()=>window.scrollTo(0,0));
      await shot('brifing-xcm');
      if(process.env.SHOTS)await card.screenshot({path:process.env.SHOTS+'/xcm-'+width+'.png'});
      await page.evaluate(()=>document.documentElement.style.fontSize='125%');
      await fits();
      await page.evaluate(()=>document.documentElement.style.fontSize='');
    }else assert.match(await limits.innerText(),/Sin horarios de corte/);
    await fits();
    await back.press('Enter');
    await briefing.waitFor();
    assert.ok(await briefing.evaluate(el=>el===document.activeElement));
  }
  assert.deepEqual(errors,[]);
  await page.close();
  console.log('Táctica XCM y cambio de etapa · '+width+' px');
}
const browser=await launch();
try{
  for(const [w,h] of [[390,844],[320,568],[768,1024],[1280,800]])await check(browser,w,h);
}finally{await browser.close()}
