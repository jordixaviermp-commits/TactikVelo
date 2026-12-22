import assert from 'node:assert/strict';
import { resolve, sep } from 'node:path';
import { chromium } from 'playwright';
import { encodeDisplay } from '../display-studio.js';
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
    const work=sim.locator('.sim-work');
    const before=await work.textContent();
    assert.match(before,/· [1-9][0-9]* kJ/);
    await skip.selectOption('1500');
    await skip.selectOption('1000');
    assert.equal(await work.textContent(),before);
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
    // Altimetría y coordenadas locales, sin ninguna petición de teselas externa.
    const long=Array.from({length:61},(_,i)=>({d:i*1000,lat:41+i*.009,lon:1,es:250+Math.sin(i)*90}));
    const longPlan=buildRacePlan(long,{t:long.map(p=>p.d*200)});
    const profileHeights=long.map((_,i)=>Math.round(15+10*Math.sin(i)));
    const portions=[{kind:'gel',grams:30},{kind:'solid',grams:40},{kind:'drink',grams:20},{kind:'gel',grams:50}];
    const fixed=[2000,24000,30000,45000].map(d=>({d,type:'F'}));
    const water=[{type:'Q',d:6000},{type:'H',d:34000}];
    const flags=[10000,14000,18000,37000].map(d=>({type:'S',d}));
    const data={name:'Perfil y mapa de larga distancia',planCode:longPlan.code,
      displayCode:encodeDisplay(longPlan,{},profileHeights,[...fixed,...water],null,[],flags),
      previewCode:encodeDisplay(longPlan,{},profileHeights,[...fixed,...water],null,[],flags,portions),
      route:{points:long,hasEle:true,
        meals:[{d:2000,kind:'gel',label:'Gel 30 g · Limón'},{d:24000,kind:'solid',label:'Sólido 40 g · Arroz'},{d:45000,kind:'gel',label:'Gel 50 g · Naranja'}],
        drinkReminders:[{d:6000,portion:1,label:'Beber 1/4 bidón'},{d:30000,kind:'drink',grams:20,label:'Bebida 20 g'},{d:34000,portion:2,label:'Beber 1/2 bidón'}],
        stops:[...flags.map(f=>({...f,kind:'stop',name:'Puesto'})),{d:8000,kind:'climb',name:'Coll'},
          {d:3000,kind:'water',name:'Agua no disponible'},{d:5000,kind:'water',name:'Agua por verificar'}]}};
    await page.evaluate(async opts=>{
      const {showRaceSimulator}=await import('./race-simulator.js');
      showRaceSimulator({...opts,owner:document.querySelector('#dialog')});
    },data);
    const ready=()=>page.waitForFunction(()=>!document.querySelector('#race-simulator')?.hasAttribute('aria-busy'));
    await ready();
    const label=()=>sim.locator('canvas[aria-label]').getAttribute('aria-label');
    assert.doesNotMatch(await label(),/GEL 30 g/);
    await sim.locator('[data-sim-variant="v62"]').click();await ready();
    assert.match(await label(),/GEL 30 g/);
    assert.match(await skip.innerText(),/Limón.*|Gel 30 g/);
    assert.doesNotMatch(await skip.innerText(),/no disponible|verificar/);
    assert.equal(await skip.locator('option[value="30000"]').count(),1);
    if(width<761)await sim.locator('[data-sim-pane="map"]').click();
    await map.waitFor({timeout:5000});
    const pins=sim.locator('.sim-map-pin');
    assert.ok(await pins.count()>0 && await pins.count()<=4);
    const marks=()=>profile.getAttribute('aria-description');
    assert.match(await marks(),/Limón.+Beber 1\/4.+Puesto/);
    assert.doesNotMatch(await marks(),/Coll|18,0 km|Arroz|Naranja|verificar/);
    await skip.selectOption('24000');
    assert.match(await label(),/SOLIDO 40 g AQUI/);
    assert.match(await marks(),/Arroz/);
    assert.equal(await sim.locator('.sim-bounds span').first().textContent(),'20,0 km');
    assert.equal(await sim.locator('.sim-bounds span').last().textContent(),'40,0 km');
    const position=await seconds();
    await sim.locator('[data-sim-variant="current"]').click();await ready();
    assert.equal(await seconds(),position);
    assert.doesNotMatch(await label(),/SOLIDO 40 g/);
    await sim.locator('[data-sim-variant="v62"]').click();await ready();
    assert.match(await label(),/SOLIDO 40 g/);
    await skip.selectOption('45000');
    assert.match(await label(),/GEL 50 g AQUI/);
    await skip.selectOption('30000');
    assert.match(await label(),/BEBIDA 20 g AQUI/);
    assert.doesNotMatch(await marks(),/Arroz|Limón|Coll/);
    await skip.selectOption('2000');
    assert.match(await label(),/GEL 30 g AQUI/);
    assert.ok(await sim.evaluate(el=>el.scrollWidth<=el.clientWidth+1),'Anchura v62 '+width);
    await sim.locator('[data-sim-back]').click();
    await sim.waitFor({state:'detached'});
    assert.deepEqual(errors,[]);
    await page.close();
    console.log('Mapa del simulador sin teselas verificado a '+width+' px');
  }
} finally {
  await browser.close();
}
