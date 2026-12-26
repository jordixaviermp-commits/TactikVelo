// Pantalla de detalle del Planner: resumen fijo (aviso, tres cifras y gráfica corrediza) y pestañas que suben por encima. El mapa
// tiene su propia cara (mapa.js), que ocupa toda la pantalla y se crea la primera vez que se abre.
// Aquí está lo común a Nutrición, Avituallamiento y Bicicleta y ritmo: abrir y cerrar, elegir un punto, moverlo, repintar sin
// perder el foco, deshacer y pasar de una cara a otra. Cada cara solo dice qué enseña. El plan lo cambia app.js por `onChange`;
// los controles que ya existían llevan sus mismos atributos `data-*` y los atiende él directamente.
import {pointAt,gradeAt,slopeKind} from './logic.js';
import {numberKm} from './en-ruta-view.js';
import {makeBookMap} from './book-map.js';
import {icon} from './book-view.js';
import {makeSheetFlow} from './sheet-flow.js';
import {makeStrip} from './strip.js';
import {changesHtml,countChanges,changeRuns} from './cambios.js';
import {n0,n1,esc,clamp,control,remove,badge,attrs,plural} from './sheet-rows.js';

function makeView(faces,name){
  const el=document.createElement('dialog'),many=faces.length>1;
  // Mismo identificador que En ruta y Rutómetro: comparten hoja de estilos y nunca están abiertos a la vez.
  el.id='race-mobile';el.className='tv-ui';el.dataset.book='';el.dataset.sheet='';el.dataset.mode='consult';el.setAttribute('aria-labelledby','rm-title');
  el.innerHTML=`
    <header class="rm-top"><img alt="" src="icons/mark.svg" width="32" height="32">
      <div class="nt-title"><h2 class="tv-title" id="rm-title"></h2><small>${esc(name)}</small></div>
      ${many?`<nav class="nt-faces" aria-label="Cambiar de apartado">${faces.filter(f=>!f.aside).map(f=>`<button type="button" data-nt-face="${f.key}" aria-label="${f.label}">${icon(f.glyph)}<span class="nt-long">${f.label}</span><span class="nt-short">${f.short||f.label}</span></button>`).join('')}</nav>`:''}
      ${control('options','Tus cambios y opciones','edit')}${control('back','Volver','close')}</header>
    <div class="nt-busy" role="status"><p><i aria-hidden="true"></i><span></span></p></div>
    <div class="rm-grid">
      <section class="rm-view" aria-label="Resumen">
        <div class="mp-modes" role="group" aria-label="Color del recorrido"></div>
        <div class="rm-mapbox"><div class="rm-map" aria-label="Mapa del recorrido"></div>
          <div class="rm-guidance"><button type="button" class="tv-action mp-set" data-mp-panel>${icon('options')}Ajustes</button></div>
          <div class="rm-map-tools">${control('fit','Ver toda la ruta','fit')}${control('me','Dónde estoy','locate')}${faces.some(f=>f.key==='mapa')?`<button type="button" class="tv-action mp-wide" data-nt-cross="mapa:" aria-label="Abrir el mapa con todos sus colores y ajustes" title="Abrir el mapa">${icon('map')}</button>`:''}</div>
          <div class="rm-mapnote"><span class="rm-offline" hidden></span><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a></div>
          <div class="rm-foot"><div class="rm-legend" aria-label="Leyenda del mapa"></div><div class="mp-slot"></div></div><input type="checkbox" data-rm-local hidden></div>
        <div class="rm-metrics rm-glance nt-tiles"></div>
        <div class="nt-plot"></div>
        <div class="nt-key" aria-label="Leyenda de la gráfica"></div>
        <div class="rm-read"></div>
      </section>
      <section class="rm-sheet" aria-label="Detalle">
        <div class="nt-bar"><div class="nt-tabs" role="tablist" aria-label="Detalle"></div><span class="nt-back"></span>
          <button type="button" class="nt-tool nt-fold" data-nt-fold aria-expanded="false" aria-label="Ampliar el detalle" title="Ampliar el detalle">${icon('up')}</button></div>
        <div class="nt-state"></div>
        <div class="rm-scroll nt-body" role="tabpanel" tabindex="0"></div>
        <div class="rm-bottom"></div>
      </section>
    </div>
    <section class="rm-settings" aria-label="Opciones" hidden><div class="nt-options"></div>
      <button type="button" class="tv-action is-navy" data-rm-done></button></section>`;
  // En el móvil la cabecera es la barra de abajo: volver lleva flecha y nombre.
  el.querySelector('[data-rm-back]').insertAdjacentHTML('beforeend',icon('back')+'<span>Atrás</span>');
  el.querySelector('[data-rm-options]').insertAdjacentHTML('beforeend','<span>Cambios</span>');
  return el;
}

