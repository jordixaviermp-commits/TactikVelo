// «Elegir motor» y «Confianza» en «Actualiza tu estrategia», con OpenStreetMap y Open-Meteo simulados.
import assert from 'node:assert/strict';
import {resolve,sep} from 'node:path';
import {chromium} from 'playwright';
import {openAnalysis,closeSheet} from './ventanas.mjs';
import {confirmStrategy,openWindow} from './strategy-flow.mjs';

const root=resolve(import.meta.dirname,'..'),origin='http://localhost/TactikVelo/';
const unit=180/Math.PI/6371008.8,end=20000;
const height=d=>300+Math.max(0,Math.min(d-6000,4000))*.07-Math.max(0,Math.min(d-10000,4000))*.07;
const point=d=>({lat:41+d*unit,lon:1});
const gpx=`<?xml version="1.0"?><gpx version="1.1"><trk><name>Serra llarga</name><trkseg>${Array.from({length:2001},(_,i)=>
  `<trkpt lat="${41+i*10*unit}" lon="1"><ele>${height(i*10)}</ele></trkpt>`).join('')}</trkseg></trk></gpx>`;
const way=(id,a,b,tags)=>({type:'way',id,tags,nodes:[id*10,id*10+1],geometry:Array.from({length:(b-a)/50+1},(_,i)=>point(a+i*50))});
const grounds={
  mtb:[way(1,0,6000,{highway:'tertiary',surface:'asphalt'}),way(2,6000,12000,{highway:'path'}),way(3,12000,end,{highway:'track',tracktype:'grade2'})],
  road_endurance:[way(1,0,end,{highway:'secondary',surface:'asphalt'})],
  gravel:[way(1,0,8000,{highway:'tertiary',surface:'asphalt'}),way(2,8000,end,{highway:'track',tracktype:'grade3'})]
};
function forecast(params){
  const from=Date.parse(params.get('start_date'))/1000,to=Date.parse(params.get('end_date'))/1000;
  const days=Array.from({length:1+(to-from)/86400},(_,i)=>from+86400*i),time=days.flatMap(d=>Array.from({length:24},(_,i)=>d+3600*i)),all=v=>time.map(()=>v);
  return params.get('latitude').split(',').map(()=>({hourly:{time,temperature_2m:all(14),apparent_temperature:all(12),wind_speed_10m:all(24),wind_direction_10m:all(0),
    wind_gusts_10m:all(38),precipitation_probability:all(0),precipitation:all(0),weather_code:all(0),cloud_cover:all(0),relative_humidity_2m:all(60),dew_point_2m:all(4),uv_index:all(2),is_day:all(1)},
    daily:{time:days,sunrise:days.map(d=>d+21600),sunset:days.map(d=>d+72000)}}));
}
const choices={
  mtb:['astra','mtb','mtb2','motion'],
  road_endurance:['precision','road','motion'],
  gravel:['precision','motion']
};
const browser=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{channel:'chrome'});
try{
  for(const [width,profile,best,other] of [[320,'mtb','motion','astra'],[390,'mtb','motion','mtb2'],[390,'road_endurance','road','motion'],[768,'gravel','motion','precision'],[1280,'mtb','motion','astra']]){
    const page=await browser.newPage({viewport:{width,height:844},serviceWorkers:'block'}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.setDefaultTimeout(10000);
    await page.route('**/*',r=>{
      const u=r.request().url(),url=new URL(u),headers={'access-control-allow-origin':'*'};
      if(/overpass|interpreter/.test(u)){
        const surface=decodeURIComponent(r.request().postData()||u).includes('way["highway"]');
        return r.fulfill({headers,json:{elements:surface?grounds[profile]:[]}});
      }
      if(url.hostname==='api.open-meteo.com'&&url.pathname==='/v1/forecast'&&!url.searchParams.has('past_days'))return r.fulfill({headers,json:forecast(url.searchParams)});
      if(!u.startsWith(origin))return r.abort();
      const p=resolve(root,url.pathname.slice(new URL(origin).pathname.length)||'index.html');
      return p.startsWith(root+sep)?r.fulfill({path:p}):r.abort();
    });
    const act=name=>page.locator('[data-act="'+name+'"]:visible').first(),dialog=page.locator('#dialog[open]');
    const step=page.locator('.strategy-step'),engines=step.locator('[data-sec="step-scenarios"]'),trust=step.locator('[data-sec="step-confidence"]');
    const radio=key=>engines.locator('[name=engine][value="'+key+'"]'),fold=key=>engines.locator('[data-sec="'+key+'-study"]');
    const saved=()=>page.evaluate(()=>JSON.parse(localStorage['tv-ultima']));
    const minutes=text=>{const [,h,m,s=0]=text.match(/(\d+):(\d\d)(?::(\d\d))?/);return Math.round(60*h+Number(m)+s/60);};
    const planTime=async()=>minutes(await step.locator('.ss-footer dd').first().innerText());
    const fits=async(box,label)=>assert.ok(await box.evaluate(el=>el.scrollWidth<=el.clientWidth+1&&document.documentElement.scrollWidth<=innerWidth+1),label+' a '+width);
    const focused=()=>page.evaluate(()=>{const e=document.activeElement;return e.name==='engine'?'radio '+e.value:e.dataset.act||e.closest('[data-sec]')?.dataset.sec||e.localName;});

    await page.goto(origin);
    await page.locator('#file').setInputFiles({name:'Serra llarga.gpx',mimeType:'application/gpx+xml',buffer:Buffer.from(gpx)});
    const advanced=page.locator('[data-sec="setup-advanced"]');
    await advanced.locator('summary').first().click();
    await page.locator('.setup-page [data-profile='+profile+']').click();
    await act('go').click();
    await engines.locator(':scope > summary').filter({hasText:'Recomendado: Motor'}).waitFor();
    await page.waitForFunction(()=>Object.keys(JSON.parse(localStorage['tv-superficie']||'{}')).length>0);

    // Se recomienda un motor y se dice por qué. Nada cambia hasta elegirlo.
    await engines.locator(':scope > summary').click();
    const compare=engines.locator('[data-act=step-list]');
    await compare.waitFor();
    assert.equal(await compare.getAttribute('aria-expanded'),'false');
    assert.equal(await engines.locator('[name=engine]').count(),0);
    assert.match(await engines.locator('.engine-advice').innerText(),/Llegada[^]*kJ/);
    await fits(engines,'Recomendación');
    await openWindow(page,'scenarios');
    const auto=await planTime();
    assert.ok(await radio('').isChecked());
    // Un único Astra según la bici. El Central es interno y Automático va aparte.
    assert.deepEqual(await engines.locator('[name=engine]').evaluateAll(nodes=>nodes.map(el=>el.value)),['',...choices[profile]]);
    assert.equal(await engines.locator('.engine-fold:has(em:text-is("Recomendado"))').getAttribute('data-sec'),best+'-study');
    const advice=await engines.locator('.engine-advice').innerText();
    assert.match(advice,profile==='gravel'?/Sin medir/:/Medido/);
    if(profile==='mtb')assert.match(advice,/del tiempo en marcha va por sendero/);
    await fits(engines,'Elegir motor');
    for(const el of await engines.locator('.engine-choice > label, .engine-fold > summary, .tv-action, .planner-detail > summary').all())
      if(await el.isVisible())assert.ok((await el.boundingBox()).height>=44,'Zona táctil a '+width+' · '+await el.innerText());

    // La fila abierta compara con el plan y explica la diferencia, sin elegir ese motor.
    await fold(other).locator(':scope > summary').click();
    assert.ok(await radio('').isChecked());
    const body=await fold(other).innerText();
    for(const text of [/A favor/,/En contra/,/En esta ruta/i,/Llegada/i])assert.match(body,text);
    assert.doesNotMatch(body,/NaN|undefined/);
    if(other==='astra'){
      assert.match(body,/GPT 6\.3 Astra Mountain Bike/);
      assert.match(body,/En prueba/);
    }
    assert.ok(await fold(other).locator('.engine-verdict').isVisible());
    await fits(fold(other),'Comparación');

    // Con el teclado: elegir, conservar el foco y ver el horario nuevo.
    await radio('').focus();
    await page.keyboard.press('ArrowDown');
    assert.equal(await focused(),'radio '+choices[profile][0]);
    assert.ok(await radio(choices[profile][0]).isChecked());
    await radio(other).check();
    assert.equal(await focused(),'radio '+other);
    if(other==='astra')assert.ok(await engines.locator('[name=mtbTrail]').isVisible());
    assert.match(await fold(other).locator(':scope > summary').innerText(),/tu plan/);
    assert.equal(minutes(await fold(other).locator('.planner-note').first().innerText()),await planTime());
    assert.equal(await engines.locator(':scope > summary .ss-side').innerText(),await fold(other).locator('summary b').first().evaluate(b=>b.firstChild.textContent.trim()));
    // El consejo se aplica con su botón, que después sobra.
    await engines.locator('.engine-advice [data-act=step-pick]').click();
    assert.equal(await focused(),'radio '+best);
    assert.ok(await radio(best).isChecked());
    assert.equal(await engines.locator('.engine-advice [data-act=step-pick]').count(),0);
    assert.match(await engines.locator(':scope > summary').innerText(),/Es el recomendado para esta ruta/);
    const chosen=await planTime();
    if(profile==='road_endurance'){
      const company=engines.getByRole('combobox',{name:'Vas a rodar'});
      await company.selectOption('pack');
      assert.ok(await planTime()<chosen);
      await company.selectOption('solo');
      assert.equal(await planTime(),chosen);
    }
    const selected=other==='astra'?other:best;
    if(selected!==best)await radio(selected).check();
    const plan=await confirmStrategy(page);
    assert.equal(plan.exp.engine,selected);

    // Ruta enseña solo el motor del plan y lleva al comparador. Volver descarta lo que se haya tocado.
    const panel=await openAnalysis(page);
    assert.equal(await panel.locator('.engine-fold').count(),1);
    await panel.locator('[data-act=step-compare]').click();await engines.waitFor();
    assert.equal(await focused(),'step-scenarios');
    assert.ok(await engines.locator(':scope > summary').evaluate(el=>{const y=el.getBoundingClientRect();return y.top>=0&&y.bottom<=innerHeight;}));
    await radio('').check();
    assert.equal(await planTime(),auto);
    await act('step-back').click();
    await panel.locator('.engine-fold').waitFor(); // Volver enseña otra vez Análisis
    await closeSheet(page);
    assert.equal((await saved()).exp.engine,selected);
    assert.deepEqual((await saved()).strategyRevision,plan.strategyRevision);

    // La elección rápida marca el recomendado y enlaza con la comparación.
    await page.locator('#top .pv-engine').click();
    assert.equal(await dialog.locator('.step-scenario:has(em)').locator('input').getAttribute('value'),best);
    assert.deepEqual(await dialog.locator('[name=scenario]').evaluateAll(nodes=>nodes.map(el=>el.value)),choices[profile]);
    if(selected==='astra'){
      assert.ok(await dialog.locator('[name=scenario][value=astra]').isChecked());
      assert.match(await dialog.innerText(),/GPT 6\.3 Astra Mountain Bike/);
      assert.match(await dialog.innerText(),/En prueba/);
      await fits(dialog,'Elección rápida');
    }
    await dialog.locator('[data-act=step-compare]').click();
    assert.equal(await page.locator('dialog[open]').count(),0);
    assert.equal(await focused(),'step-scenarios');
    await act('step-back').click();

    // La confianza dice qué hay, qué aporta cada dato y qué falta. Cambia al confirmarlo y al incluir salidas.
    const card=await openAnalysis(page,'confianza');
    assert.match(await card.innerText(),/Confianza media/i);
    await fits(card,'Confianza en Ruta');
    await card.locator('[data-act=step-trust]').first().click();await trust.waitFor();
    assert.equal(await focused(),'step-confidence');
    const state=key=>trust.locator('[data-confidence='+key+'] > strong').innerText();
    assert.equal(await trust.locator('.confidence-list > li').count(),5);
    for(const key of ['surface','elevation','weather'])assert.match(await state(key),/Listo/);
    assert.equal(await state('rides'),'0 de 3');
    assert.match(await trust.locator(':scope > summary').innerText(),/Media[\s\S]*Para subir a alta: confirma .+; incluye 3 actividades comparables\./);
    await fits(trust,'Confianza');
    await trust.locator('[data-act=pace-ok]').click();
    assert.match(await state('pace'),/Listo/);
    assert.equal(await focused(),'step-confidence');
    assert.match(await trust.locator(':scope > summary').innerText(),/Para subir a alta: incluye 3 actividades comparables\./);
    await trust.locator('[data-act=analytics-open]').click();
    await dialog.waitFor();
    await dialog.locator('[data-act=close]').first().click();
    await dialog.waitFor({state:'hidden'});
    assert.ok(await step.isVisible());
    await act('step-create').click();
    await page.locator('#top .pv-board').waitFor();
    // Tres salidas incluidas en Analytics, un 4 % más lentas que su plan.
    await page.evaluate(async()=>{
      const R=await import('./logic.js'),key=R.timeCalibrationKey(JSON.parse(localStorage['tv-ultima']).pace);
      localStorage['tv-tiempo-cal-v1']=JSON.stringify([1,2,3].map(i=>({id:'salida-'+i,at:Date.now()-i*864e5,key,ratio:1.04,modelVersion:4})));
    });
    await page.reload();
    await act('resume').click();
    await act('step-configure').click();
    // Al volver a entrar, las ventanas empiezan cerradas.
    for(const box of [engines,trust])assert.equal(await box.evaluate(el=>el.open),false);
    await openWindow(page,'confidence');
    assert.match(await trust.locator(':scope > summary').innerText(),/Alta[\s\S]*Están todos los datos que mejoran el cálculo\./);
    assert.match(await state('rides'),/Listo/);
    assert.equal(await trust.locator('.confidence-actions button').count(),0);
    assert.deepEqual(errors,[]);
    await page.close();
    console.log('Motores y confianza · '+profile+' · '+width+' px · recomendación, comparación, elección y nivel');
  }
}finally{await browser.close();}
