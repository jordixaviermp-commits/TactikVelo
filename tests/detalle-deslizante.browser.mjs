// Ventanas de detalle en el móvil: el detalle sube por encima del mapa y de la gráfica; las cifras y las pestañas se quedan arriba.
import assert from 'node:assert/strict';
import {launch,openPlan} from './detalle.mjs';
const browser=await launch();
async function open(face,entry,width,height){
  const o=await openPlan(browser,{width,height,touch:true}),{page}=o,N=page.locator(`#race-mobile[data-${face}][open]`);
  await page.locator(`#top [data-pv="${entry}"]`).first().tap();await N.waitFor();await N.locator('.nt-tiles').filter({hasText:/\d/}).waitFor();await o.settle();
  const cdp=await page.context().newCDPSession(page),send=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
  return {...o,N,fold:N.locator('[data-nt-fold]'),tab:async k=>{await N.locator(`[data-nt-tab="${k}"]`).tap();await o.settle()},
    /** Dónde está cada pieza. `room` es el alto que queda para el detalle. */
    at:()=>page.evaluate(()=>{
      const q=s=>document.querySelector('#race-mobile '+s),r=s=>q(s).getBoundingClientRect(),bottom=q('.rm-bottom');
      return {scroll:Math.round(q('.rm-grid').scrollTop),top:r('.rm-grid').top,tiles:r('.nt-tiles').top,tilesEnd:r('.nt-tiles').bottom,plot:r('.nt-plot').top,read:r('.rm-read').bottom,
        bar:r('.nt-bar').top,room:(bottom.hidden?r('.rm-grid').bottom:bottom.getBoundingClientRect().top)-r('.nt-bar').bottom,state:r('.nt-state').top,barEnd:r('.nt-bar').bottom,wide:document.documentElement.scrollWidth};
    }),
    /** Un dedo que se desliza `dy` píxeles, o `dx` hacia un lado. Con `hold` espera antes de moverse, como al arrastrar un punto. */
    async swipe(x,y,dy,dx=0,hold=0){await send('touchStart',x,y);await page.waitForTimeout(hold);for(let i=1;i<=10;i++){await send('touchMove',x+dx*i/10,y+dy*i/10);await page.waitForTimeout(16)}await send('touchEnd');await page.waitForTimeout(700)}};
}
const near=(a,b,text)=>assert.ok(Math.abs(a-b)<=2,`${text}: ${a} y ${b}`);

