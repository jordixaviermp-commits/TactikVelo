import {openExample} from './ventanas.mjs';
import assert from 'node:assert/strict';
import {resolve, sep} from 'node:path';
import {chromium} from 'playwright';
import {confirmStrategy} from './strategy-flow.mjs';

// Ruta, ubicación y cartografía controladas. No se piden permisos ni se envían coordenadas.
const base = 'http://localhost/TactikVelo/';
const root = resolve(import.meta.dirname, '..');
const browser = await chromium.launch(process.env.CHROMIUM_PATH
  ? {executablePath:process.env.CHROMIUM_PATH} : {channel:'chrome'});

function mockGps() {
  const calls = [], locks = [];
  let receive;
  Object.defineProperty(navigator,'wakeLock',{value:{
    async request(type) {
      locks.push(type);
      const lock = new EventTarget();
      lock.release = async () => {locks.push('release');lock.dispatchEvent(new Event('release'));};
      return lock;
    }
  }});
  navigator.geolocation.watchPosition = ok => {
    receive = ok;
    calls.push('watch');
    return 0; // 0 también es un identificador de seguimiento válido.
  };
  navigator.geolocation.clearWatch = id => calls.push(id);
  window.gpsTest = {
    calls,locks,
    send({d,lon = 1,accuracy = 4}) {
      receive({
        timestamp:Date.now(),
        coords:{latitude:41 + d / 111200, longitude:lon, accuracy, heading:0, speed:5}
      });
    }
  };
}

async function prepare(page) {
  await page.addInitScript(mockGps);
  await page.route('**/*', req => {
    const url = req.request().url();
    if (!url.startsWith(base)) return req.abort();
    const relative = new URL(url).pathname.slice(new URL(base).pathname.length);
    const path = resolve(root,relative || 'index.html');
    return path.startsWith(root+sep) ? req.fulfill({path}) : req.abort();
  });
  await page.goto(base);
  await page.locator('#welcome-title').waitFor();
}

