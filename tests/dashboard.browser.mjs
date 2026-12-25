import {chooseEngine,confirmStrategy} from './strategy-flow.mjs';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { chromium } from 'playwright';
import {openOldNutrition,openOldWater,openOldRoute,openOldWeather,leaveOld,closeSheet} from './nutri-anterior.mjs';
import * as R from '../logic.js';
import { freezePlan, analyzeRide } from '../analytics.js';


const root = resolve(import.meta.dirname,'..');
const MIME = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.gpx':'application/xml','.woff2':'font/woff2','.png':'image/png','.webp':'image/webp'};
const server = createServer(async (req,res)=>{
  try {
    const path = resolve(root,'.'+new URL(req.url,'http://localhost').pathname.replace(/\/$/,'/index.html'));
    if (!path.startsWith(root+sep)) {res.writeHead(403).end();return;}
    const body=await readFile(path);
    res.writeHead(200,{'Content-Type':MIME[extname(path)]||'application/octet-stream'}).end(body);
  } catch {res.writeHead(404).end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin = 'http://127.0.0.1:'+server.address().port;
const appVersion=(await readFile(resolve(root,'app.js'),'utf8')).match(/const APP_VERSION = '(v[0-9]+)'/)[1];
let browser;
try {
  browser = await chromium.launch({...(process.env.CHROMIUM_PATH ? {executablePath:process.env.CHROMIUM_PATH} : {channel:'chrome'}),headless:true});
  // v82: profile + garage persist in a separate context, independent of old route snapshots.
  {
    const context=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
    const page=await context.newPage();
    await page.route('**/*',r=>r.request().url().startsWith(origin)?r.continue():r.abort());
    await page.route('**/config.js',r=>r.fulfill({contentType:'text/javascript',body:'export const PACING_URL=null, GARMIN_STORE_ID=null;'}));
    await page.goto(origin);
    await page.locator('#accountbtn').click();
    await page.locator('#dialog [data-act="rider-edit"]').click();
    await page.locator('#rider-profile-form [name="ftp"]').fill('245');
    await page.locator('#rider-profile-form [name="mass"]').fill('68.5');
    await page.locator('#rider-profile-form [name="descentDirt"]').selectOption('careful');
    await page.locator('#rider-profile-form button[type="submit"]').click();
    await page.locator('#accountbtn').click();
    await page.locator('#dialog [data-act="garage-open"]').click();
    for(const [name,profile,mass] of [['Road test','road_aero','8.1'],['MTB test','mtb','11.2']]){
      await page.locator('#dialog [data-act="garage-add"]').click();
      await page.locator('#garage-bike-form [name="name"]').fill(name);
      await page.locator('#garage-bike-form [name="profile"]').selectOption(profile);
      await page.locator('#garage-bike-form [name="mass"]').fill(mass);
      if(profile==='mtb'){
        assert.match(await page.locator('#garage-bike-form [name="tyre"] option[value="slow"]').textContent(),/trail/);
        await page.locator('#garage-bike-form [name="tyre"]').selectOption('fast');
      }else await page.locator('#garage-bike-form [name="position"]').selectOption('low');
      await page.locator('#garage-bike-form button[type="submit"]').click();
    }
    await page.locator('#dialog [data-act="close"]').click();
    await page.reload();
    await page.locator('[data-act="example"]').click();
    const setup=page.locator('.setup-page');
    await setup.waitFor();
    assert.equal(await setup.locator('[data-act="shift"]').count(),0);
    assert.ok(await setup.evaluate(el=>el.scrollWidth<=el.clientWidth+1),'Setup without horizontal overflow');
    assert.match(await setup.locator('[data-garage-select] option:checked').textContent(),/Road test/);
    const mtbValue=await setup.locator('[data-garage-select] option').filter({hasText:'MTB test'}).getAttribute('value');
    await setup.locator('[data-garage-select]').selectOption(mtbValue);
    await setup.locator('[data-setup-outing]').selectOption('social');
    assert.equal(await setup.locator('[data-setup-priority]').inputValue(),'group');
    await setup.locator('[data-setup-priority]').selectOption('finish');
    await setup.locator('[data-act="go"]').click();
    await confirmStrategy(page);
    await page.locator('.pv-board').waitFor();
    const current=await page.evaluate(()=>JSON.parse(localStorage.getItem('tv-ultima')));
    assert.equal(current.pace.terrain,'mtb');assert.equal(current.pace.bike,11.2);assert.equal(current.outing,'social');assert.equal(current.priority,'finish');assert.equal(current.bikeChoice.name,'MTB test');
    assert.equal(current.pace.ftp,245);
    // Los neumáticos son de la MTB elegida y no arrastra la postura de la otra bici.
    assert.deepEqual([current.pace.tyre,current.pace.position,current.pace.descent],['fast',undefined,{dirt:'careful'}]);
    const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('tv-rider-garage-v1')));
    assert.equal(saved.bikes.length,2);
    await context.close();
  }
  for (const width of [320,390,768]) {
    const context=await browser.newContext({viewport:{width,height:844},serviceWorkers:'block'});
    const page=await context.newPage();
    await page.route('**/*',route => route.request().url().startsWith(origin) ? route.continue() : route.abort());
    await page.route('**/config.js',r=>r.fulfill({contentType:'text/javascript',body:'export const PACING_URL=null, GARMIN_STORE_ID=null;'}));
    await page.goto(origin);
    const welcome=page.locator('.welcome');
    await welcome.locator('#welcome-title').waitFor();
    await page.locator('#accountbtn').waitFor();
    assert.ok(await page.locator('#accountbtn').isVisible(), 'Sin servicio de nube el icono sigue dando acceso a Mi perfil');
    const family = async locator => locator.evaluate(el => getComputedStyle(el).fontFamily.split(',')[0].replace(/["']/g,'').trim());
    const heading = welcome.locator('#welcome-title');
    assert.equal(await family(heading),'Saira','Inicio usa la misma familia de títulos del Planner');
    assert.equal(await heading.evaluate(el=>getComputedStyle(el).fontStretch),'78%');
    const homeVersion=page.locator('header.top .app-version');
    assert.ok(await homeVersion.isVisible());
    assert.equal(await homeVersion.textContent(),appVersion);
    assert.ok(await homeVersion.evaluate(el=>el.getBoundingClientRect().right<=innerWidth));
    assert.equal(await welcome.locator('.welcome-resume').count(),0);
    const homeActions=welcome.locator('.hub-toolbar');
    const checkHomeActions=async()=>{
      assert.equal(await homeActions.locator('[data-act="file"]').count(),1);
      assert.equal(await homeActions.locator('[data-act="recent"]').count(),1);
      assert.match(await homeActions.locator('[data-act="file"]').innerText(),/Nueva ruta[\s\S]*GPX \/ FIT/);
      assert.ok(await homeActions.evaluate(el=>{
        const buttons=[...el.querySelectorAll('button')], [a,b]=buttons.map(x=>x.getBoundingClientRect());
        const first=el.nextElementSibling.getBoundingClientRect();
        return el===el.parentElement.firstElementChild&&buttons.length===2&&a.width>b.width&&a.height===b.height&&a.height>=44&&Math.abs(a.top-b.top)<=1&&a.right<=b.left&&b.right<=innerWidth&&a.bottom<=first.top+1&&a.bottom<=innerHeight&&buttons.every(x=>x.scrollWidth<=x.clientWidth+1);
      }),'Nueva ruta y Mis rutas: visibles en una fila, antes del contenido, a '+width+'px');
    };
    await checkHomeActions();
    if(width===390){await page.setViewportSize({width:1280,height:844});await checkHomeActions();await page.setViewportSize({width,height:844});}
    assert.ok(await welcome.evaluate(el=>el.scrollWidth<=el.clientWidth+1&&el.querySelector('h2').scrollWidth<=el.querySelector('h2').clientWidth+1));
    await welcome.locator('[data-act="hub-race"]').click();
    const freshGuide=page.locator('#dialog .race-install-help');
    const field=page.locator('#dialog .garmin-field');
    assert.ok(await field.locator('.race-guide-state').isVisible());
    assert.match(await field.locator('.race-guide-state').textContent(),/Beta/);
    await page.waitForFunction(()=>{const img=document.querySelector('.garmin-device-photo');return img?.complete&&img.naturalWidth===420;});
    assert.equal(await field.locator('a[href*="apps.garmin.com"]').count(),0);
    assert.ok(await page.locator('#dialog [data-act="hub-new"]').isVisible());
    assert.match(await welcome.locator('[data-act="hub-race"]').textContent(),/Garmin/);
    const compatibility=field.locator('.race-install').first();
    await compatibility.locator(':scope > summary').click();
    assert.match(await compatibility.textContent(),/pendiente de validación por modelo/);
    assert.ok(await compatibility.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    await compatibility.locator(':scope > summary').click();
    assert.equal(await page.locator('#dialog .garmin-steps').count(),0);
    await freshGuide.locator(':scope > summary').click();
    await freshGuide.getByText('Pruebas técnicas por USB',{exact:true}).click();
    assert.match(await freshGuide.textContent(),/Por USB no se pueden usar los ajustes móviles/);
    assert.ok(await freshGuide.getByRole('link',{name:'Manual y ayuda de tu Garmin'}).isVisible());
    assert.equal(await freshGuide.locator('textarea').count(),0);
    assert.ok(await freshGuide.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    await page.locator('#dialog [data-act="close"]').click();
    const uploadChooser=page.waitForEvent('filechooser');
    await homeActions.locator('[data-act="file"]').click();
    await (await uploadChooser).setFiles([]);
    await welcome.locator('[data-act="recent"]').click();
    await page.locator('#dialog').getByText('Aún no has planificado ninguna ruta en este dispositivo.').waitFor();
    await page.locator('#dialog [data-act="close"]').click();

    // Los títulos de varias líneas nunca desplazan los botones de recientes.
    await page.evaluate(()=>{
      const names=['Clàssica Penedès 2026 Recorregut Llarg','el pla SM, la mora 5h',"10a Sortida Cap d'any 2026 (llarga)",'RutaExtremadamenteLargaSinEspaciosParaComprobarElAjuste'];
      localStorage.setItem('tv-recientes',JSON.stringify(names.map((name,i)=>({id:'recent-layout-'+i,name,at:Date.now(),pts:[]}))));
    });
    await welcome.locator('[data-act="recent"]').click();
    const recList=page.locator('#dialog .recent-list');
    assert.equal(await recList.locator('li').count(),4);
    const recLayout=await recList.evaluate(list=>[...list.children].map(li=>{
      const rect=sel=>li.querySelector(sel).getBoundingClientRect();
      const info=rect('.recent-info'), open=rect('.library-share-btn'), remove=rect('.library-more'), row=li.getBoundingClientRect();
      return {open:open.x,remove:remove.x,center:Math.abs(open.y+open.height/2-remove.y-remove.height/2),width:remove.width,touch:Math.min(open.height,remove.height),fits:info.right<=open.left+1&&open.right<=remove.left+1&&remove.right<=row.right+1&&li.scrollWidth<=li.clientWidth+1};
    }));
    assert.ok(recLayout.every(row=>Math.abs(row.open-recLayout[0].open)<=1&&Math.abs(row.remove-recLayout[0].remove)<=1&&row.center<=1&&row.width>=44&&row.touch>=44&&row.fits),'Recientes alineados sin desbordamiento a '+width+'px');
    await page.locator('#dialog [data-act="close"]').click();
    await page.evaluate(()=>localStorage.removeItem('tv-recientes'));

    await page.locator('[data-act="example"]').click();
    await page.locator('[data-act="go"]').click();
    await confirmStrategy(page,{mode:'completa',undo:true});
    const top=page.locator('#top'), create=top.locator('.dash-tac-btn');
    await create.waitFor();
    // Un recorrido por cinco pasos y un único editor por destino.
    const board=top.locator('.pv-board');
    const back=()=>top.locator('[data-pv="back"]').click();
    const openRoute=async()=>{await board.locator('.pv-head[data-pv="ruta"]').click();await openOldRoute(page);};
    const openWeather=async()=>{await board.locator('.pv-head[data-pv="tiempo"]').click();await openOldWeather(page);};
    const assertBoard=async(mode='completa')=>{
      await board.waitFor();
      const steps=mode==='sencilla'?['1','2','3']:['1','2','3','4','5'];
      assert.deepEqual(await board.locator('[data-step]').evaluateAll(nodes=>nodes.map(el=>el.dataset.step)),steps);
      assert.equal(await board.locator('.pv-head[data-pv="f-paradas"],.pv-head[data-pv="sec-avit"]').count(),mode==='sencilla'?0:2);
      assert.equal(await top.locator('.pv-ride').count(),1);
      assert.equal(await top.locator('.pv-power').count(),1);
      assert.equal(await top.locator('.toptabs,.dash-pace').count(),0);
      assert.equal(await page.locator('#sec-avit:visible,#sec-tiempo:visible,#sec-resumen:visible,#sec-mapa:visible').count(),0);
      const headers=board.locator('.pv-head,.pv-book-launch');
      assert.equal(await headers.count(),steps.length);
      assert.ok(await headers.evaluateAll(nodes=>nodes.every(el=>{
        const title=el.querySelector('b').getBoundingClientRect(), badge=el.querySelector('.pv-state').getBoundingClientRect();
        return getComputedStyle(el).position!=='sticky'&&title.right<=badge.left+1&&el.scrollWidth<=el.clientWidth+1&&el.getBoundingClientRect().right<=innerWidth+1;
      })));
    };
    await assertBoard();
    assert.equal(await family(top.locator('.pv-intro h2')),'Saira');
    assert.equal(await family(board.locator('.pv-stat strong').first()),'JetBrains Mono');
    assert.equal(await family(board.locator('.pv-btn').first()),'Inter');

    await page.locator('#menubtn').click();
    const menu=page.locator('#menu');
    assert.ok(await menu.isVisible());
    assert.ok(!await homeVersion.isVisible());
    assert.ok(await menu.locator('.app-version').isVisible());
    assert.equal(await menu.locator('.app-version').textContent(),appVersion);
    assert.equal(await menu.getByText('Ir a',{exact:true}).count(),0);
    assert.equal(await menu.locator('.menu-actions .mi').count(),8);
    assert.ok(await menu.locator('[data-act="fit"]').isVisible());
    assert.ok(await menu.locator('[data-act="reverse"]').isVisible());
    assert.equal(await page.locator('#sec-mapa [data-act="reverse"]').count(),0);
    assert.equal(await menu.locator('.menu-cal-status').textContent(),'PENDIENTE');
    assert.ok(await menu.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    await menu.locator('[data-act="menu-close"]').click();
    assert.equal(await menu.isVisible(),false);
    const mode = width===320?'sencilla':width===390?'rapida':'completa';
    await top.locator('[data-view="'+mode+'"]').click();
    await assertBoard(mode);
    if(mode==='sencilla'){
      assert.equal(await board.locator('[data-pv="f-paradas"]').count(),0);
      await top.locator('[data-view="completa"]').click();
    }
    const stopCard=page.locator('#sec-avit > [data-sec="f-paradas"]');
    assert.equal(await top.locator('[data-sec="f-paradas"], #stkm').count(),0);
    assert.equal(await page.locator('#stkm').count(),0);
    await board.locator('.pv-links [data-pv="f-paradas"]').click();await openOldWater(page,'f-paradas');
    assert.deepEqual(await top.locator('.pv-local button').evaluateAll(els=>els.map(e=>e.dataset.pv)),
      ['f-bidones','f-paradas','f-serv']);
    assert.ok(await stopCard.isVisible(),'Paradas accesibles sin estrategia en Rápida y Completa');
    assert.equal(await stopCard.evaluate(el=>el.open),true);
    assert.equal(await page.locator('#stkm').count(),1);
    assert.ok(await stopCard.locator(':scope > summary').evaluate(el=>{
      const title=el.querySelector('h3').getBoundingClientRect(), tab=el.querySelector('.ver').getBoundingClientRect();
      return title.right<=tab.left+1 && tab.right<=innerWidth && el.scrollWidth<=el.clientWidth+1;
    }));
    await back();await closeSheet(page);
    if(mode==='sencilla')await top.locator('[data-view="sencilla"]').click();
    const stableInput=await page.locator('#ridefile').elementHandle();
    await page.locator('#menubtn').click();
    const chooserPromise=page.waitForEvent('filechooser');
    await menu.getByText('Registrar actividad',{exact:true}).click();
    const chooser=await chooserPromise;
    assert.equal(await menu.isVisible(),false);
    assert.ok(await stableInput.evaluate(el=>el===document.getElementById('ridefile')));
    const parsed=R.parseGPX(await readFile(resolve(root,'ejemplo.gpx'),'utf8'));
    const points=R.buildTrack(parsed.points).points;
    const tl=R.timeline(points,R.paceTimeline({profile:'road_endurance',intent:'z2',ftp:250,rider:72,bike:8},[],{surfaces:[]}));
    const stamp=Date.UTC(2026,0,1);
    const ride='<gpx><trk><trkseg>'+points.map((q,i)=>'<trkpt lat="'+q.lat+'" lon="'+q.lon+'"><time>'+new Date(stamp+Math.round(tl.t[i]*1.02)).toISOString()+'</time></trkpt>').join('')+'</trkseg></trk></gpx>';
    await chooser.setFiles({name:'actividad-prueba.gpx',mimeType:'application/gpx+xml',buffer:Buffer.from(ride)});
    const compare=page.locator('#sec-compare');
    await compare.locator('#cmpcomparable').waitFor();
    assert.ok(await compare.isVisible());
    assert.equal(await top.locator('#view').count(),0);
    // El archivo histórico sin firmes confirmados no aporta una muestra parcial.
    assert.match(await compare.locator('.time-registration-state').textContent(),/firme/);
    await compare.locator('#cmpcomparable').check();
    await compare.locator('[data-act="time-cal-save"]').click();
    assert.match(await page.locator('#toast').textContent(),/firme/);
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('tv-tiempo-cal-v1')||'[]').length),0);
    await page.locator('#menubtn').click();
    assert.equal(await menu.locator('.menu-cal-status').textContent(),'PENDIENTE');
    await menu.locator('[data-act="menu-close"]').click();

    await page.locator('#menubtn').click();
    await menu.locator('[data-act="sec-all"][data-v="0"]').click();
    assert.equal(await compare.locator('.an-legacy').evaluate(el=>el.open),false);
    await back();
    assert.equal(await top.locator('[data-view="'+mode+'"]').getAttribute('aria-pressed'),'true');

    assert.equal(await top.locator('#vsel-d').count(),0);
    await top.locator('[data-act="view-info"]').click();
    await page.locator('#dialog').getByText('Completa',{exact:true}).waitFor();
    await page.locator('#dialog [data-act="close"]').click();
    if(mode==='sencilla')await top.locator('[data-view="completa"]').click();
    await top.locator('[data-act="tactica-info"]').click();
    await page.locator('#dialog').getByText('Totales e inventario de salida',{exact:true}).waitFor();
    await page.locator('#dialog [data-act="close"]').click();
    // Una salida de noche debe anunciar NO-GO sin dedicar espacio a sus motivos.
    const start=top.locator('.pv-intro [data-pv="!start-calendar"]'), prior=(await start.locator('b').textContent()).split(':');
    const changeTime=async(h,m)=>{
      await start.click();
      const dlg=page.locator('#dialog');
      await dlg.locator('[data-act="start-month"][data-delta="1"]').click();
      await dlg.locator('[data-act="start-month"][data-delta="-1"]').click();
      await dlg.locator('[data-act="start-day"][aria-pressed="true"]').click();
      await dlg.locator('#start-hour').fill(h);
      await dlg.locator('#start-minute').fill(m);
      await dlg.locator('[data-act="start-apply"]').click();
    };
    await changeTime('23','30');
    const weatherFlag=board.locator('[data-step="2"]');
    assert.match(await weatherFlag.innerText(),/NO-GO/);
    await openWeather();
    const risk=top.locator('#tp-tiempo .verdict-compact');
    await risk.getByText('NO-GO // RIESGO',{exact:true}).waitFor();
    assert.equal(await risk.locator('.verdict-detail').isVisible(),false);
    // La previsión puede sustituir el nodo entre la apertura y la medición: se busca y se mide en el mismo paso.
    await page.waitForFunction(()=>{
      const height=document.querySelector('#top #tp-tiempo .verdict-compact')?.getBoundingClientRect().height;
      return height>0&&height<=44;
    });
    await risk.locator('summary').click();
    assert.ok(await risk.locator('.verdict-detail').isVisible());
    await risk.locator('summary').click();
    // La campana pertenece al plan. El detalle de Tiempo solo incluye previsión y luz.
    assert.equal(await top.locator('[data-act="notice-open"]').count(),0);
    assert.equal(await top.locator('[data-pv="guide"]').count(),0);
    await page.locator('#menubtn').click();
    await page.locator('#menu [data-pv="guide"]').click();
    await page.locator('#dialog .pv-guide #pv-search').waitFor();
    await page.locator('#dialog [data-act="close"]').click();
    assert.ok(await risk.isVisible());
    await leaveOld(page);
    const bell=top.locator('.pv-intro > [data-act="notice-open"]');
    assert.equal(await board.locator('.notice-bell').count(),0);
    assert.equal(await top.locator('[data-pv="guide"]').count(),0);
    assert.match(await bell.getAttribute('aria-label'),/Avisos del plan/i);
    assert.ok(Number(await bell.locator('.notice-count').textContent())>0);
    assert.equal(await bell.locator('[data-source]').count(),0);
    assert.ok(await bell.evaluate(el=>{
      const box=el.getBoundingClientRect(),intro=el.parentElement.getBoundingClientRect(),date=el.parentElement.querySelector('.pv-date').getBoundingClientRect(),symbol=el.querySelector('svg').getBoundingClientRect(),badge=el.querySelector('.notice-count').getBoundingClientRect();
      return box.height>=44&&box.width>=44&&symbol.width===16&&symbol.height===16&&badge.height===16&&el.scrollWidth<=el.clientWidth+1&&box.left>=date.right-1&&box.top>=intro.top-1&&box.bottom<=intro.bottom+1&&Math.abs(box.right-intro.right)<=1;
    }),'Campana compacta dentro de la fila de cabecera');
    // Leer un riesgo crítico no lo elimina ni desactiva su indicador.
    await top.locator('[data-act="notice-open"]').click();
    const notices=page.locator('#race-mobile[data-avisos][open]');
    await notices.waitFor();
    const critical=notices.locator('.av-theme.lv-bad').first();
    assert.ok(await critical.evaluate(el=>el.open),'Lo crítico se encuentra ya desplegado');
    await critical.locator('[data-av-read]').click();
    await critical.getByText('Leído · vigente',{exact:true}).waitFor();
    await notices.locator('[data-nt-tab="reglas"]').click();
    assert.ok(await notices.locator('[data-category="agua"]').isDisabled());
    await notices.locator('[data-category="clima"]').uncheck();
    await notices.locator('[data-nt-tab="pendiente"]').click();
    assert.ok(await critical.isVisible());
    await closeSheet(page);
    await top.locator('[data-act="notice-open"]').click();
    await critical.getByText('Leído · vigente',{exact:true}).waitFor();
    // El aviso de luz lleva a Tiempo y, al salir, se vuelve a los avisos.
    await notices.locator('.av-theme[data-source="horarios"] [data-nt-link="tiempo"]').click();
    await openOldWeather(page);
    await risk.waitFor();
    const sec1=page.locator('#sec-resumen');
    assert.equal(await sec1.locator('[data-k="dureza"]').count(),0);
    assert.equal(await top.locator('.pv-board').count(),0);
    const light=sec1.locator('[data-k="luz"]');
    await light.locator('summary').waitFor({state:'visible'});
    // Weather refresh can replace a row between navigation and measuring it.
    const lightBox=await light.locator('summary').evaluate(el=>({height:el.getBoundingClientRect().height}));
    assert.ok(lightBox.height>0&&lightBox.height<=60);
    assert.ok((await light.locator('summary').textContent()).includes('noche'));
    // Todas las filas usan la misma columna de valores y tipografía, incluso con datos largos.
    const alignmentForPanel=()=>sec1.locator('#s1').evaluate(el=>{
      const rows=[...el.querySelectorAll(':scope > details.fact > summary')];
      return rows.map(row=>{
        const label=row.querySelector(':scope > b'), value=row.querySelector(':scope > .s1-value');
        return { label:label.getBoundingClientRect().left, value:value.getBoundingClientRect().left,
          font:getComputedStyle(value).fontSize, overflow:row.scrollWidth-row.clientWidth,
          columns:getComputedStyle(row).gridTemplateColumns };
      });
    });
    const weatherRows=await alignmentForPanel();
    assert.ok(weatherRows.length>=1);
    await back();
    await page.locator('#race-mobile[data-tiempo][open] [data-rm-back]').click();
    await notices.waitFor();
    await closeSheet(page);
    await openRoute();
    assert.equal(await sec1.locator('[data-k="luz"]').count(),0);
    assert.ok(await sec1.locator('[data-k="dureza"]').isVisible());
    const routeRows=await alignmentForPanel();
    assert.ok(routeRows.length>=3);
    const alignment=[...weatherRows,...routeRows];
    for(const row of alignment){
      assert.ok(Math.abs(row.label-alignment[0].label)<=1);
      assert.ok(Math.abs(row.value-alignment[0].value)<=1);
      assert.equal(row.font,alignment[0].font);
      assert.equal(row.columns,alignment[0].columns);
      assert.ok(row.overflow<=1);
    }

    await leaveOld(page);
    await changeTime(prior[0],prior[1]);
    await top.locator('[data-view="sencilla"]').click();
    const beforeReview=await page.evaluate(()=>JSON.parse(localStorage.getItem('tv-ultima')));
    const strategy=page.locator('#dialog .strategy-dlg');
    const openStrategyDetails=async()=>{
      await top.locator('[data-act="tactica-info"]').click();
      await page.locator('#dialog [data-act="strategy-details"]').click();
      await strategy.locator('.strategy-kpis').waitFor({timeout:20000});
    };
    await openStrategyDetails();
    assert.ok(await strategy.evaluate(el=>el.scrollWidth<=el.clientWidth+1&&el.getBoundingClientRect().right<=innerWidth+1));
    assert.equal(await strategy.locator('[data-strategy-lock]').isChecked(),true);
    await strategy.locator('[data-strategy-lock]').uncheck();
    await strategy.locator('.strategy-kpis').waitFor({timeout:20000});
    assert.equal(await strategy.locator('[data-strategy-lock]').isChecked(),false);
    const afterPreview=await page.evaluate(()=>JSON.parse(localStorage.getItem('tv-ultima')));
    for(const key of ['start','pace','wps','feeding','exp','feedMode'])assert.deepEqual(afterPreview[key],beforeReview[key],key+' no cambia al comparar');
    await strategy.locator('[data-act="close"]').first().click();
    assert.equal(await page.locator('#dialog').evaluate(el=>el.open),false);
    await create.click();
    await page.waitForFunction(previous=>{const revision=JSON.parse(localStorage.getItem('tv-ultima'))?.strategyRevision;return !!revision?.stamp&&revision.at!==previous;},beforeReview.strategyRevision?.at??null,{timeout:20000});
    assert.equal(await page.locator('#dialog').evaluate(el=>el.open),false,'Crear estrategia guarda directamente');
    const reviewed=await page.evaluate(()=>JSON.parse(localStorage.getItem('tv-ultima')));
    assert.equal(reviewed.feeding,false);
    assert.equal(reviewed.exp.tomas,false);
    assert.equal(await top.locator('[data-view="sencilla"]').getAttribute('aria-pressed'),'true');
    assert.equal(await create.getAttribute('aria-label'),'Llevar y compartir');
    assert.ok(reviewed.strategyRevision?.stamp);
    assert.deepEqual(reviewed.pace,beforeReview.pace);
    assert.deepEqual(reviewed.wps,beforeReview.wps);
    // El resto de esta prueba histórica verifica el flujo manual de avituallamiento.
    // Se conserva para verificar la compatibilidad con los planes anteriores.
    await top.locator('[data-act="tactica-info"]').click();
    await page.locator('#dialog [data-act="smart-undo"]').click();
    await top.locator('[data-view="completa"]').click();
    await openStrategyDetails();
    await strategy.locator('[data-act="strategy-existing"]').waitFor({timeout:20000});
    await strategy.locator('[data-act="strategy-existing"]').click();
    if(await page.locator('#dialog [data-act="tactica-run"][data-m="all"]').isVisible())await page.locator('#dialog [data-act="tactica-run"][data-m="all"]').click();
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('tv-ultima')).feeding),true);
    assert.equal(await top.locator('[data-view="completa"]').getAttribute('aria-pressed'),'true');
    assert.equal(await page.locator('#tacbtn').count(),0);
    await board.locator('.pv-links [data-pv="f-bidones"]').click();await openOldWater(page);
    assert.ok(await page.locator('#sec-avit .wm-map.leaflet-container').isVisible());
    const waterSettings=page.locator('#sec-avit .wm-plan');
    assert.equal(await page.locator('#sec-avit .wm-settings-basic').evaluate(el=>el.open),false,'Bidones cerrados al entrar');
    assert.equal(await page.locator('#sec-avit .wm-settings-refills').evaluate(el=>el.open),false,'Rellenos manuales cerrados');
    const basic=page.locator('#sec-avit .wm-settings-basic');
    await basic.locator('summary').first().click();
    assert.equal(await basic.evaluate(el=>el.open),true);
    assert.ok(await basic.locator('[data-act="bottle-add"]').isVisible());
    assert.ok(await basic.evaluate(el=>el.scrollWidth<=el.clientWidth+1&&el.getBoundingClientRect().right<=innerWidth+1),'Bidones sin desbordar a '+width);
    if(!await waterSettings.evaluate(el=>el.open))await waterSettings.locator('summary').first().click();
    await page.waitForFunction(()=>!document.querySelector('.wm-settings-basic')?.open);

    await waterSettings.locator('summary').first().click();
    const waterEditor=page.locator('#sec-avit .wm-main-controls');
    assert.equal(await waterEditor.locator('[data-water-sweat] option').count(),5);
    const originalRate=await waterEditor.locator('[data-fuel="mlh"]').inputValue();
    await waterEditor.locator('[data-act="water-compare"]').click();
    const waterDialog=page.locator('#dialog[open] .wm-compare');
    const rates=waterDialog.locator('[data-act="water-compare"][data-v="rates"]');
    if(await rates.count())await rates.click();
    const waterPanel=waterDialog.locator('.wa-panel');
    await waterPanel.waitFor();
    assert.ok(await waterPanel.evaluate(p=>p.scrollWidth<=p.clientWidth+1&&p.getBoundingClientRect().right<=innerWidth+1),'Autonomía sin desbordar a '+width);
    await waterPanel.locator('tr[data-water-row]').last().locator('td').first().click();
    assert.ok((await waterPanel.locator('.wa-result').innerText()).toLowerCase().includes('simulación'));
    assert.equal(await waterEditor.locator('[data-fuel="mlh"]').inputValue(),originalRate);
    await waterPanel.getByText('Volver al plan',{exact:true}).click();
    await waterDialog.locator('[data-act="close"]').first().click();
    await back();await closeSheet(page);
    assert.ok(await page.locator('#change').isVisible());
    assert.ok(await top.locator('.dash-tac-btn').isVisible());
    await page.locator('#change').click();
    const share=page.locator('dialog[open] .share-list');
    assert.equal(await share.locator('button').count(),7);
    assert.equal(await share.locator('button').nth(1).getAttribute('data-act'),'race-open');
    assert.equal(await share.locator('button').nth(2).getAttribute('data-do'),'tubo');
    assert.ok(await share.evaluate(el=>el.scrollWidth<=el.clientWidth+1&&new Set([...el.children].map(c=>c.getBoundingClientRect().left)).size===1));
    assert.equal(await share.locator('[data-fit-vp]').count(),0);
    await share.locator('[data-act="fit-menu"]').click();
    const fitDialog=page.locator('dialog[open] .fit-dlg');
    const vp=fitDialog.locator('[data-fit-vp]');
    assert.ok(await vp.isChecked());
    const fitDownload=page.waitForEvent('download');
    await fitDialog.locator('[data-act="race-fit"]').click();
    const fitFile=await fitDownload;
    assert.ok(fitFile.suggestedFilename().endsWith('.fit'));
    assert.ok((await page.locator('#dialog .garmin-next').textContent()).includes(fitFile.suggestedFilename()));
    assert.ok(await page.locator('#dialog .garmin-steps').evaluate(el=>el.open));
    const fitBytes=await readFile(await fitFile.path());
    assert.equal(fitBytes.subarray(8,12).toString('ascii'),'.FIT');
    assert.ok(R.parseFIT(fitBytes.buffer.slice(fitBytes.byteOffset,fitBytes.byteOffset+fitBytes.byteLength)).points.length>1);
    await vp.uncheck();
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('tv-fit-virtual-partner'))),'off');
    const offDownload=page.waitForEvent('download');
    await fitDialog.locator('[data-act="race-fit"]').click();
    assert.notDeepEqual(await readFile(await (await offDownload).path()),fitBytes);
    await vp.check();
    await fitDialog.locator('[data-act="llevar"]').click();
    assert.ok(await share.isVisible());
    assert.equal(await share.locator('[data-act="race-open"] b').textContent(),'Preparar Race Display');
    await share.locator('[data-act="race-open"]').click();
    const race=page.locator('dialog[open] .race-dlg');
    assert.equal(await family(race.locator(':scope > h3')),'Saira');
    assert.equal(await race.locator(':scope > h3').evaluate(el=>getComputedStyle(el).fontStretch),'78%');
    assert.equal(await race.locator('.race-preview-panel').evaluate(el=>el.open),false);
    const replay=race.locator('.race-replay');
    assert.equal(await replay.evaluate(el=>el.open),false);
    await replay.locator('summary').first().click();
    assert.equal(await replay.locator('dt').count(),4);
    assert.ok(await replay.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    assert.match(await replay.textContent(),/No pulses START/);
    await replay.locator('summary').first().click();
    assert.ok(await race.locator('[data-studio-step="1"]').isVisible());
    assert.equal(await race.locator('[data-act="studio-copy"]').isVisible(),false);
    assert.match(await race.locator('[data-act="studio-copy"]').textContent(),/TD2/);
    assert.equal(await race.locator('#studio-terrain-format').isVisible(),false);
    assert.match(await race.textContent(),/Pega el plan TV1 y un único código de pantalla, TD1 o TD2/);
    assert.match(await race.textContent(),/TD2 · Completo \(recomendado\)/);
    assert.match(await race.textContent(),/TD1 · Compatible/);
    await race.locator('.race-preview-panel > summary').click();
    await race.locator('.rd-step[data-step="2"]').click();
    await race.locator('.studio-more > summary').click();
    await race.locator('.race-display').waitFor();
    assert.equal(await race.locator('[data-act="race-share"]').count(),0);
    assert.equal(await race.locator('[data-act="race-fit"],.garmin-steps,[data-act="race-code"],[data-act="studio-download"]').count(),0);
    assert.match(await race.locator('.race-code-tools').first().textContent(),/Código del plan TV1/);
    assert.match(await race.locator('.race-delta').textContent(),/ADELANTADO/);
    await race.locator('#race-delay').evaluate(el=>{el.value='48';el.dispatchEvent(new Event('input',{bubbles:true}));});
    assert.match(await race.locator('.race-delta').textContent(),/RETRASADO/);
    assert.match(await race.locator('.race-delta').textContent(),/00:48/);
    assert.ok(await race.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    const studio=race.locator('.display-studio');
    const {decodeDisplay,displayTerrainAt}=await import('../display-studio.js');
    const {decodeRacePlan:decodeTV1}=await import('../race-plan.js');
    const baseCode=await race.locator('#race-code-text').inputValue();
    const p0=decodeTV1(baseCode);
    const terrainControl=race.locator('#studio-terrain-format');
    const terrainLabels=race.locator('.studio-route-metrics b');
    assert.equal(await terrainControl.isChecked(),true);
    const withTerrain=await race.locator('#studio-code').inputValue();
    await terrainControl.uncheck();
    assert.deepEqual((await terrainLabels.allTextContents()).slice(1),['—','—']);
    const legacy=await race.locator('#studio-code').inputValue();
    assert.match(legacy,/^TD1/);
    await terrainControl.check();
    assert.ok(await terrainControl.evaluate(el=>el===document.activeElement));
    assert.equal(await race.locator('#studio-code').inputValue(),withTerrain);
    assert.match(withTerrain,/^TD2/);
    const expanded=decodeDisplay(withTerrain,p0);
    const pos=Number(await race.locator('#race-pos').inputValue());
    const expected=displayTerrainAt(expanded.terrain,pos);
    assert.deepEqual((await terrainLabels.allTextContents()).slice(1),[expected.ascent.toLocaleString('es-ES'),String(expected.summits.length)]);
    assert.equal(await race.locator('.studio-profile path').count(),expected.summits.length);
    assert.ok(await race.locator('.studio-device').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    await studio.locator('#studio-profile').uncheck();
    assert.deepEqual(decodeDisplay(await race.locator('#studio-code').inputValue(),p0).terrain,expanded.terrain);
    await studio.locator('#studio-profile').check();
    await terrainControl.uncheck();
    assert.equal(await race.locator('#studio-code').inputValue(),legacy);
    assert.deepEqual((await terrainLabels.allTextContents()).slice(1),['—','—']);
    assert.equal(await race.locator('#race-code-text').inputValue(),baseCode);
    await studio.locator('#studio-slot').selectOption('personal1');
    await studio.locator('[data-studio-field="0"]').selectOption('3');
    assert.equal(await studio.locator('[data-studio-field="1"] option[value="5"]').count(),0);
    await studio.locator('[data-studio-field="1"]').selectOption('7');
    await studio.locator('#studio-theme').selectOption('light');
    await studio.locator('#studio-profile').uncheck();
    const td1=decodeDisplay(await race.locator('#studio-code').inputValue(),p0);
    assert.deepEqual(td1.fields,[3,7]);
    assert.equal(td1.theme,'light');
    assert.equal(td1.profile.length,0);
    assert.match(await race.locator('.studio-effort').textContent(),/NP ACUMULADA.*VEL. MEDIA/);
    assert.match(await race.locator('.studio-route-metrics').textContent(),/RESTANTE.*DESNIVEL.*SUBIDAS/);
    assert.match(await race.locator('.race-target').textContent(),/OBJETIVO/);
    assert.equal(await race.locator('.studio-profile').count(),0);
    assert.ok(await race.locator('.studio-device.studio-light').isVisible());
    assert.match(await race.locator('.studio-extra').textContent(),/VELOCIDAD/);
    await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async(value)=>{window.tvCopied=value;}},configurable:true}));
    await race.locator('.rd-step[data-step="3"]').click();
    await race.locator('[data-act="studio-copy"]').click();
    await race.locator('#studio-code-status').waitFor();
    assert.deepEqual(decodeDisplay(await page.evaluate(()=>window.tvCopied),p0),td1);
    // Changing visual preferences doesn't alter the paired course/plan.
    assert.equal(await race.locator('#race-code-text').inputValue(),baseCode);
    await race.locator('.rd-step[data-step="2"]').click();
    await studio.locator('#studio-slot').selectOption('race');
    assert.ok(await race.locator('.studio-device.studio-dark').isVisible());
    await studio.locator('#studio-slot').selectOption('personal1');
    assert.equal(await studio.locator('[data-studio-field="0"]').inputValue(),'3');
    await studio.locator('#studio-slot').selectOption('race');
    assert.ok(await studio.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    if(process.env.STUDIO_SCREENSHOTS){
      await studio.screenshot({path:process.env.STUDIO_SCREENSHOTS+'/studio-'+width+'.png'});
      await race.locator('.studio-device').screenshot({path:process.env.STUDIO_SCREENSHOTS+'/device-'+width+'.png'});
    }
    const raceCode=await race.locator('#race-code-text').inputValue();
    await race.locator('.rd-step[data-step="3"]').click();
    await race.locator('[data-act="race-copy"]').click();
    await race.locator('#race-copy-status').waitFor();
    assert.equal(await page.evaluate(()=>window.tvCopied),raceCode);
    const {decodeRacePlan}=await import('../race-plan.js');
    const plan=decodeRacePlan(raceCode);assert.equal(plan.mode,'central');
    const planGuide=race.locator('.race-install-help');
    await planGuide.locator(':scope > summary').click();
    assert.equal(await race.locator('#race-code-text').inputValue(),raceCode);
    await planGuide.getByText('Comprobar el plan y resolver avisos',{exact:true}).click();
    assert.match(await planGuide.locator('.race-guide-checks').textContent(),new RegExp('TV'+plan.id));
    assert.ok(await planGuide.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    await planGuide.locator(':scope > summary').click();
    await race.locator('.rd-step[data-step="2"]').click();
    await terrainControl.check();
    const savedTD2=await race.locator('#studio-code').inputValue();
    await race.locator('[data-act="race-back"]').click();
    await share.locator('[data-act="fit-menu"]').click();
    const raceDownload=page.waitForEvent('download');await fitDialog.locator('[data-act="race-fit"]').click();
    const raceFile=await raceDownload;assert.ok(raceFile.suggestedFilename().includes('TV'+plan.id));
    assert.ok((await fitDialog.locator('.garmin-next').textContent()).includes(raceFile.suggestedFilename()));
    assert.ok(await fitDialog.locator('.garmin-steps').evaluate(el=>el.open && el.scrollWidth<=el.clientWidth+1));
    await fitDialog.locator('[data-act="llevar"]').click();
    await share.locator('[data-act="race-open"]').click();
    assert.equal(await race.locator('#studio-code').inputValue(),savedTD2);
    await race.locator('.rd-step[data-step="2"]').click();
    await race.locator('.studio-more > summary').click();
    await race.locator('.race-preview-panel > summary').click();
    await terrainControl.uncheck();
    // El motor elegido en el Planner llega a Race Display y al FIT.
    await race.locator('[data-act="race-back"]').click();
    await page.locator('#dialog [data-act="close"]').first().click();
    await chooseEngine(page,'slow');
    await page.locator('#change').click();
    await share.locator('[data-act="race-open"]').click();
    await page.locator('.rd-diff [data-accept]').click();
    assert.equal(await race.locator('.garmin-next').count(),0);
    const raceSlow=decodeRacePlan(await race.locator('#race-code-text').inputValue());
    assert.equal(raceSlow.mode,'slow');assert.ok(raceSlow.total>plan.total);
    await race.locator('#race-delay').evaluate(el=>{el.value='48';el.dispatchEvent(new Event('input',{bubbles:true}));});
    assert.equal(await race.locator('#race-delay').inputValue(),'48');
    assert.match(await race.locator('.race-delta').textContent(),/RETRASADO/);
    const last=raceSlow.rows.at(-1), nearFinish=race.locator('#race-pos');
    await nearFinish.evaluate((el,v)=>{el.value=String(v);el.dispatchEvent(new Event('input',{bubbles:true}));},last.d-1);
    const clock=new Date(last.t*1000).toISOString().slice(11,19).replace(/^0/,'');
    assert.ok((await race.locator('.race-next b').textContent()).includes(clock));
    assert.equal(await race.locator('.race-next small span').textContent(),'1 m');
    await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async()=>{throw new Error('denegado');}},configurable:true}));
    await race.locator('.rd-step[data-step="2"]').click();
    await race.locator('.rd-step[data-step="3"]').click();
    await race.locator('[data-act="race-copy"]').click();
    await race.locator('#race-copy-status').waitFor();
    assert.ok(await race.locator('#race-code-text').evaluate(el=>el.selectionStart===0 && el.selectionEnd===el.value.length));
    assert.equal(await race.locator('.race-install-help').evaluate(el=>el.open),false);
    await race.locator('.race-install-help > summary').click();
    assert.equal(decodeRacePlan(await race.locator('#race-code-text').inputValue()).id,raceSlow.id);
    await race.locator('.race-install-help > summary').click();
    await race.locator('[data-act="race-back"]').click();
    await share.locator('[data-act="fit-menu"]').click();
    await vp.uncheck();
    await fitDialog.locator('[data-act="llevar"]').click();
    await share.locator('[data-act="race-open"]').click();
    // Con un motor elegido, los cambios pendientes se confirman al abrir Race Display.
    await page.locator('.rd-diff [data-accept]').click();
    assert.equal(await race.locator('[data-fit-vp],[data-race-mode]').count(),0);
    await race.locator('[data-act="race-back"]').click();
    await share.locator('[data-act="fit-menu"]').click();
    assert.equal(await vp.isChecked(),false);
    await vp.check();
    await fitDialog.locator('[data-act="llevar"]').click();
    await page.locator('#dialog [data-act="close"]').first().click();
    // Deshacer devuelve la ruta al estado anterior a elegir motor.
    await page.locator('#top [data-act="tactica-info"]').click();
    await page.locator('#dialog [data-act="smart-undo"]').click();
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('tv-ultima')).exp.engine),undefined);
    assert.equal(await page.locator('#dialog').evaluate(el=>el.open),false);
    await top.getByText('Crear estrategia',{exact:true}).waitFor();
    await page.locator('#change').click();
    await share.locator('[data-do="tubo"]').click();
    const tube=page.locator('dialog[open] .cardlg');
    await tube.locator('img').waitFor();
    await page.waitForFunction(()=>document.querySelector('dialog[open] .cardlg img')?.naturalWidth>0);
    const tubeSizes=tube.locator('#tubeheight');
    assert.equal(await tubeSizes.inputValue(),'200');
    if(await tube.locator('[data-act="tubo-pdf"]').isEnabled()){
      for(const [mm,pt] of [['150','425.20'],['200','566.93']]){
        await tubeSizes.selectOption(mm);
        const waiting=page.waitForEvent('download');
        await tube.locator('[data-act="tubo-pdf"]').click();
        const download=await waiting;
        const contents=(await readFile(await download.path())).toString('latin1');
        assert.ok(contents.includes('99.21 0 0 '+pt+' '));
      }
    }
    await tube.locator('[data-act="wa-summary"]').click();
    const wa=page.locator('dialog[open] [data-wa-token]');
    await wa.locator('img').waitFor();
    await page.waitForFunction(()=>document.querySelector('[data-wa-token] img')?.naturalWidth===1080);
    assert.equal(await wa.locator('img').evaluate(el=>el.naturalHeight),1350);
    const pngDownload=page.waitForEvent('download');
    await wa.locator('[data-act="wa-save"]').click();
    const png=await readFile(await (await pngDownload).path());
    assert.equal(png.readUInt32BE(16),1080);assert.equal(png.readUInt32BE(20),1350);
    await wa.locator('[data-act="close"]').click();
    await openWeather();
    assert.ok(await top.locator('#tp-tiempo').isVisible());
    assert.equal(await create.count(),0);
    await leaveOld(page);
    assert.ok(await create.isVisible());
    await board.locator('[data-pv="briefing"]').click();
    const briefing=top.locator('#tp-briefing');
    await briefing.getByText('Inventario de salida',{exact:true}).waitFor();
    for(const field of ['load','need']){
      const amount=briefing.locator('[data-briefing-'+field+']');
      assert.ok(await amount.isVisible(), 'Volumen visible en Brífing · '+field);
      assert.match(await amount.innerText(), /\d\s*(?:ml|l)\b/i);
    }
    assert.ok(await briefing.locator('.briefing-totals').isVisible());
    assert.equal(await top.locator('.verdict-compact').count(),0);
    assert.ok(await briefing.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    const breakdown=briefing.locator('.briefing-breakdown');
    if(await breakdown.count()){
      assert.equal(await breakdown.locator('.briefing-parts').isVisible(),false);
      await breakdown.locator('summary').click();
      assert.ok(await breakdown.locator('.briefing-parts').isVisible());
      await breakdown.locator('summary').click();
    }
    const pack=briefing.locator('.briefing-pack');
    assert.ok(await pack.isVisible());
    const packRows=pack.locator('input[data-inv]');
    const packTotal=await packRows.count();
    assert.ok(packTotal>0);
    assert.ok(await packRows.evaluateAll(rows=>rows.every(box=>
      box.getClientRects().length>0 && box.closest('label')?.getBoundingClientRect().height>=44
    )), 'Casillas de salida visibles con una fila pulsable de al menos 44 px a '+width+' px');
    const packProgress=briefing.locator('[data-briefing-progress]');
    const prepared=()=>pack.locator('input[data-inv]:checked').count();
    const progressText=async()=>(await packProgress.innerText()).replace(/\s/g,'');
    assert.ok(await packProgress.isVisible());
    const packedBefore=await prepared();
    assert.equal(await progressText(),packedBefore+'/'+packTotal);
    const id=await pack.locator('input[data-inv]:not(:checked)').first().getAttribute('data-inv');
    const item=pack.locator('input[data-inv="'+id+'"]');
    await item.check();
    assert.equal(await prepared(),packedBefore+1);
    assert.equal(await progressText(),(packedBefore+1)+'/'+packTotal);
    await top.locator('.pv-back').press('Escape');
    await board.waitFor();
    assert.equal(await page.evaluate(()=>document.activeElement?.dataset.pv),'briefing');
    await board.locator('[data-pv="briefing"]').press('Enter');
    assert.equal(await briefing.locator('input[data-inv="'+id+'"]').isChecked(),true);
    assert.equal(await prepared(),packedBefore+1);
    assert.equal(await progressText(),(packedBefore+1)+'/'+packTotal);
    await back();
    assert.equal(await top.locator('.dash-tac-summary,.dash-tac-status,[data-act="smart-undo"]').count(),0);
    for(const mode of ['sencilla','rapida','completa']) {
      await top.locator('#view [data-view="'+mode+'"]').click();
      await assertBoard(mode);
      assert.ok(await top.locator('[data-act="step-configure"]').isVisible());
      const tactic=top.locator('.dash-tactic');
      assert.deepEqual(await tactic.locator('.tv-strategy-bar button').evaluateAll(nodes=>nodes.map(el=>el.dataset.act)),
        ['tactica','step-configure','tactica-info']);
      assert.ok(await tactic.evaluate(el=>el.firstElementChild.matches('.tv-strategy-bar')&&
        [...el.children].slice(1).every(child=>child.matches('.tv-strategy-status'))&&
        el.closest('.pv-actions').nextElementSibling.matches('.pv-board')));
    }
    await top.locator('#view [data-view="sencilla"]').click();
    assert.equal(await page.locator('#rest [data-act="tactica"]').count(),0);
    const sizes=await top.evaluate(el=>{
      const bounding = selector=>el.querySelector(selector).getBoundingClientRect();
      return { overflow:el.scrollWidth-el.clientWidth, mode:bounding('#view').bottom,
        pace:bounding('.pv-ride').top, title:bounding('.pv-route-title').bottom,
        createEnd:bounding('.dash-tac-btn').bottom,board:bounding('.pv-board').top};
    });
    assert.ok(sizes.overflow<=1,`desbordamiento de portada a ${width}px`);
    assert.ok(sizes.mode<=sizes.board+1&&sizes.createEnd<=sizes.board+1&&sizes.title<=sizes.pace+1,`orden/solapamiento a ${width}px`);
    await top.locator('#view [data-view="completa"]').click();
    await board.locator('[data-pv="roadbook"]').click();await page.locator('#race-mobile [data-rm-options]').click();await page.locator('#race-mobile [data-rm-link="roadbook"]').click();
    const book=top.locator('#tp-roadbook .rb-book');
    await book.waitFor();
    assert.ok(await book.locator('.rb-tools [data-pv="!llevar"]').isVisible());
    assert.ok(await book.locator('.rb-list [data-kind="start"]').isVisible());
    assert.ok(await book.locator('.rb-list [data-kind="toma"],.rb-list [data-kind="station"]').count()>0);
    // El control del perfil responde al teclado y conserva el km al cambiar de filtro.
    const position=book.locator('#rb-pos'), reading=book.locator('#rb-read');
    await position.press('End');
    assert.match(await reading.innerText(),/Fin del recorrido|Aquí/);
    await position.press('Home');for(let i=0;i<40;i++)await position.press('ArrowRight');
    const place=await reading.innerText();assert.doesNotMatch(place,/Km 0,0/);
    await book.locator('.rb-filters [data-rb="actions"]').click();
    assert.equal(await reading.innerText(),place);
    assert.equal(await book.locator('[data-kind="climb-start"], [data-kind="wall"]').count(),0);
    await book.locator('.rb-filters [data-rb="km"]').click();
    assert.equal(await book.locator('.rb-list li').count(),48);
    const steps=[];
    for(let i=0;i<10;i++){
      steps.push(...await book.locator('[data-kind="km"] > span:first-child').allTextContents());
      if(await book.locator('[data-kind="finish"]').count())break;
      await book.locator('.rb-pages button:last-child').click();
    }
    assert.ok(await book.locator('[data-kind="finish"]').isVisible());
    assert.deepEqual(steps.map(t=>Number(t.replace(',','.'))),Array.from({length:Math.ceil(points.at(-1).d/1000)-1},(_,i)=>i+1));
    assert.ok(await book.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    await back();
    await top.locator('#view [data-view="sencilla"]').click();
    await top.locator('[data-act="tactica-info"]').click();
    const tacticHelp=page.locator('#dialog .tactic-help');
    assert.ok(await tacticHelp.locator('.tactic-state-summary').isVisible());
    // El cambio de motor ya se deshizo: no queda otro paso que deshacer.
    assert.equal(await tacticHelp.locator('[data-act="smart-undo"]').count(),0);
    await page.locator('#dialog [data-act="close"]').first().click();
    if(width===390) {
      await board.locator('[data-pv="mapcard"]').click();
      await openOldRoute(page,'mapcard');
      const mapEntry=page.locator('.ertoolbar [data-act="er-open"]');
      await mapEntry.waitFor();
      assert.equal((await mapEntry.textContent()).trim(),'');
      assert.equal(await mapEntry.getAttribute('aria-label'),'Abrir el modo En ruta');
      assert.deepEqual(await mapEntry.evaluate(el=>[getComputedStyle(el).width,getComputedStyle(el).height]),['44px','44px']);
      await leaveOld(page);
      const quickEntry=board.locator('[data-act="qv-open"]');
      await quickEntry.click();
      const quick=page.locator('#qv[open]');
      const fromQuick=quick.locator('[data-act="er-open"]');
      await fromQuick.waitFor();
      assert.equal(await quick.locator('[data-act="qv-gps"],[data-act="qv-wake"]').count(),0);
      assert.equal(await quick.locator('.qv-mapbar button').count(),1);
      await fromQuick.click();
      const mobile=page.locator('#race-mobile');
      await mobile.locator('[data-rm-mode="consult"][aria-pressed="true"]').waitFor();
      assert.ok(await mobile.locator('[data-rm-mode="nav"]').isVisible());
      assert.equal(await mobile.locator('[data-rm-planner]').count(),0);
      await mobile.locator('[data-rm-back]').click();
      await mobile.waitFor({state:'detached'});
      assert.ok(await fromQuick.evaluate(el=>el===document.activeElement),'En ruta devuelve el foco a Vista rápida');
      await quick.locator('[data-act="qv-close"]').click();
      await quick.waitFor({state:'hidden'});
      await page.waitForFunction(()=>!document.body.classList.contains('noscroll'));
      assert.ok(await quickEntry.evaluate(el=>el===document.activeElement),'Vista rápida devuelve el foco al Planner');
      const fromPlanner=board.locator('[data-act="er-open"]');
      await fromPlanner.click();
      await mobile.locator('[data-rm-options]').click();
      await mobile.locator('[data-rm-planner]').click();
      await mobile.waitFor({state:'detached'});
      const er=page.locator('#enruta'), firm=er.locator('[data-chip="surface"]');
      await er.waitFor();
      assert.equal(await mapEntry.isVisible(),false);
      assert.equal(await quick.count(),0);
      await page.waitForFunction(()=>document.body.classList.contains('noscroll')&&document.activeElement?.matches('#enruta .erexit'));
      await firm.waitFor();
      assert.equal(await er.locator('[data-chip="mapArrows"]').count(),0);
      if(await firm.getAttribute('aria-pressed')==='true') await firm.click();
      await firm.click();
      assert.equal(await firm.getAttribute('aria-pressed'),'true');
      assert.ok(await er.locator('#er-surface-legend').isVisible());
      await firm.click();
      assert.equal(await firm.getAttribute('aria-pressed'),'false');
      assert.equal(await er.locator('#er-surface-legend').isVisible(),false);
      await er.locator('.er-handle').press('Enter');
      await er.locator('.er-handle').press('Enter');
      await er.locator('#er-road .qv-body').waitFor();
      assert.equal(await er.locator('#er-road [data-act="er-open"]').count(),0);
      assert.ok(await er.locator('#er-road [data-act="qv-wake"],#er-road [data-act="qv-gps"]').count()>0);
      await er.locator('[data-act="er-exit"]').click();
      await er.waitFor({state:'detached'});
      assert.ok(await fromPlanner.evaluate(el=>el===document.activeElement),'El mapa de capas devuelve el foco al Planner');
    }
    assert.equal(await top.locator('.dash-home').count(),0);
    const home=page.locator('#homebtn');
    assert.ok(await home.isVisible());
    assert.equal(await home.getAttribute('aria-label'),'Volver al inicio');
    assert.deepEqual(await home.evaluate(el=>[el.offsetWidth,el.offsetHeight]),[44,44]);
    assert.ok(await page.locator('header.top').evaluate(el=>{const brand=el.querySelector('#menubtn').getBoundingClientRect(),home=el.querySelector('#homebtn').getBoundingClientRect(),share=el.querySelector('#change').getBoundingClientRect();return brand.right<=home.left+1&&home.right<=share.left+1&&share.right<=innerWidth;}), 'Cabecera sin solapamiento a '+width+'px');
    await home.click();
    await welcome.locator('.welcome-resume').waitFor();
    await checkHomeActions();
    if(width===390){await page.setViewportSize({width:1280,height:844});await checkHomeActions();await page.setViewportSize({width,height:844});}
    assert.equal(await welcome.locator('[data-act="file"]').count(),1,'Sin segundo botón de nueva ruta al final');
    const newFromSaved=page.waitForEvent('filechooser');
    await homeActions.locator('[data-act="file"]').click();
    await (await newFromSaved).setFiles([]);
    assert.ok(await welcome.locator('.welcome-resume').isVisible());
    assert.equal(await home.isVisible(),false);
    assert.match(await welcome.locator('.welcome-distance').textContent(),/km$/);
    assert.ok(await welcome.evaluate(el=>el.scrollWidth<=el.clientWidth+1&&el.querySelector('.welcome-resume').scrollWidth<=el.querySelector('.welcome-resume').clientWidth+1));
    if (width===390) {
      await welcome.locator('[data-act="hub-race"]').click();
      await page.locator('#dialog [data-act="race-open"]').waitFor();
      assert.equal(await page.locator('#dialog [data-act="fit"],#dialog [data-fit-vp]').count(),0);
      assert.equal(await page.locator('#dialog [data-act="race-open"] b').textContent(),'Preparar el Garmin');
      await page.locator('#dialog .rd-extra > summary').click();
      await page.locator('#dialog [data-act="race-replay"]').click();
      await page.locator('#dialog .rd-guide').waitFor();
      await page.locator('#dialog [data-rate="120"]').click();
      assert.match(await page.locator('#dialog .rd-sim-tag').textContent(),/SIM 120X/);
      await page.locator('#dialog [data-act="race-guide-codes"]').click();
      assert.equal(await page.locator('#dialog [data-race-mode]').count(),0);
      await page.locator('#dialog [data-act="race-back"]').click();
      assert.match(await page.locator('#dialog .rd-sim-tag').textContent(),/SIM 120X/);
      await page.locator('#dialog [data-act="race-guide-back"]').click();
      await page.locator('#dialog [data-act="race-open"]').click();
      // Los códigos guardados eran de otro motor: usar los del Planner es una elección explícita.
      await page.locator('.rd-diff [data-accept]').click();
      await page.locator('#dialog .race-preview-panel > summary').click();
      await page.locator('#dialog .race-display').waitFor();
      await page.locator('#dialog [data-act="race-back"]').click();
      assert.ok(await page.locator('#dialog [data-act="hub-enruta"]').isVisible());
      assert.equal(await page.locator('#dialog [data-fit-vp]').count(),0);
      await page.locator('#dialog [data-act="close"]').click();
      await welcome.waitFor();
    }
    {
      await welcome.locator('[data-act="hub-analytics"]').click();
      // Las exportaciones anteriores han congelado horarios independientes.
      const analytics=page.locator('#dialog .analytics-dlg');
      await analytics.locator('[data-an=open-import]').click();
      await analytics.locator('#an-reference').waitFor();
      assert.equal(await analytics.locator('.an-bar').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(255, 255, 255)');
      assert.ok(await analytics.locator('#an-reference option').count()>=2);
      const reference=await analytics.locator('#an-reference').inputValue();
      const lastRef=await analytics.locator('#an-reference option').last().getAttribute('value');
      await analytics.locator('#an-reference').selectOption(lastRef);
      const refresh=analytics.locator('[data-an="refresh"]');
      assert.equal(await refresh.getAttribute('aria-label'),'Actualizar actividades');
      await page.waitForFunction(()=>{const el=document.querySelector('#dialog [data-an="refresh"]');return el?.offsetWidth===44&&el.offsetHeight===44;});
      assert.deepEqual(await refresh.evaluate(el=>[el.offsetWidth,el.offsetHeight]),[44,44]);
      await refresh.click();
      await analytics.getByText('Actividades actualizadas.',{exact:true}).waitFor();
      assert.equal(await analytics.locator('#an-reference').inputValue(),lastRef);
      await analytics.locator('#an-reference').selectOption(reference);
      // Un GPX de trayecto no es una actividad. El error se ve en el diálogo y permite reintentar.
      await analytics.locator('#an-file').setInputFiles({name:'plan-no-actividad.gpx',mimeType:'application/gpx+xml',buffer:Buffer.from('<gpx creator="TactikVelo"></gpx>')});
      await analytics.locator('#an-import-status.warn').waitFor();
      assert.match(await analytics.locator('#an-import-status').textContent(),/actividad grabada/);
      await analytics.locator('[data-an="import"]:enabled').waitFor();
      await analytics.locator('#an-file').setInputFiles({name:'actividad-prueba-analytics.gpx',mimeType:'application/gpx+xml',buffer:Buffer.from(ride)});
      await analytics.locator('.an-summary').waitFor();
      assert.ok(await analytics.locator('.an-confidence').isVisible());
      assert.ok(await analytics.evaluate(el=>el.scrollWidth<=el.clientWidth+1),'Analytics sin scroll horizontal');
      const original=await analytics.locator('.an-summary').textContent();
      assert.equal(await analytics.locator('#an-sim,.an-stop-scenario').count(),0);
      assert.match(original,/Registrado/);
      assert.equal(await refresh.getAttribute('aria-label'),'Actualizar informe');
      await refresh.click();
      await analytics.getByText('Informe actualizado.',{exact:true}).waitFor();
      assert.equal(await analytics.locator('.an-summary').textContent(),original);
      await analytics.locator('[data-an="tab"][data-i="1"]').click();
      await analytics.locator('#an-profile').waitFor();
      const kmInput=analytics.locator('#an-position');
      const kmValue=await kmInput.evaluate(el=>{el.value=String(Number(el.max)/2);el.dispatchEvent(new Event('input',{bubbles:true}));return el.value;});
      await refresh.click();
      await analytics.getByText('Informe actualizado.',{exact:true}).waitFor();
      assert.equal(await analytics.locator('[data-an="tab"][data-i="1"]').getAttribute('aria-pressed'),'true');
      assert.equal(await kmInput.inputValue(),kmValue);
      await analytics.locator('[data-an="tab"][data-i="2"]').click();
      await analytics.getByText('Previstas',{exact:true}).waitFor();
      assert.equal(await analytics.locator('#an-sim').count(),0);
      const scenario=analytics.locator('.an-stop-scenario');
      if(await scenario.count()){
        assert.equal(await scenario.locator('.an-scenario-body').isVisible(),false);
        await scenario.locator('summary').click();
        const hypothetical=await scenario.locator('.an-results').textContent();
        assert.match(hypothetical,/Simulado/);
        await refresh.click();
        await analytics.getByText('Informe actualizado.',{exact:true}).waitFor();
        assert.ok(await scenario.locator('.an-scenario-body').isVisible());
        assert.equal(await scenario.locator('.an-results').textContent(),hypothetical);
        assert.ok(await scenario.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
        await scenario.locator('summary').click();
      }
      const note=analytics.locator('.an-note').first();
      if(await note.count()){
        await analytics.locator('.an-stop summary').first().click();
        await note.fill('Anotación conservada al actualizar');
        await refresh.click();
        await analytics.getByText('Informe actualizado.',{exact:true}).waitFor();
        assert.equal(await note.inputValue(),'Anotación conservada al actualizar');
        assert.ok(await note.isVisible());
      }
      await analytics.locator('[data-an="tab"][data-i="3"]').click();
      await analytics.getByText('Muestra válida',{exact:true}).waitFor();
      const compareCheck=analytics.locator('#an-comparable');
      assert.deepEqual(await compareCheck.evaluate(el=>[el.offsetWidth,el.offsetHeight]),[18,18]);
      assert.ok(await compareCheck.evaluate(el=>el.closest('label').getBoundingClientRect().height>=44),'Fila completa pulsable');
      await compareCheck.check();
      await refresh.click();
      await analytics.getByText('Informe actualizado.',{exact:true}).waitFor();
      assert.equal(await analytics.locator('#an-comparable').isChecked(),true);
      assert.equal(await analytics.locator('[data-an="tab"][data-i="3"]').getAttribute('aria-pressed'),'true');
      assert.ok(await analytics.evaluate(el=>el.scrollWidth<=el.clientWidth+1),'Analytics actualizado sin desbordamiento');
      await analytics.locator('[data-act="close"]').click();
      await page.reload();
      await welcome.locator('[data-act="analytics-report"]').first().click();
      await analytics.locator('.an-summary').waitFor();
      assert.equal(await analytics.locator('.an-summary').textContent(),original,'El informe conserva el plan exacto tras recargar');
      await analytics.locator('[data-an="back"]').click();
      await analytics.locator('[data-an=open-import]').click();
      await analytics.locator('#an-reference').selectOption(reference);
      await analytics.locator('#an-file').setInputFiles({name:'renombrada.gpx',mimeType:'application/gpx+xml',buffer:Buffer.from(ride)});
      await analytics.locator('.an-summary').waitFor();
      await analytics.locator('[data-an="back"]').click();
      await analytics.locator('#an-history-menu').waitFor();
      await analytics.locator('#an-history-menu').evaluate(d=>d.open=true);
      await analytics.locator('[data-an="report"]').first().waitFor();
      assert.equal(await analytics.locator('[data-an="report"]').count(),1,'Sin duplicar la actividad');
      // Caso positivo independiente del plan real de la prueba: una parada prevista de dos minutos.
      const mid=points[Math.floor(points.length/2)].d;
      const pace={profile:'road_endurance',intent:'z2',ftp:250,rider:72,bike:8};
      const planWithStop=freezePlan({routeId:'test-scenario',name:'Prueba de paradas',start:stamp,mode:'central',points,baseline:tl,timeline:R.timeline(points,{...R.paceTimeline(pace,[],{surfaces:[]}),dwells:[{d:mid,min:2}]}),pace,stops:[{d:mid,name:'Parada prevista'}]});
      const reportWithStop=analyzeRide(planWithStop,points.map((q,i)=>({...q,t:stamp+86400000+Math.round(tl.t[i]*1.02)})),{name:'Prueba de paradas'});
      assert.ok(reportWithStop.plannedStop>0);
      await page.evaluate(async({plan,report})=>{const db=await import('/analytics-store.js');await db.put('plans',plan);await db.put('reports',report);},{plan:planWithStop,report:reportWithStop});
      await refresh.click();
      await analytics.getByText('Actividades actualizadas.',{exact:true}).waitFor();
      await analytics.locator('[data-an="report"][data-id="'+reportWithStop.id+'"]').click();
      await analytics.locator('.an-summary').waitFor();
      const recorded=await analytics.locator('.an-summary').textContent();
      assert.equal(await analytics.locator('.an-stop-scenario').count(),0);
      await analytics.locator('[data-an="tab"][data-i="2"]').click();
      const simDetails=analytics.locator('.an-stop-scenario');
      assert.equal(await simDetails.locator('.an-scenario-body').isVisible(),false);
      await simDetails.locator('summary').click();
      assert.match(await simDetails.locator('.an-results').textContent(),/Simulado/);
      assert.ok(await simDetails.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
      await refresh.click();
      await analytics.getByText('Informe actualizado.',{exact:true}).waitFor();
      assert.ok(await simDetails.locator('.an-scenario-body').isVisible());
      await analytics.locator('[data-an="tab"][data-i="0"]').click();
      assert.equal(await analytics.locator('.an-summary').textContent(),recorded,'Simular no modifica el resumen real');
      await analytics.locator('[data-an="back"]').click();
      await page.evaluate(async({id,planId})=>{const db=await import('/analytics-store.js');await db.remove('reports',id);await db.remove('plans',planId);},{id:reportWithStop.id,planId:planWithStop.id});
      await refresh.click();
      await analytics.getByText('Actividades actualizadas.',{exact:true}).waitFor();
      assert.equal(await analytics.locator('[data-an="report"]').count(),1);
      await analytics.locator('[data-an=open-import]').click();
      await analytics.locator('#an-import-menu .an-legacy summary').click();
      await page.locator('#dialog [data-act="hub-open"]').first().click();
      await page.locator('#sec-compare .an-legacy[open]').waitFor();
      assert.ok(await page.locator('#sec-compare [data-act="ride-pick"]').isVisible());
      await page.locator('#homebtn').click();
    }
    await welcome.locator('[data-act="resume"]').click();
    await top.locator('.dash-tac-btn').waitFor();
    if (width===320) {
      await page.locator('#homebtn').click();
      await welcome.locator('[data-act="forget"]').click();
      assert.equal(await welcome.locator('.welcome-resume').count(),0);
      await welcome.locator('[data-act="recent"]').click();
      assert.ok(await page.locator('#dialog [data-act="open-rec"]').count()>0);
      await page.locator('#dialog [data-act="close"]').click();
    }
    await context.close();
  }
  console.log('Portada comprobada en Chrome a 320, 390 y 768 px.');
  const context=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
  const page=await context.newPage();
  const gpx=await readFile(resolve(root,'ejemplo.gpx'),'utf8');
  const gpxPoint=[...gpx.matchAll(/<trkpt lat="([^"]+)" lon="([^"]+)"/g)][100];
  const fixture={elements:[{type:'node',id:987654,lat:+gpxPoint[1],lon:+gpxPoint[2],tags:{amenity:'cafe',name:'Bar de prueba'}}]};
  await page.route('**/*',route=>{
    const url=route.request().url();
    if(url.startsWith(origin))return route.continue();
    if(url.includes('interpreter') && route.request().method()==='POST') {
      return route.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(fixture)});
    }
    return route.abort();
  });
  await page.goto(origin);
  await page.locator('[data-act="example"]').click();
  await page.locator('[data-act="go"]').click();
  await confirmStrategy(page,{mode:'completa',undo:true});
  const top=page.locator('#top');
  const board=top.locator('.pv-board');
  const back=()=>top.locator('[data-pv="back"]').click();
  const openExport=async()=>{
    await page.locator('#menubtn').click();
    await page.locator('#menu [data-pv="guide"]').click();
    await page.locator('#dialog .pv-guide [data-pv="sec-export"]').click();
    await page.locator('#sec-export #expname').waitFor();
  };
  const openStops=async()=>{await board.locator('.pv-head[data-pv="f-paradas"]').click();await openOldWater(page,'f-paradas')};
  const openFood=async()=>{await board.locator('.pv-head[data-pv="sec-avit"]').click();await openOldNutrition(page)};
  const leaveFood=async()=>{await back();await closeSheet(page)};
  // Select service layer and open actual marker popup (no real POIs or external calls).
  await board.locator('[data-pv="mapcard"]').click();
  await openOldRoute(page,'mapcard');
  await page.locator('#mapcard[open]').waitFor();
  const layer=page.locator('[data-chip="showServ"]');
  if(await layer.getAttribute('aria-pressed')!=='true') await layer.click();
  const marker=page.locator('#map .svdot.k-bar').first();
  await marker.waitFor({timeout:45000});
  await marker.click();
  const popup=page.locator('#map .poi-popup');
  await popup.getByText('Bar de prueba',{exact:true}).waitFor();
  await popup.locator('[data-poi-stop]').selectOption('10');
  assert.equal(await popup.locator('[data-poi-water]').isChecked(),false);
  await popup.locator('[data-act="poi-save"]').click();
  const readPlan=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('tv-ultima')));
  const first=await readPlan();
  assert.equal(first.wps.length,1);
  assert.equal(first.wps[0].name,'Bar de prueba');
  assert.equal(first.wps[0].stop,10);
  assert.equal(first.wps[0].water,false);
  await leaveOld(page);
  await top.locator('[data-view="completa"]').click();
  await top.locator('.dash-tac-btn').click();
  await page.waitForFunction(()=>!!JSON.parse(localStorage.getItem('tv-ultima'))?.strategyRevision?.stamp,{},{timeout:20000});
  assert.equal(await page.locator('#dialog').evaluate(el=>el.open),false);
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('tv-ultima')).feeding),true);
  // El nombre, los avisos y la simplificación pertenecen a cada plan.
  const exp=page.locator('#sec-export');
  await openExport();
  await exp.locator('#expname').fill('Ruta de control');
  await exp.locator('[data-exp="climbs"]').check();
  await exp.locator('[data-exp="wps"]').uncheck();
  await exp.locator('[data-expn="simp"]').selectOption('1000');
  const firstOptions=(await readPlan()).exp;
  assert.equal(firstOptions.simp,1000);
  assert.equal(firstOptions.name,'Ruta de control');
  assert.equal(firstOptions.climbs,true);
  assert.equal(firstOptions.wps,false);
  assert.equal(firstOptions.tomas,true);
  await back();
  const waterTabs=await board.locator('section:has(.pv-head[data-pv="f-paradas"]) .pv-links button').evaluateAll(nodes=>nodes.map(el=>el.dataset.pv));
  assert.deepEqual(waterTabs,['f-bidones','f-paradas','f-serv']);
  await board.locator('.pv-head[data-pv="tiempo"]').click();
  await openOldWeather(page);
  await page.locator('#sec-tiempo [data-act="retry"]').waitFor();
  assert.equal(await page.locator('#s1 .final-wind').count(),0);
  assert.ok(await page.locator('#s1 [data-k="luz"]').isVisible());
  await leaveOld(page);
  assert.match(await board.locator('[data-step="2"]').innerText(),/Sin datos|NO-GO/);
  const avit=page.locator('#sec-avit');
  await openFood();
  assert.equal(await avit.locator(':scope > .score').count(),1);
  assert.equal(await avit.locator('[data-official-only]').count(),0);
  assert.ok(await avit.locator('[data-pv="f-reparto"]').isVisible());
  assert.ok(await page.locator('#top [data-pv="f-tomas"]').isVisible());
  await leaveFood();
  // Se guarda el servicio, pero al activar modo oficial no se contabiliza su pausa ni su agua.
  await openStops();
  const stops=avit.locator(':scope > [data-sec="f-paradas"]');
  assert.equal(await top.locator('[data-sec="f-paradas"], [data-official-only], #stkm').count(),0);
  assert.equal(await avit.locator('.fsub-all').count(),0);
  assert.equal(await avit.locator('[data-official-only]').count(),1);
  assert.equal(await page.locator('#stkm').count(),1);
  assert.ok(await stops.evaluate(el=>el.open));
  assert.equal(await avit.locator(':scope > details.fsub').count(),1);
  assert.equal(await avit.locator('.score').count(),0);
  await stops.locator('[data-official-only]').check();
  await stops.locator('#stkm').fill('1; 2.125');
  await stops.locator('[data-act="st-add"]').click();
  assert.equal(await stops.locator('.official-stop').count(),2);
  assert.ok(await stops.locator('.wa-panel').isVisible());
  assert.equal(await stops.locator('.wa-panel [data-fuel="mlh"]').count(),0);
  const oldWater=(await readPlan()).fuel.mlh;
  const officialInput=stops.locator('[data-official-rate="officialMlh"]');
  await officialInput.fill('575');await officialInput.press('Tab');
  assert.equal((await readPlan()).fuel.officialMlh,575);
  assert.equal((await readPlan()).fuel.mlh,oldWater);
  assert.equal(await stops.locator('.wa-chosen .wa-rate').getAttribute('data-v'),'575');
  assert.equal(await avit.locator('.off-leg').count(),0);
  await leaveFood();
  await openFood();
  assert.equal(await avit.locator('.off-leg').count(),3);
  assert.equal(await avit.locator('[data-official-only]').count(),0);
  await leaveFood();
  await board.locator('[data-pv="roadbook"]').click();await page.locator('#race-mobile [data-rm-options]').click();await page.locator('#race-mobile [data-rm-link="roadbook"]').click();
  const legs=top.locator('.rb-official');
  await legs.locator('summary').click();
  assert.equal(await legs.locator('.off-leg').count(),3);
  await back();
  await openStops();
  assert.ok(await stops.locator('.official-panel').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  assert.equal((await readPlan()).fuel.officialOnly,true);
  const oldTotal=(await readPlan()).summary.total;
  const oldStop=Number(await stops.locator('[data-ststop]').first().inputValue());
  await stops.locator('[data-ststop]').first().fill(String(oldStop+3));
  await stops.locator('[data-ststop]').first().press('Tab');
  assert.ok(Math.abs((await readPlan()).summary.total-oldTotal-180000)<1000);
  while(await stops.locator('.official-stop [data-act="del-wp"]').count()) await stops.locator('.official-stop [data-act="del-wp"]').first().click();
  await stops.locator('[data-official-only]').uncheck();
  assert.equal((await readPlan()).fuel.officialOnly,false);
  assert.deepEqual(await top.locator('.pv-local button').evaluateAll(els=>els.map(e=>e.dataset.pv)),waterTabs);
  await page.locator('#homebtn').click();
  await page.locator('[data-act="example"]').click();
  await page.locator('[data-act="go"]').click();
  await confirmStrategy(page,{mode:'completa',undo:true});
  const newOptions=(await readPlan()).exp;
  assert.equal(newOptions.simp,0);
  assert.equal(newOptions.name,'');
  assert.equal(newOptions.climbs,true);
  assert.equal(newOptions.wps,true);
  assert.equal(newOptions.tomas,false);
  await board.locator('.pv-links [data-pv="f-bidones"]').click();await openOldWater(page);
  const bottles=avit;
  assert.ok(await bottles.locator('.wm-map.leaflet-container').isVisible());
  await bottles.locator('[data-act="feed-on"]').waitFor();
  assert.equal((await readPlan()).feeding,false);
  await bottles.locator('[data-act="feed-on"]').click();
  assert.equal((await readPlan()).feeding,true);
  assert.ok(await bottles.locator('[data-fuel="mlh"]').isVisible());
  await bottles.locator('[data-water-sweat]').selectOption('mediumHigh');
  assert.equal(await bottles.locator('[data-water-sweat]').inputValue(),'mediumHigh');
  await bottles.locator('[data-act="water-compare"]').click();
  const dryCompare=page.locator('#dialog[open] .wm-compare');
  assert.equal(await dryCompare.locator('.wa-table tbody tr').count(),3);
  assert.equal(await dryCompare.locator('[data-act="water-apply"],[data-act="water-profile-apply"]').count(),0);
  await dryCompare.locator('[data-act="close"]').first().click();
  await page.locator('#homebtn').click();
  await page.reload();
  await page.locator('[data-act="recent"]').click();
  await page.locator('[data-act="open-rec"][data-id="'+first.id+'"]').click();
  await top.locator('.dash-tac-btn').waitFor();
  assert.equal((await readPlan()).wps[0].name,'Bar de prueba');
  assert.deepEqual((await readPlan()).exp,firstOptions);
  await openExport();
  assert.equal(await exp.locator('#expname').inputValue(),'Ruta de control');
  await page.locator('#change').click();
  await page.locator('#dialog [data-act="fit-menu"]').click();
  const raceDownload=page.waitForEvent('download');
  await page.locator('#dialog [data-act="race-fit"]').click();
  const download=await raceDownload;
  assert.match(download.suggestedFilename(),/^Ruta-de-control-TV[0-9A-Z]{3}\.fit$/);
  const fit=await readFile(await download.path());
  const bytes=fit.buffer.slice(fit.byteOffset,fit.byteOffset+fit.byteLength);
  assert.ok(R.parseFIT(bytes).points.length>1000);
  assert.throws(()=>R.parseRideFIT(bytes),/trayecto/);
  await context.close();
  console.log('Mapa, servicio guardado, secciones independientes y recuperación de ruta comprobados en Chrome.');

  // Retrasar el tiempo y la altitud a propósito. Volver a Inicio debe cancelar
  // ambas consultas. Un fallo tardío no puede modificar la siguiente ruta.
  const late=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
  const bike=await late.newPage(), errors=[];
  bike.on('pageerror',err=>errors.push(err.message));
  await bike.route('**/*',r=>r.request().url().startsWith(origin)?r.continue():r.abort());
  // Simular una futura ficha sin abrir la tienda real y compartir con el selector del sistema.
  const storeId='e581d7d4-a079-4bb7-ab62-ec142169f874';
  await bike.route('**/config.js',r=>r.fulfill({contentType:'text/javascript',body:`export const PACING_URL=null, GARMIN_STORE_ID='${storeId}';`}));
  await bike.addInitScript(()=>{
    Object.defineProperties(navigator,{
      canShare:{value:({files})=>files.length===1 && files[0].name.endsWith('.fit')},
      share:{value:async({files})=>{
        if(window.failShare)throw new DOMException('Prueba',window.failShare);
        window.sent=files[0];
      }}
    });
    const request=window.fetch;
    window.pending=[];
    window.fetch=(url,options)=>{
      if(!String(url).startsWith('https://api.open-meteo.com/v1/'))return request(url,options);
      return new Promise((resolve,reject)=>window.pending.push({url,signal:options?.signal,resolve,reject}));
    };
  });
  await bike.goto(origin);
  await bike.locator('[data-act="hub-race"]').click();
  assert.equal(await bike.locator('.garmin-store').getAttribute('href'),'https://apps.garmin.com/apps/'+storeId);
  assert.doesNotMatch(await bike.locator('.garmin-field').textContent(),/En pruebas|técnicas por USB/);
  await bike.locator('#dialog [data-act="close"]').click();
  const plain=gpx.replace(/<ele>[^<]+<\/ele>/g,'');
  await bike.locator('#file').setInputFiles({name:'llano.gpx',mimeType:'application/gpx+xml',buffer:Buffer.from(plain)});
  await bike.locator('[data-act="go"]').click();
  await confirmStrategy(bike);
  await bike.waitForFunction(()=>window.pending.length>=2);
  await bike.locator('#homebtn').click();
  assert.ok(await bike.evaluate(()=>window.pending.every(item=>item.signal?.aborted)));
  await bike.evaluate(()=>window.pending.splice(0).forEach(item=>item.reject(Error('Petición anterior'))));
  await bike.locator('[data-act="example"]').click();
  await bike.locator('[data-act="go"]').click();
  await confirmStrategy(bike);
  await bike.locator('#change').click();
  await bike.locator('#dialog [data-act="race-open"]').click();
  const code=bike.locator('#race-code-text'), before=await code.inputValue();
  await bike.evaluate(()=>{
    const call=window.pending.find(item=>item.url.includes('/forecast?'));
    const params=new URL(call.url).searchParams;
    const time=Array.from({length:96},(_,i)=>Date.parse(params.get('start_date'))/1000+3600*i);
    const hourly={time};
    for (const k of params.get('hourly').split(',')) hourly[k]=time.map(()=>k==='wind_speed_10m'?25:k==='temperature_2m'?16:0);
    call.resolve(new Response(JSON.stringify(params.get('latitude').split(',').map(()=>({hourly})))));
  });
  await bike.locator('.race-update').waitFor();
  assert.equal(await code.inputValue(),before);
  await bike.locator('[data-act="race-back"]').click();
  await bike.locator('[data-act="fit-menu"]').click();
  assert.ok(await bike.locator('.fit-dlg .race-update').isVisible());
  assert.equal(await bike.locator('.fit-dlg .btn',{hasText:'Descargar FIT'}).count(),1);
  const send=bike.locator('[data-act="race-share"]'), next=bike.locator('#dialog .garmin-next');
  const plans=()=>bike.evaluate(async()=>(await (await import('./analytics-store.js')).all('plans')).map(p=>p.raceId));
  const {decodeRacePlan}=await import('../race-plan.js'), oldId=decodeRacePlan(before).id;
  await bike.evaluate(()=>window.failShare='AbortError');
  await send.click();
  assert.equal(await next.isVisible(),false);
  await bike.evaluate(()=>window.failShare='NotAllowedError');
  await send.click();
  assert.match(await next.textContent(),/Pulsa Descargar FIT/);
  assert.deepEqual(await plans(),[]);
  await bike.evaluate(()=>window.failShare=null);
  await send.click();
  assert.match(await next.textContent(),/Comprueba/);
  await bike.waitForFunction(async()=>(await (await import('./analytics-store.js')).all('plans')).length>0);
  // El viento cambió el horario: el FIT sale con el Planner actual y avisa de copiar los códigos.
  assert.match(await bike.locator('.fit-dlg .race-update:visible').textContent(),/vuelve a copiar los dos códigos/);
  const [newId]=await plans();
  assert.notEqual(newId,oldId);
  const fitReady=bike.waitForEvent('download');
  await bike.locator('[data-act="race-fit"]').click();
  const frozen=await fitReady;
  assert.equal(await bike.evaluate(()=>window.sent.name),frozen.suggestedFilename());
  assert.ok(frozen.suggestedFilename().includes('TV'+newId));
  assert.deepEqual(Buffer.from(await bike.evaluate(async()=>Array.from(new Uint8Array(await window.sent.arrayBuffer())))),await readFile(await frozen.path()));
  await bike.locator('.fit-dlg [data-act="llevar"]').click();
  await bike.locator('[data-act="race-open"]').click();
  assert.equal(decodeRacePlan(await code.inputValue()).id,newId);
  assert.notEqual(await code.inputValue(),before);
  assert.equal(await bike.locator('.race-update').isVisible(),false);
  await bike.locator('#dialog [data-act="close"]').click();
  await bike.locator('#homebtn').click();
  await bike.locator('[data-act="recent"]').click();
  await bike.locator('#dialog [data-act="lib-options"]').first().click();
  bike.once('dialog',d=>d.accept());
  await bike.locator('#dialog [data-act="lib-delete"]').first().click();
  await bike.locator('#dialog [data-act="close"]').click();
  assert.equal(await bike.locator('.welcome [data-act="resume"]').count(),0);
  assert.ok(await bike.locator('.hub-modules [data-act="file"]').isVisible());
  assert.deepEqual(errors,[]);
  await late.close();
  console.log('Cambio de ruta, cancelación de solicitudes y actualización del plan comprobados.');

  // Ejercicio real de la biblioteca: seleccionar, duplicar, exportar y
  // recuperar en otro perfil de navegador. Los datos no salen del navegador.
  const sourceCtx=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
  const src=await sourceCtx.newPage();
  await src.route('**/*',r=>r.request().url().startsWith(origin)?r.continue():r.abort());
  await src.goto(origin);
  await src.locator('[data-act="example"]').click();
  await src.locator('[data-act="go"]').click();
  await confirmStrategy(src);
  await src.locator('#menubtn').click();
  await src.locator('#menu [data-act="deadlines"]').click();
  const deadline=src.locator('#dialog .deadline-dlg');
  await deadline.waitFor();
  const goal=await src.evaluate(()=>{
    const p=JSON.parse(localStorage.getItem('tv-ultima')),d=new Date(p.start+p.summary.total+3600000);
    return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16);
  });
  await deadline.locator('#deadline-goal').fill(goal);
  await deadline.locator('[data-act="deadline-goal"]').click();
  assert.match(await deadline.locator('.deadline-list').textContent(),/Meta/);
  await deadline.locator('[data-act="close"]').click();
  await src.locator('#top .deadline-compact').waitFor();
  await src.locator('#homebtn').click();
  await src.locator('[data-act="recent"]').click();
  const library=src.locator('#dialog .library-dlg');
  await src.evaluate(async()=>{const db=await import('./analytics-store.js');for(const t of ['routes','strategies']){const [r]=await db.all(t);await db.put(t,{...r,id:'copia',...(r.name?{name:r.name+' · copia'}:{})});}});
  await src.reload();
  await src.locator('[data-act="recent"]').click();
  await src.waitForFunction(()=>document.querySelectorAll('#dialog .recent-list > li').length===2);
  await library.locator('#lib-search').fill('copia');
  assert.equal(await library.locator('.recent-list > li').count(),1);
  await library.locator('#lib-search').fill('');
  await library.locator('.library-backup summary').click();
  const getBackup=src.waitForEvent('download');
  await library.locator('[data-act="backup-export"]').click();
  const backup=await readFile(await (await getBackup).path());
  const contents=R.readProjectBackup(backup.toString('utf8'));
  assert.equal(contents.routes.length,2);
  assert.equal(contents.strategies.length,2);
  assert.ok(contents.strategies.every(p=>Number.isFinite(p.arrivalGoal)));
  await sourceCtx.close();

  const targetCtx=await browser.newContext({viewport:{width:320,height:844},serviceWorkers:'block'});
  const dst=await targetCtx.newPage(), backupErrors=[];
  dst.on('pageerror',err=>backupErrors.push(err.message));
  await dst.route('**/*',r=>r.request().url().startsWith(origin)?r.continue():r.abort());
  await dst.goto(origin);
  await dst.locator('[data-act="recent"]').click();
  const dstLib=dst.locator('#dialog .library-dlg');
  const input={name:'copia.json',mimeType:'application/json',buffer:backup};
  await dstLib.locator('#backup-file').setInputFiles(input);
  await dst.waitForFunction(()=>document.querySelectorAll('#dialog .recent-list > li').length===2);
  await dstLib.locator('#backup-file').setInputFiles(input);
  await dst.getByText('Importadas 0 rutas y 0 actividades.',{exact:false}).waitFor();
  assert.equal(await dstLib.locator('.recent-list > li').count(),2);
  await dstLib.locator('[data-act="close"]').click();
  await dst.reload();
  await dst.locator('[data-act="recent"]').click();
  await dst.waitForFunction(()=>document.querySelectorAll('#dialog .recent-list > li').length===2);
  await dstLib.locator('[data-act="open-rec"]').first().click();
  await dst.locator('#top .deadline-compact').waitFor();
  assert.deepEqual(backupErrors,[]);
  await targetCtx.close();
  console.log('Biblioteca, horarios objetivo y copia privada comprobados en dos perfiles.');


  // Dos dispositivos independientes: la nube es un servidor simulado, no una
  // cuenta real. Comprobar consentimiento, transferencia y conflicto de edición.
  const cloudOrigin='https://tvtest.supabase.co', cloudCalls=[], cloudErrors=[], cloudFullReads=[];
  let cloudRow=null;
  const riderRows=new Map();
  async function cloudPage(width,{beta=false,allowed=true,publicRegistration=false}={}){
    const ctx=await browser.newContext({viewport:{width,height:844},serviceWorkers:'block'});
    const p=await ctx.newPage();
    p.on('pageerror',e=>cloudErrors.push(e.message));
    p.on('dialog',d=>d.accept(d.type()==='prompt'?(width===390?'Edición móvil':'Edición ordenador'):undefined));
    await p.route('**/*',async r=>{
      const req=r.request(),u=new URL(req.url()),method=req.method();
      if(u.origin===origin)return r.continue();
      if(u.origin!==cloudOrigin)return r.abort();
      const headers={'access-control-allow-origin':'*','access-control-allow-headers':'apikey,authorization,content-type,prefer','access-control-allow-methods':'GET,POST,PATCH,DELETE,OPTIONS'};
      const reply=(status,data)=>r.fulfill({status,headers,contentType:'application/json',...(data===undefined?{}:{body:JSON.stringify(data)})});
      if(method==='OPTIONS')return reply(204);
      cloudCalls.push(method+' '+u.pathname);
      if(u.pathname==='/auth/v1/otp'){assert.equal(req.postDataJSON().create_user,publicRegistration);return reply(200,{});}
      if(u.pathname==='/auth/v1/verify'){const email=req.postDataJSON().email;return reply(200,{user:{id:email==='other@example.test'?'bbbbbbbb-cccc-4ddd-8eee-ffffffffffff':'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee',email},access_token:'access',refresh_token:'refresh',expires_in:3600});}
      if(u.pathname==='/auth/v1/token')return reply(200,{user:{id:'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee',email:'fixture@example.test'},access_token:'access',refresh_token:'refresh2',expires_in:3600});
      if(u.pathname==='/auth/v1/logout')return reply(204);
      if(u.pathname==='/rest/v1/tactikvelo_beta_members')return reply(200,allowed?[{owner:'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee'}]:[]);
      if(req.headers().authorization!=='Bearer access')return reply(401,{});
      if(u.pathname==='/rest/v1/rpc/tactikvelo_sync_write_v2'&&method==='POST'){
        const body=req.postDataJSON();
        if(body.expected_revision===null&&body.expected_generation===null){
          if(cloudRow)return reply(200,[]);
          cloudRow={owner:'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee',revision:1,generation:'11111111-2222-4333-8444-555555555555',snapshot:body.new_snapshot,updated_at:new Date().toISOString()};
        }else{
          if(!cloudRow||cloudRow.revision!==body.expected_revision||cloudRow.generation!==body.expected_generation)return reply(200,[]);
          cloudRow={...cloudRow,revision:cloudRow.revision+1,snapshot:body.new_snapshot,updated_at:new Date().toISOString()};
        }
        return reply(200,[{revision:cloudRow.revision,generation:cloudRow.generation}]);
      }
      if(u.pathname==='/rest/v1/rpc/tactikvelo_sync_delta_v3'&&method==='POST'){
        const body=req.postDataJSON();
        if(!cloudRow||cloudRow.revision!==body.expected_revision||cloudRow.generation!==body.expected_generation)return reply(200,[]);
        const snapshot={...cloudRow.snapshot,created:body.delta.created};
        for(const [field,g] of Object.entries(body.delta.groups)){
          const key=r=>JSON.stringify(field==='calibration'?[r.key,r.id]:[r.id]);
          const removed=new Set(g.remove.map(k=>JSON.stringify(k)));
          snapshot[field]=snapshot[field].filter(r=>!removed.has(key(r))).concat(g.upsert);
        }
        cloudRow={...cloudRow,revision:cloudRow.revision+1,snapshot,updated_at:new Date().toISOString()};
        return reply(200,[{revision:cloudRow.revision,generation:cloudRow.generation}]);
      }
      if(u.pathname==='/rest/v1/tactikvelo_rider_v1'){
        const body=method==='POST'||method==='PATCH'?req.postDataJSON():null;
        const id=method==='POST'?body.owner:u.searchParams.get('owner')?.slice(3);
        const row=riderRows.get(id);
        if(method==='GET')return reply(200,row?[{revision:row.revision,garage:row.garage}]:[]);
        if(method==='POST'){
          if(row)return reply(409,{});
          riderRows.set(id,body);return reply(201,[{revision:body.revision}]);
        }
        if(!row||u.searchParams.get('revision')!=='eq.'+row.revision)return reply(200,[]);
        if(method==='PATCH'){riderRows.set(id,{...row,...body});return reply(200,[{revision:body.revision}]);}
        if(method==='DELETE'){riderRows.delete(id);return reply(200,[{revision:row.revision}]);}
        return reply(400,{});
      }
      if(u.pathname!=='/rest/v1/tactikvelo_sync_v1')return reply(401,{});
      if(method==='GET'){
        if(u.searchParams.get('select')?.includes('snapshot'))cloudFullReads.push(width);
        return reply(200,cloudRow?[u.searchParams.get('select')==='revision,generation'?{revision:cloudRow.revision,generation:cloudRow.generation}:cloudRow]:[]);
      }
      if(method==='DELETE'){if(!cloudRow||u.searchParams.get('revision')!=='eq.'+cloudRow.revision||u.searchParams.get('generation')!=='eq.'+cloudRow.generation)return reply(200,[]);const removed=cloudRow;cloudRow=null;return reply(200,[{revision:removed.revision,generation:removed.generation}]);}
      return reply(400,{});
    });
    await p.route('**/config.js',r=>r.fulfill({contentType:'text/javascript',body:"export const PACING_URL=null,GARMIN_STORE_ID=null,SUPABASE_SYNC={url:'https://tvtest.supabase.co',publishableKey:'sb_publishable_fixture',revisionGuard:'v1',"+(publicRegistration?'beta:false':beta?"beta:true,incrementalSync:'v1'":'pilot:true')+"};"}));
    await p.goto(origin);
    return {ctx,p};
  }
  async function openCloud(p){
    await p.locator('[data-act="recent"]').click();
    await p.locator('#dialog [data-act="cloud-open"]').click();
  }
  async function cloudLogin(p){
    await openCloud(p);
    await p.locator('#cloud-mail').fill('fixture@example.test');
    await p.locator('[data-act="cloud-code"]').click();
    await p.locator('#cloud-otp').fill('01234567');
    await p.locator('[data-act="cloud-verify"]').click();
    await p.getByText('Sesión iniciada.',{exact:false}).waitFor();
    assert.ok(await p.getByRole('button',{name:'Activar sincronización'}).isVisible());
  }
  async function syncNow(p){
    await p.locator('[data-act="cloud-sync"]').click();
    await p.getByRole('status').filter({hasText:'Biblioteca sincronizada.'}).waitFor();
  }
  const ca=await cloudPage(390);
  await ca.p.locator('[data-act="example"]').click();
  await ca.p.locator('[data-act="go"]').click();
  await confirmStrategy(ca.p);
  await ca.p.locator('#homebtn').click();
  assert.equal(cloudCalls.length,0);
  await cloudLogin(ca.p);
  assert.ok(await ca.p.getByRole('button',{name:'Comprobar renovación de sesión'}).isVisible());
  await ca.p.locator('[data-act="cloud-renew-test"]').click();
  await ca.p.getByRole('status').filter({hasText:'Renovación de sesión validada.'}).waitFor();
  assert.ok(cloudCalls.includes('POST /auth/v1/token'));
  assert.equal(cloudCalls.filter(x=>/^POST \/rest\//.test(x)).length,0);
  await syncNow(ca.p);
  assert.equal(cloudRow.snapshot.routes.length,1);
  assert.equal(cloudRow.snapshot.strategies.length,1);
  // Actualizar de una versión anterior: la primera revisión debe volver
  // a leerse completa antes de confiar en la garantía de inmutabilidad.
  await ca.p.evaluate(async()=>{
    const db=await import('./analytics-store.js'),id='aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee';
    const meta=await db.get('syncmeta',id);delete meta.guarded;await db.put('syncmeta',meta);
  });
  const firstGuardRead=cloudFullReads.length;
  await syncNow(ca.p);
  assert.equal(cloudFullReads.length,firstGuardRead+1);
  assert.equal(cloudRow.revision,1);
  const cb=await cloudPage(320);
  await cloudLogin(cb.p);
  await syncNow(cb.p);
  const stored=()=>cb.p.evaluate(async()=>await (await import('./analytics-store.js')).all('routes'));
  assert.equal((await stored()).length,1);
  assert.equal((await stored())[0].id,cloudRow.snapshot.routes[0].id);
  assert.equal(cloudRow.revision,1);
  async function rename(p){
    await p.locator('#dialog [data-act="recent"]').click();
    await p.locator('#dialog [data-act="lib-options"]').first().click();
    await p.locator('#dialog [data-act="lib-rename"]').first().click();
    await p.locator('#dialog [data-act="cloud-open"]').click();
  }
  await rename(ca.p);
  await rename(cb.p);
  const readsBefore=cloudFullReads.length;
  await syncNow(ca.p);
  assert.equal(cloudFullReads.length,readsBefore,'una edición local sobre revisión conocida no descarga la biblioteca');
  assert.equal(cloudRow.snapshot.routes[0].name,'Edición móvil');
  await cb.p.locator('[data-act="cloud-sync"]').click();
  await cb.p.locator('.cloud-conflict').waitFor();
  assert.ok(cloudFullReads.length>readsBefore,'si otro equipo ha cambiado la revisión, descargar y resolver conflicto');
  assert.equal((await stored())[0].name,'Edición ordenador');
  assert.equal(cloudRow.snapshot.routes[0].name,'Edición móvil');
  await cb.p.locator('[data-act="cloud-remote"]').click();
  await cb.p.getByRole('status').filter({hasText:'Biblioteca sincronizada.'}).waitFor();
  assert.equal((await stored())[0].name,'Edición móvil');
  assert.equal(cloudRow.revision,2);
  // Cerrar sesión y entrar con otra cuenta en el mismo perfil no debe
  // transmitir los recorridos de la cuenta anterior.
  await cb.p.locator('[data-act="cloud-logout"]').click();
  await cb.p.getByText('Sesión cerrada.',{exact:false}).waitFor();
  const beforeOther=cloudCalls.filter(x=>x.includes('/rest/')).length;
  await cb.p.locator('#cloud-mail').fill('other@example.test');
  await cb.p.locator('[data-act="cloud-code"]').click();
  await cb.p.locator('#cloud-otp').fill('123456');
  await cb.p.locator('[data-act="cloud-verify"]').click();
  await cb.p.getByRole('status').filter({hasText:'Esta biblioteca pertenece a otra cuenta'}).waitFor();
  assert.equal(await cb.p.locator('[data-act="cloud-sync"]').count(),0);
  assert.equal(await cb.p.locator('[data-act="cloud-logout"]').count(),0);
  assert.equal(cloudCalls.filter(x=>x.includes('/rest/')).length,beforeOther);
  assert.equal((await stored())[0].name,'Edición móvil');
  assert.equal(cloudRow.revision,2);
  // Volver a la cuenta original mantiene el vínculo y permite continuar.
  await cb.p.locator('#cloud-mail').fill('fixture@example.test');
  await cb.p.locator('[data-act="cloud-code"]').click();
  await cb.p.locator('#cloud-otp').fill('123456');
  await cb.p.locator('[data-act="cloud-verify"]').click();
  await cb.p.getByText('Sesión iniciada.',{exact:false}).waitFor();
  await cb.p.locator('[data-act="cloud-sync"]').click();
  await cb.p.getByRole('status').filter({hasText:'Biblioteca al día.'}).waitFor();
  await ca.p.locator('[data-act="cloud-pause"]').click();
  await cb.p.locator('[data-act="cloud-pause"]').click();
  await cb.p.locator('.cloud-manage summary').click();
  await cb.p.locator('[data-act="cloud-erase"]').click();
  await cb.p.getByRole('status').filter({hasText:'Copia de nube eliminada.'}).waitFor();
  assert.equal(cloudRow,null);
  assert.equal((await stored()).length,1);
  // El otro navegador detecta la eliminación sin perder datos, incluso al cerrar el menú.
  await ca.p.locator('[data-act="cloud-sync"]').click();
  await ca.p.getByRole('status').filter({hasText:'La copia de nube fue eliminada o recreada.'}).waitFor();
  assert.equal(cloudRow,null);
  await ca.p.locator('#dialog [data-act="recent"]').click();
  await ca.p.locator('#dialog [data-act="cloud-open"]').click();
  await ca.p.getByRole('button',{name:'Recuperar copia de nube'}).waitFor();
  assert.equal(cloudRow,null);
  await syncNow(ca.p);
  assert.equal(cloudRow.snapshot.routes.length,1);
  assert.equal(cloudRow.snapshot.routes[0].name,'Edición móvil');
  await ca.p.locator('[data-act="cloud-pause"]').click();
  await ca.p.locator('.cloud-manage summary').click();
  await ca.p.locator('[data-act="cloud-erase"]').click();
  await ca.p.getByRole('status').filter({hasText:'Copia de nube eliminada.'}).waitFor();
  assert.equal(cloudRow,null);
  assert.deepEqual(cloudErrors,[]);
  await ca.ctx.close();await cb.ctx.close();
  // La beta no limita a la ruta de ejemplo y comprueba la lista del servidor.
  const beta=await cloudPage(390,{beta:true});
  await beta.p.locator('[data-act="example"]').click();
  await beta.p.locator('[data-act="go"]').click();
  await confirmStrategy(beta.p);
  await beta.p.locator('#homebtn').click();
  // Nueve rutas preparadas más la ruta de ejemplo: no confundir la caché de recientes con la biblioteca completa.
  const scheduled=Array.from({length:9},(_,i)=>({id:'scheduled-'+i,name:'Próxima '+(i+1),at:Date.now()+i,pts:[[41+i*.01,1,100],[41.001+i*.01,1.01,105]]}));
  const scheduledBackup={format:'tactikvelo-backup',version:1,created:Date.now(),routes:scheduled,strategies:scheduled.map((r,i)=>({id:r.id,start:Date.now()+(i+1)*86400000,stage:'plan',pace:{profile:'road_endurance'},wps:[]})),plans:[],reports:[],calibration:[]};
  await beta.p.locator('[data-act="recent"]').click();
  await beta.p.locator('#backup-file').setInputFiles({name:'proximas.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(scheduledBackup))});
  await beta.p.locator('#dialog .library-count').filter({hasText:'10 rutas guardadas'}).waitFor();
  await beta.p.locator('#dialog [data-act="close"]').click();
  const garageFixture={rider:{ftp:245,mass:68.5},bikes:[{id:'b-road',name:'Bicicleta prueba',profile:'road_aero',subtype:'Aero',mass:8.1,ftp:null,tires:''}],defaultId:'b-road'};
  await beta.p.evaluate(g=>localStorage.setItem('tv-rider-garage-v1',JSON.stringify(g)),garageFixture);
  await cloudLogin(beta.p);
  assert.ok(await beta.p.getByText('Beta privada',{exact:true}).isVisible());
  assert.equal(await beta.p.locator('[data-act="cloud-renew-test"]').count(),0);
  await syncNow(beta.p);
  assert.equal(cloudRow.snapshot.routes.length,10);
  assert.deepEqual(riderRows.get('aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee')?.garage,garageFixture);
  assert.equal(cloudRow.snapshot.strategies.length,10);
  assert.ok(cloudRow.snapshot.routes.every(r=>r.id!=='tv-pilot-v48-example'));
  const deltaBefore=cloudCalls.filter(x=>x.includes('delta_v3')).length;
  const beforeIDs=cloudRow.snapshot.routes.map(r=>r.id).sort();
  await rename(beta.p);
  await syncNow(beta.p);
  assert.equal(cloudCalls.filter(x=>x.includes('delta_v3')).length,deltaBefore+1,'edición de biblioteca extensa envía solo registros cambiados');
  assert.deepEqual(cloudRow.snapshot.routes.map(r=>r.id).sort(),beforeIDs);
  assert.equal(cloudRow.snapshot.strategies.length,10);
  assert.ok(cloudRow.snapshot.routes.some(r=>r.name==='Edición móvil'));
  const betaReader=await cloudPage(320,{beta:true});
  await cloudLogin(betaReader.p);
  const capacity=betaReader.p.locator('.cloud-capacity');
  const meter=capacity.getByRole('progressbar',{name:'Espacio de sincronización utilizado'});
  await meter.waitFor({state:'visible'});
  assert.match(await capacity.locator('b').innerText(),/\/ 48 MiB$/);
  const localBefore=Number(await meter.getAttribute('value'));
  assert.ok(localBefore>=0&&localBefore<1);
  await betaReader.p.getByText('Mis datos y privacidad',{exact:true}).click();
  assert.ok(await betaReader.p.getByRole('button',{name:'Descargar copia local',exact:true}).isVisible());
  assert.ok(await betaReader.p.getByRole('link',{name:'Privacidad y solicitud de eliminación de cuenta'}).isVisible());
  await syncNow(betaReader.p);
  assert.deepEqual(await betaReader.p.evaluate(()=>JSON.parse(localStorage.getItem('tv-rider-garage-v1'))),garageFixture);
  await betaReader.p.waitForFunction(before=>Number(document.querySelector('.cloud-capacity progress')?.value)>before,localBefore);
  assert.match(await capacity.locator('b').innerText(),/\/ 48 MiB$/);
  await betaReader.p.locator('#dialog [data-act="recent"]').click();
  await betaReader.p.locator('#dialog .library-count').filter({hasText:'10 rutas guardadas'}).waitFor();
  assert.equal(await betaReader.p.locator('#dialog .recent-list > li').count(),10);
  await betaReader.p.locator('#dialog [data-act="close"]').click();
  await betaReader.p.reload();
  assert.deepEqual(await betaReader.p.evaluate(()=>JSON.parse(localStorage.getItem('tv-rider-garage-v1'))),garageFixture);
  await betaReader.p.locator('[data-act="recent"]').click();
  await betaReader.p.locator('#dialog .library-count').filter({hasText:'10 rutas guardadas'}).waitFor();
  assert.equal(await betaReader.p.locator('#dialog .recent-list > li').count(),10);
  await betaReader.ctx.close();
  await beta.p.locator('[data-act="cloud-pause"]').click();
  await beta.p.locator('.cloud-manage summary').click();
  await beta.p.locator('[data-act="cloud-erase"]').click();
  await beta.p.getByRole('status').filter({hasText:'Copia de nube eliminada.'}).waitFor();
  await beta.ctx.close();
  const denied=await cloudPage(320,{beta:true,allowed:false});
  await openCloud(denied.p);
  await denied.p.locator('#cloud-mail').fill('fixture@example.test');
  await denied.p.locator('[data-act="cloud-code"]').click();
  await denied.p.locator('#cloud-otp').fill('01234567');
  await denied.p.locator('[data-act="cloud-verify"]').click();
  await denied.p.getByRole('status').filter({hasText:'no está autorizada'}).waitFor();
  assert.equal(await denied.p.locator('[data-act="cloud-sync"]').count(),0);
  assert.equal(cloudRow,null);
  await denied.ctx.close();
  // El registro público se puede iniciar directamente desde Inicio y no consulta la lista beta.
  const publicUser=await cloudPage(390,{publicRegistration:true});
  const betaChecks=cloudCalls.filter(x=>x.includes('tactikvelo_beta_members')).length;
  const account=publicUser.p.locator('header.top #accountbtn');
  const accountLayout=async()=>{
    assert.ok(await account.isVisible());
    assert.equal(await publicUser.p.locator('#main [data-act="cloud-open"]').count(),0);
    assert.ok(await publicUser.p.locator('header.top').evaluate(h=>{
      const rects=[...h.querySelectorAll('.brandstatic .word,.brandstatic .app-version,#menubtn .word,#homebtn,#change,#accountbtn')]
        .map(el=>el.getBoundingClientRect()).filter(r=>r.width);
      return rects.every((r,i)=>r.left>=0&&r.right<=innerWidth&&(!i||r.left>=rects[i-1].right));
    }));
  };
  await account.waitFor();
  await accountLayout();
  await publicUser.p.getByRole('button',{name:/Entrar o crear cuenta/}).click();
  assert.ok(await publicUser.p.locator('.cloud-dlg a[href="privacy.html"]').isVisible());
  await publicUser.p.locator('#cloud-mail').fill('other@example.test');
  await publicUser.p.locator('[data-act="cloud-code"]').click();
  await publicUser.p.locator('#cloud-otp').fill('01234567');
  await publicUser.p.locator('[data-act="cloud-verify"]').click();
  await publicUser.p.getByRole('status').filter({hasText:'Sesión iniciada.'}).waitFor();
  assert.ok(await publicUser.p.getByRole('button',{name:'Activar sincronización'}).isVisible());
  assert.equal(cloudCalls.filter(x=>x.includes('tactikvelo_beta_members')).length,betaChecks);
  assert.equal(cloudRow,null);
  assert.equal(await account.getAttribute('data-state'),'paused');
  assert.ok(!(await account.innerText()).includes('@'));
  const closeAccount=()=>publicUser.p.locator('.cloud-dlg [data-act="close"]').click();
  await closeAccount();
  assert.ok(await publicUser.p.locator('#dialog').isHidden());
  await publicUser.p.locator('[data-act="example"]').click();
  await publicUser.p.locator('[data-act="go"]').click();
  await confirmStrategy(publicUser.p);
  await publicUser.p.locator('#homebtn').waitFor();
  for(const width of [320,360,390,412,768]){
    await publicUser.p.setViewportSize({width,height:844});
    await accountLayout();
    assert.ok(await publicUser.p.locator('header.top.plan-header').evaluate(h=>{
      const buttons=[...h.querySelectorAll('#homebtn,#change,#accountbtn')];
      const rects=buttons.map(b=>b.getBoundingClientRect()),radii=buttons.map(b=>getComputedStyle(b).borderRadius);
      const avatar=h.querySelector('.account-avatar');
      return rects.length===3&&rects.every(r=>r.width===44&&r.height===44)&&radii.every(r=>r===radii[0]&&parseFloat(r)<=4)&&parseFloat(getComputedStyle(avatar).borderRadius)<=4;
    }),'Inicio, compartir y cuenta con tres cuadrados iguales');
  }
  await account.click();
  assert.equal(await publicUser.p.locator('[data-act="cloud-sync"]').count(),0);
  await closeAccount();
  assert.ok(await publicUser.p.locator('#homebtn').isVisible());
  await account.click();
  await publicUser.p.locator('[data-act="cloud-home"]').click();
  await publicUser.p.locator('.welcome-resume').waitFor();
  assert.ok(await publicUser.p.locator('.cloud-dlg [data-act="cloud-sync"]').isVisible());
  assert.equal(cloudRow,null);
  await syncNow(publicUser.p);
  assert.equal(await account.getAttribute('data-state'),'auto');
  assert.equal(cloudRow.snapshot.routes.length,1);
  await publicUser.p.locator('[data-act="cloud-pause"]').click();
  assert.equal(await account.getAttribute('data-state'),'paused');
  await publicUser.p.locator('[data-act="cloud-logout"]').click();
  await publicUser.p.locator('#cloud-mail').waitFor();
  assert.equal(await account.getAttribute('data-state'),'guest');
  await publicUser.ctx.close();
  assert.deepEqual(cloudErrors,[]);
  console.log('Sincronización: consentimiento, transferencia y conflicto comprobados con servidor simulado.');

} finally {
  await browser?.close();
  await new Promise(r=>server.close(r));
}
