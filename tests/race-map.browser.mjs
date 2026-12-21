import assert from 'node:assert/strict';
import { resolve, sep } from 'node:path';
import { chromium } from 'playwright';
import { buildRacePlan } from '../race-plan.js';

const root=resolve(import.meta.dirname,'..');
const base='http://localhost/TactikVelo/';
const points=[0,1000,2000,3000].map((d,i)=>({lat:41+i*.008,lon:1+(i%2)*.004,d,es:i===1?290:200}));
const t=Object.assign([0,300000,560000,760000],{dw:[{d:1000,ms:60000,j:1}]});
const planCode=buildRacePlan(points,{t}).code;
const stops=[{d:1000,name:'Fuente',kind:'water'},{d:1500,name:'Coll',kind:'climb'}];

const browser=await chromium.launch(process.env.CHROMIUM_PATH
  ? {executablePath:process.env.CHROMIUM_PATH} : {channel:'chrome'});
try {
  for (const width of [320,390,1280]) {
    const page=await browser.newPage({viewport:{width,height:844},serviceWorkers:'block'});
    const errors=[];
    page.on('pageerror',err=>errors.push(err.message));
    await page.route('**/*',r=>{
      const url=r.request().url();
      if (!url.startsWith(base)) return r.abort();
      const f=resolve(root,url.slice(base.length)||'index.html');
      if (!f.startsWith(root+sep)) return r.abort();
      return r.fulfill({path:f});
    });
    await page.goto(base);
    await page.evaluate(async data=>{
      const {showRaceSimulator}=await import('./race-simulator.js');
      const owner=document.querySelector('#dialog');
      owner.showModal();
      showRaceSimulator({...data,owner});
    },{name:'Ruta de prueba',route:{points,stops,hasEle:width!==320},planCode});
    const sim=page.locator('#race-simulator[open]');
    const range=sim.locator('input[type=range]');
    const skip=sim.locator('[data-sim-stop]');
    const map=sim.locator('.sim-map .leaflet-overlay-pane canvas');
    const profile=sim.locator('.sim-profile');
    const seconds=()=>range.evaluate(el=>el.valueAsNumber);
    await profile.waitFor({timeout:5000});
    if (width<761) {
      assert.equal(await map.count(),0);
      await sim.locator('[data-sim-pane="map"]').click();
    }
    await map.waitFor({timeout:5000});
    await sim.locator('.sim-map-note').waitFor({timeout:5000});
    assert.ok(await sim.evaluate(el=>el.scrollWidth<=el.clientWidth+1),'Anchura '+width);
    await skip.selectOption('1000');
    assert.equal(await seconds(),300);
    assert.match(await sim.locator('.sim-km').innerText(),/Parada/);
    await skip.selectOption('1500');
    assert.equal(await seconds(),460);
    assert.equal(await profile.getAttribute('aria-valuenow'),'1500');
    if (width<761) await sim.locator('[data-sim-pane="edge"]').click();
    await sim.locator('[data-sim-scene="2"]').click();
    await page.waitForFunction(()=>document.querySelector('#race-simulator input').max==='795');
    assert.equal(await seconds(),480,'Cambiar de escenario mantiene la posición');
    await skip.selectOption('1000');
    assert.equal(await seconds(),315,'La parada se visita a la llegada');
    await profile.press('End');
    assert.equal(await seconds(),795);
    await profile.press('Home');
    assert.equal(await seconds(),0);
    await sim.locator('[data-sim-back]').click();
    await sim.waitFor({state:'detached'});
    assert.deepEqual(errors,[]);
    await page.close();
    console.log('Mapa del simulador sin teselas verificado a '+width+' px');
  }
} finally {
  await browser.close();
}
