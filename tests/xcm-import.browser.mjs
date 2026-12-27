// Distintas ediciones pueden compartir el nombre del archivo y el del recorrido.
// Las peticiones externas se simulan o cancelan en openPlan.
import assert from 'node:assert/strict';
import {buildCourseFit} from '../fit.js';
import {launch,openPlan} from './detalle.mjs';
import {confirmStrategy} from './strategy-flow.mjs';

const name='XCM del Valle';
const track=(lon,count)=>Array.from({length:count},(_,i)=>({
  lat:41+i*.00045,lon,d:i*50,es:300+Math.min(i,count-1-i)
}));
function course(points,station,index){
  const at=p=>`lat="${p.lat}" lon="${p.lon}"`;
  const wpt=`<wpt ${at(points[index])}><name>${station}</name></wpt>`;
  const line=points.map(p=>`<trkpt ${at(p)}><ele>${p.es}</ele></trkpt>`).join('');
  const xml=`<gpx version="1.1">${wpt}<trk><name>${name}</name><trkseg>${line}</trkseg></trk></gpx>`;
  return {name:name+'.gpx',mimeType:'application/gpx+xml',buffer:Buffer.from(xml)};
}
const files=[
  course(track(1,241),'Avit. Pinar',80),
  course(track(1.1,321),'Avit. Coll',180),
  {name:name+'.fit',mimeType:'application/octet-stream',
    buffer:Buffer.from(buildCourseFit({name,points:track(1.2,401)}))}
];

async function check(browser,width){
  const {page,plan,saved,errors}=await openPlan(browser,{width,touch:width<600,
    seed:{'tv-rider-garage-v1':{bikes:[{id:'b-xcm',name:'Bici XCM',profile:'mtb'}]}}});
  const home=async()=>{
    await page.locator('#homebtn').click();
    await page.locator('.welcome').waitFor();
  };
  const stored=id=>page.evaluate(id=>JSON.parse(localStorage['tv-plan-ruta-'+id]),id);
  const ids=new Set();
  let original;
  for(const [i,file] of files.entries()){
    await home();
    if(i===1)original=await plan();
    await page.locator('#file').setInputFiles(file);
    await page.locator('.setup-page .nr-name').waitFor();
    assert.equal(await page.locator('.nr-name').innerText(),name);
    await saved(p=>p.stage==='setup'&&p.routeFormat===(i===2?'FIT':'GPX'));
    const fresh=await plan();
    assert.ok(fresh.id&&!ids.has(fresh.id),'Cada importación tiene su propio id');
    ids.add(fresh.id);
    assert.equal(fresh.strategyRevision,null);
    assert.deepEqual(fresh.cutoffs,[]);
    assert.equal(fresh.arrivalGoal,null);
    assert.deepEqual(fresh.wps.map(w=>w.name),[['Avit. Pinar'],['Avit. Coll'],[]][i]);
    if(i<2){
      assert.equal(fresh.wps[0].file,true);
      assert.ok(Math.abs(fresh.wps[0].d-[4000,9000][i])<30,'Puesto en su km del nuevo trazado');
    }
    await page.locator('.nr-type [data-profile="mtb"]').click();
    await page.locator('select[data-goal]').selectOption('competir');
    if(i>0)assert.match(await page.locator('[data-xcm-import]').innerText(),/puntos del track difieren/);
    await page.locator('[data-act="go"]').click();
    const current=await confirmStrategy(page,{mode:'completa'});
    assert.equal(current.id,fresh.id);
    assert.deepEqual(current.wps.map(w=>w.name),fresh.wps.map(w=>w.name));
    if(i===0){
      await page.locator('#top .pv-goal').click();
      const dialog=page.locator('#race-mobile[data-ruta][open]');
      const limit=await page.evaluate(()=>{
        const d=new Date(JSON.parse(localStorage['tv-ultima']).start+4*3600000);
        return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16);
      });
      await dialog.locator('[data-ru-goal]').fill(limit);
      await dialog.locator('[data-ru-goal]').blur();
      await dialog.locator('[data-ru-goal-off]:enabled').waitFor();
      await dialog.locator('[data-nt-cursor]').evaluate(el=>{
        el.value=6000;el.dispatchEvent(new Event('input',{bubbles:true}));
      });
      await dialog.locator('[data-nt-add="clock"]').click();
      await saved(p=>p.cutoffs.length===1&&Number.isFinite(p.arrivalGoal));
      await dialog.locator('[data-rm-back]').click();
      await dialog.waitFor({state:'detached'});
    }else{
      assert.notEqual(current.strategyRevision.stamp,original.strategyRevision.stamp);
      assert.deepEqual(current.cutoffs,[]);
      assert.equal(current.arrivalGoal,null);
      assert.deepEqual(await stored(original.id),original,'La primera estrategia queda intacta');
    }
  }
  await home();
  await page.reload();
  await page.locator('.hub-toolbar [data-act="recent"]').click();
  const row=page.locator('#dialog[open] .recent-list li').filter({
    has:page.locator(`[data-act="open-rec"][data-id="${original.id}"]`)
  });
  await row.locator('.library-more').click();
  await row.locator('[data-act="lib-repeat"]').click();
  const picker=page.locator('#race-mobile[data-salida]');
  assert.match(await picker.locator('.sd-copy').innerText(),/conserva el trazado y las paradas.*Nueva ruta/);
  await picker.locator('[data-rm-back]').click();
  await picker.waitFor({state:'detached'});
  await row.locator('.library-more').click();
  await row.locator('[data-act="lib-plan"]').click();
  await page.locator('.pv-book-launch').waitFor();
  const restored=await plan();
  for(const key of ['id','wps','cutoffs','arrivalGoal','strategyRevision']){
    assert.deepEqual(restored[key],original[key],key+' al reabrir el primer recorrido');
  }
  assert.deepEqual(errors,[]);
  await page.close();
  console.log('XCM · GPX, GPX y FIT del mismo nombre · '+width+' px');
}
const browser=await launch();
try{
  for(const width of [320,390,1280])await check(browser,width);
}finally{await browser.close();}
