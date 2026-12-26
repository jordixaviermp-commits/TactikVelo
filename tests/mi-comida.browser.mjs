// Mi perfil › Mi comida y bebida (con y sin ruta), las tomas a mano al cambiar paradas, el buscador por nombre,
// el botón flotante de la estrategia y la franja «todo bien».
import assert from 'node:assert/strict';
import {launch,openPlan,base,shots} from './detalle.mjs';
const browser=await launch();
async function run(width,height,touch){
  const {page,errors}=await openPlan(browser,{width,height,touch,inject:'\nglobalThis.TV={S,R,own,addStops,feeding,retime,update,withPlan,planTime,cambiosView,get S(){return S}};'});page.setDefaultTimeout(9000);
  const asks=[];page.on('dialog',d=>{asks.push(d.message())});
  const shot=n=>shots?page.screenshot({path:`${shots}/comida-${width}-${n}.png`}):0;
  const fits=async w=>{const r=await page.evaluate(()=>{const el=document.querySelector('#race-mobile'),n=el?.querySelector('.nt-body');return [el.scrollWidth-el.clientWidth,n.scrollWidth-n.clientWidth]});assert.ok(r.every(x=>x<=1),w+' '+width+' '+r)};
  const read=k=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),k);

  // Las tomas puestas a mano se quedan en su km al añadir, alargar y quitar una parada.
  const meals=()=>page.evaluate(()=>TV.withPlan(()=>TV.feeding()).map(f=>[Math.round(f.d/50),f.items.map(i=>i.id+i.n).join(),f.station??null]));
  await page.evaluate(()=>{const l=TV.own();l[1].items[0].n=3;TV.update()});const before=await meals();
  const same=async(w,list=before)=>{const now=(await meals()).filter(m=>m[2]===null);assert.equal(now.length,list.length,w);now.forEach((m,i)=>{assert.ok(Math.abs(m[0]-list[i][0])<=2,`${w}: toma ${i} ${m} ${list[i]}`);assert.equal(m[1],list[i][1],w)})};
  await page.evaluate(()=>{TV.S.pace.stopMin=15;TV.addStops([12000]);TV.retime();TV.update()});await same('parada nueva');
  const total=await page.evaluate(()=>TV.S.tl.total);
  const native=(data,value)=>page.evaluate(([d,v])=>{const e=document.createElement('input');Object.assign(e.dataset,d);e.value=v;document.querySelector('main').append(e);e.dispatchEvent(new Event('change',{bubbles:true}));e.remove()},[data,value]);
  const i=await page.evaluate(()=>TV.S.wps.findIndex(w=>w.type==='oficial'));
  await native({ststop:i},'25');await same('parada más larga');assert.ok(await page.evaluate(()=>TV.S.tl.total)>total+500000,'la parada alarga la ruta');
  // Comer en la parada añade solo esa toma, y quitar la comida, solo la quita.
  await native({stfood:i},'suyo');await same('comida del puesto');assert.equal((await meals()).filter(m=>m[2]!==null).length,1);
  await native({stfood:i},'no');await same('sin comida del puesto');assert.equal((await meals()).length,before.length);
  assert.equal(await page.evaluate(()=>TV.cambiosView().groups.flatMap(g=>g.rows).filter(r=>/^Toma/.test(r.name)).length),1,'solo cuenta como tuya la toma cambiada');
  await page.evaluate(i=>{const b=document.createElement('button');b.dataset.act='del-wp';b.dataset.i=i;document.querySelector('main').append(b);b.click();b.remove()},i);
  await same('parada quitada');assert.deepEqual(asks,[],'cambiar una parada no pregunta nada');

  // «Actualizar estrategia» acompaña al bajar y desaparece arriba.
  const float=page.locator('.pv-float');assert.equal(await float.isVisible(),false);
  await page.evaluate(()=>scrollTo(0,document.body.scrollHeight));await float.waitFor();await shot('flotante');
  // La previsión puede volver a pintar el panel. Medir ambas piezas en el mismo fotograma.
  const bounds=await page.waitForFunction(()=>{
    const b=document.querySelector('.pv-float')?.getBoundingClientRect(),h=document.querySelector('.top')?.getBoundingClientRect();
    return b?.width && b.height && h?.height ? {left:b.left,right:b.right,offset:b.top-h.bottom} : false;
  });
  const {left,right,offset}=await bounds.jsonValue();
  await bounds.dispose();
  assert.ok(Math.abs(offset)<=1&&left>=0&&right<=width,'pegado bajo la cabecera');
  await page.evaluate(()=>scrollTo(0,0));await float.waitFor({state:'hidden'});

  await page.locator('#top [data-pv="f-despensa"]').click();const N=page.locator('#race-mobile[data-nutri][open]');await N.waitFor();
  // Los avisos van en el globo de su pestaña: no hay franja encima de las cifras.
  assert.equal(await N.locator('.nt-status,.nt-verdict').count(),0);
  // Bidón y geles de esta ruta, sin salir de Nutrición.
  await N.locator('[data-nt-open="habits"]>summary').click();await N.locator('[data-nt-open="newgel"]>summary').click();
  await N.locator('#hb-name').fill('Gel de prueba');await N.locator('#hb-hc').fill('40');await N.locator('[data-hb-add]').click();
  await N.locator('[data-hb-edit="0"]').filter({hasText:/Gel de prueba[\s\S]*40 g/}).waitFor();await fits('ruta');
  assert.equal((await read('tv-ultima')).fuel.habits.gels[0].hc,40);assert.equal((await read('tv-rider-garage-v1'))?.habits,undefined,'Mi perfil no cambia');
  await N.locator('[data-nt-undo],[data-rm-undo]').first().click().catch(()=>{});
  await N.locator('[data-rm-back]').click();await N.waitFor({state:'detached'});

  // El buscador encuentra por su nombre lo que hay en el plan.
  await page.evaluate(()=>{const S=TV.S;S.wps.push({d:15000,type:'oficial',name:'Bar de Pepita',stop:10,water:true,food:'no'});TV.retime();TV.update()});
  const M=page.locator('#menu'),find=async q=>{await page.locator('#menubtn').click();await page.locator('#pv-search').fill(q)};
  await find('pepita');await M.locator('.mn-mine .mn-item:not([hidden]) button').first().click();
  const A=page.locator('#race-mobile[data-agua][open]');await A.waitFor();assert.match(await A.locator('.nt-detail,.rm-point[aria-expanded=true]').first().innerText(),/Pepita/);await A.locator('[data-rm-back]').click();await A.waitFor({state:'detached'});
  await find('monzon');assert.ok(await M.locator('.mn-mine .mn-item:not([hidden])').count()>=1,'la ruta por su nombre');
  await page.locator('#pv-search').fill('sodio');assert.ok(await M.locator('[data-pv="f-bidones"]').isVisible());await shot('buscar');await page.keyboard.press('Escape');

  // Mi perfil sin ninguna ruta abierta.
  await page.evaluate(()=>{for(const k of ['tv-ultima','tv-despensa','tv-horatipo'])localStorage.removeItem(k)});await page.goto(base);
  await page.locator('#accountbtn').click();await page.locator('#dialog [data-act="habits-edit"]').click();
  const P=page.locator('#race-mobile[data-comida][open]');await P.waitFor();const tab=k=>P.locator(`[data-fd-tab="${k}"]`).click(),mine=async()=>(await read('tv-rider-garage-v1')).habits;
  await P.locator('[data-hb="ml"]').selectOption('750');await P.locator('[data-hb="bottleHc"]').fill('60');await P.locator('[data-hb="bottleHc"]').blur();
  await page.waitForFunction(()=>JSON.parse(localStorage['tv-rider-garage-v1']).habits.bottleHc===60);assert.equal((await mine()).count,2);
  await P.locator('[data-nt-open="newgel"]>summary').click();await P.locator('[data-hb-add]').click();await page.locator('#toast.error').waitFor();
  for(const [n,g,k] of [['Mi barrita',35,'solido'],['Mi gel',30,'gel']]){if(!await P.locator('#hb-name').isVisible())await P.locator('[data-nt-open="newgel"]>summary').click();await P.locator('#hb-name').fill(n);await P.locator('#hb-kind').selectOption(k);await P.locator('#hb-hc').fill(String(g));await P.locator('[data-hb-add]').click();await P.locator('[data-hb-edit]').filter({hasText:n}).waitFor()}
  assert.deepEqual((await mine()).gels.map(g=>[g.name,g.hc,g.kind]),[['Mi barrita',35,'solido'],['Mi gel',30,undefined]]);await fits('bidon');await shot('bidon');
  await P.locator('[data-hb-edit="1"]').click();await P.locator('[data-hg="1"][data-k="name"]').fill('Mi barrita');await P.locator('[data-hg="1"][data-k="hc"]').fill('35');await P.locator('[data-hg="1"][data-k="hc"]').blur();
  await page.waitForTimeout(100);assert.equal(new Set((await mine()).gels.map(g=>g.name+g.hc)).size,2,'no guarda dos iguales');
  await P.locator('[data-hb-del="1"]').click();await P.locator('[data-hb-edit="1"]').waitFor({state:'detached'});
  await P.locator('[data-hg="0"][data-k="on"]').uncheck();await page.waitForFunction(()=>JSON.parse(localStorage['tv-rider-garage-v1']).habits.gels[0].on===false);
  await tab('despensa');await P.locator('[data-nt-food="gel"]').click();await P.locator('[data-pf="gel"][data-k="hc"]').fill('27');await P.locator('[data-pf="gel"][data-k="hc"]').blur();await P.locator('[data-nt-food="gel"]').filter({hasText:/27 g/}).waitFor();
  await P.locator('[data-nt-open="newfood"]>summary').click();await P.locator('#pn-name').fill('Membrillo');await P.locator('[data-act="pantry-add"]').click();const own=P.locator('[data-nt-food^="mio-"]');await own.waitFor();await fits('despensa');await shot('despensa');
  await own.click();await P.locator('[data-act="pantry-del"]').click();await own.waitFor({state:'detached'});
  await tab('hora');await P.locator('[data-act="hour-add-slot"]').click();await P.locator('[data-hadd="0"]').selectOption({index:1});await P.locator('[data-act="hour-step"][data-d="1"]').click();await P.locator('.nt-slot .nt-step b').filter({hasText:'2'}).waitFor();await fits('hora');await shot('hora');
  assert.equal((await read('tv-horatipo')).slots[0].items[0].n,2);
  await tab('sudor');await P.locator('[data-water-sweat]').selectOption({index:2});await P.locator('[data-sweat-salt]').selectOption('high');assert.equal(await read('tv-sudor'),'high');await fits('sudor');await shot('sudor');
  await P.locator('[data-rm-back]').click();await P.waitFor({state:'detached'});await page.locator('#dialog[open] [data-act="habits-edit"]').waitFor();
  assert.deepEqual(errors,[]);await page.close();console.log(width+' px: bien');
}
try{await Promise.all([run(320,568,true),run(390,844,true),run(768,1024,true),run(1280,800,false)])}finally{await browser.close()}