/** Cada pestaña de cada ventana empieza por el principio y tiene casi toda la pantalla, con las cifras a la vista. */
async function room(face,entry,tabs,width,height,share){
  const {page,N,errors,at,settle,shot,fold,tab,over}=await open(face,entry,width,height),start=await at(),name=`${face} ${width}×${height}`;
  assert.equal(start.scroll,0,name+' se abre por el resumen');assert.equal(await fold.getAttribute('aria-expanded'),'false');
  assert.ok(start.bar<height-90,name+': las pestañas y la primera línea del detalle se ven al entrar');
  for(const k of tabs){
    await tab(k);const now=await at();
    near(now.tiles,now.top,name+' cifras bajo la cabecera');near(now.bar,now.tilesEnd,name+' pestañas bajo las cifras');near(now.state,now.barEnd,name+' el detalle empieza por el principio');
    assert.ok(now.room>=height*share,`${name}: ${k} tiene ${now.room} de ${height} px`);assert.ok(now.wide<=width);assert.deepEqual(await over(),[],name+' '+k);
    assert.equal(await fold.getAttribute('aria-expanded'),'true');await shot(face+'-'+k);
    // Con el teclado, ningún control queda debajo de lo que está pegado.
    await N.locator(`[data-nt-tab="${k}"]`).focus();
    for(let i=0;i<14;i++){
      await page.keyboard.press('Tab');
      const hidden=await page.evaluate(()=>{const e=document.activeElement,r=e.getBoundingClientRect(),b=document.querySelector('#race-mobile .nt-bar').getBoundingClientRect();return e.closest('.nt-body')&&!e.matches('.nt-body')&&r.height&&(r.top<b.bottom-1||r.bottom>innerHeight+1)?e.outerHTML.slice(0,90):''});
      assert.equal(hidden,'',name+' '+k+': control tapado');
    }
    await fold.tap();await settle();assert.equal((await at()).scroll,0,name+': la flecha devuelve el resumen');
  }
  assert.deepEqual(errors,[]);await page.close();
}
async function phone(width,height){
  const {page,N,errors,at,swipe,settle,box,shot,fold,tab}=await open('nutri','sec-avit',width,height),start=await at(),undo=N.locator('.nt-back [data-nt-op="undo"]');
  // Un dedo sobre la gráfica, hacia arriba, mueve la página. El cursor no se mueve solo.
  const plot=await box('.nt-plot'),cursor=N.locator('[data-nt-cursor]'),km=await cursor.inputValue();
  await swipe(60,plot.y+plot.height-12,-90);assert.ok((await at()).scroll>50);assert.equal(await cursor.inputValue(),km,'el cursor no se mueve al deslizar');
  await swipe(width/2,height-150,400);
  // Sobre una toma, el dedo vertical mueve la página, el horizontal recorre la gráfica y, si espera un momento, arrastra la toma.
  const chip='.nt-plot .nt-chip.rm-food',meals='.nt-body .rm-point.rm-food',hour=()=>N.locator(meals+' strong').first().innerText(),was=await hour(),left=()=>page.evaluate(()=>document.querySelector('#race-mobile .nt-strip').scrollLeft);
  let p=await box(chip);await swipe(p.x+p.width/2,p.y+14,-90);assert.ok((await at()).scroll>50);assert.equal(await hour(),was);
  await swipe(width/2,height-150,400);
  p=await box(chip);await swipe(p.x+p.width/2,p.y+14,0,-90);assert.ok(await left()>40,'deslizar recorre la gráfica');assert.equal(await hour(),was,'y no mueve la toma');
  await swipe(60,p.y+p.height+20,0,260);
  p=await box(chip);await swipe(p.x+p.width/2,p.y+14,0,36,220);await settle();
  assert.notEqual(await hour(),was,'la toma se ha movido con el dedo');await undo.tap();await page.waitForFunction(([s,t])=>document.querySelector('#race-mobile '+s+' strong').textContent===t,[meals,was]);
  // Un cambio hecho más abajo no mueve la página, y las cifras responden sin volver al resumen.
  // Con la toma elegida, abajo solo están sus botones y «Atrás». «Listo» devuelve los apartados.
  assert.equal(await N.locator('.nt-faces').isVisible(),false);assert.ok(await N.locator('[data-rm-back]').isVisible());assert.ok((await box('[data-rm-back]')).y>height-70,'la barra está abajo');
  await N.locator('[data-nt-done]').tap();await settle();await N.locator('[data-nt-face="agua"]').tap();const A=page.locator('#race-mobile[data-agua][open]');await A.waitFor();await A.locator('[data-nt-tab="bidones"]').tap();await settle();
  const salt=A.locator('[data-fuel="naTarget"]');await salt.scrollIntoViewIfNeeded();await settle();
  const before=(await box('[data-fuel="naTarget"]')).y;await salt.fill('610');await salt.blur();await A.locator('.nt-tiles').filter({hasText:/de 610/}).waitFor();
  near((await box('[data-fuel="naTarget"]')).y,before,'lo que se cambia sigue donde estaba');
  const back=A.locator('.nt-back [data-nt-op="undo"]');await back.waitFor();assert.ok((await box('[data-nt-op="undo"]')).y<(await at()).barEnd,'Deshacer sigue a mano');
  await back.tap();await A.locator('.nt-tiles').filter({hasText:/de 450/}).waitFor();
  await A.locator('[data-nt-face="nutri"]').tap();await N.waitFor();await settle();
  // Con el detalle ampliado, añadir enseña la gráfica: primero para elegir el sitio y luego con lo añadido.
  await tab('ajustes');await tab('tomas');
  const count=await N.locator(meals).count(),rows=n=>page.waitForFunction(([s,n])=>document.querySelectorAll('#race-mobile '+s).length===n,[meals,n]);
  if(!await N.locator('[data-nt-aim]').count())await page.evaluate(()=>{const e=document.querySelector('#race-mobile [data-nt-cursor]');e.value=0;e.dispatchEvent(new Event('input',{bubbles:true}))});
  await N.locator('[data-nt-aim]').tap();await settle();let now=await at();
  assert.ok(now.plot>=now.tilesEnd-1&&now.read<height,'la gráfica se ve para elegir');await shot('elegir');
  await N.locator('[data-nt-add="meal"]').tap();await N.locator('.rm-point.rm-food[aria-expanded="true"]').waitFor();await settle();now=await at();await rows(count+1);
  const added=await box('.nt-body .rm-point[aria-expanded="true"]');assert.ok(added.y>=now.barEnd-1&&added.y+added.height<=height-40,'lo añadido se ve');
  if(height>=600)near(now.plot,now.tilesEnd,'y también en la gráfica');
  await shot('anadida');await undo.tap();await rows(count);await settle();
  if(await fold.getAttribute('aria-expanded')==='true'){await fold.tap();await settle()}
  assert.equal((await at()).scroll,0);
  // Elegir una toma en la gráfica: la gráfica se queda y su editor sale debajo.
  await N.locator(chip).first().tap();await settle();now=await at();
  const row=await box('.nt-body .rm-point[aria-expanded="true"]');
  assert.ok(row.y>=now.barEnd-1&&row.y<height-90,'la toma elegida se ve');
  if(height>=600){near(now.plot,now.tilesEnd,'la gráfica sigue a la vista');near(now.bar,now.read,'las pestañas van bajo la gráfica')}
  await shot('toma');
  await N.locator('.nt-body .rm-point[aria-expanded="true"]').tap();await settle();now=await at();near(now.bar,now.tilesEnd,'sin toma elegida se recupera el sitio');
  // La barrita lateral dice por dónde va la página: baja con ella y no sale si casi todo cabe.
  await tab('ajustes');const rail=()=>N.locator('.tv-rail').evaluate(e=>{const r=e.getBoundingClientRect(),i=e.firstChild.getBoundingClientRect();return {hidden:e.hidden,top:r.top,right:r.right,bottom:r.bottom,y:i.top,end:i.bottom}});
  await settle();const first=await rail();assert.equal(first.hidden,false,'Ajustes es largo: hay barrita');assert.ok(first.right<=width&&first.top>=(await at()).barEnd-1,'junto al borde y bajo las pestañas');
  await N.locator('.rm-grid').evaluate(e=>{e.scrollTop=e.scrollHeight});await settle();const last=await rail();assert.ok(last.y>first.y+20);near(last.end,last.bottom,'al final, abajo del todo');await shot('barrita');
  assert.deepEqual(errors,[]);await page.close();
}
/** Con sitio a los lados, resumen y detalle van en dos columnas y no hay nada que ampliar. */
async function columns(face,entry,last,width,height){
  const {page,N,errors,box,shot,over}=await open(face,entry,width,height);
  await N.locator(`[data-nt-tab="${last}"]`).tap();
  const view=await box('.nt-plot'),body=await box('.nt-body');
  assert.ok(body.x>=view.x+view.width-1,'el detalle va al lado');assert.equal(await N.locator('[data-nt-fold]').isVisible(),false);assert.deepEqual(await over(),[]);
  assert.ok(await N.locator('.nt-body').evaluate(e=>e.scrollHeight>e.clientHeight));await shot(face+'-columnas');
  assert.deepEqual(errors,[]);await page.close();
}
const FACES=[['nutri','sec-avit',['ajustes','llevar','despensa']],['agua','f-paradas',['paradas','bidones']],['ritmo','pace',['ritmo','tramos','bici']]];
const jobs=[()=>phone(390,664),()=>phone(320,568),()=>phone(390,844),...FACES.flatMap(([f,e,t])=>[()=>room(f,e,t,390,664,.6),()=>room(f,e,t,320,568,.55),()=>columns(f,e,t.at(-1),844,390),()=>columns(f,e,t.at(-1),1280,800)])];
try{
  await Promise.all([0,1,2,3].map(async()=>{for(let j;j=jobs.shift();)await j()}));
  console.log('Detalle deslizante de Nutrición, Avituallamiento y Ritmo: correcto a 320, 390, 844 y 1280 px.');
}finally{await browser.close()}
