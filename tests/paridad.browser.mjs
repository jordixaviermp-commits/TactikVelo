// Un rediseño puede sumar configuración, nunca quitarla. Los controles de las páginas de la v154 (Nutrición, Bidones y fuentes, Paradas,
// Servicios, Ritmo, Ruta y Tiempo) están apuntados en controles-v154.json, en muchas situaciones. Aquí se comprueba que cada uno sigue en
// las ventanas de detalle, con los mismos topes y opciones y una sola vez.
// Con CHROMIUM_PATH se usa ese navegador en vez de Chrome instalado. Un nombre («tiempo») deja solo esa ventana.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {launch,openPlan,springs} from './detalle.mjs';

const V154=JSON.parse(readFileSync(new URL('./controles-v154.json',import.meta.url)));

/** Control de siempre → el que hace lo mismo en la ventana. Los que conservan su atributo se comparan solos. */
const SAME={
  'act:route-habits':['hb:ml','hbAdd'],
  'act:pv-reviewed':'ntOp:reviewed','act:work-settings':['ntWork:mode','ntLink:f-trabajo'],'act:tactica-review-tomas':'ntLink:f-tomas','act:planner-link>!work-settings':'ntWork:mode',
  gph:'ntPreset','act:gph-manual':'ntGph','act:pantry-toggle':'pon','act:pantry-edit':'pf:hc','act:toma-open':'ntPick','act:hr-go':'ntPick','act:toma-add':['ntAdd:meal','ntAim'],
  'feedmode:smart':'ntSpread=smart','feedmode:manual':'ntSpread=manual','hour:on':'ntSpread=hour','#every':'ntSpread=manual',
  'wm:risk':'ntPick','wm:basic':'ntBottle','wm:refills':'ntPick','wm:full':'rmFit','wm:expand':'rmFit','wm:focus':'ntSrc',wmSource:'ntSrc',
  'act:source-check':'ntState','act:fuente-avoid':'ntAvoid','act:bottle-all':'ntAll','#refill-km':'ntKms','act:refill-pick':'ntOp:refills',
  'act:drinkmode':['act:drinkmode','ntAdd:water','ntAim'],'#stkm':'ntKms','act:st-add':'ntOp:stops','act:serv-reload':['act:serv-reload','ntWhat'],'#servq':['ntFind','ntWhat'],
  'act:feed-on':['ntOp:start-own','ntOp:start'],'act:water-preview':'act:water-compare','act:water-apply':'act:water-compare',
  'act:step-engine':'ntLink:!engine','act:planner-link>!deadlines':'ruGoal','act:deadlines':'ruGoal','act:reverse':'ruReverse','act:range-off':'ruWhole','act:add-turn':'mpPut:turn','act:addwp':'mpPut:point',
  'act:prof-axis':'ruSet:profAxis','act:prof-full':'ntLink:profbox','act:climb-go':'ntPick','act:climb-rename':'ruName','act:layers-none':'ruAll:0','act:layers-all':'ruAll:1','#arrows':'ruSet:arrowsKm','#windanim':'ruAnim','chip:surface':'ruMode:superficie',
  'profcolor:subidas':'ruSet:profColor=subidas','profcolor:pendiente':'ruSet:profColor=pendiente',
  // Tiempo: cada gráfica se añade o se quita por su nombre, y la salida se elige por día, por hora o arrastrando.
  weatherTable:'wxMode','chart:0':['wxShow','wxHide'],'chart:1':['wxShow','wxHide'],'chart:2':['wxShow','wxHide'],'#chart-add':'wxShow','act:chart-more':'wxShow','act:chart-del':'wxHide','act:chart-all':['wxAll','wxHide'],
  'act:best-enable':'act:retry','act:best-day':'wxDay','act:best-pick':['wxTry','wxStart'],'act:best-apply':['wxGo','wxTry'],
  'act:planner-link>!start-calendar':'act:start-calendar',intent:['rtInt:custom','rtInt:z2'],'pace:pFlat':'rtW:flat','pace:pClimb':'rtW:climb','pace:pDown':'rtW:down'
};
for(const m of ['track','viento','rachas','temp','superficie','precision'])SAME['mode:'+m]='ruMode:'+m;
for(const l of ['mapArrows','showKm','showFont','showServ','mapFood','mapWps','mapClimbs'])SAME['chip:'+l]=SAME['layer:'+l]='ruLayer:'+l;
/** Enlaces entre páginas: en la ventana son pestañas. */
const NAV=/^act:(planner-link>(back|sec-|f-|pace|mapcard|profbox|climbs|tiempo|wx-)|goto>|best-close)/;
/** Ajustes de toda la ruta: si salieran dos veces no se sabría cuál manda. */
const ONCE=['fuel:mlh','fuel:naTarget','fuel:holders','fuel:bottleSize','fuel:refillWith','waterSweat','sweatSalt','ntGph','ntSpread','ntWork:mode','ntWork:drinkPortion','ntWork:budget',
  '#onlystock','pace:ftp','pace:rider','pace:bike','stopsel:refillMin','stopsel:stopMin','driftOn','rtGear:tyre','rtGear:position','rtDescent:road','rtDescent:dirt','rtStart','elesrc:file','elesrc:dem','ruGoal','ruReverse','ruSet:profAxis','ruSet:profColor'];

