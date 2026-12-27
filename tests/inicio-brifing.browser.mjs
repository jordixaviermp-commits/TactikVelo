// Lo que se ve de un vistazo y lo que se maneja con el dedo: la chuleta del Brífing, la tarjeta de Inicio, las gráficas de Tiempo,
// la mejor hora sin bloqueos, la lista de compartir y la barrita de posición. Todo con toques de verdad a 320 y 390 px.
// Con CHROMIUM_PATH se usa ese navegador en vez de Chrome instalado.
import assert from 'node:assert/strict';
import {launch,openPlan,springs} from './detalle.mjs';

const browser=await launch(),water=await springs();
const sky=h=>({temperature_2m:12+h/2,apparent_temperature:10+h/2,wind_speed_10m:6+h,wind_gusts_10m:12+h*1.5,wind_direction_10m:(200+h*9)%360,precipitation_probability:h>12?40:5,precipitation:0,cloud_cover:20});
async function run(width,height){
  const o=await openPlan(browser,{width,height,touch:true,water,sky,inject:'globalThis.TV={get S(){return S},retime,update,renderHome,workConfig,fuel};'}),{page,errors}=o;
  const cdp=await page.context().newCDPSession(page),send=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
  const drag=async(b,from,to,y)=>{await send('touchStart',b.x+b.width*from,b.y+y);for(let i=1;i<=10;i++){await send('touchMove',b.x+b.width*(from+(to-from)*i/10),b.y+y);await page.waitForTimeout(16)}await send('touchEnd');await page.waitForTimeout(250)};
  const box=sel=>page.locator(sel).first().boundingBox();
  const wide=async name=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),`${width} · ${name}: se sale`);
  await page.evaluate(()=>{
    TV.S.wps.push({d:30000,type:'oficial',name:'Bar de la plaza',stop:5,water:true,food:'no',bring:[]});
    TV.fuel().strategy={...TV.workConfig(),drinkPortion:1};
    TV.retime();TV.update();
  });

  const predicted=await page.locator('#top .pv-arrival strong').textContent(),margin=await page.locator('#top .pv-arrival small').textContent();
  // En el resumen de cuatro columnas la etiqueta es más corta. La hora debe coincidir en las cuatro vistas.
  assert.match(margin,/^Margen \d{1,2}:\d{2}/);
  const marginTime=margin.slice('Margen '.length);
  // Brífing: al abrirlo, sin mover la página, ya se ve qué beber, qué comer, cuánto viento de cara y dónde parar.
  await page.locator('#top .pv-end [data-pv="briefing"]').first().tap();
  const cheat=page.locator('.bf-sheet'),tile=k=>cheat.locator('.is-'+k);await cheat.waitFor();await page.locator('.briefing [data-glance]').waitFor({state:'attached'});
  assert.equal(await page.evaluate(()=>scrollY),0);
  assert.deepEqual((await page.locator('.bf-times b').allTextContents()).slice(1),[predicted,marginTime]);
  assert.ok(await cheat.evaluate(el=>el.getBoundingClientRect().bottom<=innerHeight),`${width}: la chuleta no cabe en la primera pantalla`);
  assert.match(await tile('bottle').innerText(),/Beber[\s\S]*\d (L|ml)[\s\S]*\d × \d+ ml/);assert.match(await tile('food').innerText(),/Comer[\s\S]*\d+ g/);
  assert.equal(await tile('food').locator('b').evaluate(el=>el.firstChild.textContent.trim()),await page.evaluate(()=>TV.S.gph+' g/h'));
  assert.match(await tile('food').innerText(),/\d+ g en \d+ uds\./);
  assert.match(await tile('wind').innerText(),/Viento de cara[\s\S]*(min|h|Nada)/);assert.match(await tile('stop').innerText(),/Parar[\s\S]*km 30,0[\s\S]*Bar de la plaza/);
  await wide('brífing');await o.shot('brifing');
  // Una entrega de agua en un puesto comparte km, pero cada acción se puede leer.
  const graph=page.locator('.bf-sky'),portion=await page.locator('.bf-carbs .br-loaded strong').allTextContents();
  assert.equal(portion.length,3);
  assert.match(await tile('bottle').innerText(),/g HC por bidón/);
  for(const name of ['food','stop','water'])assert.ok(await graph.locator('.gl-pin.rm-'+name).count()>0);
  assert.equal(await graph.locator('.gl-axis').count(),1);
  assert.equal(await graph.locator('.gl-band').count(),1);
  assert.ok(await graph.locator('.bf-steps li').count()>=5);
  await graph.locator('.gl-plot').evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
  const quarter=graph.locator('.gl-pin.rm-drink').first(),drop=await quarter.boundingBox();
  assert.equal(await quarter.textContent(),'¼');
  await page.touchscreen.tap(drop.x+drop.width/2,drop.y+drop.height/2);
  assert.match(await graph.locator('output').innerText(),/Bidón 1 · ¼ · \d+ ml acumulados/);
  await graph.locator('[data-glance]').press('Home');
  assert.match(await graph.locator('output').innerText(),/Bebida acumulada · 0 ml/);
  const pin=graph.locator('.gl-pin.rm-food').first(),pos=await pin.boundingBox();
  await page.touchscreen.tap(pos.x+pos.width/2,pos.y+pos.height/2);
  assert.ok((await graph.locator('output').innerText()).includes((await pin.getAttribute('title')).split(' · ')[2]));
  assert.ok(await graph.locator('[data-glance]').evaluate(e=>!e.getAttribute('aria-valuetext').includes('<b>')));
  // Después de la gráfica, por este orden: bebida de salida, maillot, sol y ropa; luego, lo que pasa a cada hora.
  const tops=await page.evaluate(()=>['.bf-sheet','.bf-sky','.br-start','.briefing-pack','.bf-sun','.bf-list'].map(s=>document.querySelector('.briefing '+s).getBoundingClientRect().top));
  assert.deepEqual(tops,[...tops].sort((a,b)=>a-b),`${width}: orden del brífing`);
  // El desglose sigue debajo: horas, inventario que se marca y perfil que se recorre con el dedo.
  const out=page.locator('[data-glance-out="briefing"]'),was=await out.innerText();await page.locator('[data-glance="briefing"]').scrollIntoViewIfNeeded();
  await drag(await box('[data-glance="briefing"]'),.2,.7,30);assert.notEqual(await out.innerText(),was);assert.match(await out.innerText(),/km \d/);
  const kept=await out.innerText();await page.evaluate(()=>TV.update());assert.equal(await out.innerText(),kept,'un repintado conserva el km leído');
  assert.ok(await page.locator('.bf-list .bf-row').count()>=3);const item=page.locator('.briefing-pack input[data-inv]').first();await item.check();assert.ok(await item.isChecked());
  await tile('wind').tap();await page.locator('#race-mobile[data-tiempo][open]').waitFor();

  // Gráficas de Tiempo: el dedo mueve la línea. Mejor hora: se arrastra la ruta y la pantalla sigue respondiendo.
  const T=page.locator('#race-mobile[open]'),read=()=>T.locator('.rm-read').innerText();
  if(await T.locator('[data-wx-view="graficas"]').getAttribute('aria-pressed')!=='true')await T.locator('[data-wx-view="graficas"]').tap();
  await T.locator('[data-wx-chart="temp"]').waitFor();await page.waitForFunction(()=>!document.querySelector('.nt-busy').classList.contains('is-on'));await o.settle();await T.locator('[data-wx-chart="temp"]').evaluate(el=>el.scrollIntoView({block:'center'}));await o.settle();
  const before=await read();await drag(await box('[data-wx-chart="temp"] svg[role=img]'),.2,.7,30);assert.notEqual(await read(),before,'la gráfica responde al dedo');
  // El gesto puede terminar mientras la hoja se recoloca o repinta las pestañas.
  await T.locator('.nt-busy.is-on').waitFor({state:'hidden'});
  await o.settle();
  await T.locator('[data-nt-tab="salida"]').tap();
  await T.locator('[data-nt-tab="salida"][aria-selected="true"]').waitFor();
  const hour=T.locator('[data-wx-start]');await hour.waitFor({state:'attached'});await T.locator('[data-wx-try]').first().waitFor();await o.settle();await hour.evaluate(el=>el.scrollIntoView({block:'center'}));await o.settle();
  const at=await hour.inputValue(),ride=await box('.wx-ride');await send('touchStart',ride.x+4,ride.y+ride.height-6);
  for(let i=1;i<=10;i++){await send('touchMove',ride.x+4+i*6,ride.y+ride.height-6);await page.waitForTimeout(16)}await send('touchEnd');
  await page.waitForFunction(v=>document.querySelector('[data-wx-start]')?.value!==v,at);await T.locator('[data-wx-go]').waitFor();
  await page.waitForFunction(()=>!document.querySelector('.nt-busy').classList.contains('is-on'));await wide('mejor hora');await o.shot('mejor-hora');
  await T.locator('[data-rm-back]').tap();await T.waitFor({state:'detached'});

  // Compartir reúne lo que había en dos ventanas.
  await page.locator('#change').tap();assert.deepEqual(await page.locator('#dialog .share-group').allTextContents(),['Al ciclocomputador','Para llevar encima','A la grupeta','Enlace del plan']);
  await page.locator('#dialog [data-act="close"]').first().tap();

  // Inicio: la última ruta en una tarjeta con accesos directos y perfil que se lee con el dedo.
  await page.evaluate(()=>{TV.renderHome();scrollTo(0,0)});const card=page.locator('.hm-plan');await card.waitFor();await wide('inicio');
  assert.ok((await box('.hm-plan')).height<300,'la última ruta ya no ocupa la pantalla');
  const said=page.locator('[data-glance-out="home"]'),empty=await said.innerText();await drag(await box('[data-glance="home"]'),.2,.6,30);assert.notEqual(await said.innerText(),empty);await o.shot('inicio');
  assert.deepEqual(await card.locator('.hm-clock span').allTextContents(),['Prevista '+predicted,'Con margen '+marginTime]);
  await card.locator('[data-to="enruta"]').tap();await page.locator('#race-mobile[data-mode="consult"][open]').waitFor();
  assert.equal(await page.locator('[data-rm-gps]').getAttribute('aria-pressed'),'false');
  const clock=page.locator('#race-mobile .rm-plan-clock');
  assert.equal(await clock.innerText(),'Llegada prevista '+predicted+' · Con margen '+marginTime);
  await page.locator('#race-mobile .rm-profile input').evaluate(el=>{el.value=el.max;el.dispatchEvent(new Event('input',{bubbles:true}))});
  assert.equal(await page.locator('#race-mobile .rm-read span').textContent(),'Plan '+predicted.slice(0,5));
  await page.locator('#race-mobile [data-rm-back]').tap();await page.locator('#race-mobile').waitFor({state:'detached'});
  assert.equal(await page.locator('[data-act="example"]').count(),0,'Inicio ya no ofrece la ruta de ejemplo');
  // Desde Inicio cada acceso abre su propio destino con la misma ruta.
  const id=(await o.plan()).id;
  for(const [to,selector] of [['edit','#top .pv-board'],['briefing','#tp-briefing .bf-sheet']]){
    await card.locator('[data-to="'+to+'"]').tap();
    await page.locator(selector).first().waitFor();
    assert.equal((await o.plan()).id,id);
    await page.locator('#homebtn').tap();
    await card.waitFor();
  }
  // Compartir abre directamente el plan de la tarjeta y vuelve a Inicio incluso tras consultar el Brífing.
  const share=card.getByRole('button',{name:'Compartir',exact:true}),sheet=page.locator('#dialog[open] .library-share-dlg');
  const saved=await o.plan();
  const color=el=>el.evaluate(b=>getComputedStyle(b).backgroundColor);
  assert.equal(await color(page.locator('.hub-toolbar [data-act="file"]')),'rgb(210, 255, 0)');
  assert.equal(await color(share),'rgb(210, 255, 0)');
  const ref=card.locator('.hm-reference b');
  assert.equal(await ref.count(),0,'Abrir Inicio no genera un código');
  await share.tap();await sheet.waitFor();
  assert.equal(await sheet.locator('[data-lib-route]').getAttribute('data-lib-route'),id);
  await sheet.locator('.library-garmin summary').tap();
  await sheet.locator('[data-act="lib-prepare"]').tap();
  const code=(await sheet.locator('.library-code-meta').innerText()).match(/TV[A-Z0-9]{3}\b/)[0];
  await sheet.getByRole('button',{name:'Volver a Inicio'}).tap();
  assert.equal(await ref.innerText(),code,'Compartir actualiza la tarjeta sin recargar');
  assert.equal(await card.locator('.hm-changed').count(),0);
  assert.equal(await card.locator('.hm-reference').textContent(),'Garmin '+code);
  await o.shot('inicio-garmin');
  await share.tap();await sheet.waitFor();
  await sheet.locator('[data-do="briefing"]').tap();
  await page.getByRole('button',{name:'Volver a Llevar y compartir'}).tap();
  await sheet.getByRole('button',{name:'Volver a Inicio'}).tap();
  await page.locator('#dialog[open]').waitFor({state:'detached'});
  assert.deepEqual(await o.plan(),saved);
  await card.waitFor();await wide('regreso a Inicio');
  assert.equal(await ref.innerText(),code);
  // Con muchas rutas guardadas, el carrusel se desliza dentro de su sitio y no ensancha la página.
  await page.evaluate(()=>{const k='tv-recientes',mine=JSON.parse(localStorage.getItem(k)||'[]');localStorage.setItem(k,JSON.stringify([...mine,...Array.from({length:9},(_,i)=>({id:'otra'+i,name:'Clàssica Penedès recorregut llarg '+i,at:Date.now()-i*864e5,pts:[]}))]));TV.renderHome();scrollTo(0,0)});
  await page.locator('.hm-others button').nth(5).waitFor({state:'attached'});await wide('carrusel');const all=await box('.welcome [data-act="recent"]');assert.ok(all.x+all.width<=width,`${width}: «Mis rutas» fuera de la pantalla`);await o.shot('carrusel');
  assert.deepEqual(errors,[]);await page.close();
}
// Cada gesto y el cálculo de la hora se prueban con una sola página táctil activa.
try{await run(390,664);await run(320,568)}finally{await browser.close()}
console.log('Chuleta, inicio, gráficas y compartir comprobados con el dedo a 320 y 390 px.');
