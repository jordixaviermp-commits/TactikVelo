import {chooseEngine,confirmStrategy} from './strategy-flow.mjs';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve, sep } from 'node:path';
import { chromium } from 'playwright';
import { decodeRacePlan } from '../race-plan.js';
import { decodeDisplay } from '../display-studio.js';

const root=resolve(import.meta.dirname,'..');
const base='http://localhost/TactikVelo/';
const browser=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{channel:'chrome'});
try {
  for(const width of [320,390,1280]){
    const page=await browser.newPage({viewport:{width,height:844},serviceWorkers:'block'});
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
    const hub=page.locator('#dialog[open]');
    const act=(action,owner=hub)=>owner.locator('[data-act="'+action+'"]').click();
    const open=()=>act('hub-race',page.locator('.welcome'));
    const fit=async()=>{
      await act('rd-fit');
      const downloaded=page.waitForEvent('download');
      await act('race-fit');
      const file=await downloaded;
      const bytes=await readFile(await file.path());
      assert.equal(bytes.subarray(8,12).toString('ascii'),'.FIT');
      await act('rd-home');
      return { bytes,name:file.suggestedFilename() };
    };
    const close=async()=>{await act('close');await page.locator('.welcome').waitFor();};
    const noOverflow=async()=>assert.ok(await hub.evaluate(el=>el.scrollWidth<=el.clientWidth+1),'Ancho de carrera a '+width);
    const codes=async()=>[await hub.locator('#race-code-text').inputValue(),await hub.locator('#studio-code').inputValue()];
    const load=async(name,size)=>{
      const gpx=await readFile(resolve(root,'ejemplo.gpx'),'utf8');
      const sample=gpx.replace(/<name>.*?<\/name>/,'<name>'+name+'</name>')
        .replace(/<trkseg>[\s\S]*?<\/trkseg>/,'<trkseg>'+gpx.match(/<trkpt [^>]+>.*?<\/trkpt>/g).slice(0,size).join('')+'</trkseg>');
      await page.locator('#file').setInputFiles({name:name+'.gpx',mimeType:'application/gpx+xml',buffer:Buffer.from(sample)});
      await act('go',page);
      await confirmStrategy(page,{undo:true});
      await page.locator('#homebtn').click();
      await page.locator('.welcome').waitFor();
    };
    await load('Volta als Secans',1450);
    await open();
    await act('rd-pin');
    await hub.locator('.rd-main canvas').waitFor();
    assert.match(await hub.locator('.rd-head').innerText(),/Volta als Secans/);
    await noOverflow();
    assert.equal(await hub.locator('[data-rd-strategy-state]').getAttribute('data-rd-strategy-state'),'none');
    if(process.env.RD_IMAGES)await page.screenshot({path:process.env.RD_IMAGES+'/inicio-'+width+'.png'});
    await act('race-open');
    const [tv,td]=await codes();
    const plan=decodeRacePlan(tv);
    assert.ok(td.startsWith('TD2'+plan.id));
    const defaults=decodeDisplay(td,plan);
    assert.ok(defaults.profile.length);
    assert.equal(defaults.requiredVersion,63);
    assert.equal(defaults.view.autoClimb,true);
    await act('race-back');
    const original=await fit();
    assert.ok(original.name.includes('TV'+plan.id));
    await act('rd-check');
    const ticks=hub.locator('[data-rd-tick]');
    assert.equal(await ticks.count(),3);
    for(const input of await ticks.all())await input.check();
    await hub.locator("[data-rd-finish]").click();
    assert.match(await hub.locator('.rd-review').innerText(),/Revisado/);
    await act('rd-book');
    await hub.locator('.rd-row').last().click();
    await page.locator('#race-mobile[open] .rm-map').waitFor();
    await page.keyboard.press('Escape');
    await page.locator('#race-mobile').waitFor({state:'detached'});
    await act('rd-home');
    await close();
    if(width===390){
      // Cambiar el motor en el Planner tampoco puede aceptar una nueva salida implícitamente.
      await act('resume',page.locator('.welcome'));
      await page.locator('.pv-intro [data-pv="!start-calendar"]').click();
      const hour=page.locator('#race-mobile[data-salida]').locator('#start-hour');
      const originalHour=await hour.inputValue();
      const otherHour=String((Number(originalHour)+4)%24).padStart(2,'0');
      await hour.fill(otherHour);
      await page.locator('[data-sd-apply]').click();
      await chooseEngine(page,'slow');
      await page.locator('#homebtn').click();
      await open();
      assert.ok((await hub.locator('.rd-meta').innerText()).includes(originalHour+':'));
      await act('rd-compare');
      await page.locator('.rd-diff [data-keep]').click();
      await act('race-open');
      // Con otro motor, conservar los códigos guardados requiere una elección explícita.
      await page.locator('.rd-diff [data-keep]').click();
      assert.equal(await hub.locator('[data-race-mode]').count(),0);
      assert.deepEqual(await codes(),[tv,td]);
      await close();
    }
    await load('Segunda ruta',550);
    await open();
    await act('hub-routes');
    await hub.locator('.race-hub-plans li').filter({hasText:'Segunda ruta'}).locator('[data-act=hub-open]').click();
    assert.notEqual((await codes())[0],tv);
    await close();
    assert.match(await page.locator('.welcome-route-name').innerText(),/Segunda ruta/i);
    await page.reload();
    await open();
    assert.match(await hub.locator('.rd-head').innerText(),/Volta als Secans/);
    assert.equal(await hub.locator('[data-rd-strategy-state]').getAttribute('data-rd-strategy-state'),'none');
    assert.match(await hub.locator('.rd-review').innerText(),/Revisado/);
    assert.deepEqual(await fit(),original);
    await act('race-open');
    if(width===390)await page.locator('.rd-diff [data-keep]').click(); // el Planner sigue con otro motor
    assert.deepEqual(await codes(),[tv,td]);
    await hub.locator('.rd-step[data-step="2"]').click();
    await hub.locator('[data-act="studio-view"][data-studio-view="climb"]').click();
    await hub.locator('#studio-autoclimb').uncheck();
    const [unchanged,manual]=await codes();
    assert.equal(unchanged,tv);
    assert.ok(manual.startsWith('TD2'+plan.id));
    assert.notEqual(manual,td);
    assert.equal(!!decodeDisplay(manual,plan).view?.autoClimb,false);
    await hub.locator('.rd-step[data-step="3"]').click();
    await act('rd-check');
    assert.deepEqual(await ticks.evaluateAll(xs=>xs.map(x=>x.checked)),[true,false,true]);
    await close();
    await page.reload();
    await open();
    await act('race-sim');
    const simulator=page.locator('#race-simulator[open]');
    await simulator.locator('.sim-profile').waitFor();
    if(width<761)await simulator.locator('[data-sim-pane=map]').click();
    await simulator.locator('.sim-map .leaflet-overlay-pane canvas').first().waitFor();
    await simulator.locator('[data-sim-back]').click();
    await act('race-open');
    assert.deepEqual(await codes(),[tv,manual]);
    if(width===390){
      // La comparación se abre sola porque el motor ha cambiado.
      await page.locator('.rd-diff [data-accept]').click();
      await act('race-back');
      assert.match(await hub.locator('.rd-review').innerText(),/Pendiente/);
      assert.equal(await hub.locator('.race-update').isVisible(),false);
      await close();
      await page.addInitScript(()=>{Object.defineProperty(window,'indexedDB',{value:{open(){throw Error('Bloqueado');}}});});
      await page.reload();
      await open();
      await hub.locator('[data-rd-storage]').waitFor();
      await act('race-open');
      await page.locator('.rd-diff [data-keep]').click();
      assert.ok((await codes())[0].startsWith('TV1'));
      await close();
      await act('resume',page.locator('.welcome'));
      await page.locator('#change').click();
      await act('fit-menu');
      await hub.locator('[data-act=race-fit]').waitFor();
    }
    assert.deepEqual(errors,[]);
    await page.close();
    console.log('Estrategias independientes, revisión, perfil, mapa y mismo FIT tras reiniciar a '+width+' px');
  }
} finally { await browser.close(); }
