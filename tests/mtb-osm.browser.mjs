// Dificultad de OpenStreetMap en el panel MTB, con Overpass simulado.
import assert from 'node:assert/strict';
import {resolve,sep} from 'node:path';
import {chromium} from 'playwright';
import {oldRoute} from './nutri-anterior.mjs';
import {confirmStrategy,openWindow} from './strategy-flow.mjs';

const root=resolve(import.meta.dirname,'..'),origin='http://localhost/TactikVelo/';
const unit=180/Math.PI/6371008.8;
const gpx=`<?xml version="1.0"?><gpx version="1.1"><trk><name>Baixada</name><trkseg>${Array.from({length:1201},(_,i)=>
  `<trkpt lat="${41+i*5*unit}" lon="1"><ele>${1200-i*.5}</ele></trkpt>`).join('')}</trkseg></trk></gpx>`;
const way=(id,a,b,tags)=>({type:'way',id,tags,nodes:[id*10,id*10+1],geometry:[a,b].map(d=>({lat:41+d*unit,lon:1}))});
const elements=[way(1,0,2000,{highway:'path','mtb:scale':'3'}),way(2,2000,4000,{highway:'path'}),way(3,4000,5000,{highway:'track',tracktype:'grade5'})];
const browser=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{channel:'chrome'});
try{
  for(const width of [320,1280]){
    const page=await browser.newPage({viewport:{width,height:844},serviceWorkers:'block'}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.setDefaultTimeout(15000);
    await page.route('**/*',r=>{
      const u=r.request().url();
      if(/overpass|interpreter/.test(u)){
        const surface=decodeURIComponent(r.request().postData()||u).includes('way["highway"]');
        return r.fulfill({json:{elements:surface?elements:[]}});
      }
      if(!u.startsWith(origin))return r.abort();
      const p=resolve(root,new URL(u).pathname.slice(new URL(origin).pathname.length)||'index.html');
      return p.startsWith(root+sep)?r.fulfill({path:p}):r.abort();
    });
    const action=name=>page.locator('[data-act="'+name+'"]:visible').first();
    const dialog=page.locator('#dialog[open]');
    const osm=page.locator('[data-mtb-osm]');
    const openPanel=async()=>{
      await oldRoute(page);
      const study=page.locator('[data-sec=mtb-study]'),all=page.locator('.precision-panel');
      if(!await all.evaluate(e=>e.open))await all.locator(':scope > summary').click();
      if(!await study.evaluate(e=>e.open))await study.locator(':scope > summary').click();
    };
    await page.goto(origin);
    await page.locator('#file').setInputFiles({name:'Baixada.gpx',mimeType:'application/gpx+xml',buffer:Buffer.from(gpx)});
    const advanced=page.locator('[data-sec="setup-advanced"]');
    await advanced.locator('summary').first().click();
    await advanced.locator('[data-profile=mtb]').click();
    await action('go').click();
    await page.waitForFunction(()=>Object.values(JSON.parse(localStorage['tv-superficie']||'{}'))[0]?.quality?.length===2);
    await (await openWindow(page,'scenarios')).locator('[name=engine][value=mtb]').check();
    await confirmStrategy(page,{mode:'completa'});
    await openPanel();
    const text=await osm.innerText();
    assert.match(text,/en 2 de 4 km de sendero: muy técnico 2 km/);
    assert.match(text,/Sin camino en el mapa: 0,9\d km.*Pista blanda o rota: 1,0\d km/);
    assert.ok(await osm.evaluate(e=>e.scrollWidth<=e.clientWidth+1));
    if(process.env.SHOT)await page.locator('[data-mtb-terrain]').screenshot({path:`${process.env.SHOT}-${width}.png`});
    const total=()=>page.evaluate(()=>JSON.parse(localStorage['tv-ultima']).summary.total);
    const before=await total();
    // Un firme guardado por una versión anterior no tiene dificultad. El dato
    // nuevo se propone, sin mover por su cuenta el horario guardado.
    const reopenOld=async()=>{
      await page.evaluate(()=>{
        const all=JSON.parse(localStorage['tv-superficie']);
        for(const s of Object.values(all))delete s.quality;
        localStorage['tv-superficie']=JSON.stringify(all);
      });
      await page.reload();
      await action('resume').click();
    };
    await reopenOld();
    await openPanel();
    assert.match(await osm.innerText(),/sin consultar/);
    await osm.locator('[data-act=surf-reload]').click();
    await osm.locator('[data-act=step-review-data]').click();
    assert.match(await dialog.innerText(),/Con el nuevo firme/);
    await dialog.locator('[data-act=step-apply-data]').click();
    await osm.filter({hasText:'muy técnico 2 km'}).waitFor();
    assert.ok(Math.abs(await total()-before)<1000);
    // En la configuración, el firme nuevo es un borrador: cancelar lo descarta y guardar lo conserva.
    await reopenOld();
    const saved=()=>page.evaluate(()=>[Object.values(JSON.parse(localStorage['tv-superficie']))[0].quality?.length||0,JSON.parse(localStorage['tv-ultima']).summary.total]);
    const old=await saved();
    assert.equal(old[0],0);
    const box=page.locator('[data-sec="step-scenarios"]');
    const applyInStep=async from=>{
      await action(from).click();
      await openWindow(page,'scenarios');
      const row=box.locator('[data-sec=mtb-study]');
      if(!await row.evaluate(e=>e.open))await row.locator(':scope > summary').click();
      if(await osm.locator('[data-act=surf-reload]').count())await osm.locator('[data-act=surf-reload]').click();
      await osm.locator('[data-act=step-review-data]').click();
      assert.match(await dialog.innerText(),/Con el nuevo firme[^]*se guarda al actualizar la estrategia/);
      await dialog.locator('[data-act=step-apply-data]').click();
      await osm.filter({hasText:'muy técnico 2 km'}).waitFor();
      assert.equal(await dialog.count(),0);
      assert.ok(await box.evaluate(e=>e.open&&e.contains(document.activeElement)));
      assert.deepEqual(await saved(),old);
    };
    await applyInStep('step-configure');
    await action('step-back').click();
    await openPanel();
    assert.match(await osm.innerText(),/sin aplicar/);
    assert.deepEqual(await saved(),old);
    await applyInStep('step-compare'); // el enlace de Ruta
    await action('step-create').click();
    await openPanel();
    assert.match(await osm.innerText(),/muy técnico 2 km/);
    const kept=await saved();
    assert.equal(kept[0],2);
    assert.ok(Math.abs(kept[1]-before)<1000);
    assert.deepEqual(errors,[]);
    await page.close();
    console.log('Dificultad OSM · '+width+' px · lectura, firme antiguo, propuesta y borrador');
  }
}finally{await browser.close();}
