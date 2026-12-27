// Bicicleta y ritmo: con qué esfuerzo vas, dónde lo pones y a qué hora llegas. Es una cara de la ventana de detalle (sheet-view.js).
// Aquí solo se pinta y se recoge el cambio. Los controles que ya tenía la página de Ritmo llevan sus mismos atributos `data-*`,
// así que los atiende app.js; lo propio (arrastrar vatios, volver al motor, cambiar el material) va por `change`.
import {INTENTS,GOALS,BIKE_PROFILES,indexAt,intentShares} from './logic.js';
import {numberKm} from './en-ruta-view.js';
import {icon} from './book-view.js';
import {editorFor} from './book-edit.js';
import {n0,n1,esc,clamp,plural,attrs,badge,row,num,pick,check,act,info,group,edit,tag} from './sheet-rows.js';

const PLANS=Object.entries(INTENTS).filter(([k])=>k!=='custom');
const ZONES=[['flat','pFlat','Llano'],['climb','pClimb','Subida'],['down','pDown','Bajada']];
/** Cortes de color: fracción del FTP o km/h. Cinco pasos de un solo tono; más oscuro es más. */
const BANDS={power:[.4,.65,.8,.95],speed:[15,25,35,45]};
const band=(kind,v)=>{const i=BANDS[kind].findIndex(x=>v<x);return i<0?4:i};
const five=v=>Math.round(v/5)*5,pct=v=>Math.round(v*100)+' %';
const span=ms=>{const m=Math.round(ms/60000);return m>=60?Math.floor(m/60)+' h '+String(m%60).padStart(2,'0')+' min':m+' min'};
/** Minutos de diferencia, con signo. */
const later=ms=>{const m=Math.round(ms/60000);return m?(m>0?'+':'−')+Math.abs(m)+' min':'igual'};
const two=v=>v.toFixed(2).replace('.',',');

/** Lo que falta por arreglar o confirmar, lo más grave primero, con la pestaña y el sitio donde se hace. */
export function paceTodo(D){
  const p=D.pace,w=D.watts,has=Object.fromEntries(D.quality.items.map(i=>[i.id,i])),bike=has.profile,out=[];
  if(bike?.fix.profile)out.push({tab:'bici',go:'tipo',level:'bad',text:n0(D.unpaved)+' % de pista: ¿otra bici?',why:bike.text,fix:['Poner Gravel',{'data-profile':'gravel'}]});
  if(has.watts)out.push({tab:'ritmo',go:'vatios',level:'warn',text:'Vatios sin confirmar',ok:`${w.flat} W en llano y ${w.climb} W en subida`});
  if(has.ftp)out.push({tab:'ritmo',go:'vatios',level:'warn',text:`FTP sin confirmar: ${n0(p.ftp)} W`,ok:`FTP ${n0(p.ftp)} W`});
  if(has.kg)out.push({tab:'bici',go:'peso',level:'warn',text:'Pesos sin confirmar',ok:`${kilos(p.rider)} y bici de ${kilos(p.bike)}`});
  if(bike&&!bike.fix.profile)out.push({tab:'bici',go:'tipo',level:'warn',text:'Tipo de bici sin confirmar',ok:'bici '+BIKE_PROFILES[p.profile].label});
  return out;
}
const kilos=v=>v.toLocaleString('es-ES',{maximumFractionDigits:1})+' kg';
/** Lo que has decidido tú frente a lo que haría el motor. */
export function paceOwn(D){
  const p=D.pace,out=[];
  if(p.intent==='custom'){
    for(const [k,,name] of ZONES)if(D.watts[k]!==D.planned[k])out.push(name);
    if(!out.length)out.push('Vatios fijos');
  }
  for(const c of D.climbs)if(c.own)out.push(c.name);
  if(p.drift.on)out.push('Fatiga');
  return out;
}
/** Medias entre dos km: tiempo en marcha, vatios y velocidad. Se suma una vez y cada consulta es inmediata. */
export function paceMeans(points,seg){
  const n=points.length,ms=new Float64Array(n),work=new Float64Array(n);
  for(let i=1;i<n;i++){const dt=seg.dt[i-1]||0;ms[i]=ms[i-1]+dt;work[i]=work[i-1]+(seg.w[i-1]||0)*dt}
  const at=(sum,d)=>{
    const i=indexAt(points,d);if(!i)return 0;
    const a=points[i-1].d,len=points[i].d-a;
    return len>0?sum[i-1]+(sum[i]-sum[i-1])*Math.min(1,Math.max(0,(d-a)/len)):sum[i];
  };
  return (a,b)=>{const t=at(ms,b)-at(ms,a);return {ms:t,w:t>0?(at(work,b)-at(work,a))/t:0,v:t>0?(b-a)/t*3600:0}};
}
/** Toda la ruta coloreada por esfuerzo (`power`) o velocidad (`speed`), con los mismos cortes que la gráfica de Ritmo. */
export function paceCells(points,seg,kind,ftp){
  const total=points.at(-1).d,means=paceMeans(points,seg),n=clamp(Math.round(total/250),40,400),cells=[];
  for(let i=0;i<n;i++){
    const a=total*i/n,b=total*(i+1)/n,m=means(a,b),k=band(kind,kind==='power'?m.w/ftp:m.v),color=`var(--k-esf-${k})`,last=cells.at(-1);
    if(last?.color===color)last.to=b;else cells.push({from:a,to:b,color});
  }
  return cells;
}
/** Leyenda de esos colores. Sin FTP se dan vatios. */
export const paceScale=(kind,ftp,shown)=>{
  const cut=i=>kind==='speed'?BANDS.speed[i]:shown?Math.round(BANDS.power[i]*100):n0(BANDS.power[i]*ftp),unit=kind==='speed'?'km/h':shown?'% FTP':'W';
  return [0,1,2,3,4].map(i=>[`var(--k-esf-${i})`,i===4?`más de ${cut(3)} ${unit}`:i?`${cut(i-1)}–${cut(i)}`:'<'+cut(0)]);
};
/** La ruta entera en tramos seguidos: cada subida del plan y, entre ellas, llano o bajada. Lo que mide menos de 900 m se une al de al lado. */
export function paceSections(points,climbs){
  const total=points.at(-1).d,STEP=300,ele=d=>{const i=indexAt(points,d),b=points[i],a=points[i-1]||b,len=b.d-a.d;return len>0?a.es+(b.es-a.es)*(d-a.d)/len:b.es};
  const climbAt=d=>climbs.find(c=>d>=c.start&&d<c.end),down=d=>ele(Math.min(total,d+STEP))-ele(Math.max(0,d-STEP))<=-.03*2*STEP;
  const cuts=[...new Set([0,total,...climbs.flatMap(c=>[c.start,c.end]),...Array.from({length:Math.floor(total/STEP)},(_,i)=>i*STEP)])].filter(d=>d>=0&&d<=total).sort((a,b)=>a-b);
  let out=[];
  for(let i=1;i<cuts.length;i++){
    const c=climbAt((cuts[i-1]+cuts[i])/2),kind=c?'climb':down((cuts[i-1]+cuts[i])/2)?'down':'flat',key=c?'c'+c.i:kind,last=out.at(-1);
    if(last?.key===key)last.d1=cuts[i];else out.push({key,kind,c,d0:cuts[i-1],d1:cuts[i]});
  }
  for(let again=true;again;){
    again=false;
    const i=out.findIndex(s=>s.kind!=='climb'&&s.d1-s.d0<900&&[out[out.indexOf(s)-1],out[out.indexOf(s)+1]].some(x=>x&&x.kind!=='climb'));
    if(i>=0){
      const near=out[i-1]&&out[i-1].kind!=='climb'?out[i-1]:out[i+1];
      near.d0=Math.min(near.d0,out[i].d0);near.d1=Math.max(near.d1,out[i].d1);out.splice(i,1);again=true;
    }
    out=out.filter((s,j)=>{const p=out[j-1];if(p?.key===s.key){p.d1=s.d1;return false}return true});
  }
  return out.map((s,i)=>s.c?{id:s.key,kind:'climb',d0:s.d0,d1:s.d1,c:s.c,name:s.c.name}:{id:'s'+i,kind:s.kind,d0:s.d0,d1:s.d1,name:s.kind==='down'?'Bajada':'Llano y repechos'});
}