// Se añade al final de app.js: deja preparar cada situación y leer los controles.
const inject=`globalThis.TV={goTo,openNutri:()=>openRitmo({face:'nutri'}),openRitmo,openRuta:()=>openRitmo({face:'ruta'}),openTiempo:()=>openRitmo({face:'tiempo'}),update,retime,fuel,get S(){return S},changed(){pvChecked=pvTiming()},revert:()=>undoOk()&&SMART_UNDO.applied===strategyUndoStamp()};`;
const reader=()=>{
  const plain=/^(i|s|d|n|id|name|lat|lon|to|v|key|rmS|ntKms|refill|pv|g|ntOpen)$/;
  const byValue=['hb','act','fuel','bottle','pace','drift','stopsel','elesrc','officialRate','hour','bringpre','feedmode','wm','rtInt','rtW','rtGear','rtDescent','rtOk','ntOp','ntWork','ntAdd','ntLink','mode','chip','layer','climbview','profcolor','ruMode','ruLayer','ruSet','mpPut','ruAll','wxView','chart'];
  const read=el=>{
    // La lista de «Tus cambios» son atajos dentro de la misma ventana: los prueba cambios.browser.
    if(el.closest('.cb-list'))return '';
    const d=el.dataset;let k='';
    for(const x of Object.keys(d))if(!plain.test(x)||x==='ntKms'){k=x+(byValue.includes(x)&&d[x]&&d[x]!=='true'?':'+d[x]:'');break}
    if(d.pf)k='pf:'+d.k;
    if(!k&&el.id)k='#'+el.id;
    if(k==='act:planner-link'||k==='act:goto')k+='>'+(d.to||d.id||d.pv||'');
    return k&&{k,type:el.type,step:el.step,min:el.min||'',max:el.max||'',options:el.tagName==='SELECT'?[...el.options].map(o=>o.value):[],text:(el.closest('label')?.innerText||el.innerText||el.getAttribute('aria-label')||'').trim().replace(/\s+/g,' ').slice(0,60)};
  };
  /** Apunta los controles a la vista. `where` dice en qué cara y pestaña están. */
  globalThis.take=(root,out,where='')=>{
    const here={};
    for(const el of root.querySelectorAll('button,input,select,textarea')){
      if(el.closest('.leaflet-container')&&!el.closest('.layerpanel')||!el.getClientRects().length)continue;
      const c=read(el);if(!c)continue;
      const o=out[c.k]||=Object.assign(c,{places:new Set(),most:0});
      o.options=[...new Set([...o.options,...c.options])];o.places.add(where);here[c.k]=(here[c.k]||0)+1;o.most=Math.max(o.most,here[c.k]);
    }
    return out;
  };
  globalThis.flat=out=>Object.fromEntries(Object.entries(out).map(([k,c])=>[k,{...c,places:[...c.places]}]));
  globalThis.wait=(n=15)=>new Promise(r=>setTimeout(r,n));
};
/** La ventana: cada cara, cada pestaña, cada desplegable, cada fila y las opciones. */
const after=(page,open)=>page.evaluate(async open=>{
  const out={};TV[open]();await wait(120);
  const M=document.querySelector('#race-mobile'),q=s=>M.querySelector(s),own=b=>[...b.attributes].filter(a=>a.name.startsWith('data-nt')).map(a=>'['+a.name+'="'+CSS.escape(a.value)+'"]').join('');
  let where='';const all=()=>{for(let k=0;k<3;k++)for(const d of M.querySelectorAll('.nt-body details:not([open])'))d.open=true;take(M,out,where)};
  const faces=[...M.querySelectorAll('[data-nt-face]')].map(b=>b.dataset.ntFace).concat('mapa');
  for(const f of faces.length?faces:['']){
    if(f){q(f==='mapa'?'.nt-tomap,.mp-wide':'[data-nt-face="'+f+'"]').click();await wait(50)}
    if(q('.mp-set')?.getClientRects().length){const c=q('[data-nt-cursor]');c.value=c.max/2;c.dispatchEvent(new Event('input',{bubbles:true}));await wait(40);take(M,out,f+'/mapa');q('[data-mp-add]').click();await wait(30);take(M,out,f+'/añadir');q('[data-mp-close]').click();q('.mp-set').click();await wait(30)}
    for(const t of [...M.querySelectorAll('[data-nt-tab]:not(:disabled)')].map(b=>b.dataset.ntTab)){
      where=f+'/'+t;q('[data-nt-tab="'+t+'"]').click();await wait(40);
      // La mejor hora se busca sin bloquear la pantalla: aquí hay que esperarla.
      if(where==='tiempo/salida')for(let k=0;k<80&&!(q('[data-wx-try]')&&q('[data-wx-day]'));k++)await wait(50);
      all();
      for(const id of [...M.querySelectorAll('.nt-body [data-nt-pick]')].map(b=>b.dataset.ntPick)){
        const s='.nt-body [data-nt-pick="'+CSS.escape(id)+'"]';if(!q(s))continue;
        if(q(s).getAttribute('aria-expanded')!=='true')q(s).click();await wait();all();q(s+'[aria-expanded="true"]')?.click();await wait(8);
      }
      const each=async s=>{for(const sel of [...M.querySelectorAll('.nt-body '+s)].map(own).slice(0,6)){const el=q('.nt-body '+sel);if(!el)continue;if(el.getAttribute('aria-expanded')!=='true')el.click();await wait();all()}};
      await each('[data-nt-bottle]');
      for(const id of ['gel','agua']){const b=q('[data-nt-food="'+id+'"]');if(b){b.click();await wait();all()}}
      if(q('[data-nt-what]'))for(const w of ['water','service']){q('[data-nt-what="'+w+'"]').click();await wait();all();await each('[data-nt-src]')}
      for(const w of ['trabajo','motor','confianza']){if(q('[data-an="'+w+'"]')){q('[data-an="'+w+'"]').click();await wait();all()}}
      for(const w of ['graficas','horas']){if(q('[data-wx-view="'+w+'"]')){q('[data-wx-view="'+w+'"]').click();await wait();all()}}
      const other=q('[data-wx-try]:not([aria-pressed="true"]),[data-wx-day]:not([aria-pressed="true"]):not([data-wx-st=""])');if(other){other.click();for(let k=0;k<50&&!q('[data-wx-go]');k++)await wait(50);all()}
    }
    where='opciones';take(q('.rm-top'),out,where);
    if(q('[data-rm-options]')?.getClientRects().length){q('[data-rm-options]').click();await wait(25);take(q('.rm-settings'),out,where);q('[data-rm-back]').click();await wait()}
  }
  if(M.open)q('[data-rm-back]').click();await wait(50);return flat(out)},open);