async function checkModes(page,width) {
  const withPaths = width === 390;
  await page.evaluate(async withPaths => {
    const {openRaceMobile} = await import('./race-mobile.js');
    const points = Array.from({length:31},(_,i) => ({
      d:i*100,lat:41 + i*100/111200,lon:1,ele:400+i*3
    }));
    const route = {
      name:'Serra del Vent · Etapa con senderos, paradas y un nombre de ruta largo',
      pathKey:'prueba|n',turns:[{d:1080,dir:'RECTO'}],
      points, hasEle:true, start:Date.now(), timeline:{t:points.map(p=>p.d*200)},
      meals:[{d:400,label:'Gel 30 g'},{d:1600,label:'Barrita'}],
      drinkReminders:[{d:1250,portion:1,label:'Beber 1/4 bidón'}],
      stops:[{d:2200,kind:'stop',name:'Puesto <img src=x>'}]
    };
    if (withPaths) {
      const {savePaths} = await import('./en-ruta-paths.js');
      await savePaths(route.pathKey,0,3000,[{cls:'pista',coords:[[41,1],[41.018,1.001]]}]);
    }
    openRaceMobile({route});
  },withPaths);
  const modal = page.locator('#race-mobile[open]');
  const consult = modal.locator('[data-rm-mode="consult"]');
  const nav = modal.locator('[data-rm-mode="nav"]');
  const gps = modal.locator('[data-rm-gps]');
  const calls = () => page.evaluate(()=>window.gpsTest.calls);
  const locks = () => page.evaluate(()=>window.gpsTest.locks);
  const fix = data => page.evaluate(p=>window.gpsTest.send(p),data);
  const rows = modal.locator('[data-rm-row]');
  const next = modal.locator('[data-rm-row].is-next');
  const passed = modal.locator('[data-rm-row].is-past');
  const km = modal.locator('.rm-km');
  const layout = async () => {
    assert.ok(await modal.evaluate(el=>el.scrollWidth <= el.clientWidth+1), 'Sin desbordamiento a '+width);
    const box = await modal.locator('.rm-mapbox').boundingBox();
    assert.ok(box?.width > 160 && box.height > 75, 'El mapa conserva espacio útil a '+width);
    return box.height;
  };
  await consult.waitFor();
  await modal.locator('.rm-offline').filter({hasText:withPaths ? /caminos locales/i : /solo track/i}).waitFor();
  assert.equal(await consult.getAttribute('aria-pressed'),'true');
  assert.equal(await nav.getAttribute('aria-pressed'),'false');
  assert.deepEqual(await calls(),[]);
  assert.equal(await rows.locator('img').count(),0);
  const options = modal.locator('[data-rm-options]');
  await options.click();
  const local = modal.locator('[data-rm-local]');
  await local.check();
  assert.equal(await modal.locator('.leaflet-tile-pane .leaflet-layer').count(),0);
  assert.ok(await modal.locator('.rm-offline').isVisible());
  if (!withPaths) {
    await local.uncheck();
    assert.equal(await modal.locator('.leaflet-tile-pane .leaflet-layer').count(),1);
  }
  await options.click();
  const consultHeight = await layout();
  await gps.click();
  // El umbral adicional de precisión solo se aplica al perfil MTB.
  await fix({d:1000,accuracy:40});
  assert.match(await km.textContent(),/1,0/);
  await fix({d:1000});
  assert.match(await km.textContent(),/1,0/);
  assert.match((await passed.allTextContents()).join(' '),/gel/i);
  assert.match(await next.innerText(),/beb|bidón/i);
  // El paso por un km no acredita una ingesta. Consultar el punto en el
  // mapa y confirmar o deshacer su toma tampoco puede mover el GPS.
  const gel = passed.filter({hasText:/gel/i});
  assert.match(await gel.innerText(),/pasado/i);
  await gel.click();
  const detail = modal.locator('.rm-detail');
  assert.match(await detail.innerText(),/sin confirmar/i);
  await detail.getByRole('button',{name:'Marcar toma'}).click();
  assert.match(await gel.innerText(),/tomado/i);
  await modal.locator('[data-rm-locate]').click();
  assert.match(await km.textContent(),/1,0/);
  const previous = await passed.count();
  const upcoming = await next.textContent();
  await nav.click();
  assert.equal(await nav.getAttribute('aria-pressed'),'true');
  assert.equal(await consult.getAttribute('aria-pressed'),'false');
  assert.equal(await gps.getAttribute('aria-pressed'),'true');
  assert.deepEqual(await calls(),['watch']);
  assert.deepEqual(await locks(),['screen']);
  assert.match(await modal.locator('.rm-cue').innerText(),/recto/i);
  const navHeight = await layout();
  if (width < 600) assert.ok(navHeight > consultHeight, 'En el manillar el mapa gana altura');
  // Un punto lejos del trazado y otro impreciso no deben completar la bebida ni la barrita.
  await fix({d:2300,lon:1.02});
  assert.match(await modal.locator('.rm-status').textContent(),/fuera|desvío/i);
  assert.ok(await modal.locator('.rm-cue').isHidden());
  assert.ok(await modal.locator('.rm-mapbox').evaluate(el=>{
    const b=el.getBoundingClientRect();
    const lines=el.querySelectorAll('.leaflet-overlay-pane path');
    // La ruta y la posición GPS siguen dentro del encuadre tras el desvío.
    return ['#d2ff00','#125bc4'].every(col=>Array.from(lines).some(line=>{
      if(line.getAttribute('stroke')!==col&&line.getAttribute('fill')!==col)return false;
      const r=line.getBoundingClientRect();
      return r.left<=b.right&&r.right>=b.left&&r.top<=b.bottom&&r.bottom>=b.top;
    }));
  }));
  await fix({d:2300,accuracy:250});
  await consult.click();
  assert.match(await km.textContent(),/1,0/);
  assert.deepEqual(await locks(),['screen','release']);
  assert.equal(await passed.count(),previous);
  assert.equal(await next.textContent(),upcoming);
  assert.match(await gel.innerText(),/tomado/i);
  await gel.click();
  await detail.getByRole('button',{name:'Deshacer toma'}).click();
  assert.match(await gel.innerText(),/pasado/i);
  const filter = modal.locator('.rm-sheet select');
  await filter.selectOption('stop');
  assert.match(await next.textContent(),/puesto/i);
  assert.equal(await rows.locator('img').count(),0);
  await filter.selectOption('all');
  assert.equal(await next.textContent(),upcoming);
  assert.deepEqual(await calls(),['watch']);
  // Una nueva posición válida actualiza ambos modos con el mismo seguimiento.
  await nav.click();
  await fix({d:1400});
  await modal.locator('[data-rm-sheet]').click();
  await modal.locator('.rm-sheet').waitFor();
  assert.equal(await passed.count(),previous+1);
  assert.match(await next.textContent(),/barrita/i);
  await consult.click();
  assert.match(await km.textContent(),/1,4/);
  assert.deepEqual(await calls(),['watch']);
  const back=()=>width===320?page.goBack():width===390?page.keyboard.press('Escape'):modal.locator('[data-rm-back]').click();
  await back();
  await modal.locator('[data-rm-back].is-sure').waitFor();
  assert.deepEqual(await calls(),['watch'],'al pedir confirmación el GPS continúa activo');
  await back();
  await page.locator('#race-mobile').waitFor({state:'detached'});
  assert.deepEqual(await calls(),['watch',0]);
  assert.deepEqual(await locks(),['screen','release','screen','release']);
}

