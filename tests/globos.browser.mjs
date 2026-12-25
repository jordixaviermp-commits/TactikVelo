// Los avisos de cada ventana: un globo en la pestaña que los tiene, su línea dentro y ninguna franja encima de las cifras.
import assert from 'node:assert/strict';
import {launch,openPlan} from './detalle.mjs';
import {nutriNotices} from '../nutri.js';
const browser=await launch();
async function run(width,height){
  const {page,errors}=await openPlan(browser,{width,height,inject:'\nglobalThis.TV={get S(){return S},fuel,update};'}),W=page.locator('#race-mobile[data-sheet][open]');
  const shot=n=>process.env.SHOTS?page.screenshot({path:`${process.env.SHOTS}/globos-${width}-${n}.png`}):0;
  // Sin agua en la salida: falta en Avituallamiento y es crítico.
  await page.evaluate(()=>{const F=TV.fuel();F.bottlesAuto=false;F.bottles=[{ml:500,hc:0,na:0}];F.refills=[];F.drinkMode='manual';TV.S.pace.ok={};TV.update()});
  const seen={};
  for(const [face,open] of [['ruta','ruta'],['ritmo','pace'],['tiempo','tiempo'],['nutri','sec-avit'],['agua','f-bidones']]){
    if(face==='ruta'||face==='nutri'){if(await W.count()){await W.locator('[data-rm-back]').click();await W.waitFor({state:'detached'})}await page.locator(`#top [data-pv="${open}"]`).first().click();await W.waitFor()}
    else await W.locator(`[data-nt-face="${face}"]`).click();
    await page.waitForTimeout(80);assert.equal(await W.locator('.nt-status,.nt-verdict').count(),0);
    seen[face]=await W.locator('[data-nt-tab]:has(em)').evaluateAll(l=>l.map(b=>[b.dataset.ntTab,+b.querySelector('em').textContent,b.querySelector('em').className]));
    for(const [k,n] of seen[face]){
      await W.locator(`[data-nt-tab="${k}"]`).click();assert.ok(n>0);
      const notes=await W.locator('.nt-note').count();assert.ok(notes<=n,face+' '+k);
      assert.ok(await W.evaluate(el=>[...el.querySelectorAll('.nt-tabs button,.nt-note')].every(e=>e.scrollWidth<=e.clientWidth+1&&e.getBoundingClientRect().right<=innerWidth+1)),width+' '+face+' '+k+' se sale');
      await page.waitForTimeout(250);await shot(face+'-'+k);
    }
  }
  console.log(width,JSON.stringify(seen));
  assert.ok(seen.ritmo.length>=2,'ritmo');
  const dry=seen.agua.find(x=>x[0]==='paradas');assert.equal(dry?.[2],'is-bad','sin agua, en rojo');
  await W.locator('[data-nt-tab="paradas"]').click();assert.equal(await W.locator('.nt-body').getByText(/^Falta agua desde/).count(),1,'se dice una vez');
  assert.deepEqual(errors,[]);console.log(width,'bien');
}
const D={feeding:true,official:false,review:'',pct:80,target:200,hc:160,hours:[{h:0,low:true}],caf:500,cafMax:400};
assert.deepEqual(nutriNotices(D).map(n=>n.text),['Faltan 40 g de hidratos','Demasiada cafeína: 500 mg']);assert.deepEqual(nutriNotices({...D,pct:100,hours:[],caf:0}),[]);
try{await Promise.all([run(320,664),run(390,780),run(1280,800)])}finally{await browser.close()}
