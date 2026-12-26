import assert from 'node:assert/strict';
import {resolve,sep} from 'node:path';
import {chromium} from 'playwright';
import {confirmStrategy,openWindow} from './strategy-flow.mjs';

const root=resolve(import.meta.dirname,'..');
const base='http://localhost/TactikVelo/';
const geometry=Array.from({length:201},(_,i)=>({lat:41+i*.00045,lon:1}));
const track=geometry.map(({lat,lon},i)=>
  '<trkpt lat="'+lat+'" lon="'+lon+'"><ele>'+(100+Math.min(i,200-i))+'</ele></trkpt>').join('');
const gpx='<gpx version="1.1"><trk><name>Coll de prova</name><trkseg>'+track+'</trkseg></trk></gpx>';
const way={type:'way',id:55,tags:{highway:'path',surface:'ground'},geometry};
const browser=await chromium.launch(process.env.CHROMIUM_PATH
  ? {executablePath:process.env.CHROMIUM_PATH} : {channel:'chrome'});

try{
  for(const width of [320,390,1280]){
    const page=await browser.newPage({viewport:{width,height:width===320?568:844},serviceWorkers:'block'});
    page.setDefaultTimeout(15000);
    const errors=[];
    page.on('pageerror',err=>errors.push(err.message));
    const unavailable=width===390;
    const surface=Promise.withResolvers();
    // En móvil falla OSM. En las otras dos pruebas se retiene el resultado
    // de firme hasta tener la estrategia guardada. Ninguna consulta sale a la red.
    await page.route('**/*',async route=>{
      const req=route.request(), url=req.url();
      if(url.startsWith(base)){
        const path=resolve(root,new URL(url).pathname.slice(new URL(base).pathname.length)||'index.html');
        return path.startsWith(root+sep)?route.fulfill({path}):route.abort();
      }
      if(!url.includes('interpreter')||req.method()!=='POST'||unavailable)return route.abort();
      const query=new URLSearchParams(req.postData()).get('data')||'';
      const firm=query.includes('way["highway"]');
      if(firm)await surface.promise;
      return route.fulfill({json:{elements:firm?[way]:[]},headers:{'access-control-allow-origin':'*'}});
    });
    await page.route('**/config.js',route=>route.fulfill({
      contentType:'text/javascript',body:'export const PACING_URL=null, GARMIN_STORE_ID=null;'
    }));
    const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('tv-ultima')));
    const act=name=>page.locator('[data-act="'+name+'"]:visible');
    const step=page.locator('.strategy-step');
    const dialog=page.locator('#dialog[open]');
    const board=page.locator('#top .pv-board');
    const submit=async()=>{
      await dialog.locator('[type="submit"]').click();
      await dialog.waitFor({state:'hidden'});
    };
    const close=async()=>{
      await page.keyboard.press('Escape');
      await dialog.waitFor({state:'hidden'});
    };
    await page.goto(base);
    await page.locator('#file').setInputFiles({name:'Coll de prova.gpx',mimeType:'application/gpx+xml',buffer:Buffer.from(gpx)});
    assert.match(await act('go').textContent(),/Continuar a estrategia/);
    await act('go').click();
    await step.waitFor();
    assert.equal(await board.isVisible(),false);
    assert.equal(await step.locator('h2').textContent(),'Vamos a crear tu TactikVelo');
    assert.match(await step.locator('.ss-route').textContent(),/Coll de prova/);
    assert.equal(await step.locator('.ss-metrics dd').count(),3);
    assert.ok(await step.locator('.ss-profile svg').isVisible());
    const modes=step.getByRole('group',{name:'¿Qué quieres planificar?'});
    assert.ok(await modes.isVisible());
    assert.deepEqual(await modes.locator('button small').allTextContents(),
      ['Tiempo, ritmo y potencia','Añade nutrición y bidones','Añade recargas y paradas']);
    assert.equal(await act('step-sencilla').getAttribute('aria-pressed'),'true');
    assert.equal(await act('step-auto').getAttribute('aria-pressed'),'true');
    assert.match(await act('step-data').textContent(),/\b\d\/\d\b/);
    assert.equal(await act('step-data').locator('.ss-ok').count(),0,'Las consultas pendientes no están confirmadas');
    assert.equal(await act('step-nutrition').count(),0);
    assert.equal(await act('step-logistics').count(),0);
    assert.equal((await saved())?.strategyRevision??null,null);
    await page.evaluate(()=>document.fonts.ready);
    assert.ok(await step.evaluate(el=>el.scrollWidth<=el.clientWidth+1&&el.getBoundingClientRect().right<=innerWidth+1),'Ancho de configuración a '+width);
    const dock=(await step.locator('.ss-dock').boundingBox()).y;
    const choices=await modes.boundingBox();
    assert.ok(choices.y+choices.height<=dock,'Las modalidades se leen sin desplazarse a '+width);
    assert.ok(await act('step-create').evaluate(el=>{
      const box=el.getBoundingClientRect();
      return scrollY===0&&box.top>=0&&box.bottom<=innerHeight+1&&box.height>=44&&el.contains(document.elementFromPoint(box.x+box.width/2,box.y+box.height/2));
    }),'Crear estrategia accesible sin desplazarse a '+width);
    await act('step-rapida').focus();
    await page.keyboard.press('Space');
    assert.equal(await modes.locator('[aria-pressed=true]').getAttribute('data-act'),'step-rapida');
    assert.ok(await act('step-rapida').evaluate(el=>document.activeElement===el),'La modalidad conserva el foco');
    assert.ok(await act('step-nutrition').isVisible());
    assert.equal(await act('step-logistics').count(),0);
    if(width===390){
      // En móvil manda la configuración: motor y ritmo se ven enteros sin desplazarse.
      await page.evaluate(()=>scrollTo(0,0));
      const dock=(await step.locator('.ss-dock').boundingBox()).y;
      for(const row of [step.locator('[data-sec="step-scenarios"] > summary'),act('step-pace')]){
        const box=await row.boundingBox();
        assert.ok(box.y+box.height<=dock,'Fila tapada por la barra: '+JSON.stringify({box,dock}));
      }
      assert.ok((await step.locator('.ss-config').boundingBox()).y<300,'El resumen de la ruta deja sitio a la configuración');
    }
    await act('step-completa').click();
    assert.ok(await act('step-nutrition').isVisible());
    assert.ok(await act('step-logistics').isVisible());

    if(unavailable){
      await act('step-back').click();
      await page.locator('.setup-page').waitFor();
      assert.equal((await saved())?.strategyRevision??null,null);
      await act('go').click();
      assert.match(await step.locator('.ss-route').textContent(),/Coll de prova/);
      await act('step-completa').click();
    }
    await step.locator('[data-act="step-notice"]').filter({hasText:unavailable?/Sin firme/i:/Buscando el firme/i}).waitFor();
    await act(unavailable?'step-notice':'step-data').click();
    assert.deepEqual(await dialog.locator('.step-search input:checked').evaluateAll(nodes=>nodes.map(el=>el.name)),
      ['surface','weather','water','services']);
    const checkRows=async(count)=>{
      const group=dialog.locator('.step-search');
      const rows=group.locator('label');
      assert.equal(await rows.count(),count);
      for(const row of await rows.all()){
        const geometry=await row.evaluate(el=>{
          const input=el.querySelector('input'), a=el.getBoundingClientRect(), b=input.getBoundingClientRect();
          const text=Array.from(el.childNodes).find(n=>n.nodeType===Node.TEXT_NODE&&n.textContent.trim());
          const range=document.createRange();range.selectNodeContents(text);
          const t=range.getBoundingClientRect();
          return {height:a.height, width:b.width, checkboxHeight:b.height, direction:getComputedStyle(el).flexDirection,
            inline:t.left>=b.right, contained:t.right<=a.right+1};
        });
        assert.equal(geometry.direction,'row');
        assert.equal(geometry.width,18);
        assert.equal(geometry.checkboxHeight,18);
        assert.ok(geometry.height>=44&&geometry.height<=66,JSON.stringify(geometry));
        assert.ok(geometry.inline&&geometry.contained,JSON.stringify(geometry));
      }
      const first=rows.first(), box=first.locator('input');
      await first.click({position:{x:40,y:20}});
      assert.equal(await box.isChecked(),false);
      await box.focus();
      await page.keyboard.press('Space');
      assert.equal(await box.isChecked(),true);
    };
    await checkRows(4);
    const firm=dialog.locator('.step-stat').filter({has:page.getByText('Firme · OpenStreetMap',{exact:true})});
    assert.match(await firm.textContent(),unavailable?/Sin datos/:/Buscando/);
    assert.match(await firm.textContent(),/0 % identificado/);
    assert.ok(await dialog.locator('select[name="ground"]').isVisible());
    await close();
    await act('step-weather').click();
    await checkRows(1);
    await close();
    const engines=await openWindow(page,'scenarios');
    assert.deepEqual(await engines.locator('[name="engine"]').evaluateAll(nodes=>nodes.map(el=>el.value)),
      ['','precision','road','motion']);
    assert.ok(await engines.getByRole('checkbox',{name:/Margen conservador/}).isVisible());
    const trust=await openWindow(page,'confidence');
    assert.equal(await trust.locator('.confidence-list > li').count(),5);
    assert.match(await trust.locator('[data-confidence=surface]').innerText(),unavailable?/Sin datos/:/Buscando/);
    assert.ok(await step.evaluate(el=>el.scrollWidth<=el.clientWidth+1),'Ventanas abiertas a '+width);
    for(const box of [engines,trust])await box.locator(':scope > summary').click();

    if(unavailable){
      // La creación manual respeta las potencias y la planificación por kJ
      // aunque todos los proveedores estén caídos.
      await act('step-manual').click();
      await page.locator('[data-step-preference=pace]').click();
      for(const [name,value] of Object.entries({pFlat:179,pClimb:226,pDown:78}))
        await dialog.locator('[name="'+name+'"]').fill(String(value));
      await submit();
      assert.equal(await act('step-manual').getAttribute('aria-pressed'),'true');
      await act('step-nutrition').click();
      assert.equal(await dialog.locator('input:not([type=radio]),select').count(),0);
      await dialog.locator('[name="mode"][value="kj"]').check();
      await submit();
      const plan=await confirmStrategy(page,{mode:'completa'});
      assert.deepEqual([plan.pace.intent,plan.pace.pFlat,plan.pace.pClimb,plan.pace.pDown],['custom',179,226,78]);
      const cfg=plan.fuel.strategy;
      assert.deepEqual([cfg.enabled,cfg.mode,cfg.auto],[true,'kj',true]);
      // Son 20 min de ruta: sin tomas no hay intervalo que calcular (se prueba en work-fuel.test.mjs).
      assert.ok(cfg.everyKj>0);
      const power=await board.locator('.pv-power').textContent();
      assert.match(power,/179\s*W.*226\s*W.*78\s*W/s);
      await act('step-configure').click();
      await act('step-pace').click();
      await dialog.locator('[name="pFlat"]').fill('201');
      await submit();
      await act('step-back').click();
      await board.waitFor();
      const cancelled=await saved();
      assert.deepEqual(cancelled.pace,plan.pace);
      assert.deepEqual(cancelled.strategyRevision,plan.strategyRevision);
      assert.equal(await board.locator('.pv-power').textContent(),power);
    }else{
      const plan=await confirmStrategy(page);
      assert.equal(plan.exp.tomas,false);
      for(const selector of ['.pv-route','.pv-pace','.pv-power','.pv-sky'])assert.ok(await board.locator(selector).isVisible());
      assert.equal(await board.locator('.pv-head[data-pv="f-paradas"],.pv-head[data-pv="sec-avit"]').count(),0);
      assert.ok(await page.locator('#top .dash-tactic.is-ready').isVisible());
      const duration=board.locator('.pv-stat').filter({hasText:'Duración'});
      const initial=await duration.textContent();
      surface.resolve();
      await act('step-review-data').waitFor();
      const pending=await saved();
      assert.deepEqual(pending.strategyRevision,plan.strategyRevision);
      assert.equal(pending.summary.total,plan.summary.total);
      assert.equal(await duration.textContent(),initial);
      await act('step-review-data').click();
      await dialog.waitFor();
      assert.ok(await act('step-keep-data').isVisible());
      assert.ok(await act('step-apply-data').isVisible());
      if(width===320){
        await act('step-keep-data').click();
        await dialog.waitFor({state:'hidden'});
        const kept=await saved();
        assert.deepEqual(kept.strategyRevision,plan.strategyRevision);
        assert.equal(kept.summary.total,plan.summary.total);
        assert.equal(await duration.textContent(),initial);
      }else{
        await act('step-apply-data').click();
        await page.waitForFunction(total=>JSON.parse(localStorage.getItem('tv-ultima')).summary.total>total,plan.summary.total);
        const applied=await saved();
        assert.deepEqual(applied.pace,plan.pace);
        assert.equal(applied.start,plan.start);
        assert.notEqual(await duration.textContent(),initial);
      }
    }
    assert.deepEqual(errors,[]);
    console.log('Configuración y guardado a '+width+' px, '+(unavailable?'sin red':width===320?'mantener firme estimado':'aplicar firme de OSM'));
    await page.close();
  }
}finally{await browser.close()}