async function checkEntries(page) {
  await openExample(page);
  await page.locator('[data-act="go"]').click();
  const plan = await confirmStrategy(page,{mode:'completa'});
  const hub = page.locator('#dialog[open]');
  const modal = page.locator('#race-mobile[open]');
  async function visit(trigger, menu) {
    if (menu) await menu.click();
    await trigger.click();
    await modal.locator('[data-rm-mode="consult"][aria-pressed=true]').waitFor();
    await modal.locator('[data-rm-mode="nav"]').waitFor();
    await modal.locator('[data-rm-back]').click();
    await page.locator('#race-mobile').waitFor({state:'detached'});
    await (menu||trigger).waitFor();
    assert.ok(await (menu||trigger).evaluate(b=>b===document.activeElement),'Vuelve el foco al acceso que abrió En ruta');
    const restored = await page.evaluate(()=>JSON.parse(localStorage.getItem('tv-ultima')));
    assert.equal(restored.id,plan.id);
    assert.equal(restored.strategyRevision?.stamp,plan.strategyRevision.stamp);
  }
  await visit(page.locator('.pv-end [data-act="er-open"]'));
  await page.locator('#homebtn').click();
  await page.locator('.welcome [data-act="recent"]').click();
  await visit(hub.locator('[data-act="lib-enruta"]').first(), hub.locator('[data-act="lib-options"]').first());
  await hub.locator('[data-act="lib-share"]').first().click();
  await visit(hub.locator('[data-act="lib-run"][data-do="enruta"]'));
  await hub.locator('[data-act="lib-share-back"]').first().click();
  await hub.locator('[data-act="close"]').click();
  await page.locator('.welcome [data-act="hub-race"]').click();
  await visit(hub.locator('[data-act="hub-enruta"]'));
}