const states={
  comida:{
    'recién creada':()=>{},
    'ritmo cambiado después':()=>{TV.changed();TV.S.pace.intent='tempo';TV.retime();TV.update()},
    'una toma cada 30 min':()=>{TV.S.feedMode='manual';TV.S.every=30;TV.fuel().tomas=null;TV.update()},
    'mi hora tipo':()=>{const F=TV.fuel();F.hourOn=true;F.tomas=null;F.hour={terrain:true,slots:[{min:15,items:[{id:'platano',n:1}]},{min:40,items:[]}]};TV.update()},
    'solo lo que tengo':()=>{TV.fuel().onlyStock=true;TV.update()},
    'bidones a mano y uno de más':()=>{const F=TV.fuel();Object.assign(F,{bottlesMode:'manual',holders:2,refillWith:'igual',drinkMode:'manual',refills:[{d:26000}],
      bottles:[{ml:600,hc:20,na:300},{ml:600,hc:0,na:0},{ml:750,hc:40,na:300},{ml:600,hc:0,na:0,pick:{d:22000}}]});TV.retime();TV.update()},
    'paradas con comida':()=>{TV.S.wps.push({d:30000,type:'oficial',name:'Puesto 1',stop:5,water:true,food:'trae',bring:[]},{d:45000,type:'otro',name:'Parada',stop:10,water:false,food:'no'});TV.retime();TV.update()},
    'solo avituallamientos oficiales':()=>{TV.S.wps.push({d:30000,type:'oficial',name:'Puesto 1',stop:7,water:true,food:'trae'});TV.fuel().officialOnly=true;TV.retime();TV.update()},
    'sin plan de nutrición':()=>{TV.S.feeding=false;TV.S.exp.tomas=false;TV.retime();TV.update()}
  },
  ruta:{
    'recién creada':()=>{},
    'tramo, giro, punto y hora límite':()=>{const S=TV.S;S.wps.push({d:12000,type:'cruce',name:'Cruce',turn:'IZQ'},{d:30000,type:'otro',name:'Mirador'});S.arrivalGoal=S.start+3600000;S.mapArrows=true;TV.retime();TV.update()},
    'altitud con ruido y firme conocido':()=>{const S=TV.S,L=S.track.distance;S.surf={segs:[{d0:0,d1:L*.3,cls:'carretera'},{d0:L*.3,d1:L,cls:'pista'}]};S.full.quality.noise=8;S.climbView='todas';TV.retime();TV.update()}
  },
  tiempo:{
    'recién creada':()=>{},
    'solo dos gráficas y otro horario':()=>{const S=TV.S;S.charts=['viento','uv'];S.pace.intent='tempo';TV.retime();TV.update()},
    'sin previsión':()=>{const S=TV.S;S.wx=null;S.wxKey='';S.along=S.alongCentral=S.alongSlow=null;S.wxErr='Sin conexión';TV.update()},
    'previsión desactivada':()=>{const S=TV.S;S.sources={...S.sources,weather:false};TV.retime();TV.update()}
  },
  ritmo:{
    'recién creada':()=>{},
    'vatios, fatiga y una subida a mano':()=>{const S=TV.S;Object.assign(S.pace,{intent:'custom',pFlat:170,pClimb:200,pDown:60,drift:{on:true,pct:8,afterH:1,afterKm:40}});S.pace.climbs=[{d0:26500,d1:32000,rev:false,w:230}];TV.retime();TV.update()},
    'MTB con sendero':()=>{const S=TV.S,L=S.track.distance;S.surf={segs:[{d0:0,d1:L*.3,cls:'carretera'},{d0:L*.3,d1:L*.8,cls:'pista'},{d0:L*.8,d1:L,cls:'sendero'}]};S.pace.profile='mtb';TV.retime();TV.update()},
    'carretera por pista, altitud con ruido y ruta antigua':()=>{const S=TV.S,L=S.track.distance;S.surf={segs:[{d0:0,d1:L*.3,cls:'carretera'},{d0:L*.3,d1:L,cls:'pista'}]};S.full.quality.noise=8;S.pace.migrated={kmh:24,w:150};TV.retime();TV.update()}
  }
};
/** La ventana «Alimentos y gramos», que ahora es la pestaña Despensa: cada campo con sus topes. */
const LARDER={'pf:name':'','pf:hc':'0…150','pf:na':'0…2000','pf:caf':'0…400','pf:ml':'100…1000',pon:'','#pn-name':'','#pn-kind':'','#pn-hc':'0…150','act:pantry-add':'','act:pantry-reset':'','hb:ml':'','hb:count':'','hb:bottleHc':'0…250','#hb-name':'','#hb-kind':'','#hb-hc':'1…150','hbAdd':'','#onlystock':''};
// Con los bidones a mano no se elige el de salida.
const larder=(b,name)=>Object.entries(LARDER).filter(([k,t])=>!(/a mano/.test(name)&&k.startsWith('hb:'))&&(!b[k]||t&&b[k].min+'…'+b[k].max!==t)).map(([k])=>`Despensa: falta ${k} o han cambiado sus topes`);
/** Todo lo que no cuadra entre las páginas de siempre y la ventana. */
function differences(a,b,kind){
  const bad=[],labels=Object.keys(a);
  for(const k of labels){
    if(b[k]){
      const x=a[k],y=b[k],miss=x.options.filter(o=>!y.options.includes(o));
      // El campo de minutos admite los valores del antiguo selector y todos los intermedios.
      if(k==='ststop'&&x.options.length&&y.type==='number'){
        if(y.min!=='0'||y.max!=='180'||y.step!=='1'||!x.options.every(v=>Number.isInteger(+v)&&+v>=+y.min&&+v<=+y.max))
          bad.push('Tiempo parado debe admitir de 0 a 180 min de uno en uno, incluidas todas las opciones antiguas');
        continue;
      }
      if(x.min!==y.min||x.max!==y.max)bad.push(`«${x.text}» (${k}): topes ${x.min||'—'}…${x.max||'—'} y ahora ${y.min||'—'}…${y.max||'—'}`);
      if(miss.length)bad.push(`«${x.text}» (${k}): faltan las opciones ${miss.join(', ')}`);
      continue;
    }
    if(NAV.test(k))continue;
    const to=[SAME[k]||[]].flat();
    if(!to.some(t=>t.includes('=')?b[t.split('=')[0]]?.options.includes(t.split('=')[1]):b[t]))bad.push(`Falta «${a[k].text}» (${k})`);
    else if(/^pace:/.test(k)){const y=b[to[0]];if(a[k].min!==y.min||a[k].max!==y.max)bad.push(`«${a[k].text}» (${k}): topes ${a[k].min}…${a[k].max} y ahora ${y.min}…${y.max}`)}
  }
  for(const [k,c] of Object.entries(b)){
    if(ONCE.includes(k)&&(c.places.length>1||c.most>1))bad.push(`«${c.text}» (${k}) sale ${c.places.length>1?'en '+c.places.join(' y '):c.most+' veces'}`);
    if(/^act:(planner-link|goto)/.test(k))bad.push(`«${c.text}» (${k}) lleva al menú antiguo`);
    if(/^ntLink:/.test(k)&&!/^ntLink:(!|f-trabajo$|f-tomas$|pace$|profbox$)/.test(k))bad.push(`«${c.text}» (${k}) sale de la ventana`);
  }
  return bad;
}

