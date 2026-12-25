// Avisos (avisos.js), con la app real y un plan cargado de problemas: agua, noche, controles, tiempo y descargas que fallan.
// Agrupados por tema, con lo crítico abierto, leer y volver a avisar, silenciar temas, ir a arreglarlo y volver. A 320, 390 y 1280 px.
// Con CHROMIUM_PATH se usa ese navegador en vez de Chrome instalado.
import assert from 'node:assert/strict';
import {launch,openPlan} from './detalle.mjs';

const browser=await launch(),inject=`globalThis.TV={get S(){return S},update,retime,fuel,openAvisos:()=>openRitmo({face:'avisos'})};`;
const sky=h=>({temperature_2m:14,apparent_temperature:2,wind_speed_10m:34,wind_gusts_10m:64,precipitation_probability:62,precipitation:.8,weather_code:61});
const load=()=>{
  const {S}=TV,L=S.track.distance;
  S.feeding=true;Object.assign(TV.fuel(),{bottlesMode:'manual',holders:1,refills:[],bottles:[{ml:500,hc:0,na:0}]});S.svErr=S.sErr='504 Gateway Timeout';S.demErr='Sin red';
  S.start=new Date(S.start).setHours(15,45,0,0);S.cutoffs=[{id:'a',name:'Control del puente',d:L*.5,at:S.start+1800000},{id:'b',name:'Meta',d:L*.9,at:S.start+3600000}];
  TV.retime();TV.update();
};
async function run(width,height){
  const o=await openPlan(browser,{width,height,sky,inject}),{page,errors,saved}=o;
  const P=page.locator('#race-mobile[data-avisos][open]'),bell=page.locator('#top [data-act="notice-open"]'),tab=k=>P.locator(`[data-nt-tab="${k}"]`).click(),theme=k=>P.locator(`.av-theme[data-source="${k}"]`);
  const fits=async n=>{const x=await o.over();assert.deepEqual(x,[],`${width} · ${n}: se sale`);await o.shot('avisos-'+n)};
  await page.waitForTimeout(300);await page.evaluate(load);
  const badge=+await bell.locator('.notice-count').innerText();
  await bell.click();await P.waitFor();await tab('pendiente');await o.settle();await fits('lista');

  // Una línea por tema, lo crítico primero y abierto, y las descargas juntas al final.
  const keys=await P.locator('.av-theme').evaluateAll(els=>els.map(e=>[e.dataset.source,e.classList.contains('lv-bad'),e.open]));
  assert.equal(new Set(keys.map(k=>k[0])).size,keys.length,'cada tema sale una vez');assert.equal(keys.at(-1)[0],'datos');
  assert.ok(keys.filter(k=>k[1]).every(k=>k[2])&&keys.filter(k=>!k[1]).every(k=>!k[2]),'solo lo crítico empieza abierto: '+JSON.stringify(keys));
  assert.ok(keys.findIndex(k=>!k[1])>=keys.filter(k=>k[1]).length,'lo crítico va delante');
  for(const k of ['agua','horarios','clima'])assert.ok(keys.some(x=>x[0]===k),k);
  assert.equal(+await P.locator('[data-nt-tab="pendiente"] em').innerText(),badge,'la campana y la ventana cuentan lo mismo');
  assert.match(await theme('horarios').innerText(),/Control del puente: pasas .*tarde[\s\S]*Límite 16:15 · paso conservador/,'los controles, uno a uno');
  assert.equal(await theme('agua').locator('.av-row.lv-bad').count(),1,'una falta de agua es un solo aviso, aunque la vean dos horarios');
  const failed=theme('datos');await failed.locator(':scope > summary').click();assert.ok(await failed.locator('.av-data').count()>=2);
  assert.equal(await failed.getByText('504 Gateway Timeout').first().isVisible(),false,'el error técnico queda plegado');await failed.locator('.av-data',{hasText:'Firme del recorrido'}).locator('summary').click();assert.ok(await failed.getByText('504 Gateway Timeout').first().isVisible());
  await fits('datos');assert.ok(await failed.locator('[data-av-load]').count()>=2);

  // Una cifra deja solo lo suyo; tocarla otra vez lo devuelve todo.
  const all=await P.locator('.av-theme').count();await P.locator('[data-nt-tile="datos"]').click();assert.equal(await P.locator('.av-theme').count(),1);await P.locator('[data-nt-tile="datos"]').click();assert.equal(await P.locator('.av-theme').count(),all);

  // Leer un aviso lo pasa a Vistos; un crítico se queda, marcado como leído.
  await theme('clima').locator(':scope > summary').click();await theme('clima').locator('[data-av-read]').click();await theme('clima').waitFor({state:'detached'});
  await theme('agua').locator('[data-av-read]').click();await theme('agua').getByText('Leído · vigente',{exact:true}).waitFor();
  await tab('vistos');await theme('clima').getByText('Leído · vigente',{exact:true}).waitFor();assert.equal(await theme('agua').count(),0);await fits('vistos');
  await theme('clima').locator('[data-av-unread]').click();await theme('clima').waitFor({state:'detached'});

  // Silenciar un tema baja la cuenta; el agua no se puede silenciar.
  await tab('reglas');await fits('reglas');assert.ok(await P.locator('[data-category="agua"]').isDisabled());
  const count=async()=>+(await P.locator('[data-nt-tab="pendiente"] em').innerText()),was=await count();
  await P.locator('[data-category="clima"]').uncheck();assert.equal(await count(),was-1);await P.locator('[data-category="clima"]').check();assert.equal(await count(),was);

  // Ir a arreglarlo y volver a los avisos.
  await tab('pendiente');await theme('agua').locator('[data-nt-link]').first().click();
  const other=page.locator('#race-mobile[data-agua][open]');await other.waitFor();await other.locator('[data-rm-back]').click();await P.waitFor();
  await P.locator('[data-rm-back]').click();await P.waitFor({state:'detached'});assert.ok(await bell.isVisible());

  // Con todo en orden se dice, sin listas vacías.
  await page.evaluate(()=>{const {S}=TV;Object.assign(S,{svErr:'',sErr:'',demErr:'',cutoffs:[],feeding:false});S.start=new Date(S.start).setHours(10,0,0,0);
    for(const w of [S.wx].flat()){const h=w.hourly;h.wind_gusts_10m=h.time.map(()=>12);h.wind_speed_10m=h.time.map(()=>8);h.apparent_temperature=h.time.map(()=>18);h.precipitation_probability=h.time.map(()=>0)}TV.retime();TV.update();TV.openAvisos()});
  await P.waitFor();await fits('en-orden');
  assert.deepEqual(errors,[]);await page.close();
}
try{await Promise.all([run(390,760),run(320,640),run(1280,800)])}finally{await browser.close()}
console.log('Avisos comprobados a 320, 390 y 1280 px.');
