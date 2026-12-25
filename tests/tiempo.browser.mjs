// Tiempo (tiempo.js), con la app real y una previsión que empeora por la tarde: cifras que colorean el mapa, horas, gráficas,
// probar otra salida arrastrando o por la lista, aplicarla, ropa y luz, y sin previsión. A 320, 390 y 1280 px.
// Con CHROMIUM_PATH se usa ese navegador en vez de Chrome instalado.
import assert from 'node:assert/strict';
import {launch,openPlan} from './detalle.mjs';

const browser=await launch(),HOUR=3600000;
// Mañana fresca y en calma; desde las 13, viento fuerte, y desde las 15, lluvia.
const sky=h=>({temperature_2m:h<9?6:h<12?14:19,apparent_temperature:h<9?6:h<12?13:18,wind_speed_10m:h<13?9:34,wind_gusts_10m:h<13?15:62,precipitation_probability:h<15?5:70,precipitation:h<15?0:1.4,cloud_cover:h<12?15:85,weather_code:h<15?1:61});
async function run(width,height){
  const o=await openPlan(browser,{width,height,sky}),{page,errors,saved,plan}=o;
  const P=page.locator('#race-mobile[open]'),tab=k=>P.locator(`[data-nt-tab="${k}"]`).click(),undo=P.locator('.nt-back [data-nt-op="undo"]');
  const fits=async n=>{const x=await o.over();assert.deepEqual(x,[],`${width} · ${n}: se sale`);await o.shot('tiempo-'+n)};
  const text=sel=>P.locator(sel).first().innerText(),begin=(await plan()).start,at=h=>new Date(begin).setHours(h,0,0,0);
  await page.locator('#top .pv-head[data-pv="tiempo"]').click();await P.waitFor();await P.locator('.nt-tiles strong',{hasText:/\d/}).first().waitFor();await fits('inicio');
  assert.ok(await P.getAttribute('data-tiempo')!==null);
  assert.deepEqual(await P.locator('[data-nt-face]').evaluateAll(els=>els.map(e=>e.dataset.ntFace)),['ruta','ritmo','tiempo','agua','nutri']);

  // Cada cifra colorea la gráfica, con su leyenda.
  for(const [k,legend] of [['temp','°C'],['lluvia','%'],['viento','De cara']]){await P.locator(`[data-nt-tile="${k}"]`).click();await P.locator(`[data-nt-tile="${k}"][aria-pressed="true"]`).waitFor();assert.match(await text('.nt-key'),new RegExp(legend),k)}

  // Hora a hora: cada hora se abre con sus puntos de paso, y tocar uno lleva la línea hasta allí.
  await tab('horas');await o.settle();
  assert.ok(await P.locator('.wx-hour').count()>=2);const read=await text('.rm-read');
  await P.locator('.wx-hour').last().locator('summary').click();await P.locator('.wx-hour[open] button.wx-line').last().click();await fits('horas');
  await page.waitForFunction(was=>document.querySelector('#race-mobile .rm-read').innerText!==was,read);
  const modes=P.locator('[data-wx-mode]');
  if(await modes.count()){const all=await modes.locator('option').evaluateAll(os=>os.map(x=>x.value));assert.ok(all.includes('slow'));const was=await P.locator('.wx-hour').last().innerText();await modes.selectOption('slow');await page.waitForTimeout(80);assert.notEqual(await P.locator('.wx-hour').last().innerText(),was,'el conservador pasa más tarde')}

  // Gráficas: quitar, añadir y añadirlas todas.
  await P.locator('[data-wx-view="graficas"]').click();await fits('graficas');
  await P.locator('[data-wx-hide="viento"]').click();await saved(p=>!p.charts.includes('viento'));
  await P.locator('[data-wx-show="uv"]').click();await saved(p=>p.charts.includes('uv'));
  await P.locator('[data-wx-all]').click();await saved(p=>p.charts.length===6);assert.equal(await P.locator('[data-wx-chart]').count(),6);await fits('todas');
  await P.locator('[data-wx-hide="mm"]').click();await saved(p=>p.charts.length===5);

  // Mejor hora: probar no cambia el plan; al salir de la pestaña vuelven sus cifras.
  await tab('salida');await P.locator('.wx-days [data-wx-day]').first().waitFor();await o.settle();await fits('salida');
  const gust=()=>text('[data-nt-tile="viento"]'),calm=await gust();
  const slide=P.locator('[data-wx-start]');await slide.evaluate((e,v)=>{e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))},at(13));
  await P.locator('[data-wx-go]').waitFor();assert.match(await gust(),/62/,'las cifras son las de la hora que se prueba');assert.notEqual(await gust(),calm);
  {const y=await P.locator('.nt-bar').evaluate(e=>e.getBoundingClientRect().top-document.querySelector('#race-mobile .nt-tiles').getBoundingClientRect().bottom);assert.ok(width>=760||Math.abs(y)<=1,`${width}: las pestañas siguen pegadas a las cifras (${y})`)}
  assert.match(await text('.wx-vs'),/Probando/);assert.equal((await plan()).start,begin,'probar no cambia el plan');await fits('probando');
  assert.equal(await P.locator('.is-primary:visible,.wx-go:visible').count(),1,'un solo botón principal');
  await tab('ropa');assert.equal(await gust(),calm,'al salir vuelven las cifras del plan');await fits('ropa');
  // «Luz»: primero los motivos y después lo que hay que llevar.
  const parts=(await P.locator('.nt-body').textContent());
  const order=['Por qué, km a km','Amanece','Cielo y suelo','Equipo','Lo de siempre'].map(t=>parts.indexOf(t));
  assert.ok(order.every((x,i)=>x>=0&&(!i||x>order[i-1])),'orden de Luz: '+order);
  assert.match(await text('.nt-body'),/Amanece/i);
  await tab('salida');await slide.evaluate((e,v)=>{e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))},at(11));
  await P.locator('[data-wx-stay]').click();await P.locator('[data-wx-go]').waitFor({state:'detached'});assert.equal((await plan()).start,begin);

  // Aplicar otra salida: cambia el plan, y se deshace.
  await slide.evaluate((e,v)=>{e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))},at(10));
  await P.locator('[data-wx-go]').click();await saved(new Function('p','return p.start==='+at(10)));await P.waitFor();
  assert.match(await text('.nt-guide'),/10:00/);await undo.click();await saved(new Function('p','return p.start==='+begin));
  // Otro día: se ve su previsión antes de elegirlo.
  await tab('salida');const next=P.locator('.wx-days [data-wx-day]:not(.is-none)').nth(1);await next.click();await P.locator('.wx-days [aria-pressed="true"]').waitFor();
  assert.equal((await plan()).start,begin);await fits('otro-dia');

  // Entrar en Ruta y volver, y en Opciones no queda ninguna vista anterior.
  await P.locator('[data-nt-face="ruta"]').click();assert.ok(await P.getAttribute('data-ruta')!==null);await P.locator('[data-nt-face="tiempo"]').click();
  assert.ok(await P.locator('[data-rm-options]').isVisible(),'«Tus cambios» está en todas las ventanas');
  assert.deepEqual(errors,[]);await page.close();
}
/** Sin previsión hay una explicación, las horas de luz y una salida; desactivada, se activa desde la propia ventana. */
async function without(){
  const inject=`globalThis.TV={get S(){return S},update,retime,openTiempo:()=>openRitmo({face:'tiempo'})};`,{page,errors,saved,over}=await openPlan(browser,{inject}),P=page.locator('#race-mobile[open]');
  await page.evaluate(()=>{const {S}=TV;S.sources={...S.sources,weather:false};TV.retime();TV.update();TV.openTiempo()});await P.waitFor();
  await P.getByText('La previsión está desactivada para esta ruta.').waitFor();assert.deepEqual(await over(),[]);
  await P.locator('[data-nt-tab="ropa"]').click();const light=await P.locator('.nt-body').innerText();
  assert.match(light,/Amanece\s+\d\d:\d\d/,'amanecer y ocaso no dependen de la previsión');assert.match(light,/Se pone el sol\s+\d\d:\d\d/);
  assert.ok(await P.locator('.nt-body [data-gear]').count()>0,'el equipo se prepara aquí');assert.deepEqual(await over(),[]);
  if(process.env.SHOTS)await page.screenshot({path:process.env.SHOTS+'/tiempo-sin-prevision.png'});
  await P.locator('.nt-body [data-act="retry"]').click();await saved(p=>p.sources?.weather===true);
  await P.locator('.nt-tiles strong',{hasText:/\d/}).first().waitFor();await P.locator('.nt-body').getByText('Últimos 25 km').waitFor();
  await P.locator('[data-nt-tab="horas"]').click();await P.locator('.wx-hour').first().waitFor();
  assert.deepEqual(errors,[]);await page.close();
}
try{await Promise.all([run(390,844),run(320,640),run(1280,800),without()])}finally{await browser.close()}
console.log('Tiempo comprobado a 320, 390 y 1280 px.');
