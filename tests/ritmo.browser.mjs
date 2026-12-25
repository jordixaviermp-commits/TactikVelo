// Bicicleta y ritmo: cada control de la ventana llega al plan guardado, se deshace y vuelve de donde se abrió.
import assert from 'node:assert/strict';
import {launch,openPlan} from './detalle.mjs';
import {closeSheet} from './ventanas.mjs';
const browser=await launch(),relief=(lat,lon)=>300+200*Math.sin(lat*40)*Math.cos(lon*40);
const ONE=()=>document.querySelectorAll('dialog[open]').length===1,TWO=()=>document.querySelectorAll('dialog[open]').length===2;
async function screen(options){
  const o=await openPlan(browser,options),{page}=o,P=page.locator('#race-mobile[data-ritmo][open]');
  await page.locator('#top [data-pv="pace"]').first().click();await P.waitFor();await P.locator('.nt-tiles').filter({hasText:/W/}).waitFor();
  return {...o,P,undo:P.locator('.nt-back [data-nt-op="undo"]'),tab:k=>P.locator(`[data-nt-tab="${k}"]`).click(),
    adv:async()=>{const d=P.locator('[data-nt-open="adv"]');if(!await d.evaluate(e=>e.open))await d.locator('summary').click()},
    type:async(sel,v)=>{await P.locator(sel).first().fill(String(v));await P.locator(sel).first().blur()},
    clock:async()=>(await P.locator('[data-nt-tile="arrive"] strong').innerText()).trim(),
    fits:async n=>{assert.deepEqual(await o.over(),[],n+' se sale a '+options.width);await o.shot('ritmo-'+n)}};
}
/** Cada ajuste cambia el plan, y deshacer lo devuelve paso a paso hasta el principio. */
async function run(width){
  const {page,P,errors,plan,saved,undo,tab,adv,type,clock,fits,box,settle}=await screen({width,relief});
  assert.match(await P.locator('.nt-tiles').innerText(),/llegada[\s\S]*potencia[\s\S]*velocidad/i);await fits('ritmo');
  // Primero quién decide, luego los vatios de cada terreno y, plegada, la intensidad con su llegada.
  assert.ok(await P.locator('.nt-body').evaluate(b=>{const y=s=>b.querySelector(s).getBoundingClientRect().top;return y('.nt-who')<y('[data-rt-w="flat"]')&&y('[data-rt-w="flat"]')<y('[data-rt-w="climb"]')&&y('[data-rt-w="climb"]')<y('[data-rt-w="down"]')&&y('[data-rt-w="down"]')<y('[data-g="intensidad"]')&&!b.querySelector('[data-g="intensidad"]').open}));
  assert.match(await P.locator('[data-g="intensidad"] summary').innerText(),/Fondo[\s\S]*Llegas a las \d/);
  const first=await plan(),arrive=await clock(),was=[];
  const hhmm=t=>{const d=new Date(t);return d.getHours()*60+d.getMinutes()};
  const steps=[
    [async()=>{await P.locator('[data-nt-open="plans"] summary').click();await fits('intensidades');await P.locator('[data-rt-int="tempo"]').click()},p=>p.pace.intent==='tempo'],
    [()=>type('[data-pace="ftp"]',260),p=>p.pace.ftp===260],
    [()=>type('[data-rt-w="climb"]',240),p=>p.pace.intent==='custom'&&p.pace.pClimb===240],
    [()=>type('[data-rt-start]','07:30'),p=>hhmm(p.start)===450],
    [async()=>{await adv();await P.locator('[data-drift-on]').click()},p=>p.pace.drift.on],
    [async()=>{await adv();await P.locator('[data-stopsel="refillMin"]').selectOption('10')},p=>p.pace.refillMin===10],
    [async()=>{await tab('bici');await fits('bici');await P.locator('[data-rt-gear="position"]').selectOption({index:1})},p=>!!p.pace.position],
    [()=>type('[data-pace="rider"]',68),p=>p.pace.rider===68],
    [()=>P.locator('[data-profile="gravel"]').click(),p=>p.pace.profile==='gravel']];
  for(const [act,good] of steps){was.push(JSON.stringify((await plan()).pace)+(await plan()).start);await act();await saved(good)}
  assert.notEqual(await clock(),arrive);
  for(const state of was.reverse()){await undo.click();await saved(p=>JSON.stringify(p.pace)+p.start===state)}
  assert.equal(await undo.count(),0);assert.equal(await clock(),arrive);assert.equal((await plan()).summary.total,first.summary.total);
  // La hora se aplica al salir del campo, aunque lo siguiente que se toque sea otro ajuste.
  await tab('ritmo');await adv();await P.locator('[data-rt-start]').fill('06:45');await P.locator('[data-drift-on]').click();await saved(p=>hhmm(p.start)===405&&p.pace.drift.on);
  await undo.click();await saved(p=>hhmm(p.start)===405&&!p.pace.drift.on);await undo.click();await saved(p=>p.start===first.start);
  // Altitud del terreno: se cambia en Ruta, y Ritmo lleva allí.
  await adv();await fits('avanzado');await P.locator('[data-nt-cross="ruta:altitud"]').click();const both=k=>page.locator('#race-mobile[open] '+k);
  await both('[data-elesrc="dem"]').click();await saved(p=>p.eleSrc==='dem');await both('.nt-back [data-nt-op="undo"]').click();await saved(p=>p.eleSrc==='file');await both('[data-nt-face="ritmo"]').click();

  // Tramos: tocar una subida, darle su esfuerzo con el mando o escribiéndolo y volver al del plan.
  await tab('tramos');await fits('tramos');const climb=P.locator('.nt-body .rm-point.rm-climb').first();
  await climb.click();await P.locator('.nt-detail select').first().waitFor();await climb.click();await settle();
  await page.evaluate(()=>document.querySelector('#race-mobile .rm-grid').scrollTo(0,0));await settle();await P.locator('.nt-plot [data-nt-pick="c0"]').first().click();
  await P.locator('.rt-grip').waitFor();await fits('subida');await settle();
  const grip=await box('.rt-grip');await page.mouse.move(grip.x+grip.width/2,grip.y+grip.height/2);await page.mouse.down();await page.mouse.move(grip.x+grip.width/2,grip.y+grip.height/2-24,{steps:6});await page.mouse.up();
  await saved(p=>p.pace.climbs?.length===1);await climb.locator('.nt-tag.is-own').waitFor();assert.equal(await climb.locator('.nt-tag').innerText(),'Tú');
  await undo.click();await saved(p=>!p.pace.climbs?.length);await climb.locator('.nt-tag.is-own').waitFor({state:'detached'});

  // Ponerle nombre a una subida que no lo trae, y deshacerlo.
  const name=P.locator('.nt-detail [data-rm-edit="climb-name"]');await name.fill('Alto de la prueba');await name.press('Enter');
  await saved(p=>Object.values(p.cnames).includes('Alto de la prueba'));await climb.filter({hasText:'Alto de la prueba'}).waitFor();await fits('nombre');
  await undo.click();await saved(p=>!Object.keys(p.cnames).length);await climb.filter({hasText:'Alto de la prueba'}).waitFor({state:'detached'});

  // Sin nada por confirmar desaparece el aviso y el número de las pestañas.
  await tab('ritmo');assert.ok(await P.locator('[data-nt-tab] em').count());await P.locator('[data-act="pace-ok"]').click();
  await saved(p=>['ftp','rider','bike','profile'].every(k=>p.pace.ok[k]));await P.locator('[data-act="pace-ok"]').waitFor({state:'detached'});assert.equal(await P.locator('[data-nt-tab] em').count(),0);

  // Calendario, mejor hora, motor y Mis datos se abren encima y devuelven aquí.
  const over=async(sel,name)=>{await P.locator(sel).click();await page.waitForFunction(TWO);await page.keyboard.press('Escape');await page.waitForFunction(ONE);assert.ok(await P.isVisible(),name)};
  // El calendario vuelve a la misma pestaña, con la hora puesta y sin perder «Deshacer».
  {const C=page.locator('#race-mobile[data-salida][open]'),was=(await saved(()=>true))?.start??await page.evaluate(()=>JSON.parse(localStorage.getItem('tv-ultima')).start),start=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('tv-ultima')).start);
    await P.locator('[data-act="start-calendar"]').click();await C.waitFor();await C.locator('[data-sd-min="15"]').click();await C.locator('[data-sd-apply]').click();await P.waitFor();
    assert.equal(await P.locator('[data-nt-tab="ritmo"]').getAttribute('aria-selected'),'true');assert.equal(await start(),was+9e5);
    await P.locator('.nt-back [data-nt-op="undo"]').click();await page.waitForFunction(s=>JSON.parse(localStorage.getItem('tv-ultima')).start===s,was);}
  // «Mejor hora» está en Tiempo, que es otra cara de esta misma ventana.
  await P.locator('[data-act="best"]').first().click();const W=page.locator('#race-mobile[data-tiempo][open]');await W.locator('[data-nt-tab="salida"][aria-selected="true"]').waitFor();await W.locator('[data-nt-face="ritmo"]').click();await tab('ritmo');
  await adv();await P.locator('.nt-body [data-nt-link="!engine"]').click();await P.waitFor({state:'detached'});await page.locator('#dialog[open]').waitFor();await page.keyboard.press('Escape');await P.waitFor();
  await P.locator('[data-rm-options]').click();await fits('opciones');await P.locator('.rm-settings [data-act="rider-edit"]').click();const Y=page.locator('#race-mobile[data-garaje][open]');await Y.waitFor();await Y.locator('[data-rm-back]').click();await P.waitFor();
  await closeSheet(page);assert.deepEqual(errors,[]);await page.close();
}
/** Se entra también desde Nutrición y desde el Rutómetro, y al cerrar se vuelve a ellos. */
async function doors(){
  const {page,errors}=await openPlan(browser),P=page.locator('#race-mobile[data-ritmo][open]'),B=page.locator('#race-mobile[data-book][open]:not([data-sheet])');
  await page.locator('#top .pv-book-launch').click();await B.waitFor();await B.locator('[data-rm-options]').click();await B.locator('[data-rm-link="pace"]').click();
  await P.waitFor();await closeSheet(page);await B.waitFor();assert.deepEqual(errors,[]);await page.close();
}
/** Garaje: la bici elegida trae su peso, su FTP y sus neumáticos. */
async function garage(){
  const bikes=[{id:'b-uno',name:'Aero de carretera con un nombre larguísimo',profile:'road_aero',mass:8.2,tires:'28 mm'},{id:'b-dos',name:'Gravel',profile:'gravel',mass:10.5,ftp:235,tires:'40 mm'}];
  const {page,P,errors,saved,undo,tab,fits}=await screen({width:320,seed:{'tv-rider-garage-v1':{rider:{ftp:240,mass:72},bikes,defaultId:'b-uno'}}});
  await tab('bici');await fits('garaje');await P.locator('[data-rt-bike]').selectOption('b-dos');await saved(p=>p.pace.profile==='gravel'&&p.pace.bike===10.5&&p.pace.ftp===235);
  await undo.click();await saved(p=>p.pace.profile!=='gravel');
  await P.locator('[data-act="garage-open"]').click();const Y=page.locator('#race-mobile[data-garaje][open]');await Y.waitFor();await page.keyboard.press('Escape');await P.waitFor();assert.equal(await P.locator('[data-nt-tab="bici"]').getAttribute('aria-selected'),'true');
  assert.deepEqual(errors,[]);await page.close();
}
/** Con el dedo: el mando cambia los vatios sin mover la página, y la fatiga se arrastra en la gráfica. */
async function finger(){
  const {page,P,errors,saved,adv,box,settle,shot}=await screen({width:390,height:664,touch:true}),cdp=await page.context().newCDPSession(page);
  const send=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]}),seen=async()=>[(await box('.nt-plot')).y,(await box('.nt-body [aria-expanded="true"][data-nt-pick]')).y].map(Math.round);
  const drag=async(b,dx,dy)=>{const x=b.x+b.width/2,y=b.y+b.height/2;await send('touchStart',x,y);await page.waitForTimeout(200);for(let i=1;i<=10;i++){await send('touchMove',x+dx*i/10,y+dy*i/10);await page.waitForTimeout(16)}await send('touchEnd');await page.waitForTimeout(300)};
  await P.locator('.nt-plot [data-nt-pick="c0"]').first().tap();await P.locator('.rt-grip').waitFor();await settle();
  const grip=await box('.rt-grip'),y=await seen();assert.ok(grip.width>=44&&grip.height>=44,'el mando se puede tocar');
  await drag(grip,0,-28);await saved(p=>p.pace.climbs?.length===1);await settle();assert.deepEqual(await seen(),y,'ni la gráfica ni la fila elegida se mueven');await shot('mando');
  await P.locator('[data-nt-tab="ritmo"]').tap();await settle();await adv();await P.locator('[data-drift-on]').tap();await saved(p=>p.pace.drift.on);
  await P.locator('[data-nt-fold]').tap();await settle();const km=(await page.evaluate(()=>JSON.parse(localStorage['tv-ultima']).pace.drift.afterKm));
  const tired=P.locator('.nt-plot [data-nt-pick="tired"]');
  if(await tired.count()){await tired.evaluate(e=>e.scrollIntoView({inline:'center',block:'nearest'}));await settle();await drag(await box('.nt-plot [data-nt-pick="tired"]'),-40,0);await saved(p=>p.pace.drift.afterKm!==km)}
  assert.deepEqual(errors,[]);await page.close();
}
try{await Promise.all([run(320),run(390),run(1280),doors().then(garage).then(finger)]);console.log('Bicicleta y ritmo: correcto a 320, 390 y 1280 px, con ratón y con el dedo.')}
finally{await browser.close()}
