import {confirmStrategy} from './strategy-flow.mjs';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve, sep } from 'node:path';
import { chromium } from 'playwright';
import { decodeRacePlan } from '../race-plan.js';
import { decodeDisplay } from '../display-studio.js';

const root=resolve(import.meta.dirname,'..'), base='http://localhost/TactikVelo/';
const gpx=await readFile(resolve(root,'ejemplo.gpx'),'utf8');
const points=gpx.match(/<trkpt [^>]+>.*?<\/trkpt>/g);
const browser=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{channel:'chrome'});
try {
  for(const width of [320,390]){
    const page=await browser.newPage({viewport:{width,height:844},serviceWorkers:'block'});
    page.setDefaultTimeout(7500);
    const errors=[];
    page.on('pageerror',err=>{errors.push(err.message);console.error(err.message);});
    await page.route('**/*',r=>{
      const url=r.request().url();
      if(!url.startsWith(base))return r.abort();
      const file=resolve(root,url.slice(base.length)||'index.html');
      return file.startsWith(root+sep)?r.fulfill({path:file}):r.abort();
    });
    await page.addInitScript(()=>{
      window.writes=[];
      // La prueba exige la ruta de portapapeles. Chrome en Windows también ofrece el selector nativo.
      Object.defineProperty(navigator,'share',{configurable:true,value:undefined});
      Object.defineProperty(navigator,'clipboard',{value:{async writeText(text){
        if(window.denyCopy)throw new DOMException('Permiso denegado','NotAllowedError');
        window.writes.push(text);
      }}});
    });
    await page.goto(base);
    const dialog=page.locator('#dialog[open]');
    const act=(name,owner=dialog)=>owner.locator('[data-act="'+name+'"]').click();
    const current=()=>page.evaluate(()=>JSON.parse(localStorage['tv-ultima']));

    // Los valores esperados salen de la preparación real, antes de abrir Mis rutas.
    async function prepare(name,size,terrain){
      // La ruta sin cotas tampoco recibe datos de terreno por red en esta prueba.
      const segment=points.slice(0,size).join('');
      const sample=gpx.replace(/<name>.*?<\/name>/,'<name>'+name+'</name>')
        .replace(/<trkseg>[\s\S]*?<\/trkseg>/,'<trkseg>'+(terrain?segment:segment.replace(/<ele>.*?<\/ele>/g,''))+'</trkseg>');
      await page.locator('#file').setInputFiles({name:name+'.gpx',mimeType:'application/gpx+xml',buffer:Buffer.from(sample)});
      await act('go',page);
      await confirmStrategy(page);
      await page.locator('#change').click();
      await act('race-open');
      await dialog.locator('.rd-step[data-step="2"]').click();
      await dialog.locator('.studio-more > summary').click();
      assert.equal(await dialog.locator('#studio-device,#studio-terrain-format,#studio-version').count(),0);
      assert.match(await dialog.locator('#studio-terrain-note').textContent(),terrain?/TD2/:/TD1/);
      const plan=await dialog.locator('#race-code-text').inputValue();
      const display=await dialog.locator('#studio-code').inputValue();
      const decoded=decodeRacePlan(plan);
      assert.ok(display.startsWith((terrain?'TD2':'TD1')+decoded.id));
      const screen=decodeDisplay(display,decoded);
      assert.equal(screen.requiredVersion,66);
      assert.equal(!!screen.terrain,terrain);
      assert.equal(screen.view.autoClimb,true);
      const {id}=await current();
      // Esperar a que termine la escritura de IndexedDB antes de recargar.
      assert.deepEqual(await page.evaluate(async id=>{
        const saved=await (await import('./race-event.js')).savedRace(id);
        return [saved.plan.code,saved.transfer.code];
      },id),[plan,display]);
      await act('close');
      return {id,plan,display};
    }
    const first=await prepare('Volta als Secans',1450,true);
    await page.locator('#homebtn').click();
    const homeCode=page.locator('.hm-plan .hm-reference b');
    assert.equal(await homeCode.innerText(),'TV'+decodeRacePlan(first.plan).id);
    assert.equal(await page.locator('.hm-changed').count(),0);
    await page.evaluate(id=>localStorage.setItem('tv-race-pinned-v1',JSON.stringify(id)),first.id);
    const second=await prepare('Serra de Montsant',550,false);
    assert.notEqual(first.plan,second.plan);
    assert.notEqual(first.display,second.display);

    // La última edición de Planner no debe sustituir la preparación ya guardada.
    const before=(await current()).start;
    await page.locator('.dp-time [data-pv="!start-calendar"]').click();
    const hour=page.locator('#race-mobile[data-salida]').locator('#start-hour');
    await hour.fill(String((Number(await hour.inputValue())+4)%24).padStart(2,'0'));
    await page.locator('[data-sd-apply]').click();
    await page.locator('#homebtn').click();
    const last=await current();
    assert.notEqual(last.start,before);
    assert.equal(last.id,second.id);
    const reference='TV'+decodeRacePlan(second.plan).id;
    assert.equal(await homeCode.innerText(),reference,'La referencia es de la última ruta aunque otra esté fijada');
    assert.match(await page.locator('.hm-changed').innerText(),/plan ha cambiado/);

    const library=dialog.locator('.library-dlg'), share=dialog.locator('.library-share-dlg');
    const rows=library.locator('.recent-list > li');
    const row=route=>rows.filter({has:page.locator('[data-act="lib-share"][data-id="'+route.id+'"]')});
    const search=library.locator('#lib-search'), filter=library.locator('#lib-filter');
    const open=async (route,showCodes=true)=>{
      await act('lib-share',row(route));await share.waitFor();
      if(showCodes)await share.locator('.library-garmin summary').click();
    };
    const back=async()=>{await share.locator('[data-act="lib-share-back"]').first().click();await library.waitFor();};
    const run=what=>share.locator('[data-act="lib-run"][data-do="'+what+'"]').click();
    async function reloadLibrary(){await page.reload();await act('recent',page.locator('.welcome'));await rows.first().waitFor();}
    async function checkLayout(){
      assert.ok(await dialog.evaluate(el=>[el,...el.querySelectorAll('.library-dlg,.library-share-dlg,.recent-list,.recent-list > li,.library-garmin')].every(n=>n.scrollWidth<=n.clientWidth+1)),'Sin desbordamientos a '+width+' px');
    }
    await reloadLibrary();assert.equal(await rows.count(),2);await checkLayout();
    assert.equal(await homeCode.textContent(),reference,'La referencia se conserva al volver a abrir la aplicación');
    // El desplegable de los tres puntos: siete acciones con zona táctil suficiente.
    await act('lib-options',row(first));
    const items=row(first).locator('.library-menu button');
    assert.deepEqual(await items.allTextContents(),['Ver plan original','Repetir otro día','Comparar salida','Rutómetro','En ruta','Renombrar','Eliminar ruta']);
    for(const item of await items.all())assert.ok((await item.boundingBox()).height>=44,'Zona táctil a '+width+' px');
    await checkLayout();await page.keyboard.press('Escape');
    assert.equal(await items.first().isVisible(),false);assert.equal(await library.count(),1);
    if(process.env.TV_SCREENSHOTS)await page.screenshot({path:'/tmp/tv-library-'+width+'.png'});
    const expected=[];
    async function copy(route,kind){
      await open(route);await act('lib-copy-'+kind,share);
      expected.push(route[kind]);
      await page.waitForFunction(n=>window.writes.length>=n,expected.length);
      assert.deepEqual(await page.evaluate(()=>window.writes),expected);
      const status=share.locator('[data-lib-copy-status]');await status.waitFor();
      assert.match(await status.innerText(),kind==='plan'?/Casilla 1/:/Casilla 2/);
      assert.ok(await page.locator('.welcome').isVisible());
      assert.deepEqual(await current(),last);await checkLayout();await back();
    }
    await copy(first,'plan');await copy(second,'display');
    await open(second,false);
    await share.getByText(/Se copian los códigos guardados/).waitFor();
    assert.equal(await share.locator('.library-garmin').evaluate(el=>el.open),false);
    if(process.env.TV_SCREENSHOTS)await page.screenshot({path:'/tmp/tv-share-'+width+'.png'});
    await back();
    await search.fill('SECANS');assert.equal(await rows.count(),1);await copy(first,'display');
    await search.fill('');await filter.selectOption('todas');
    await page.evaluate(()=>{window.denyCopy=true;});await open(first);await act('lib-copy-display',share);
    const manual=share.locator('textarea[readonly]');await manual.waitFor();assert.equal(await manual.inputValue(),first.display);
    assert.ok(await manual.evaluate(el=>document.activeElement===el&&el.selectionEnd===el.value.length));
    await back();await page.evaluate(()=>{window.denyCopy=false;});
    // El Brífing (solo lectura) y En ruta abren la ruta seleccionada, vuelven al menú y no cambian Planner.
    await open(first);await run('briefing');const brief=page.locator('#dialog .library-brief');await brief.waitFor();
    assert.match(await brief.innerText(),/Volta als Secans/);assert.equal(await brief.locator('.briefing button:enabled').count(),0);
    await brief.locator('[data-act="close"]').click();await share.waitFor();assert.deepEqual(await current(),last);
    await run('enruta');
    const ride=page.locator('#race-mobile[open]');
    await ride.waitFor();
    assert.match(await ride.locator('#rm-title').innerText(),/Volta als Secans/i);
    await ride.locator('[data-rm-back]').click();await ride.waitFor({state:'detached'});
    await share.waitFor();assert.deepEqual(await current(),last);
    await run('fit');await dialog.locator('.fit-dlg').waitFor();await act('llevar');await share.waitFor();
    await run('race');await dialog.locator('.race-dlg[data-studio-step-current="3"]').waitFor();await dialog.locator('[data-act="race-back"]').first().click();await share.waitFor();
    await run('brief');await share.waitFor();assert.match((await page.evaluate(()=>window.writes)).at(-1),/Volta als Secans/);
    await run('link');await page.waitForFunction(()=>window.writes.at(-1)?.includes('#p='));await share.waitFor();
    for(const what of ['tubo','chuleta','card']){
      await run(what);await dialog.locator('.cardlg .cardprev img').waitFor({timeout:20000});await act('close');await share.waitFor();
    }
    assert.deepEqual(await current(),last);await checkLayout();await back();
    // Una copia recibe su propio par Garmin, sin afectar a la ruta activa.
    await page.evaluate(async id=>{const db=await import('./analytics-store.js');for(const t of ['routes','strategies']){const r=await db.get(t,id);await db.put(t,{...r,id:'copia',...(r.name?{name:r.name+' · copia'}:{})});}},first.id);
    await reloadLibrary();
    const duplicate=rows.filter({hasText:'· copia'});await duplicate.waitFor();
    const id=await duplicate.locator('[data-act="lib-share"]').getAttribute('data-id');assert.notEqual(id,first.id);
    await open({id});await act('lib-prepare',share);await share.locator('[data-act="lib-copy-plan"]').waitFor();
    const saved=await page.evaluate(async id=>{const snap=await (await import('./race-event.js')).savedRace(id);return {id:snap.routeId,plan:snap.plan.code,display:snap.transfer.code};},id);
    assert.equal(decodeDisplay(saved.display,decodeRacePlan(saved.plan)).requiredVersion,66);assert.deepEqual(await current(),last);await back();
    // Un código anterior sigue siendo legible, pero se vuelve a preparar para la v66.
    const old=await page.evaluate(async id=>{
      const db=await import('./analytics-store.js'), {encodeDisplay}=await import('./display-studio.js');
      const row=await db.get('races',id);
      row.displayCode=encodeDisplay(row.plan,{profile:false},[],[]);
      delete row.displayData.edge63;
      row.screen={slot:'race',terrain:false,prefs:{fields:[3,2],theme:'light'}};
      await db.put('races',row);
      return row.displayCode;
    },id);
    await open({id});await share.locator('[data-act="lib-prepare"]').waitFor();
    assert.equal(await share.locator('[data-act^="lib-copy-"]').count(),0);
    assert.equal(await page.evaluate(async id=>(await (await import('./analytics-store.js')).get('races',id)).displayCode,id),old);
    await act('lib-prepare',share);await share.locator('[data-act="lib-copy-plan"]').waitFor();
    const upgraded=await page.evaluate(async id=>{
      const snap=await (await import('./race-event.js')).savedRace(id);
      return {id:snap.routeId,plan:snap.plan.code,td:snap.transfer.decoded,checks:snap.checks};
    },id);
    assert.equal(upgraded.id,id);assert.equal(upgraded.plan,saved.plan);
    assert.equal(upgraded.td.requiredVersion,66);
    assert.deepEqual(upgraded.td.fields,[3,2]);
    assert.equal(upgraded.td.view.autoClimb,true);
    assert.deepEqual(upgraded.checks,[false,false,false]);
    assert.deepEqual(await current(),last);await back();
    // La copia rápida también actualiza una preparación J antigua sin recalcular el plan.
    const legacy=await page.evaluate(async id=>{
      const db=await import('./analytics-store.js'),{edgeTransfer}=await import('./edge63.js');
      const row=await db.get('races',id),data=row.displayData;
      const prefs={fields:[3,2],theme:'light',profile:true,autoClimb:true,mapFields:[6,1,3]};
      row.screen={slot:'personal1',edgeMode:'fit',prefs};
      row.displayCode=edgeTransfer(row.plan,prefs,data.edge63,data.terrain,data.work,data.climbRanges).code;
      await db.put('races',row);
      return row.displayCode;
    },id);
    assert.equal(decodeDisplay(legacy,decodeRacePlan(saved.plan)).requiredVersion,63);
    await open({id});
    const quickCopy=async kind=>{
      const count=await page.evaluate(()=>window.writes.length);
      await act('lib-copy-'+kind,share);
      await page.waitForFunction(n=>window.writes.length>n,count);
      return page.evaluate(()=>window.writes.at(-1));
    };
    const fresh=decodeDisplay(await quickCopy('display'),decodeRacePlan(saved.plan));
    assert.equal(fresh.requiredVersion,66);
    assert.deepEqual(fresh.fields,[3,2]);
    assert.deepEqual(fresh.mapFields,[6,1,3]);
    assert.equal(fresh.theme,'light');
    assert.equal(await quickCopy('plan'),saved.plan);
    assert.doesNotMatch(await share.innerText(),/\bv6[3-5]\b|Race kJ/i);
    assert.deepEqual(await current(),last);await back();
    // Una pantalla de otro TV se conserva intacta y no se ofrece para copiar.
    await page.evaluate(async ({id,other})=>{const db=await import('./analytics-store.js');const saved=await db.get('races',id);saved.displayCode=other;await db.put('races',saved);},{id:first.id,other:second.display});
    await open(first,false);await share.getByText(/No se han podido leer los códigos/).waitFor();
    assert.equal(await share.locator('[data-act^="lib-copy-"],[data-act="lib-prepare"]').count(),0);
    assert.equal(await page.evaluate(async id=>(await (await import('./analytics-store.js')).get('races',id)).displayCode,first.id),second.display);
    // Rutómetro se abre directamente en la ruta elegida y ofrece volver a la lista.
    await back();
    await act('lib-options',row(first));await act('lib-book',row(first));
    const book=page.locator('#race-mobile[open]');await book.waitFor();
    assert.equal(await dialog.count(),0);
    assert.match(await book.locator('.rm-top small').textContent(),/Volta als Secans/);
    assert.match(await book.locator('#rm-title').textContent(),/^Rutómetro$/);
    assert.ok(await book.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    await book.locator('[data-rm-back]').click();await rows.first().waitFor();
    await act('close');
    await page.locator('.pv-end .pv-book-launch').click();await book.waitFor();
    await book.locator('.rm-point.rm-finish').first().waitFor({state:'attached'});
    assert.deepEqual(errors,[]);
    await page.close();
    console.log('Mis rutas, copia directa y manual de TV1, TD1 y TD2 a '+width+' px');
  }
} finally { await browser.close(); }