function make(api){
  const {opened,body,find,total}=api,trying=api.tryout();
  // Cambiar el ritmo rehace el plan entero: antes de empezar sale el aviso.
  const change=c=>api.think(()=>api.change(c));
  let layer='power',memo=null,jobs=[],timer=0,wait=0,due=null,drag=null,base=null;
  api.signal.addEventListener('abort',()=>{clearTimeout(timer);clearTimeout(wait);clearTimeout(bump?.t)},{once:true});
  /** Lo que se deduce del plan, una sola vez por plan. */
  const facts=()=>{
    const D=api.D;
    if(memo?.D!==D)memo={D,means:paceMeans(D.points,D.seg),list:paceSections(api.points,D.climbs),todo:paceTodo(D),own:paceOwn(D)};
    return memo;
  };
  const custom=()=>api.D.pace.intent==='custom';
  /** Donde se empieza a notar la fatiga. Si manda el km elegido, sale ese y no el punto del recorrido que le sigue. */
  const tired=()=>{
    const D=api.D,i=D.pace.drift.on&&D.seg.tired?D.seg.tired.indexOf(1):-1,km=D.pace.drift.afterKm*1000;
    return i<0?null:D.points[Math.max(0,i-2)].d<km&&D.points[i].d>=km?km:D.points[i].d;
  };
  const secAt=d=>facts().list.find(s=>d>=s.d0&&d<s.d1)||facts().list.at(-1);
  const wattsOf=s=>s.c?s.c.target:api.D.watts[s.kind];
  const points=()=>{
    const t=tired();
    return [...facts().list.map(s=>({id:s.id,kind:s.kind,d:s.d0,end:s.d1,label:s.name,quiet:!s.c,c:s.c?.i})),
      ...(t==null?[]:[{id:'tired',kind:'tired',d:t,label:'Empieza la fatiga',move:true}])].sort((a,b)=>a.d-b.d);
  };

  // ---------- lo que tarda en calcularse ----------
  // Cada alternativa repite el plan entero con ese cambio. Si ya se sabe, sale; si no, llega después, de una en una y sin
  // parar la pantalla.
  const soon=(c,text,wrap=(t,at)=>`<span${at}>${t}</span>`,empty='…')=>{
    const r=api.D.known(c);if(r)return wrap(text(r),'');
    jobs.push({c,text});return wrap(empty,` data-rt-job="${jobs.length-1}"`);
  };
  function fill(){
    clearTimeout(timer);
    const D=api.D,todo=jobs.map((j,i)=>({...j,i}));jobs=[];
    const next=()=>{
      if(api.D!==D)return;
      if(api.pressing){timer=setTimeout(next,200);return}
      const j=todo.shift();if(!j)return;
      const el=body.querySelector(`[data-rt-job="${j.i}"]`);
      if(el){let r=null;try{r=D.with(j.c)}catch{}el.removeAttribute('data-rt-job');el.innerHTML=r?j.text(r):'—'}
      timer=setTimeout(next,12);
    };
    if(todo.length)timer=setTimeout(next,40);
  }
  const gap=c=>r=>later(r.total-api.D.total);
  /** Enseña el efecto mientras se arrastra, sin guardar nada. */
  function preview(c,then){
    base||=api.D;
    trying.ask(()=>{const D=(base||api.D).preview(c);if(D&&base){api.live(D);then?.()}});
  }
  // El selector de hora avisa con cada cifra: se aplica al parar un momento, al salir del campo o antes de lo siguiente que se toque.
  const flush=()=>{clearTimeout(wait);const min=due;due=null;if(min!==null)change({type:'start',min})};
  body.addEventListener('focusout',e=>{if(e.target.dataset.rtStart===undefined)return;clearTimeout(wait);if(due!==null)wait=setTimeout(flush);else if(!e.target.value)wait=setTimeout(api.render)},{signal:api.signal});
  // Va después de que la ventana sepa que hay un dedo puesto: así no se repinta debajo y el toque no se pierde.
  body.closest('dialog').addEventListener('pointerdown',e=>{if(bump&&!e.target.closest('[data-rt-bump]'))bumped();if(due!==null&&!e.target.closest('[data-rt-start]'))flush()},{signal:api.signal});
  const settle=()=>{trying.stop();base=null};
  // Tocar varias veces «5 W» suma: se calcula una sola vez, al parar.
  let bump=null;
  const bumped=()=>{if(!bump)return;clearTimeout(bump.t);const b=bump;bump=null;if(b.x.c)change({type:'climb',i:b.x.c.i,w:b.w});else setWatts(b.x.kind,b.w)};

  // ---------- gráfica ----------
  const height=()=>find('.nt-plot').clientHeight>=170?46:32;
  const scaleTop=()=>layer==='power'?Math.max(api.D.pace.ftp*1.15,...ZONES.map(([k])=>api.D.watts[k]),...api.D.climbs.map(c=>c.target)):50;
  /** Vatios o velocidad de cada tramo, debajo del perfil. */
  function lane(){
    const D=api.D,{means}=facts(),h=height(),top=scaleTop(),p=points().find(p=>p.id===api.sel),t=tired();
    return {h,draw(x,W,inv){
      const x0=x(0),n=clamp(Math.round((x(total)-x0)/3),60,1500),w=(x(total)-x0)/n,bars=['','','','',''];
      for(let i=0;i<n;i++){
        const a=inv(x0+i*w),b=inv(x0+(i+1)*w);if(b-a<1)continue;   // parado
        const m=means(a,b),v=layer==='power'?m.w:m.v;
        bars[band(layer,layer==='power'?v/D.pace.ftp:v)]+=`M${(x0+i*w).toFixed(1)} ${h}V${(h-Math.max(1.5,(h-1)*Math.min(1,v/top))).toFixed(1)}h${(w+.4).toFixed(2)}V${h}Z`;
      }
      const y=h-(h-1)*D.pace.ftp/top;
      return `<rect class="rt-back" x="${x0}" width="${(x(total)-x0).toFixed(1)}" height="${h}"/>`+(t==null?'':`<rect class="rt-tired" x="${x(t).toFixed(1)}" width="${(x(total)-x(t)).toFixed(1)}" height="${h}"/>`)
        +bars.map((d,i)=>d&&`<path class="rt-${i}" d="${d}"/>`).join('')
        +(layer==='power'&&D.ftpShown?`<path class="rt-ftp" d="M${x0} ${y.toFixed(1)}H${x(total).toFixed(1)}"/>`+Array.from({length:Math.ceil((x(total)-x0)/600)},(_,i)=>`<text class="rt-ftpt" x="${(x0+4+i*600).toFixed(1)}" y="${(y+11).toFixed(1)}">FTP ${n0(D.pace.ftp)}</text>`).join(''):'')
        +(p?.end?`<rect class="rt-box" x="${x(p.d).toFixed(1)}" y="1" width="${Math.max(2,x(p.end)-x(p.d)).toFixed(1)}" height="${h-2}"/>`:'');
    }};
  }
  // El mando de vatios no se repinta con la gráfica: así no se suelta mientras el dedo lo lleva.
  const grip=document.createElement('button');
  grip.type='button';grip.className='rt-grip';grip.hidden=true;grip.setAttribute('role','slider');grip.setAttribute('aria-orientation','vertical');
  grip.innerHTML=icon('move')+'<b></b>';
  function placeGrip({x,y,W,ribbon}){
    if(grip.parentElement!==ribbon)ribbon.append(grip);
    const p=points().find(p=>p.id===api.sel),c=p?.c===undefined?null:api.D.climbs.find(c=>c.i===p.c);
    grip.hidden=!c||layer!=='power';if(grip.hidden)return;
    const h=height();
    grip.style.left=clamp((x(c.start)+x(c.end))/2,46,Math.max(46,W-46)).toFixed(1)+'px';
    grip.style.top=(y+h-(h-1)*Math.min(1,c.target/scaleTop())).toFixed(1)+'px';
    grip.querySelector('b').textContent=n0(c.target)+' W';
    for(const [k,v] of Object.entries({label:'Vatios de '+c.name+'. Flechas arriba y abajo',valuemin:60,valuemax:600,valuenow:Math.round(c.target)}))grip.setAttribute('aria-'+k,v);
  }
  const climbNow=()=>{const p=points().find(p=>p.id===api.sel);return api.D.climbs.find(c=>c.i===p?.c)};
  grip.addEventListener('pointerdown',e=>{
    const c=climbNow();if(!c||e.button)return;
    drag={y:e.clientY,w:c.target,now:c.target,i:c.i};grip.setPointerCapture(e.pointerId);grip.classList.add('is-drag');
  });
  grip.addEventListener('pointermove',e=>{
    if(!drag)return;
    const w=Math.abs(drag.y-e.clientY)<3?drag.w:clamp(five(drag.w+(drag.y-e.clientY)*1.5),60,600);
    if(w===drag.now)return;
    // El mando sigue al dedo; las cifras y la gráfica llegan en cuanto se calculan.
    drag.now=w;grip.querySelector('b').textContent=n0(w)+' W';grip.setAttribute('aria-valuenow',w);preview({type:'climb',i:drag.i,w});
  });
  const letGo=cancel=>{
    if(!drag)return;
    const {i,w,now}=drag,from=base;drag=null;grip.classList.remove('is-drag');settle();
    if(!cancel&&now!==w)change({type:'climb',i,w:now});else if(from)api.live(from);
  };
  grip.addEventListener('pointerup',()=>letGo(false));grip.addEventListener('pointercancel',()=>letGo(true));
  grip.addEventListener('keydown',e=>{
    const by={ArrowUp:5,ArrowRight:5,ArrowDown:-5,ArrowLeft:-5}[e.key],c=climbNow();if(!by||!c)return;
    e.preventDefault();change({type:'climb',i:c.i,w:clamp(Math.round(c.target)+by,60,600)});
  });

  // ---------- Ritmo ----------
  const use=(text,at)=>`<button type="button" class="rm-set nt-use"${attrs(at)}><span>${text}</span><b>Usar</b></button>`;
  const confirm=(text,what)=>`<button type="button" class="rm-set nt-use rt-ok" data-rt-ok="${what}"><span>${text}</span><b>Es correcto</b></button>`;
  const fix=x=>`<div class="nt-who rt-fix"><span>${esc(x.why)}</span><button type="button"${attrs(x.fix[1])}>${x.fix[0]}</button></div>`;
  const doubt='<em class="nt-tag rt-todo">Sin confirmar</em>';
  /** Una intensidad con la hora a la que llegarías y lo que cuesta. */
  function plan(k,i,on){
    const D=api.D,c={type:'intent',value:k},L=on?{total:D.total,...D.load}:null,mine=k==='custom',s=intentShares(D.pace,k),w=mine?D.watts:{flat:Math.round(D.pace.ftp*s.flat),climb:Math.round(D.pace.ftp*s.climb)};
    const cell=(text,wrap,empty)=>L?wrap(text(L),''):soon(c,text,wrap,empty),power=D.ftpShown||!mine;
    if(mine&&!on)return `<button type="button" class="rt-int" role="radio" aria-checked="false" data-rt-int="custom"><i class="rt-dot"></i><span><b>Personalizado</b><small>Tú pones los vatios de llano, subida y bajada</small></span></button>`;
    return `<button type="button" class="rt-int" role="radio" aria-checked="${on}" ${mine?'data-nt-go="vatios"':`data-rt-int="${k}"`}><i class="rt-dot"></i><span><b>${esc(i.label)}</b><small>${w.flat} W llano · ${w.climb} W subida</small></span>`
      +cell(r=>`${esc(D.at(r.total))}<small>${on?'tu plan':later(r.total-D.total)}</small>`,(t,at)=>`<strong${at}>${t}</strong>`)
      +(power?cell(r=>`<u class="rt-${band('power',r.if)}" style="width:${Math.min(100,r.if*100).toFixed(0)}%"></u>`,(t,at)=>`<em class="rt-load"${at}>${t}</em>`,''):'')
      +cell(r=>(power?pct(r.if)+' FTP · ':'')+n0(r.kJ)+' kJ',(t,at)=>`<small class="rt-eff"${at}>${t}</small>`,'')+'</button>';
  }
  function scale([k,field,name]){
    const D=api.D,p=D.pace,w=D.watts[k],[min,max]=D.limits[field],own=custom()&&w!==D.planned[k],hi=Math.min(max,Math.max(w,five(Math.ceil(p.ftp*(k==='down'?.6:1.2)))));
    const at=v=>clamp((v-min)/(hi-min)*100,0,100).toFixed(2),marks=PLANS.map(([id])=>({id,mine:id===D.base}));
    for(const m of marks)m.w=Math.round(p.ftp*intentShares(p,m.id)[k]);
    return `<div class="nt-guide rt-watts"><div class="rt-line"><span><b>${name}</b>${tag(own)}<small data-rt-share>${D.ftpShown?pct(w/p.ftp)+' del FTP':'Vatios fijos'}</small></span>${num({'data-rt-w':k,'aria-label':'Vatios en '+name.toLowerCase()},w,'W',min,max)}</div>
      <div class="nt-scale"><div class="nt-track">${marks.map(m=>`<u class="${m.mine?'is-mine':''}" style="left:${at(m.w)}%"></u>`).join('')}</div><input type="range" data-rt-slide="${k}" min="${min}" max="${hi}" step="5" value="${w}" aria-label="Vatios en ${name.toLowerCase()}"></div>
      <p class="rt-ref">${marks.map(m=>m.mine?`<b>${INTENTS[m.id].short} ${m.w}</b>`:`${INTENTS[m.id].short} ${m.w}`).join(' · ')}</p>
      ${own?use(`El motor propone ${D.planned[k]} W para ${INTENTS[D.base].short}`,{'data-rt-back':k}):''}</div>`;
  }
  /** «¿A qué vas?»: abierta mientras no se elige; después, plegada en una línea. */
  function goals(){
    const p=api.D.pace,g=GOALS[p.goal],down={careful:'bajadas prudentes',fast:'bajadas rápidas'};
    const stops=x=>x.stopsPerHour?(x===g&&p.estimatedPauses===true?'pausas estimadas activas':'pausas opcionales en Ruta'):'sin pausas estimadas';
    const line=x=>`${INTENTS[x.intent].short} · ${down[x.dirt]||'bajadas normales'}${x.drift?' · con fatiga':''}<br>${stops(x)}`;
    return `<details class="nt-adv" data-nt-open="goal" ${!g||opened.has('goal')?'open':''}><summary><span><b>¿A qué vas?</b><small>${g?`${g.label} · ${stops(g)}`:'Sin decidir'}</small></span></summary>`
      +`<div role="radiogroup" aria-label="¿A qué vas?">${Object.entries(GOALS).map(([k,x])=>`<button type="button" class="rt-int" role="radio" aria-checked="${p.goal===k}" data-rt-goal="${k}"><i class="rt-dot"></i><span><b>${x.label}</b><small>${line(x)}</small></span></button>`).join('')}</div>`
      +`<p class="nt-why1">Ajusta intensidad, bajadas en tierra y fatiga. <button type="button" class="step-link" data-nt-cross="ruta:pausas">Editar paradas</button>${g?' <button type="button" class="step-link" data-rt-goal="">Quitar</button>':''}</p></details>`;
  }
  function pace(){
    const D=api.D,p=D.pace,{own,todo}=facts(),d=p.drift,t=tired(),L=D.load,cust=custom(),ask=todo.filter(x=>x.ok),lim=D.limits,q=D.quality.tips.find(x=>x.id==='migrated');
    const other=INTENTS[D.base==='z2'?'tempo':'z2'],stops=(key,list)=>pick({'data-stopsel':key},p[key],[...new Set([...list,p[key]])].sort((a,b)=>a-b).map(m=>[m,m+' min']));
    return todo.filter(x=>x.fix&&x.tab==='ritmo').map(fix).join('')
      +(ask.length?`<div class="nt-who is-ask"><span><b>${plural(ask.length,'dato por confirmar','datos por confirmar')}</b>${ask.map(x=>esc(x.ok)).join(' · ')}</span><button type="button" data-act="pace-ok">Está bien así</button></div>`:'')
      +`<div class="nt-who"><button type="button" class="rt-motor" data-nt-cross="ruta:motor">${own.length?`<b>${plural(own.length,'decisión tuya','decisiones tuyas')}</b>${esc(own.slice(0,4).join(', '))}${own.length>4?'…':''}. El resto, del motor ${esc(D.engine)}.`:`<b>Sigues al motor ${esc(D.engine)} en todo</b>Tú eliges la intensidad; el motor calcula vatios y horas.`}<em>Por qué este motor y compararlo ›</em></button>${own.length?'<button type="button" data-nt-op="engine">Volver al motor</button>':''}</div>`
      +(p.profile==='mtb'?goals():'')
      +group('Vatios','debajo, lo que propone el motor','vatios')+(q?`<p class="nt-why1">${esc(q.text)}</p>`:'')
      +ZONES.map(scale).join('')+(cust&&!(p.ok.pFlat&&p.ok.pClimb)?edit(confirm('Vatios puestos a mano','watts')):'')
      +'<div data-g="ftp">'+edit(row('Tu FTP '+(p.ok.ftp?'':doubt),num({'data-pace':'ftp'},p.ftp,'W',...lim.ftp),'De él salen todos los demás'),p.ok.ftp?'':confirm('¿Son los vatios que sostienes una hora?','ftp'))+'</div>'
      +'<p class="nt-why1">«Subida» cuenta desde el 3 % de pendiente y «bajada» desde el −3 %. Son vatios medios, no normalizados.</p>'
      +`<details class="nt-adv rt-plans" data-g="intensidad" data-nt-open="plans" ${opened.has('plans')?'open':''}><summary><span><b>Intensidad del día: ${esc(INTENTS[p.intent].label)}</b><small>Llegas a las ${esc(D.arrive.at)} · toca para comparar o cambiarla</small></span></summary><div role="radiogroup" aria-label="Intensidad del día">${cust?plan('custom',INTENTS.custom,true):''}${PLANS.map(([k,i])=>plan(k,i,!cust&&p.intent===k)).join('')}${cust?'':plan('custom',INTENTS.custom,false)}</div>`
      +soon({type:'intent',value:D.base==='z2'?'tempo':'z2'},r=>{const m=Math.round((r.total-D.total)/60000),kJ=Math.round(r.kJ-(L?.kJ||0));return `Con ${other.short} llegarías ${m?Math.abs(m)+' min '+(m<0?'antes':'después'):'a la misma hora'}, con ${n0(Math.abs(kJ))} kJ ${kJ<0?'menos':'más'}. El motor no elige por ti: calcula qué pasa con cada una.`},(x,at)=>`<p class="nt-why1"${at}>${x}</p>`,'El motor no elige por ti: calcula qué pasa con cada una.')+'</details>'
      +(D.cal.n>=3?`<p class="nt-why1">El tiempo ya se ajusta con ${plural(D.cal.n,'salida tuya','salidas tuyas')}: ${n1(D.cal.factor*100)} % del calculado.</p>`:'')
      +group('Salida y llegada',D.wind?'con el viento previsto':'sin previsión de viento','llegada')+edit(row('Hora de salida',`<span><input type="time" data-rt-start value="${D.time}"></span>`),act('Día',D.day,{'data-act':'start-calendar'}),act('Mejor hora','Comparar horas',{'data-act':'best'}),
        info('Duración',span(D.total)+(D.total-D.moving>=60000?`<small class="rt-sub">${span(D.moving)} en marcha</small>`:'')),info('Llegada',`${esc(D.arrive.at)}${D.arrive.day?' <small class="rt-sub">'+esc(D.arrive.day)+'</small>':''}<small class="rt-sub">${esc(D.arrive.range)}</small>`))
      +group('Carga de la salida',D.ftpShown&&!p.ok.ftp?'FTP sin confirmar':'estimada','carga')+`<div class="rt-three"><div><b>${L?n0(L.kJ):'—'}</b><small>kJ de trabajo</small></div><div><b>${L?n0(L.np)+' W':'—'}</b><small>potencia normalizada</small></div><div><b>${L&&D.ftpShown&&L.if!=null?two(L.if):'—'}</b><small>intensidad (IF)</small></div></div>`
      +`<details class="nt-adv" data-nt-open="adv" ${opened.has('adv')?'open':''}><summary><span><b>Avanzado</b><small>Fatiga ${d.on?'−'+d.pct+' %':'desactivada'} · relleno ${p.refillMin} min · altitud del ${D.ele.src==='dem'?'terreno':'archivo'} · motor ${esc(D.engine)}</small></span></summary>`
        +group('Fatiga',d.on?(t==null?'no llega a notarse':'desde el km '+numberKm(t)):'','fatiga')+edit(row('Menos vatios al final',check({'data-drift-on':true},d.on)),...(d.on?[row('Baja',num({'data-drift':'pct'},d.pct,'%',1,30)),row('Desde el km',num({'data-drift':'afterKm'},d.afterKm,'km',10,1000),'También se arrastra en la gráfica'),row('o desde',num({'data-drift':'afterH'},d.afterH,'h',.5,24,.5),'Cuenta lo que ocurra antes')]:[]))
        +(d.on&&t==null?`<p class="nt-why1">Tu ruta acaba antes: ${numberKm(total)} km y ${span(D.moving)}. La fatiga no cambia nada.</p>`:'')
        +group('Tiempo de las paradas','','paradas')+edit(row('Al rellenar agua',stops('refillMin',[0,3,5,8,10])),row('Parada manual nueva',stops('stopMin',[0,5,10,15,20])))
        +group('Altitud','','altitud')+edit(act('Altitud de la ruta',D.ele.src==='dem'?'Del terreno':'Del archivo',{'data-nt-cross':'ruta:altitud'},'Se cambia en Ruta'))
        +group('Motor y calibración','','calibracion')+edit(act('Motor',D.engine,{'data-nt-link':'!engine'},'Comparar los motores con tu ruta'),info('Salidas para calibrar',D.cal.n>=3?D.cal.n+', activa':D.cal.n+' de 3'),info('Factor de tiempo',n1(D.cal.factor*100)+' %'),D.cal.grounds?info('Firmes con ajuste propio',D.cal.grounds):'',D.cal.rows?act('Calibración de tiempo','Borrar',{'data-act':'time-cal-clear'}):'')
      +'</details>';
  }

  // ---------- Tramos ----------
  function section(s){
    const D=api.D,m=facts().means(s.d0,s.d1),on=s.id===api.sel,c=s.c,own=c?!!c.own:custom()&&D.watts[s.kind]!==D.planned[s.kind];
    const head=`<button type="button" class="rm-point rm-${s.kind}" data-nt-pick="${s.id}" aria-expanded="${on}"><span class="rm-number">${numberKm(s.d0)}</span><span class="rm-label">${badge(s.kind)}<span><b>${esc(s.name)} · ${n0(wattsOf(s))} W</b>${own?tag(true):''}<span class="rm-water-note">${numberKm(s.d1-s.d0)} km${c?' al '+n1(c.grade)+' %':''} · ${span(m.ms).replace(/ /g,'\u00a0')} · ${n0(m.v)}\u00a0km/h</span></span></span><strong>${esc(D.clock(s.d0))}</strong></button>`;
    if(!on)return head;
    if(c)return head+`<div class="rm-detail nt-detail"><div data-rt-climb="${c.i}"></div>${c.own?edit(soon({type:'climb',i:c.i},r=>`Con el plan: ${n0(c.plan)} W, ${later(r.total-D.total)}`,(t,at)=>`<button type="button" class="rm-set nt-use" data-rt-plan="${c.i}"><span${at}>${t}</span><b>Usar</b></button>`,`Con el plan: ${n0(c.plan)} W`)):''}<p class="nt-why1">${esc(c.detail)}.</p></div>`;
    const [k,field,name]=ZONES.find(z=>z[0]===s.kind);
    return head+`<div class="rm-detail nt-detail">${edit(row(k==='flat'?'Vatios en todo el llano':'Vatios en todas las bajadas',num({'data-rt-w':k},D.watts[k],'W',...D.limits[field]),'Vale para toda la ruta'),own?use(`El motor propone ${D.planned[k]} W para ${INTENTS[D.base].short}`,{'data-rt-back':k}):'')}</div>`;
  }
  function sections(){
    const D=api.D,L=D.line,{means,list}=facts(),t=tired(),own=D.climbs.filter(c=>c.own),HOUR=3600000,hours=Math.max(1,Math.ceil(D.total/HOUR-1e-6));
    const items=[...list,...(t==null?[]:[{id:'tired',d0:t}])].map(s=>({s,h:Math.min(hours-1,Math.floor(L.at(s.d0)/HOUR))})).sort((a,b)=>a.s.d0-b.s.d0);
    let html=own.length?edit(act(own.length===1?'1 subida con potencia propia':own.length+' subidas con potencia propia','Quitar',{'data-act':'climbs-reset'})):'';
    for(let h=0;h<hours;h++){
      const a=L.dAt(h*HOUR),b=L.dAt(Math.min(D.total,(h+1)*HOUR)),m=means(a,b),f=m.w/D.pace.ftp;
      html+=`<div class="nt-hour rt-hour"><span>Hora ${h+1} · ${esc(D.at(h*HOUR))}</span><i><u class="rt-${band('power',f)}" style="width:${Math.min(100,f*100).toFixed(0)}%"></u></i><b>${n0(m.w)} W · ${n0((b-a)/1000)} km</b></div>`
        +items.filter(x=>x.h===h).map(({s})=>s.id==='tired'?`<button type="button" class="rm-point rm-tired" data-nt-go="fatiga"><span class="rm-number">${numberKm(s.d0)}</span><span class="rm-label">${badge('tired')}<span><b>Empieza la fatiga</b><span class="rm-water-note">${D.pace.drift.pct} % menos de vatios hasta la meta</span></span></span><strong>${esc(D.clock(s.d0))}</strong></button>`:section(s)).join('');
    }
    return html;
  }

  // ---------- Bici ----------
  function bike(){
    const D=api.D,p=D.pace,kind=BIKE_PROFILES[p.profile].terrain,G=D.garage,x=D.physics,off=D.unpaved||0,todo=facts().todo.filter(t=>t.tab==='bici'&&t.fix),kg=p.ok.rider&&p.ok.bike;
    const options=(c,list,value)=>list.map(([v,t])=>{
      const on=v===(value||''),o=(text,at)=>`<option value="${esc(v)}"${on?' selected':''}${at}>${text}</option>`;
      return on?o(esc(t),''):soon({...c,value:v},r=>esc(t)+' · '+later(r.total-D.total),o,esc(t));
    }).join('');
    const gear=(key,name,list)=>row(name+(p[key]?' '+tag(true):''),`<select data-rt-gear="${key}">${options({type:'gear',key},list,p[key])}</select>`);
    const down=(key,name)=>row(name+(p.descent?.[key]?' '+tag(true):''),`<select data-rt-descent="${key}">${options({type:'descent',key},D.descents,p.descent?.[key])}</select>`);
    return group('Bici de esta ruta',G.bikes.length?plural(G.bikes.length,'bici guardada','bicis guardadas'):'','garaje')+edit(G.bikes.length?row('De mi garaje',pick({'data-rt-bike':true},G.value,[['',G.label],...G.bikes])):'',act('Mi garaje',G.bikes.length?'Gestionar bicis':'Añadir tus bicis',{'data-act':'garage-open'}))
      +group('Tipo de bici',p.ok.profile?'':doubt,'tipo')+todo.map(fix).join('')
      +`<div class="rt-types" role="group" aria-label="Tipo de bici">${Object.entries(BIKE_PROFILES).map(([k,b])=>`<button type="button" aria-pressed="${p.profile===k}" data-profile="${k}"><b>${b.label}</b>${p.profile===k?'<small>tu bici</small>':soon({type:'profile',value:k},gap(),(t,at)=>`<small${at}>${t}</small>`)}</button>`).join('')}</div>`
      +(D.unpaved==null?'<p class="nt-why1">Aún no se sabe el firme de esta ruta. Hasta entonces el motor supone asfalto con las de carretera, pista con Gravel, y pista y sendero con MTB: los minutos incluyen ese cambio de terreno, no solo el de bici.</p>':'')
      +(off>=30&&kind==='road'?'<p class="nt-why1">En tierra, los neumáticos estrechos ruedan peor y bajan más despacio, y el motor ya lo cuenta. Lo que no mide es si podrás pasar o si pincharás.</p>':'')
      +(p.ok.profile?'':edit(confirm('Fija el aire, la rodadura y la velocidad máxima','profile')))
      +group('Peso',kg?kilos(p.rider+p.bike)+' en total':doubt,'peso')+edit(row('Ciclista',num({'data-pace':'rider'},p.rider,'kg',...D.limits.rider,.1),'Con la ropa puesta'),row('Bici',num({'data-pace':'bike'},p.bike,'kg',...D.limits.bike,.1),'Con bidones y bolsas'),kg?'':confirm('¿Son tus pesos?','kg'))
      +(p.bike>D.limits.bike[0]+1?soon({type:'value',key:'bike',value:p.bike-1},r=>{const s=Math.round((D.total-r.total)/1000);return s>0?`En esta ruta, 1 kg menos son ${s<90?plural(s,'segundo','segundos'):plural(Math.round(s/60),'minuto','minutos')}.`:'En esta ruta, 1 kg menos no cambia la hora.'},(t,at)=>`<p class="nt-why1"${at}>${t}</p>`,'En esta ruta, 1 kg menos…'):'')
      +group('Cómo la llevas','minutos frente a tu plan','material')+edit(gear('tyre','Neumáticos',D.tyres),gear('position','Postura',D.positions),down('road','Bajando en asfalto'),down('dirt','Bajando en tierra'))
      +group('Lo que usa el cálculo',D.gear?'con tus cambios':'valores normales','calculo')+`<div class="rt-three"><div><b>${two(x.cda)}</b><small>aire (CdA)</small></div><div><b>${x.crr.toFixed(4).replace('.',',')}</b><small>rodadura (Crr)</small></div><div><b>${Math.round(x.vmax)} km/h</b><small>bajada máxima</small></div></div>`
      +(D.trail?group('Terreno','','sendero')+edit(info('Sendero',Number.isFinite(D.trail.share)?`${D.trail.estimated?'≈ ':''}${pct(D.trail.share)}${D.trail.estimated?'<small class="rt-sub">estimado</small>':''}`:'Sin datos')):'');
  }

  const AT={vatios:'ritmo',ftp:'ritmo',intensidad:'ritmo',llegada:'ritmo',carga:'ritmo',fatiga:'ritmo',paradas:'ritmo',altitud:'ritmo',calibracion:'ritmo',garaje:'bici',tipo:'bici',peso:'bici',material:'bici',calculo:'bici',sendero:'bici'};
  const setWatts=(zone,v)=>{
    const [min,max]=api.D.limits[ZONES.find(z=>z[0]===zone)[1]],w=clamp(Math.round(v),min,max);
    if(Number.isFinite(w))change({type:'watts',zone,w});else api.render();
  };
  return {
    points,
    verdict(){const t=facts().todo[0];return t?{level:t.level,text:t.text,go:t.go}:{level:'ok',text:'Ritmo confirmado',go:''}},
    tiles(){
      const D=api.D,L=D.load;
      return [{k:'arrive',glyph:'finish',name:'Llegada',value:esc(D.arrive.at),small:esc(D.arrive.day||D.arrive.range)},
        {k:'power',glyph:'bolt',name:'Potencia',value:L?n0(L.np)+' <i>W</i>':'—',small:D.ftpShown&&L?.if!=null?pct(L.if)+' del FTP':'FTP sin confirmar',on:layer==='power'},
        {k:'speed',glyph:'speed',name:'Velocidad',value:D.moving>0?n1(total/D.moving*3600)+' <i>km/h</i>':'—',small:L?n0(L.kJ)+' kJ':'',on:layer==='speed'}];
    },
    tile(k){if(k==='arrive')return this.go('llegada');layer=k;api.render()},
    /** Para el mapa que acompaña en pantallas grandes: lo mismo que cuenta la gráfica. */
    layer(){
      const {means}=facts(),n=clamp(Math.round(total/250),40,400),cells=[];
      for(let i=0;i<n;i++){
        const a=total*i/n,b=total*(i+1)/n,m=means(a,b),key=String(band(layer,layer==='power'?m.w/api.D.pace.ftp:m.v)),last=cells.at(-1);
        if(last?.key===key)last.to=b;else cells.push({from:a,to:b,key,color:`var(--k-esf-${key})`});
      }
      return {cells,order:['4','3','2','1','0']};
    },
    strip(){
      const D=api.D,p=points().find(p=>p.id===api.sel),t=tired();
      return {label:'Perfil de la ruta y, debajo, '+(layer==='power'?'los vatios':'la velocidad')+' de cada tramo',lanes:[lane()],after:placeGrip,
        climbs:D.line.climbs.map(c=>({...c,on:p?.kind==='climb'&&Math.abs(c.d0-p.d)<1})),
        over:(x,y,b)=>p?.quiet?`<rect class="rt-sel" x="${x(p.d).toFixed(1)}" y="0" width="${Math.max(2,x(p.end)-x(p.d)).toFixed(1)}" height="${b}"/>`:'',
        pins:[...D.climbs.map(c=>({id:'c'+c.i,kind:'climb',d:(c.start+c.end)/2,at:c.start,label:c.name+', '+n0(c.target)+' vatios',small:n0(c.target)+' W',own:!!c.own})),...(t==null?[]:[{id:'tired',kind:'tired',d:t,label:'Empieza la fatiga',small:'−'+D.pace.drift.pct+' %',move:true}])],
        marks:D.pauses.map(s=>({kind:s.water?'water':'stop',d:s.d,label:(s.estimated?'Pausa estimada':'Parada')+' · '+span(s.ms)}))};
    },
    read(d){const m=facts().means(Math.max(0,d-60),Math.min(total,d+60));return m.w||m.v?`${n0(m.w)} W · ${n0(m.v)} km/h`:''},
    legend(){
      const D=api.D,watts=layer==='power'&&!D.ftpShown,edge=i=>layer==='power'?(watts?n0(BANDS.power[i]*D.pace.ftp):Math.round(BANDS.power[i]*100)):BANDS.speed[i];
      return `<span>${layer==='power'?(watts?'W':'% FTP'):'km/h'}</span><span>&lt;${edge(0)}</span><span class="rt-ramp" aria-hidden="true">${[0,1,2,3,4].map(i=>`<i class="rt-${i}"></i>`).join('')}</span><span>&gt;${edge(3)}</span>`;
    },
    notices:()=>facts().todo.map(t=>({...t,shown:true})),
    tabs:()=>[['ritmo','Ritmo'],['tramos','Tramos'],['bici','Bici']],
    state(){const D=api.D,w=D.watts;return `<span><b>${esc(INTENTS[D.pace.intent].label)} · ${span(D.total)}</b>${w.flat} W llano · ${w.climb} W subida · ${w.down} W bajada</span>`},
    sheet(){jobs=[];return api.tab==='ritmo'?pace():api.tab==='tramos'?sections():bike()},
    mounted(){
      const slot=body.querySelector('[data-rt-climb]');
      if(slot){const el=editorFor({kind:'climb',c:+slot.dataset.rtClimb},{climbs:api.D.climbs},c=>change(c),()=>{});if(el)slot.replaceWith(el)}
      fill();
    },
    bottom(){
      if(api.tab!=='tramos')return '';
      const s=secAt(api.cur),name=s.c?s.name:s.kind==='down'?'Todas las bajadas':'Todo el llano';
      return `<button type="button" data-rt-bump="-5" aria-label="5 vatios menos en ${esc(name)}">${icon('minus')}5 W</button><span class="rt-target">${esc(name)}<b>${n0(wattsOf(s))} W</b></span><button type="button" data-rt-bump="5" aria-label="5 vatios más en ${esc(name)}">${icon('plus')}5 W</button>`;
    },
    options(){
      const D=api.D,p=D.pace,w=D.watts,i=INTENTS[p.intent],sh=intentShares(p,p.intent);
      return `<h3 class="tv-section">De dónde sale este tiempo</h3><ul class="nt-why"><li>${custom()?`Vatios puestos por ti: ${w.flat} en llano, ${w.climb} en subida y ${w.down} en bajada.`:`${esc(i.label)}: el ${pct(sh.flat)} de tu FTP en llano, el ${pct(sh.climb)} en subida y el ${pct(sh.down)} en bajada.`}</li>
        <li>Bici ${BIKE_PROFILES[p.profile].label}, ${kilos(p.rider+p.bike)} en total${D.gear?', '+esc(D.gear):''}.</li><li>${D.unpaved==null?'Aún sin datos del firme: la hora puede cambiar cuando lleguen.':`Firme: ${n0(D.unpaved)} % de pista o sendero.`} Altitud del ${D.ele.src==='dem'?'terreno':'archivo'}.</li>
        <li>Motor ${esc(D.engine)}, ${D.wind?'con el viento previsto':'sin previsión de viento'}. Llegada: ${esc(D.arrive.at)}, ${esc(D.arrive.range)}.</li></ul>
        <h3 class="tv-section">Relacionado</h3>`+edit(act('Mis datos','Perfil del ciclista',{'data-act':'rider-edit'},'FTP, peso y cómo bajas en las rutas nuevas'));
    },
    /** La fatiga se cambia en sus casillas o arrastrándola; no tiene editor en la lista. */
    pick(id){if(id!=='tired')return false;this.go('fatiga');return true},
    go(to){
      if(['ritmo','tramos','bici'].includes(to))return api.show(to);
      if(!AT[to])return;
      if(['fatiga','paradas','altitud','calibracion'].includes(to))opened.add('adv');
      if(to==='intensidad')opened.add('plans');
      api.show(AT[to]);api.reveal(api.group(to));
    },
    place(p,d){
      // Manda el km: la hora queda en su tope para que no se adelante.
      const now=Math.round(p.d/1000),km=Math.round(d/1000);
      change({type:'tired',km:km===now&&d!==p.d?now+Math.sign(d-p.d):km});
    },
    opens:(open,list)=>open?.kind==='climb'?list.find(p=>p.c===open.c):null,
    ops:{engine:()=>change({type:'engine'})},
    click(s){
      if(s.rtInt){change({type:'intent',value:s.rtInt});if(s.rtInt==='custom')this.go('vatios')}
      else if(s.rtGoal!==undefined){opened.delete('goal');change({type:'rideGoal',value:s.rtGoal})}
      else if(s.rtOk)change({type:'confirm',what:s.rtOk});
      else if(s.rtBack)setWatts(s.rtBack,api.D.planned[s.rtBack]);
      else if(s.rtPlan)change({type:'climb',i:+s.rtPlan});
      else if(s.rtBump){
        const x=bump?.x||secAt(api.cur),[min,max]=x.c?[60,600]:api.D.limits[ZONES.find(z=>z[0]===x.kind)[1]],w=clamp((bump?.w??Math.round(wattsOf(x)))+ +s.rtBump,min,max);
        clearTimeout(bump?.t);bump={x,w,t:setTimeout(bumped,350)};
        const out=find('.rt-target b');if(out)out.textContent=n0(w)+' W';
      }
    },
    change(t,s){
      if(s.rtSlide){const w=five(t.valueAsNumber);settle();setWatts(s.rtSlide,w)}
      else if(s.rtW)setWatts(s.rtW,t.valueAsNumber);
      else if(s.rtStart!==undefined){
        clearTimeout(wait);const [h,m]=t.value.split(':').map(Number);
        if(Number.isFinite(m)){due=h*60+m;wait=setTimeout(flush,700)}else due=null;
      }
      else if(s.rtGear)change({type:'gear',key:s.rtGear,value:t.value});
      else if(s.rtDescent)change({type:'descent',key:s.rtDescent,value:t.value});
      else if(s.rtBike!==undefined)change({type:'garage',id:t.value});
    },
    input(t,s){
      if(!s.rtSlide)return;
      const w=five(t.valueAsNumber),box=t.closest('.rt-watts');
      box.querySelector('[data-rt-w]').value=w;
      const share=box.querySelector('[data-rt-share]');if(api.D.ftpShown)share.textContent=pct(w/api.D.pace.ftp)+' del FTP';
      preview({type:'watts',zone:s.rtSlide,w});
    }
  };
}
export const ritmoFace={key:'ritmo',label:'Ritmo',glyph:'bolt',title:'Bicicleta y ritmo',list:'tramos',make};
