// Las pausas de «A rodar» requieren aceptación y descuentan lo que ya se para a mano.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve,sep} from 'node:path';
import {base,launch,root} from './detalle.mjs';
import {confirmStrategy,openWindow} from './strategy-flow.mjs';

const points=Array.from({length:201},(_,i)=>
  `<trkpt lat="${41+i*.0018}" lon="1"><ele>${Math.round(520+130*Math.sin(i/12.5))}</ele></trkpt>`).join('');
const route={name:'Pausas.gpx',mimeType:'application/gpx+xml',
  buffer:Buffer.from(`<gpx version="1.1"><trk><name>Pausas</name><trkseg>${points}</trkseg></trk></gpx>`)};

async function run(browser,width,mode){
  const page=await browser.newPage({viewport:{width,height:800},hasTouch:width<600,isMobile:width<600,serviceWorkers:'block'}),errors=[];
  page.setDefaultTimeout(30000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',async r=>{
    const url=new URL(r.request().url());
    if(!url.href.startsWith(base))return r.abort();
    const file=resolve(root,url.pathname.slice(new URL(base).pathname.length)||'index.html');
    if(!file.startsWith(root+sep))return r.abort();
    if(file.endsWith(sep+'app.js'))return r.fulfill({contentType:'text/javascript',body:await readFile(file,'utf8')+
      '\nglobalThis.stoppedMinutes=()=>{const {total,moving}=plannerTimeline();return Math.round((total-moving)/60000)};'});
    return r.fulfill({path:file});
  });
  await page.goto(base);
  const stopped=()=>page.evaluate(()=>globalThis.stoppedMinutes());
  const saved=()=>page.evaluate(()=>JSON.parse(localStorage['tv-ultima']));
  await page.locator('#file').setInputFiles(route);
  await page.locator('.nr-type [data-profile="mtb"]').click();
  await page.locator('select[data-goal]').selectOption('rodar');
  await page.locator('[data-act="go"]').click();
  const engines=await openWindow(page,'scenarios');
  await engines.locator('[name=engine][value=astra]').check();
  const created=await confirmStrategy(page,{mode});
  assert.equal(created.exp.engine,'astra');
  assert.equal(created.pace.goal,'rodar');
  assert.notEqual(created.pace.estimatedPauses,true);
  assert.equal(await stopped(),0,'Al crear la ruta no se añade ninguna pausa');

  const sheet=page.locator('#race-mobile[open]'),button=sheet.locator('button[data-ru-pauses]');
  const proposal=async()=>{
    await sheet.locator('button[data-ru-pauses][aria-pressed="false"]').waitFor();
    const text=await button.innerText(),match=text.match(/Añadir\s*\+?(\d+)\s*min/i);
    assert.ok(match,text);
    return Number(match[1]);
  };
  await page.locator(width<600?'#top .pv-route-title [data-pv="ruta"]':'#top .pv-route [data-pv="pausas"]').click();
  const minutes=await proposal();
  assert.ok(minutes>5,'La ruta permite probar una parada y la propuesta restante');
  const fits=()=>button.evaluate(e=>e.scrollWidth<=e.clientWidth+1&&e.getBoundingClientRect().right<=innerWidth+1);
  assert.ok(await fits(),'La propuesta cabe en Ruta');

  // Desde el mismo bloque se pueden fijar cinco minutos en el km 10.
  await sheet.locator('[data-nt-cross="agua:paradas"]').click();
  await sheet.locator('[data-nt-tab="paradas"][aria-selected="true"]').waitFor();
  await sheet.locator('[data-nt-cursor]').first().evaluate(e=>{
    e.value=10000;e.dispatchEvent(new Event('input',{bubbles:true}));
  });
  await sheet.locator('[data-nt-add="stop"]').click();
  const stop=sheet.locator('[data-ststop]');
  await stop.fill('5');
  await stop.blur();
  const manual=p=>p.wps.some(w=>Math.abs(w.d-10000)<100&&w.stop===5);
  assert.ok(manual(await saved()));
  assert.equal(await stopped(),5);
  await sheet.locator('[data-rm-back]').click();
  assert.equal(await proposal(),minutes-5);

  const enabled=async()=>{
    await sheet.locator('button[data-ru-pauses][aria-pressed="true"]').waitFor();
    const p=await saved();
    assert.equal(p.pace.estimatedPauses,true);
    assert.ok(manual(p));
    assert.match(await button.innerText(),/Quitar/i);
    assert.equal(await stopped(),minutes,'La estimación no cuenta dos veces la parada manual');
  };
  await button.click();
  await enabled();
  assert.ok(await fits(),'El botón de quitar cabe en Ruta');
  await button.click();
  assert.equal(await proposal(),minutes-5);
  const after=await saved();
  assert.notEqual(after.pace.estimatedPauses,true);
  assert.equal(after.pace.goal,'rodar');
  assert.ok(manual(after));
  assert.equal(await stopped(),5,'Quitar la estimación mantiene la parada manual');
  await sheet.locator('.nt-back [data-nt-op="undo"]').click();
  await enabled();
  assert.deepEqual(errors,[]);
  await page.close();
  console.log(`${width} px · ${mode} · Astra MTB · pausas opcionales: bien`);
}

const browser=await launch();
try{await run(browser,320,'sencilla');await run(browser,1280,'completa')}
finally{await browser.close()}