/**
 * Cada cara: `{key,label,short,glyph,title,list,data,aside,make(api)}`. `short` es su nombre en el móvil, `data` la parte del plan que lee si
 * no es la general y `aside` la deja fuera de la barra (Mapa y Avisos). `make` devuelve qué enseña:
 * `points` elegibles, `verdict`, `notices` (avisos de cada pestaña), `tiles`, `strip`, `tabs`, `state`, `sheet` y, si hace falta, `legend`, `read`, `tools`,
 * `drop`, `bottom`, `options`, `go`, `tile`, `add`, `place`, `opens`, `pick`, `ops`, `click`, `change`, `input`, `mounted` y `shown`.
 * Una cara que enseña un plan de prueba usa `quit` (se deja la pestaña), `fresh` (ha llegado otro plan) `explored` (se mueve la línea) y
 * `holds` (la gráfica no se esconde aunque no haya nada elegido).
 * La que lleva `map` enseña además el mapa, con `layer`, `pois`, `poi`, `marks`, `flow`, `modes` (los colores) y `card` (la ficha del
 * punto tocado), y `back` cierra lo que tenga encima. `land` elige lo que otra cara le pide y no es uno de sus puntos.
 */
export function openSheet({faces,face,tab:first,data,changes=null,from=null,resolve=null,onChange,onLink,onExit}){
  if(document.getElementById('race-mobile'))return;
  let D=data;
  const total=D.points?.at(-1)?.d;
  if(!Number.isFinite(total)||total<=0)return;
  const points=D.points.map(p=>({lat:p.lat,lon:p.lon,d:p.d,es:p.es??p.ele}));
  const life=new AbortController(),{signal}=life,modal=makeView(faces,D.name||''),find=s=>modal.querySelector(s);
  const origin=document.activeElement,note=document.getElementById('toast'),home=note?.parentElement,body=find('.nt-body'),plot=find('.nt-plot'),settings=find('.rm-settings');
  let F=null,cur=0,sel=null,tab='',undo=0,next=null,committed=false,pressing=false,acting=false,aiming=false,waiting=null,wanted=null;
  const kept={},opened=new Set();
  // De dónde se ha llegado a esta cara, para volver con «Atrás». Tocar un apartado de la barra empieza de nuevo.
  let trail=from?.trail||[];
  document.body.append(modal);
  // El aviso inferior tiene que verse encima de esta pantalla.
  if(note)modal.append(note);
  modal.showModal();

  const change=c=>onChange(c),reveal=(el,...rest)=>flow.reveal(el,...rest);
  /** Repite el gesto de un control del Planner sin tenerlo en pantalla (arrastrar un relleno, por ejemplo). */
  function native(type,data,value,checked=false){
    const el=document.createElement(type==='click'?'button':'input');
    Object.assign(el.dataset,data);el.hidden=true;if(checked){el.type='checkbox';el.checked=true}else if(value!==undefined)el.value=value;
    modal.append(el);
    if(type==='click')el.click();else el.dispatchEvent(new Event('change',{bubbles:true}));
    el.remove();
  }
  const reasons=new Set(),thoughts=[];
  function decide(){
    if(!thoughts.length)return;
    acting=true;try{for(const fn of thoughts.splice(0))fn()}finally{busy('change',false);setTimeout(()=>{acting=false})}
  }
  function busy(why,on){on?reasons.add(why):reasons.delete(why);const b=find('.nt-busy'),show=reasons.size>0,out=b.querySelector('span'),t=show?'Calculando…':'';b.classList.toggle('is-on',show);if(out.textContent!==t)out.textContent=t}
  const api={points,total,opened,body,find,signal,change,native,reveal,show,choose,aim,explore,render,home:()=>{flow.pin(true);if(!flow.seen())flow.home()},top:()=>flow.home(),pickNone:(paint=true)=>{sel=null;if(paint)render()},trace,
    get D(){return D},get pressing(){return pressing},get tab(){return tab},get strip(){return strip},get cur(){return cur},get sel(){return sel},
    leave:id=>leave(id),cross,options:on=>setOptions(on),group:id=>body.querySelector(`[data-g="${id}"]`),ele,under:d=>terrain(d),
    /** Tras un cambio que llega por un control del Planner, el punto nuevo queda elegido. */
    want(kind,d,then){wanted={kind,d};try{then()}finally{if(wanted){wanted=null;return false}}return true},
    /** Aviso de que se está calculando, mientras quede algún motivo. */
    busy,
    /** Un cambio que tarda: primero sale el aviso y, ya pintado, se calcula. */
    think(fn){
      busy('change',true);thoughts.push(fn);
      requestAnimationFrame(()=>setTimeout(()=>{if(modal.open)decide()}));
    },
    /** Prueba lo que se está arrastrando. El control sigue al dedo: si calcular cuesta, se espera a que pare un momento. */
    tryout(){
      let timer=0,job=null,cost=99;
      const run=()=>{timer=0;const fn=job;job=null;if(!fn||!modal.open)return;const a=performance.now();try{fn()}finally{cost=performance.now()-a;busy('try',false)}};
      signal.addEventListener('abort',()=>clearTimeout(timer),{once:true});
      return {ask(fn){job=fn;if(cost<20){timer||=setTimeout(run,16);return}busy('try',true);clearTimeout(timer);timer=setTimeout(run,140)},stop(){clearTimeout(timer);timer=0;job=null;busy('try',false)}};
    },
    /** Enseña otro plan en el resumen sin tocar el detalle: para ver el efecto mientras se arrastra. */
    live(data){const place=flow.place;D=data;copy();drawTop();drawStrip();drawRead();flow.measure();flow.restore(place)}};
  const made=faces.map(f=>({...f,...f.make(f.data?Object.create(api,{D:{get:()=>D[f.data]()}}):api)}));
  F=made.find(f=>f.key===(from?.face||face))||made[0];

  function ele(d){const p=pointAt(points,d);return Number.isFinite(p?.es)?p.es:0}
  const copy=()=>D.points.forEach((p,i)=>{points[i].es=p.es??p.ele});
  const chosen=()=>F.points().find(p=>p.id===sel)||null;

  // El mapa se crea al abrir su cara. Tocar un punto abre su ficha sin mover el encuadre.
  let map=null,looked=false;
  // En una pantalla grande el mapa acompaña a todas las caras, encima de la gráfica. En el móvil solo está en la suya.
  const roomy=window.matchMedia('(min-width:861px) and (min-height:561px)'),mapped=()=>!!F.map||roomy.matches;
  roomy.addEventListener('change',()=>{if(modal.open)render()},{signal});
  const openMap=()=>map||=window.L?makeBookMap(modal,D,points,p=>p.id===undefined?null:choose(p.id),(d,passes,poi)=>{if(poi&&F.poi)return F.poi(poi);explore(d);strip.show(cur)},signal,{past:true,snap:.25,calm:()=>!!F.map}):null;
  const strip=makeStrip(plot,signal,{points,total,explore,
    moving:(id,d)=>{const p=F.points().find(p=>p.id===id);cur=d;if(F.moving?.(p,d))return;drawRead(d,p)},
    move:(id,d)=>{
      const p=F.points().find(p=>p.id===id);pressing=false;
      if(d===null||!p)return render();
      acting=true;place(p,d);setTimeout(()=>{acting=false});
    }});
  const flow=makeSheetFlow(modal,signal);

  // ---------- resumen fijo ----------
  function drawTop(){
    find('.nt-tiles').innerHTML=F.tiles().map(t=>`<button type="button" data-nt-tile="${t.k}" aria-pressed="${!!t.on}" ${t.off?'disabled':''}><span>${icon(t.glyph)}${t.name}</span><strong class="${t.cls||''}">${t.value}</strong><small>${t.small}</small></button>`).join('');
    const legend=F.legend?.()||'',key=find(F.map?'.rm-legend':'.nt-key');key.hidden=!legend;key.innerHTML=legend;
    // Los colores se deslizan de lado: el elegido queda siempre a la vista.
    if(F.map){const bar=find('.mp-modes'),x=bar.scrollLeft;bar.innerHTML=F.modes();bar.scrollLeft=x;const on=bar.querySelector('[aria-pressed=true]');if(on&&(on.offsetLeft<bar.scrollLeft||on.offsetLeft+on.offsetWidth>bar.scrollLeft+bar.clientWidth))bar.scrollLeft=on.offsetLeft-12}
    for(const f of made){
      const b=find(`[data-nt-face="${f.key}"]`);if(!b)continue;
      const w=f===F?null:f.verdict(),alert=w&&w.level==='bad';
      b.setAttribute('aria-pressed',String(f===F));b.classList.toggle('has-alert',!!alert);
      b.setAttribute('aria-label',f.label+(alert?': '+w.text:''));
    }
  }
  function drawStrip(){
    const s=F.strip(),L=D.line;
    strip.draw({axis:'time',T:L.T,start:L.start,at:L.at,dAt:L.dAt,clock:D.clock,climbs:L.climbs,towns:L.towns,label:'Perfil de la ruta',...s,pins:(s.pins||[]).map(p=>({...p,on:p.id===sel}))});
  }
  /** Qué hay bajo la línea: subida con lo que queda, pendiente y llano o bajada. */
  function terrain(d){
    if(!D.hasEle)return 'Sin altitud';
    const c=D.line.climbs.find(c=>d>=c.d0-1&&d<c.d1),g=gradeAt(points,d,100),pct=n0(Math.abs(g)*100)+' %',kind=slopeKind(g);
    if(c)return `Subida ${c.no}${c.name?' '+c.name:''} · ${g<-.005?'−':''}${pct} · quedan ${n1((c.d1-d)/1000)} km`;
    return kind==='bajada'?'Bajada del '+pct:kind==='llano'?'Llano':'Subiendo al '+pct;
  }
  function drawRead(d=cur,moving=null){
    const zoom=strip.long()?`<button type="button" class="nt-zoom" data-nt-zoom aria-pressed="${strip.fit}" aria-label="${strip.fit?'Ver la gráfica en detalle':'Ver toda la ruta en la gráfica'}" title="${strip.fit?'Ver en detalle':'Ver toda la ruta'}">${icon(strip.fit?'zoom':'wide')}</button>`:'';
    // El punto elegido se puede quitar desde aquí, sin buscarlo en la lista.
    const p=chosen(),drop=p&&!moving&&!F.adds?.().length&&Math.abs(p.d-d)<1?F.drop?.(p):null;
    find('.rm-read').innerHTML=`<div><p><strong>${numberKm(d)} km</strong><span>${D.clock(d)}</span>${D.hasEle?`<span>${n0(ele(d))} m</span>`:''}</p><p><b>${moving?'Suelta para mover · ':''}${esc(terrain(d))}</b>${F.read?`<span class="nt-extra">${F.read(d)}</span>`:''}</p></div>${drop?remove('Quitar '+p.label,drop):''}${F.tools?.()||''}${F.map||!faces.some(f=>f.key==='mapa')?'':`<button type="button" class="nt-tomap" data-nt-cross="mapa:" aria-label="Abrir el mapa">${icon('map')}<span>Mapa</span></button>`}${zoom}`;
  }
  /** La barra de abajo responde a lo que se toca: con un punto elegido, moverlo o quitarlo; si no, qué añadir donde está la línea. */
  function pointBar(adds){
    const p=chosen(),here=p&&Math.abs(p.d-cur)<1,drop=here?F.drop?.(p):null,where=`km <i>${numberKm(cur)}</i> <em>· ${D.clock(cur)}</em>`;
    if(here&&(p.move||drop)){
      const step=(n,t,g)=>`<button type="button" data-nt-nudge="${n}" aria-label="${t} medio kilómetro ${esc(p.label)}" ${n<0&&p.d<=300||n>0&&p.d>=total-300?'disabled':''}>${n<0?icon(g):''}0,5 km${n>0?icon(g):''}</button>`;
      return `<p class="nt-now">${badge(p.kind)}<b>${esc(p.label)}</b><span>${where}</span></p>${p.move?step(-500,'Atrasar','back')+step(500,'Adelantar','next'):''}${drop?`<button type="button" class="is-drop"${attrs(drop)} aria-label="Quitar ${esc(p.label)}">${icon('trash')}Quitar</button>`:''}<button type="button" data-nt-done>Listo</button>`;
    }
    if(cur<300||cur>total-300)return `<button type="button" data-nt-aim>${icon('plus')}Elige en la gráfica dónde añadir</button>`;
    return `<p class="nt-now"><b>Añadir aquí</b><span>${where}</span></p>`+adds.map(([k,g,t])=>`<button type="button" data-nt-add="${k}" aria-label="Añadir ${t.toLowerCase()} en el km ${numberKm(cur)}">${badge(g)}${t}</button>`).join('');
  }
  function drawBottom(){
    const adds=F.adds?.()||[],box=find('.rm-bottom'),html=adds.length?pointBar(adds):F.bottom?.()||'';
    box.hidden=!html;box.innerHTML=html;
    // Con un punto elegido, moverlo y quitarlo ocupan el sitio de los apartados (solo en el móvil).
    modal.classList.toggle('nt-acting',!!box.querySelector('[data-nt-done]'));
  }
  function drawMap(){
    if(!mapped())return;
    const first=!map;if(!openMap()){find('.rm-map').innerHTML='<p class="rm-empty">El mapa no se ha podido cargar. Comprueba la conexión y vuelve a abrir la app.</p>';return}
    map.setEvents(F.points());
    const l=F.layer?.();map.setLayer(l?.cells||[],l?.order||[]);
    map.setPois(F.pois?.()||[]);map.setMarks(F.marks?.()||[]);map.setFlow(F.flow?.()||null);
    // Acompañando, lleva hasta el punto elegido o cambiado y, al soltarlo, vuelve a verse toda la ruta.
    const p=chosen();if(F.map||p)map.inspect(p);if(first&&!p||!F.map&&!p&&looked)map.fit();
    looked=!!p;
    find('.mp-slot').innerHTML=F.card?.()||'';if(F.map)map.settle();
  }
  /** Repinta la gráfica y lo que se lee en ella, sin tocar el detalle: mientras un gesto está en marcha. */
  function trace(){drawStrip();drawRead();drawBottom()}

  // ---------- detalle ----------
  /** Cambia todo menos el control que se está usando: volver a crear el selector de hora de un móvil lo cerraría. */
  function around(old,next,keep){
    const a=[...old.children],b=[...next.children];
    if(a.length===b.length)a.forEach((el,i)=>{if(el!==keep)el.contains(keep)?around(el,b[i],keep):el.replaceWith(b[i])});
  }
  /** Lo que hay que mirar en cada pestaña: un globo con cuántos y, dentro, su línea si la pestaña no lo cuenta ya. */
  const notices=k=>(F.notices?.()||[]).filter(n=>n.tab===k);
  function globe(k){
    const n=notices(k);if(!n.length)return '';
    return `<em class="${n.some(x=>x.level==='bad')?'is-bad':''}" aria-label="${plural(n.length,'aviso','avisos')}">${n.length}</em>`;
  }
  const lines=()=>notices(tab).filter(n=>!n.shown).map(n=>n.go?`<button type="button" class="nt-note is-${n.level}" data-nt-go="${esc(n.go)}">${badge('alert')}<b>${esc(n.text)}</b>${icon('next')}</button>`:`<p class="nt-note is-${n.level}">${badge('alert')}<b>${esc(n.text)}</b></p>`).join('');
  const sheet=()=>lines()+F.sheet();
  function drawSheet(){
    const tabs=F.tabs();
    if(!tabs.some(([k,,off])=>k===tab&&!off))tab=tabs.find(([,,off])=>!off)[0];
    find('.nt-tabs').innerHTML=tabs.map(([k,t,off])=>`<button type="button" role="tab" data-nt-tab="${k}" aria-selected="${tab===k}" ${off?'disabled':''}>${t}${globe(k)}</button>`).join('');
    find('.nt-state').innerHTML=F.state();
    find('.nt-back').innerHTML=undo?`<button type="button" class="nt-tool" data-nt-op="undo" aria-label="Deshacer el último cambio" title="Deshacer">${icon('undo')}</button>`:'';
    body.setAttribute('aria-label',tabs.find(([k])=>k===tab)[1].replace(/<em.*?<\/em>|<[^>]+>/g,''));
    const time=document.activeElement;
    if(/^(time|datetime-local)$/.test(time?.type)&&body.contains(time)){const next=document.createElement('div');next.innerHTML=sheet();around(body,next,time)}
    else body.innerHTML=sheet();
    F.mounted?.();
    drawBottom();
  }

  // ---------- pintar ----------
  // El foco vuelve al mismo control después de repintar.
  const mark=el=>el&&modal.contains(el)&&Object.keys(el.dataset).length+el.id.length?el.tagName+(el.id?'#'+el.id:'')+[...el.attributes].filter(a=>a.name.startsWith('data-')).map(a=>`[${a.name}="${CSS.escape(a.value)}"]`).join(''):'';
  const where=el=>['.nt-plot','.nt-body','.nt-tiles','.nt-tabs','.nt-back','.nt-state','.rm-bottom','.rm-read','.nt-options','.nt-faces','.mp-modes','.mp-slot','.rm-legend'].find(s=>el?.closest(s))||'';
  function render(){
    if(!sel&&!aiming&&!F.holds?.())flow.pin(false);
    const place=flow.place,had=document.activeElement,key=mark(had),part=where(had);
    // Lo que se acaba de tocar, o la fila elegida, no se mueve de debajo del dedo aunque lo de encima cambie de alto.
    const used=mark(acting?.closest?.('button,input,select')),still=[()=>used&&body.querySelector(used),()=>sel&&rowOf(sel)].map(get=>({get,y:get()?.getBoundingClientRect?.().top})).filter(a=>a.y!==undefined);
    drawTop();drawStrip();drawRead();drawSheet();
    drawOptions();
    drawMap();
    flow.measure();flow.restore(place);
    const kept=still.find(a=>a.get());if(kept)flow.hold(kept.y,kept.get().getBoundingClientRect().top);
    if(key&&part&&!document.activeElement?.matches(key))modal.querySelector(part+' '+key)?.focus({preventScroll:true});
  }
  // El panel de la cabecera: tus cambios frente al motor y, debajo, lo propio de cada cara. Solo se rehace con un plan nuevo.
  let mine=null,mineOf=null,runs=[];
  function drawOptions(){
    if(changes&&mineOf!==D){mineOf=D;mine=changes();runs=mine?changeRuns(mine):[]}
    const b=find('[data-rm-options]'),n=mine?countChanges(mine.groups):0,t=n?`Tus cambios (${n}) y opciones`:'Tus cambios y opciones';
    find('.nt-options').innerHTML=(mine?changesHtml(mine,undo):'')+(F.options?.()||'');
    b.hidden=!mine&&!F.options||!settings.hidden;b.title=t;b.setAttribute('aria-label',t);n?b.dataset.count=n:delete b.dataset.count;
  }
  const rowOf=id=>body.querySelector(`[data-nt-pick="${CSS.escape(id)}"]`);
  /** Elegir un punto. Si se veía el perfil, se queda a la vista mientras se edita. Una fila de la lista no se mueve si su editor cabe. */
  function choose(id,listed=false){
    if(F.pick?.(id))return;
    const seen=flow.seen();
    aiming=false;sel=sel===id?null:id;
    const p=chosen();
    if(p){cur=p.d;tab=F.listOf?.(p)||F.list}
    flow.pin(!!p&&seen);
    render();
    if(p){strip.show(p.d);const el=rowOf(p.id);flow.reveal(el,!listed,el?.nextElementSibling)}
  }
  /** Abre una pestaña desde el principio y con todo el alto. */
  function show(k){F.quit?.();const smooth=!flow.folded();aiming=false;tab=k;sel=null;render();flow.start(smooth);F.shown?.(tab)}
  /** Pone el cursor en mitad de la ruta, con el perfil a la vista, para elegir dónde añadir. */
  function aim(){aiming=true;flow.pin(true);if(!flow.seen())flow.home();explore(total/2);strip.show(cur);strip.focus()}
  /** Mueve la línea y lo que depende de ella. */
  function explore(d){cur=clamp(d,0,total);drawRead();drawBottom();if(mapped())map?.update(cur,true);F.explored?.()}
  /** Pasa a otra cara. La línea y la gráfica se quedan donde estaban. */
  function swap(key,paint=true){
    const f=made.find(f=>f.key===key);if(!f||f===F)return;
    if(F){F.quit?.();kept[F.key]=tab}
    for(const x of made)delete modal.dataset[x.key];
    modal.classList.remove('mp-open');
    F=f;sel=null;aiming=false;tab=kept[key]||F.tabs()[0][0];
    modal.dataset[key]='';find('#rm-title').textContent=F.title;find('[data-rm-done]').textContent='Volver a '+F.title;
    settings.setAttribute('aria-label','Opciones de '+F.title);
    if(paint){flow.pin(false);render();F.shown?.(tab)}
  }
  /** Apunta dónde se está antes de seguir un enlace. */
  const remember=(changes=settings.hidden?'':direct?'direct':'open')=>{trail.push({face:F.key,tab,cur,sel,changes,top:find('.rm-grid').scrollTop,under:body.scrollTop});trail=trail.slice(-12)};
  /** Vuelve al sitio anterior. Devuelve false si se entró directamente a esta cara. */
  function retrace(){
    const at=trail.pop();if(!at)return false;
    swap(at.face);tab=at.tab;cur=at.cur;sel=F.points().some(p=>p.id===at.sel)?at.sel:null;flow.pin(!!sel);render();strip.show(cur);
    find('.rm-grid').scrollTop=at.top;body.scrollTop=at.under;
    if(at.changes){setOptions(true);direct=at.changes==='direct'}
    return true;
  }
  /** «cara:sitio»: un dato que se cambia en la otra cara lleva hasta allí sin salir de la ventana. */
  function cross(at){const [key,...to]=at.split(':');if(key!==F.key)remember('');swap(key);F.go?.(to.join(':'))}
  /** Llega desde otra cara, u otra ventana, a un punto concreto. */
  function land({kind,at}){
    if(F.land?.(kind,at))return;
    const p=F.points().filter(p=>p.kind===kind).sort((a,b)=>Math.abs(a.d-at)-Math.abs(b.d-at))[0];
    if(p&&Math.abs(p.d-at)<2000){sel=null;choose(p.id)}
  }
  // Quien abre «Tus cambios» desde fuera vuelve a donde estaba al cerrarlos.
  let direct=false;
  function setOptions(on){
    direct=false;
    settings.hidden=!on;find('.rm-grid').inert=on;
    const b=find('[data-rm-options]');b.setAttribute('aria-expanded',String(on));b.hidden=on||!mine&&!F.options;
    if(on){settings.scrollTop=0;find('[data-rm-back]').focus({preventScroll:true})}else if(settings.contains(document.activeElement))b.focus({preventScroll:true});
  }
  /** Mueve un punto al soltarlo en la gráfica. Un km no válido no recalcula nada: el punto vuelve a su sitio. */
  function place(p,d){
    d=clamp(d,300,total-300);cur=d;flow.pin(true);
    if(F.place(p,d)===false)render();
  }
  function refresh(fresh,{open,text,undo:can}={}){
    if(!modal.open||fresh.points.length!==points.length)return;
    // Un dato que llega solo (previsión, fuentes) espera a que se suelte el dedo o se acabe de escribir.
    if(pressing||!acting&&!text&&document.activeElement?.matches?.('.nt-body :is(input:not([type=checkbox]),select)')){waiting={fresh,extra:{open,text,undo:can}};return}
    waiting=null;
    const before=chosen(),kin=()=>F.points().filter(p=>p.kind===before?.kind),n=kin().length;
    D=fresh;undo=can||0;copy();F.fresh?.();
    const list=F.points(),near=(kind,d)=>list.filter(p=>p.kind===kind).sort((a,b)=>Math.abs(a.d-d)-Math.abs(b.d-d))[0];
    // Si no se ha añadido ni quitado nada, lo elegido es lo mismo aunque haya vuelto a su sitio. Si no, lo que quede cerca.
    const same=before&&kin().length===n&&kin().find(p=>p.id===before.id),moved=!!F.opens?.(open,list)||!!wanted;
    const aim=F.opens?.(open,list)||(wanted?near(wanted.kind,wanted.d):before?same||near(before.kind,before.d):null);
    // La línea acompaña al punto elegido, salvo que se esté mirando otro km.
    const along=!!before&&Math.abs(cur-before.d)<1;
    wanted=null;sel=aim&&(moved||aim===same||Math.abs(aim.d-before.d)<2000)?aim.id:null;
    if(sel&&moved)tab=F.listOf?.(aim)||F.list;
    if(sel&&(moved||along))cur=aim.d;
    render();
    if(sel&&along&&!moved)strip.show(cur);
    if(sel&&moved){strip.show(cur);const el=rowOf(sel);flow.reveal(el,false,el?.nextElementSibling)}
  }

  // ---------- gestos ----------
  modal.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b||b.disabled)return;
    const s=b.dataset;
    // Cambiar de cara enseña primero su resumen, como si se abriera.
    if(s.ntFace){
      // Con «Tus cambios» abierto, tocar un apartado lo cierra y va a él.
      if(!settings.hidden)setOptions(false);
      trail=[];if(s.ntFace!==F.key){swap(s.ntFace);flow.home()}return}
    if(s.ntPick!==undefined)return choose(s.ntPick,body.contains(b));
    if(s.ntTab){sel=null;return show(s.ntTab)}
    if(s.ntTile)return F.tile?.(s.ntTile);
    if(s.ntGo!==undefined)return s.ntGo?F.go?.(s.ntGo):undefined;
    if(s.ntCross)return cross(s.ntCross);
    if(s.ntLink)return leave(s.ntLink);
    if(s.ntZoom!==undefined){strip.zoom();return drawRead()}
    if(s.cbBack!==undefined)return change({type:'back',run:runs[+s.cbBack]});
    if(s.ntOp==='undo')return change({type:'undo'});
    if(s.ntOp)return F.ops?.[s.ntOp]?.(s);
    if(s.ntDone!==undefined)return chosen()&&choose(sel);
    if(s.ntNudge){const p=chosen();return p&&place(p,p.d+ +s.ntNudge)}
    if(s.ntAim!==undefined)return aim();
    if(s.ntAdd){
      // Lo que se añade se ve en la gráfica, donde se puede arrastrar.
      aiming=false;flow.pin(true);return F.add?.(s.ntAdd,cur);
    }
    F.click?.(s,b);
  });
  modal.addEventListener('change',e=>{F.change?.(e.target,e.target.dataset)});
  modal.addEventListener('input',e=>{F.input?.(e.target,e.target.dataset)});
  // Desplegables propios: se recuerdan mientras la pantalla está abierta.
  body.addEventListener('click',e=>{const d=e.target.closest('summary')?.parentElement,k=d?.dataset.ntOpen;if(k)d.open?opened.delete(k):opened.add(k)});
  // Lo que se toca a continuación va detrás de lo que aún se estaba pensando: así «Deshacer» sigue el orden. La pantalla espera
  // a que acabe el toque para repintarse, y el control tocado no desaparece antes de responder.
  for(const type of ['click','change'])modal.addEventListener(type,()=>{if(!thoughts.length)return;const was=pressing;pressing=true;try{decide()}finally{pressing=was;resume()}},true);
  for(const type of ['click','change'])modal.addEventListener(type,e=>{acting=e.target;setTimeout(()=>{acting=false})},true);
  const resume=()=>setTimeout(()=>{if(waiting&&modal.open){const {fresh,extra}=waiting;refresh(fresh,extra)}});
  modal.addEventListener('pointerdown',()=>{pressing=true},true);
  for(const type of ['pointerup','pointercancel'])window.addEventListener(type,()=>{pressing=false;resume()},{capture:true,signal});
  modal.addEventListener('focusout',resume);
  plot.addEventListener('keydown',e=>{
    const b=e.target.closest('[data-nt-drag]'),step={ArrowLeft:-500,ArrowRight:500}[e.key];if(!b||!step)return;
    e.preventDefault();acting=true;const p=F.points().find(p=>p.id===b.dataset.ntPick);if(p)place(p,p.d+step);setTimeout(()=>{acting=false});
    plot.querySelector(`[data-nt-pick="${sel}"]`)?.focus({preventScroll:true});
  });
  find('[data-rm-fit]').onclick=()=>map?.fit();
  find('[data-rm-me]').onclick=()=>map?.me(text=>{const s=find('.rm-offline');s.hidden=!text;s.textContent=text});
  find('[data-rm-options]').onclick=()=>setOptions(true);
  find('[data-rm-done]').onclick=()=>setOptions(false);
  find('[data-rm-back]').onclick=()=>settings.hidden?F.back?.()?render():retrace()||back():direct?back():setOptions(false);

  // ---------- salir ----------
  const observer=new ResizeObserver(()=>drawRead());observer.observe(plot);
  const push=()=>{try{history.pushState({raceMobile:true},'');committed=true}catch{}};
  push();
  window.addEventListener('popstate',()=>{
    // «Atrás» cierra primero el editor que esté encima.
    const over=[...document.querySelectorAll('dialog[open]')].find(x=>x!==modal);
    if(over){over.close();push();return}
    if(!settings.hidden&&!direct){setOptions(false);push();return}
    // Quien ya sale hacia otra ventana no se queda en el sitio anterior de esta.
    if(!next&&F.back?.()){render();push();return}
    if(!next&&settings.hidden&&retrace()){push();return}
    committed=false;modal.close();
  },{signal});
  function back(){if(committed&&history.state?.raceMobile)history.back();else modal.close()}
  function leave(id){
    // Lo que está en otro apartado de esta misma ventana se abre sin salir de ella.
    const at=resolve?.(id);if(at&&jump(at))return;
    const changes=direct;if(!settings.hidden)setOptions(false);next=()=>onLink(id,{face:F.key,tab,changes,trail});back()}
  modal.addEventListener('cancel',e=>{
    if(e.target!==modal)return;
    e.preventDefault();
    if(!settings.hidden&&!direct)setOptions(false);else if(settings.hidden&&F.back?.())render();else if(!settings.hidden||!retrace())back();
  });
  modal.addEventListener('close',e=>{
    if(e.target!==modal)return;
    if(note)home.append(note);
    observer.disconnect();life.abort();modal.remove();
    if(origin?.isConnected)origin.focus({preventScroll:true});
    onExit?.(!!next);next?.();
  });
  const start=F.key;F=null;settings.hidden=true;
  swap(start,false);
  tab=from?.tab||first||tab;render();
  // Quien llega directo a una pestaña que no es la primera la encuentra ya ampliada.
  if(tab!==F.tabs()[0][0])flow.start(false);
  if(from?.go)F.go?.(from.go);else F.shown?.(tab);
  if(from?.pick)land(from.pick);
  if(from?.changes){setOptions(true);direct=true}
  find('[data-rm-back]').focus({preventScroll:true});
  /** Va a un sitio de esta ventana. Devuelve false si es de otra. */
  function jump(at){
    if(!faces.some(f=>f.key===at.face))return false;
    remember();
    if(!settings.hidden)setOptions(false);
    if(at.face!==F.key)swap(at.face);
    if(at.tab)show(at.tab);
    if(at.go)F.go?.(at.go);
    if(at.pick)land(at.pick);
    if(at.changes)setOptions(true);
    return true;
  }
  return {refresh,leave,jump,get face(){return F.key},get pressing(){return pressing},
    /** Repinta con el mismo plan: ha terminado algo que se calculaba aparte. No interrumpe un gesto ni a quien escribe. */
    repaint(){if(modal.open&&!pressing&&!document.activeElement?.matches?.('.nt-body :is(input:not([type=checkbox]),select)'))render();else if(modal.open)setTimeout(()=>this.repaint(),250)}};
}
