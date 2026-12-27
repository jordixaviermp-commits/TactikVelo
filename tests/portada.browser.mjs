// Portada del Planner: la barra de abajo siempre a mano, la gráfica se lee con el dedo y no falta ningún acceso.
import assert from 'node:assert/strict';
import {assertPlannerMode,editPlannerMode} from './strategy-flow.mjs';
import {launch,openPlan} from './detalle.mjs';
import {closeSheet} from './ventanas.mjs';
const browser=await launch();
async function run(size){
  const {page,errors}=await openPlan(browser,{...size,inject:'globalThis.TV={update,get S(){return S}};'}),top=page.locator('#top'),dock=top.locator('.pv-end');
  // Las descargas del principio repintan la portada: se espera a que acaben.
  await page.waitForLoadState('networkidle').catch(()=>{});await page.evaluate(()=>new Promise(done=>{let t=setTimeout(done,1200);new MutationObserver(()=>{clearTimeout(t);t=setTimeout(done,1200)}).observe(document.querySelector('#top'),{childList:true,subtree:true})}));
  const inside=()=>dock.evaluate(e=>{const b=e.getBoundingClientRect();return b.top>0&&b.bottom<=innerHeight+1&&b.left>=0&&b.right<=innerWidth+1});
  assert.ok(await inside(),'la barra se ve al abrir');
  assert.equal(await dock.locator('button').count(),5);
  for(const b of await dock.locator('button').all()){const x=await b.boundingBox();assert.ok(x.width>=44&&x.height>=44,'botón cómodo');assert.ok(await b.evaluate(e=>[...e.querySelectorAll('span,b')].every(t=>t.scrollWidth<=e.clientWidth+1)),'texto entero')}
  await assertPlannerMode(page,'completa');
  assert.ok(await top.locator('[data-act="step-configure"]').evaluate(el=>el.scrollWidth<=el.clientWidth+1),'modo sin cortar');
  // Todos los accesos que tenía la portada.
  const has=await top.evaluate(n=>new Set([...n.querySelectorAll('[data-pv],[data-act]')].map(e=>e.dataset.pv||e.dataset.act)).size&&[...n.querySelectorAll('[data-pv],[data-act]')].map(e=>e.dataset.pv||e.dataset.act));
  for(const k of ['roadbook','mapcard','briefing','llevar','er-open','step-configure','strategies','notice-open','cambios','!start-calendar','tiempo','pace','vatios','step-engine','altitud','confianza','trabajo','f-paradas','sec-avit','f-hidratos'])assert.ok(has.includes(k),'falta '+k);
  assert.ok(await top.evaluate(n=>n.scrollWidth<=n.clientWidth+1),'sin desbordar');
  // En móvil el perfil queda debajo del resultado. Desplazarlo hasta
  // el centro antes de pulsar evita que el toque caiga sobre la barra fija.
  const range=top.locator('[data-glance="planner"]'),read=top.locator('[data-glance-out="planner"]');
  await range.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
  const before=await read.innerText(),box=await range.boundingBox();
  await range.click({position:{x:box.width*.7,y:box.height/2}});
  await page.waitForFunction(t=>document.querySelector('[data-glance-out="planner"]').innerText!==t,before);assert.match(await read.innerText(),/km \d/);
  // Al final de la página la barra no tapa nada y sigue en su sitio.
  await page.evaluate(()=>scrollTo(0,document.documentElement.scrollHeight));await page.waitForTimeout(150);assert.ok(await inside());
  assert.ok(await page.evaluate(()=>document.querySelector('.pv-board').getBoundingClientRect().bottom<=document.querySelector('.pv-end').getBoundingClientRect().top+1),'la última tarjeta queda libre');
  // Desde abajo del todo, cada botón abre lo suyo.
  await dock.locator('[data-pv="roadbook"]').click();await page.locator('#race-mobile[open] .rm-point').first().waitFor();await page.locator('#race-mobile [data-rm-back]').click();await page.locator('#race-mobile[open]').waitFor({state:'detached'});
  await dock.locator('[data-pv="mapcard"]').click();await page.locator('#race-mobile[data-mapa][open]').waitFor();await closeSheet(page);
  await dock.locator('[data-act="llevar"]').click();await page.locator('dialog[open] .share-list').first().waitFor();await page.locator('#dialog [data-act="close"]').first().click();
  await dock.locator('[data-pv="briefing"]').click();await top.locator('.pv-detail').waitFor();assert.equal(await dock.count(),0,'la barra es de la portada');await top.locator('[data-pv="back"]').click();await dock.waitFor();
  // Cada símbolo de la gráfica lleva el color que tiene en las ventanas, y la leyenda dice qué es y cuántos hay.
  const pin=await top.locator('.pv-glance .gl-pin.rm-food').first().evaluate(e=>getComputedStyle(e).backgroundColor);
  assert.notEqual(pin,'rgb(255, 255, 255)');
  assert.equal(await top.locator('.gl-key .rm-food').evaluate(e=>getComputedStyle(e).backgroundColor),pin);
  const meals=+/(\d+) tomas?/.exec(await top.locator('.gl-key [title*="toma"]').getAttribute('title'))[1];
  assert.equal(await top.locator('.gl-plot .rm-food').count(),meals,'todas las tomas se ven en la gráfica')
  // El viento de cara sigue el contorno. Las marcas de las paradas conservan su espacio.
  {const G=top.locator('.pv-glance'),all=await G.locator('.gl-pin').count();assert.ok(await G.locator('.gl-lane.is-drink').count()===1);
  assert.equal(await G.locator('.pv-lanes,.gl-band,.gl-lane.is-wind').count(),0);
  assert.doesNotMatch(await G.innerText(),/Viento de cara del km/);
  assert.ok(await G.locator('.gl-plot > svg').first().evaluate(graph=>{
    const zones=graph.querySelectorAll('#dp-front-wind rect'),line=graph.querySelector('.dp-wind-line');
    return zones.length>0&&line?.getAttribute('clip-path')==='url(#dp-front-wind)'&&
      line.getAttribute('points')===graph.querySelector('polyline:not([class])').getAttribute('points')&&
      getComputedStyle(line).stroke!==getComputedStyle(graph.querySelector('polyline:not([class])')).stroke;
  }),'El viento simulado resalta solo sus tramos en el mismo perfil');
  {const km=await G.locator('.gl-axis span').evaluateAll(n=>n.map(e=>[e.textContent,e.getBoundingClientRect().left,e.getBoundingClientRect().right]));assert.equal(km[0][0],'0');assert.equal(km.at(-1)[0],'km 69,6');assert.ok(km.length>=4&&km.every((k,i)=>!i||k[1]>km[i-1][2]),'kilómetros sin pisarse');}assert.ok((await G.locator('.pv-reasons summary').boundingBox()).height<=64,'debajo, una sola línea');
  await editPlannerMode(page,'sencilla');
  assert.equal(await G.locator('.gl-pin').count(),all,'Sencilla enseña lo mismo');
  assert.ok(await top.evaluate(n=>n.scrollWidth<=n.clientWidth+1));await editPlannerMode(page,'completa');}
  // Una ruta de montaña con muchos muros no llena la gráfica de carteles.
  {await page.evaluate(()=>{const {S,update}=TV,T=S.track.distance;S.walls=Array.from({length:14},(_,i)=>{const start=T*(i===0?.002:i===13?.995:.05+i*.066);return {start,end:Math.min(T,start+250),avg:i===0?.32:i===13?.31:.12+(i*7%9)/100}});update()});
    const G=top.locator('.pv-glance');assert.equal(await G.locator('.gl-pin.rm-wall').count(),3);assert.equal(await G.locator('.gl-wall').count(),14);
    assert.equal(await G.locator('.gl-wall[clip-path="url(#dp-terrain)"]').count(),14,'Los muros quedan bajo el perfil');
    assert.equal(await G.locator('.dp-wall-stem').count(),3,'cada etiqueta tiene su guía');
    assert.equal(await G.locator('.dp-wall-stem.is-offset').count(),2,'las etiquetas de los extremos conservan su km real');
    assert.ok(await G.evaluate(plot=>{
      const graph=plot.querySelector('.gl-plot>svg'),r=graph.getBoundingClientRect(),pts=Array.from(graph.querySelector('polyline:not([class])').points);
      return [...plot.querySelectorAll('.dp-wall-stem')].every(stem=>{
        const x=+stem.dataset.anchor*3.2,i=pts.findIndex(p=>p.x>=x);
        const y=i<=0?pts[i<0?pts.length-1:0].y:pts[i-1].y+(pts[i].y-pts[i-1].y)*(x-pts[i-1].x)/(pts[i].x-pts[i-1].x);
        const box=stem.getBoundingClientRect(),actual=stem.classList.contains('is-right')?box.right:box.left;
        return Math.abs(actual-(r.left+x*r.width/320))<=1.5&&Math.abs(box.bottom-(r.top+y*(r.height-1)/50))<2;
      });
    }),'cada guía discontinua acaba en su posición real del perfil');
    const xs=await G.locator('.gl-pin.rm-wall').evaluateAll(n=>n.map(e=>e.getBoundingClientRect()).map(r=>[r.left,r.right]).sort((a,b)=>a[0]-b[0]));assert.ok(xs.every((r,i)=>!i||r[0]>=xs[i-1][1]),'carteles sin pisarse');
  }
  // Los puertos de primera y HC se realzan completos; un puerto menor no.
  {const prior=await page.evaluate(()=>TV.S.climbs);await page.evaluate(()=>{const {S,update}=TV;const climb=(start,end,avg)=>({start,end,length:end-start,avg,gain:(end-start)*avg,kind:'puerto'});S.climbs=[climb(500,8500,.04),climb(10000,20000,.065),climb(25000,37000,.08),climb(40000,50000,.065)];update()});
    const G=top.locator('.pv-glance');
    assert.equal(await G.locator('#dp-hill rect').count(),3);
    assert.ok(await G.locator('.dp-hill-fill').count());
    assert.match(await G.locator('.gl-plot > svg').first().getAttribute('aria-label'),/especial \(HC\)/);
    assert.equal(await G.locator('.dp-wind-line').count(),1,'se conserva el viento de cara');
    await page.evaluate(climbs=>{TV.S.climbs=climbs;TV.update()},prior);
  }
  // Cada acceso rápido abre su pestaña y su parte. El título ya abre la primera: ningún botón la repite.
  const P=page.locator('#race-mobile[data-sheet][open]'),where=()=>P.evaluate(n=>n.querySelector('.nt-faces [aria-pressed=true],.nt-faces [aria-selected=true],.nt-faces [aria-current]')?.dataset.ntFace+':'+n.querySelector('[data-nt-tab][aria-selected=true]')?.dataset.ntTab);
  const LINKS={ruta:[['climbs','ruta:subidas'],['firme','ruta:datos','firme'],['puntos','ruta:datos','puntos'],['analisis','ruta:analisis']],
    pace:[['intensidad','ritmo:ritmo','intensidad'],['tramos','ritmo:tramos'],['bici','ritmo:bici'],['fatiga','ritmo:ritmo','fatiga']],
    tiempo:[['!best','tiempo:salida'],['wx-chart','tiempo:horas','graficas'],['wx-kit','tiempo:ropa','ropa'],['f-equipo','tiempo:ropa','equipo']],
    'f-paradas':[['f-bidones','agua:bidones'],['f-paradas','agua:paradas'],['f-agua','agua:fuentes'],['f-serv','agua:fuentes']],
    'sec-avit':[['f-reparto','nutri:ajustes','reparto'],['f-avisos','nutri:ajustes','avisos'],['f-despensa','nutri:despensa','despensa'],['f-lista','nutri:llevar']]};
  const shown=()=>top.locator('.pv-links').evaluateAll(n=>n.map(x=>[...x.querySelectorAll('[data-pv]')].map(e=>e.dataset.pv)));
  assert.deepEqual(await shown(),Object.values(LINKS).map(l=>l.map(x=>x[0])));
  if(size.width===390||size.width===1280)for(const list of Object.values(LINKS))for(const [id,at,part] of list){
    await top.locator('.pv-links [data-pv="'+id+'"]').click();await P.waitFor();
    assert.equal(await where(),at,id);
    if(part){await page.waitForFunction(k=>{const b=document.querySelector('#race-mobile .nt-body [data-g="'+k+'"]')?.getBoundingClientRect();return b&&b.top>0&&b.top<innerHeight-30},part,{timeout:4000}).catch(()=>assert.fail(id+' queda a la vista'))}
    await closeSheet(page);
  }
  // Ningún camino abre la antigua «Estrategia nutricional»: el menú y el icono de la estrategia llevan a Nutrición.
  if(size.width===390){
    await page.locator('#menubtn').click();await page.locator('#pv-search').fill('avisos de comida');await page.keyboard.press('Enter');await P.waitFor();assert.equal(await where(),'nutri:ajustes');
    assert.equal(await page.locator('#wk-form').count(),0);await closeSheet(page);
    // Una toma tocada en el perfil a pantalla completa se edita en su ventana.
    await top.locator('.pv-links [data-pv="firme"]').click();await P.locator('.nt-body [data-act="prof-full"]').click();
    await page.locator('#pfplot .ptoma').first().dispatchEvent('click');
    await page.locator('#race-mobile[data-nutri][open] .nt-editor, #race-mobile[data-nutri][open] .rm-point[aria-expanded="true"]').first().waitFor();
    assert.equal(await page.locator('[data-tomatime]').count(),0);
    // Al cerrarla se vuelve a Ruta, de donde se venía.
    await P.locator('[data-rm-back]').click();await page.locator('#race-mobile[data-ruta][open]').waitFor();await closeSheet(page);
  }
  assert.deepEqual(errors,[]);await page.close();
}
try{for(const r of await Promise.allSettled([{width:390,height:664,touch:true},{width:320,height:568,touch:true},{width:768,height:900,touch:true},{width:1280,height:800}].map(run)))if(r.status==='rejected')throw r.reason}finally{await browser.close()}
console.log('portada ok');