async function checkMtbEntries(page) {
  // Crear la estrategia real para detectar la pérdida de sectores MTB al
  // abrir una ruta sin haber preparado nunca un dispositivo Garmin.
  const track=Array.from({length:301},(_,i)=>
    '<trkpt lat="'+(41+i*10/111200)+'" lon="1"><ele>'+(100+i*.2)+'</ele></trkpt>').join('');
  const xml='<gpx version="1.1"><trk><name>MTB GPS</name><trkseg>'+track+'</trkseg></trk></gpx>';
  await page.locator('#file').setInputFiles({name:'MTB.gpx',mimeType:'application/gpx+xml',buffer:Buffer.from(xml)});
  const advanced=page.locator('[data-sec="setup-advanced"]');
  await advanced.locator('summary').first().click();
  await page.locator('.setup-page [data-profile=mtb]').click();
  await page.locator('[data-act=go]').click();
  const plan=await confirmStrategy(page,{mode:'completa'});
  const modal=page.locator('#race-mobile[open]');
  const km=modal.locator('.rm-km'), eta=modal.locator('.rm-arrival');
  const fix=data=>page.evaluate(p=>window.gpsTest.send(p),data);
  async function visit(trigger, menu) {
    if (menu) await menu.click();
    await trigger.click();
    await modal.locator('[data-rm-gps]').click();
    await fix({d:1040});
    assert.equal(await km.textContent(),'1,0');
    assert.equal(await eta.evaluate(el=>el.hidden),false);
    const next=await modal.locator('.rm-point.is-next').textContent();
    await modal.locator('[data-rm-mode=nav]').click();
    // Los 20 m de avance son plausibles. Solo la precisión de la primera
    // lectura impide pasar al km 1,1 y actualizar la llegada.
    await fix({d:1060,accuracy:40});
    assert.match(await modal.locator('.rm-status').textContent(),/posición MTB dudosa/i);
    assert.equal(await km.textContent(),'1,0');
    assert.ok(await eta.evaluate(el=>el.hidden));
    assert.equal(await modal.locator('.rm-point.is-next').textContent(),next);
    await fix({d:1060,accuracy:4});
    await modal.locator('[data-rm-mode=consult]').click();
    assert.equal(await modal.locator('.rm-status').getAttribute('data-state'),'active');
    assert.equal(await km.textContent(),'1,1');
    assert.equal(await eta.evaluate(el=>el.hidden),false);
    await modal.locator('[data-rm-back]').click();await modal.locator('[data-rm-back].is-sure').click();
    await modal.waitFor({state:'detached'});
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage['tv-ultima']).strategyRevision.stamp),plan.strategyRevision.stamp);
  }
  await visit(page.locator('.pv-end [data-act="er-open"]'));
  await page.locator('#homebtn').click();
  await page.locator('.welcome [data-act="recent"]').click();
  await visit(page.locator('#dialog[open] [data-act="lib-enruta"]').first(), page.locator('#dialog[open] [data-act="lib-options"]').first());
  await page.locator('#dialog[open] [data-act=close]').click();
  await page.locator('.welcome [data-act="hub-race"]').click();
  await visit(page.locator('#dialog[open] [data-act="hub-enruta"]'));
}

try {
  for (const width of [320,390,1280]) {
    const page = await browser.newPage({viewport:{width,height:844},serviceWorkers:'block',reducedMotion:'reduce'});
    page.setDefaultTimeout(6500);
    const errors = [];
    page.on('pageerror',e=>errors.push(e.message));
    await prepare(page);
    await checkModes(page,width);
    await checkEntries(page);
    assert.deepEqual(errors,[]);
    await page.close();
    console.log('En ruta · Consulta y Navegación verificadas a '+width+' px');
  }
  const mtb=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block',reducedMotion:'reduce'});
  mtb.setDefaultTimeout(7500);
  const errors=[];
  mtb.on('pageerror',e=>errors.push(e.message));
  await prepare(mtb);
  await checkMtbEntries(mtb);
  assert.deepEqual(errors,[]);
  await mtb.close();
  console.log('En ruta · precisión GPS y recuperación MTB desde Planner, Mis rutas y Race Display');
} finally {
  await browser.close();
}
