import assert from 'node:assert/strict';
import {launch,openPlan} from './detalle.mjs';
import {closeSheet} from './ventanas.mjs';
import {confirmStrategy} from './strategy-flow.mjs';

// GPX sintético de 330 km. Con bici de carretera la duración activa la vista larga.
const pos=i=>'lat="'+(40+i*.00135)+'" lon="1"';
const line=Array.from({length:2201},(_,i)=>
  '<trkpt '+pos(i)+'><ele>'+Math.round(325+160*Math.sin(i/60))+'</ele></trkpt>').join('');
const prefix='Avit. de la carretera del puerto de montaña junto al desvío de las pistas del valle ';
const ultra={name:'Larga.gpx',mimeType:'application/gpx+xml',buffer:Buffer.from(
  '<gpx version="1.1"><wpt '+pos(950)+'><name>'+prefix+'norte</name></wpt>'+
  '<wpt '+pos(1500)+'><name>'+prefix+'sur</name></wpt>'+
  '<trk><name>Travesía del valle</name><trkseg>'+line+'</trkseg></trk></gpx>')};

async function check(browser,width,height){
  const {page,errors,shot}=await openPlan(browser,{width,height,touch:width<600,water:[],
    inject:`globalThis.TV={update,plannerTimeline,gravel(partial){
      SURF_CTL?.abort();S.sLoading=false;S.sErr='';S.surfaceAttempted=true;S.pendingSurface=null;
      paceProfile('gravel');
      S.sources.surface=partial;
      S.surf=partial?{segs:[{d0:0,d1:6100,cls:'carretera'},{d0:6100,d1:24800,cls:'pista'},
        {d0:24800,d1:34800,cls:'carretera'},{d0:34800,d1:S.track.distance,cls:''}]}:null;
      retime();update();
    },night(){
      S.start=new Date(2026,0,15,21,0,0).getTime();
      S.sources.weather=false;retime();update();
    }}`});
  const briefing=page.locator('#top .pv-end [data-pv="briefing"]');
  const card=page.locator('#top .bf-distance'),summary=card.locator('.distance-details > summary');
  const back=page.locator('#top [data-pv="back"]');
  const fits=async()=>assert.ok(await card.evaluate(el=>document.documentElement.scrollWidth<=innerWidth+1&&
    el.scrollWidth<=el.clientWidth+1),'El Brífing cabe a '+width+' px');
  const returnToPlanner=async()=>{
    await back.press('Enter');
    await briefing.waitFor();
    assert.ok(await briefing.evaluate(el=>el===document.activeElement));
  };
  const visit=async key=>{
    if(!await summary.evaluate(el=>el.parentElement.open))await summary.press('Enter');
    await card.locator('.distance-details [data-pv="'+key+'"]').first().click();
    await page.locator('#race-mobile[open]').waitFor();
    await closeSheet(page);
    await card.waitFor();
    await fits();
  };

  await briefing.click();
  await back.waitFor();
  assert.equal(await card.count(),0,'Una salida corta de carretera conserva el Brífing habitual');
  await returnToPlanner();
  await page.evaluate(()=>TV.gravel(false));
  await briefing.press('Enter');
  await card.waitFor();
  assert.match(await card.innerText(),/Gravel/i);
  assert.equal(await summary.evaluate(el=>el.parentElement.open),false);
  await fits();
  await summary.press('Enter');
  const unknown=await card.innerText();
  await page.evaluate(()=>TV.gravel(true));
  assert.ok(await summary.evaluate(el=>el===document.activeElement&&el.parentElement.open));
  const partial=await card.innerText();
  assert.notEqual(partial,unknown,'El firme recibido actualiza la lectura del mismo track');
  assert.match(partial,/18,7|6,1|24,8/,'Se muestra la pista del tramo identificado');
  await fits();
  await shot('brifing-gravel');
  await visit('firme');
  await visit('f-paradas');
  await returnToPlanner();

  await page.locator('#homebtn').click();
  await page.locator('#file').setInputFiles(ultra);
  await page.locator('.nr-type [data-profile="road_endurance"]').click();
  await page.locator('[data-act="go"]').click();
  const saved=await confirmStrategy(page,{mode:'completa'});
  assert.deepEqual(saved.wps.map(w=>w.name),['Avit. de la car','Avit. de la car']);
  await page.evaluate(()=>TV.night());
  assert.ok(await page.evaluate(()=>TV.plannerTimeline().total>=8*3600000));
  await briefing.press('Enter');
  await card.waitFor();
  assert.equal(await card.count(),1);
  assert.match(await card.innerText(),/Ultradistancia/i);
  assert.doesNotMatch(await card.innerText(),/Gravel/i);
  await summary.press('Enter');
  await page.evaluate(()=>TV.update());
  assert.ok(await summary.evaluate(el=>el===document.activeElement&&el.parentElement.open));
  assert.match(await card.innerText(),/\+1/,'Se identifica el día siguiente');
  const labels=await card.locator('.distance-legs li .tv-label').allTextContents();
  assert.deepEqual(labels,[prefix+'norte',prefix+'sur','Meta']);
  const rows=page.locator('.bf-list .bf-row').filter({hasText:prefix});
  assert.equal(await rows.count(),2);
  assert.match(await rows.last().locator('time').innerText(),/\+1/);
  assert.match(await page.locator('.br-refill').innerText(),/norte/);
  await fits();
  await shot('brifing-ultra');
  await page.evaluate(()=>document.documentElement.style.fontSize='125%');
  await fits();
  await page.evaluate(()=>document.documentElement.style.fontSize='');
  await visit('f-paradas');
  await returnToPlanner();
  assert.deepEqual(errors,[]);
  await page.close();
  console.log('Gravel y ultradistancia en el Brífing · '+width+' px');
}
const browser=await launch();
try{
  for(const [w,h] of [[320,568],[390,844],[768,1024],[1280,800]])await check(browser,w,h);
}finally{await browser.close()}
