// Mis datos y Mi garaje: sin ruta, preparando una ruta y desde Ritmo con el plan creado. A 320, 390, 768 y 1280 px.
import assert from 'node:assert/strict';
import {launch,openPlan,base} from './detalle.mjs';
import {openExample} from './ventanas.mjs';
const browser=await launch(),KEY='tv-rider-garage-v1';
async function run(width,height){
  const {page,errors}=await openPlan(browser,{width,height}),Y=page.locator('#race-mobile[data-garaje][open]'),asks=[];page.on('dialog',d=>asks.push(d.message()));
  const mine=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),KEY),plan=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('tv-ultima')));
  // La página aporta los datos. El predicado se ejecuta en Node, sin
  // convertir funciones a texto ni pedir que la página evalúe código.
  const until=async predicate=>{
    const deadline=Date.now()+30000;
    while(!predicate(await mine())){
      if(Date.now()>=deadline)assert.fail('El garaje no guardó el cambio esperado: '+predicate);
      await page.waitForTimeout(40);
    }
  };
  const fits=async n=>{assert.ok(await Y.evaluate(el=>[...el.querySelectorAll('*')].filter(e=>e.offsetWidth).every(e=>e.getBoundingClientRect().right<=innerWidth+1)),width+' se sale '+n);await page.waitForTimeout(80);if(process.env.SHOTS)await page.screenshot({path:`${process.env.SHOTS}/garaje-${width}-${n}.png`})};
  const put=async(sel,v)=>{await Y.locator(sel).fill(v);await Y.locator(sel).press('Enter')},bike=k=>`[data-gj-bike][data-k="${k}"]`,add=async(name,kind)=>{if(!await Y.locator('#gj-name').isVisible())await Y.locator('[data-gj-new] summary').click();await Y.locator('#gj-name').fill(name);await Y.locator('#gj-kind').selectOption(kind);await Y.locator('[data-gj-add]').click();await Y.locator(bike('name')).waitFor()};

  // Desde Ritmo: se guardan los datos sin tocar la ruta abierta, y con un toque pasan a ella.
  const R=page.locator('#race-mobile[data-ritmo][open]');await page.locator('#top [data-pv="pace"]').first().click();await R.waitFor();await R.locator('[data-nt-tab="bici"]').click();await R.locator('[data-act="garage-open"]').click();await Y.waitFor();
  await Y.locator('[data-gj-tab="yo"]').click();await fits('vacio');
  await put('[data-gj="ftp"]','700');await page.locator('#toast.show').filter({hasText:'80 a 600'}).waitFor();assert.equal(await mine(),null,'fuera de límites no se guarda');
  await put('[data-gj="ftp"]','265');await until(g=>g?.rider.ftp===265);await put('[data-gj="mass"]','68.5');await until(g=>g.rider.mass===68.5);await Y.locator('[data-gj="descent"][data-k="road"]').selectOption('fast');await until(g=>g.rider.descent?.road==='fast');
  assert.match(await Y.locator('.nt-who').innerText(),/265 W · 68,5 kg · 3,9 W\/kg/);assert.equal((await plan()).pace.ftp,250);await fits('datos');
  await Y.locator('[data-gj-mine]').click();await Y.locator('[data-gj-mine]').waitFor({state:'detached'});
  {const p=(await plan()).pace;assert.deepEqual([p.ftp,p.rider,p.descent,p.ok.ftp,p.ok.rider],[265,68.5,{road:'fast'},true,true])}

  // Bicis: añadir, editar todo, elegir la de las rutas nuevas, usar una en esta ruta y borrar.
  await Y.locator('[data-gj-tab="bicis"]').click();await fits('sin-bicis');
  await add('Aero de carretera con un nombre larguísimo','road_aero');await put(bike('mass'),'7.9');await until(g=>g.bikes[0].mass===7.9);
  await add('Gravel de aventura','gravel');await Y.locator(bike('subtype')).selectOption('Aventura');await put(bike('mass'),'10.4');await put(bike('ftp'),'255');await Y.locator(bike('tyre')).selectOption('slow');await Y.locator(bike('position')).selectOption('upright');await put(bike('tires'),'40" tubeless');
  await until(g=>g.bikes[1]?.tires==='40" tubeless'&&g.bikes[1].position==='upright');assert.deepEqual({...(await mine()).bikes[1],id:0},{id:0,name:'Gravel de aventura',profile:'gravel',subtype:'Aventura',mass:10.4,ftp:255,tires:'40" tubeless',tyre:'slow',position:'upright'});
  await fits('bici');assert.equal((await mine()).defaultId,(await mine()).bikes[0].id);
  await Y.locator('[data-gj-first]').nth(1).check();await until(g=>g.defaultId===g.bikes[1].id);
  assert.notEqual((await plan()).pace.profile,'gravel');await Y.locator('[data-gj-use]').click();await Y.getByText('En esta ruta').waitFor();
  {const p=await plan();assert.deepEqual([p.pace.profile,p.pace.bike,p.pace.ftp,p.pace.tyre,p.pace.descent,p.bikeChoice.name],['gravel',10.4,255,'slow',{road:'fast'},'Gravel de aventura'])}
  await Y.locator('[data-gj-open]').nth(0).click();await Y.locator('[data-gj-del]').click();await until(g=>g.bikes.length===1);assert.match(asks.join(),/nombre larguísimo/);
  await Y.locator('[data-rm-back]').click();await R.waitFor();assert.equal(await R.locator('[data-nt-tab="bici"]').getAttribute('aria-selected'),'true','vuelve a la bici de Ritmo');
  await R.locator('[data-rm-back]').click();await R.waitFor({state:'detached'});

  // Preparando una ruta nueva: lo que se cambia se aplica también a ella, salvo que se quite la marca.
  await page.evaluate(()=>{for(const k of Object.keys(localStorage))if(/ultima|plan/.test(k))localStorage.removeItem(k)});await page.goto(base);await openExample(page);
  const N=page.locator('.setup-page');await N.waitFor();assert.match(await N.locator('[data-garage-select] option:checked').textContent(),/Gravel de aventura/);
  await N.locator('[data-act="rider-edit"]').click();await Y.waitFor();assert.ok(await Y.locator('[data-gj="apply"]').isChecked());await put('[data-gj="mass"]','70');await until(g=>g.rider.mass===70);
  await Y.locator('[data-gj="apply"]').uncheck();await put('[data-gj="mass"]','75');await until(g=>g.rider.mass===75);await Y.locator('[data-rm-back]').click();await Y.waitFor({state:'detached'});
  assert.match(await N.locator('[data-act="rider-edit"]').innerText(),/70/);
  await N.locator('[data-act="garage-edit"]').click();await Y.locator(bike('mass')).waitFor();await put(bike('mass'),'11');await until(g=>g.bikes[0].mass===11);await add('MTB','mtb');await Y.locator('[data-rm-back]').click();await Y.waitFor({state:'detached'});
  assert.match(await N.locator('[data-garage-select] option:checked').textContent(),/MTB/,'la recién añadida se usa ya');
  // Sin ruta, desde Mi perfil: al cerrar se vuelve a él.
  await page.goto(base);await page.locator('#accountbtn').click();await page.locator('#dialog [data-act="garage-open"]').click();await Y.waitFor();assert.equal(await Y.locator('[data-gj-open]').count(),2);assert.equal(await Y.locator('[data-gj-use]').count(),0);
  await page.keyboard.press('Escape');await page.locator('#dialog[open] [data-act="rider-edit"]').waitFor();
  assert.deepEqual(errors,[]);console.log(width,'bien');
}
try{await Promise.all([run(320,664),run(390,844),run(768,1024),run(1280,800)])}finally{await browser.close()}