const browser=await launch(),fails=[],counts=[],water=await springs();
try{
  const only=process.argv[2],work=Object.entries(states).filter(([kind])=>!only||kind===only).flatMap(([kind,list])=>Object.entries(list).map(([name,set])=>({kind,name,set})));
  await Promise.all([0,1,2,3].map(async()=>{
    for(let job;job=work.shift();){
      const {page,errors}=await openPlan(browser,{inject,water});
      await page.waitForTimeout(300);await page.evaluate(reader);await page.evaluate(job.set);await page.waitForTimeout(100);
      const a=V154.estados[job.kind][job.name],b=await after(page,{comida:'openNutri',ritmo:'openRitmo',ruta:'openRuta',tiempo:'openTiempo'}[job.kind]);
      counts.push(`${job.kind} · ${job.name}: ${Object.keys(a).length} controles de siempre, ${Object.keys(b).length} en la ventana`);
      for(const x of [...differences(a,b,job.kind),...job.kind==='comida'&&!/oficiales/.test(job.name)?larder(b,job.name):[]])fails.push(`${job.kind} · ${job.name} · ${x}`);
      for(const e of errors)fails.push(`${job.kind} · ${job.name} · error: ${e}`);
      await page.close();
    }
  }));

  // La estrategia de avisos estaba en un diálogo aparte: mismos campos, topes y modalidades.
  const {page,errors}=await openPlan(browser,{inject,water});
  const range=e=>[e.min,e.max,e.tagName==='SELECT'?[...e.options].map(o=>o.value).join():''].join(' ');
  // En v63 los avisos ya distinguen fracciones de bidón y recargas automáticamente.
  const old={...V154.avisos,checks:V154.avisos.checks.split(',').filter(k=>k!=='drinkDisplay').join(',')};
  const now=await page.evaluate(async range=>{
    range=eval(range);TV.goTo('top');TV.openNutri();await new Promise(r=>setTimeout(r,150));
    const M=document.querySelector('#race-mobile'),q=s=>M.querySelector(s),wait=()=>new Promise(r=>setTimeout(r,60)),out={},checks=new Set();
    const open=async(f,t)=>{q(`[data-nt-face="${f}"]`).click();await wait();q(`[data-nt-tab="${t}"]`).click();await wait();for(const d of M.querySelectorAll('.nt-body details'))d.open=true};
    const all=mode=>{for(const e of M.querySelectorAll('.nt-body [data-nt-work]'))if(e.type==='checkbox')checks.add(e.dataset.ntWork);else if(e.dataset.ntWork!=='mode')out[mode+' '+e.dataset.ntWork.replace(/^portion$/,'drinkPortion')]=range(e)};
    for(const mode of ['kj','time','adaptive','off']){
      await open('nutri','ajustes');const s=q('[data-nt-work="mode"]');out.modes=[...s.options].map(o=>o.value).sort().join();
      if(s.value!==mode){s.value=mode;s.dispatchEvent(new Event('change',{bubbles:true}));await wait()}
      await open('nutri','ajustes');all(mode);if(q('[data-nt-op="work-remember"]'))checks.add('remember');
      await open('agua','bidones');all(mode);
    }
    // «Separar bebida y recargas» solo se ofrece con recordatorios de bebida.
    const p=q('[data-nt-work="drinkPortion"]');p.value='1';p.dispatchEvent(new Event('change',{bubbles:true}));await wait();all('');
    for(const k of Object.keys(out))if(k.startsWith(' '))delete out[k];
    out.checks=[...checks].sort().join();return out},String(range));
  for(const k of Object.keys(old))if(old[k]!==now[k])fails.push(`Estrategia de avisos · ${k}: antes «${old[k]}», ahora «${now[k]??'no está'}»`);
  fails.push(...errors);
}finally{await browser.close();}
console.log(counts.sort().join('\n'));
assert.deepEqual(fails,[],fails.length+' diferencias:\n'+fails.join('\n'));
console.log('Todo lo que se podía configurar sigue en las ventanas de detalle, una sola vez y con los mismos topes.');
