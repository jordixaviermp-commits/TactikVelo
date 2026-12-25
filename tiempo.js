// Tiempo: qué te vas a encontrar a cada hora de paso y a qué hora conviene salir. Es la tercera cara de la ventana de Ruta y
// Ritmo (sheet-view.js) y comparte con ellas mapa, gráfica y plan. Aquí solo se pinta: la previsión, el veredicto y la mejor
// hora los calcula app.js con las mismas reglas que el resto de la aplicación.
import {numberKm} from './en-ruta-view.js';
import {icon} from './book-view.js';
import {SERIES,SKY,val,mixAt,skyKind,wxCharts} from './wx-charts.js';
import {n0,n1,esc,clamp,plural,badge,row,pick,act,info,group,edit,tag} from './sheet-rows.js';

const HOUR=3600000,DAY=24*HOUR,STEP=900000;
const span=ms=>{const m=Math.round(ms/60000);return m>=60?Math.floor(m/60)+' h '+String(m%60).padStart(2,'0')+' min':m+' min'};
const KINDS=[['cara','De cara'],['lateral','Lateral'],['poco','Poco'],['favor','A favor']],SAID={cara:'de cara',lateral:'lateral',poco:'flojo',favor:'a favor'};
const ok=Number.isFinite;
/** De un valor al siguiente: «14–20 °C», o uno solo si no cambia. */
const reach=(vs,unit)=>{const v=vs.filter(ok);if(!v.length)return '—';const a=n0(Math.min(...v)),b=n0(Math.max(...v));return (a===b?a:a+'–'+b)+unit};
const most=(rows,key,sign=1)=>rows.filter(r=>ok(r[key])).reduce((b,r)=>!b||sign*r[key]>sign*b[key]?r:b,null);

/** Los puntos de la ruta que más se notan: la racha más fuerte, la sensación más baja, el calor, la lluvia, y la luz. */
export function peaks(rows,{sun,start,total,at}={}){
  const out=[],put=(id,kind,r,label,value)=>{if(r)out.push({id,kind,d:r.d,label,value})};
  const gust=most(rows,'gust')||most(rows,'wind');
  if(gust)put('gust','wind',gust,ok(gust.gust)?'Racha máxima':'Viento máximo',n0(gust.gust??gust.wind)+' km/h');
  const cold=most(rows,'feels',-1),hot=most(rows,'temp'),wet=most(rows,'pop');
  if(cold)put('cold','cold',cold,'Sensación más baja',n0(cold.feels)+' °C');
  if(hot&&hot.temp>=28)put('hot','sun',hot,'Más calor',n0(hot.temp)+' °C');
  if(wet&&wet.pop>=20)put('rain','rain',wet,'Más opción de lluvia',n0(wet.pop)+' %');
  for(const [id,ms,label] of [['rise',sun?.rise,'Amanece'],['set',sun?.set,'Se pone el sol']])if(ok(ms)&&ms>start&&ms<start+total)put(id,'moon',{d:at(ms-start)},label,'');
  return out.sort((a,b)=>a.d-b.d);
}
/** La previsión por horas de reloj: un grupo por cada hora en marcha, con sus puntos de paso dentro. */
export function hourGroups(rows,hour=ms=>new Date(ms).getHours()){
  const out=[];
  for(const r of rows){
    const h=ok(r.eta)?hour(r.eta):null,last=out.at(-1);
    if(last&&last.h===h)last.rows.push(r);else out.push({h,rows:[r]});
  }
  return out.map(g=>{
    const good=g.rows.filter(r=>!r.out),count={};
    for(const r of good)if(r.kind)count[r.kind]=(count[r.kind]||0)+1;
    return {...g,out:!good.length,kind:Object.entries(count).sort((a,b)=>b[1]-a[1])[0]?.[0]||'',pop:most(good,'pop')?.pop??null,mm:most(good,'mm')?.mm??null,worst:most(good,'code')};
  });
}

function make(api){
  const {opened,body,total,change,find}=api;
  let mag='viento',view='horas',day=null,sel=null,base=null,timer=0,facts=null,plots=null;
  api.signal.addEventListener('abort',()=>clearTimeout(timer),{once:true});
  /** La previsión que se enseña: la de la hora que se prueba o la del plan. Las alternativas se piden siempre al plan. */
  const W=()=>api.D.wx,plan=()=>base||api.D,seen=()=>W().rows.filter(r=>!r.out&&ok(r.wind));
  const memo=()=>{
    const D=api.D;
    if(facts?.D!==D){const w=D.wx,rows=seen();facts={D,rows,peaks:peaks(rows,{sun:w.sun,start:w.start,total:D.total,at:D.line.dAt}),hours:hourGroups(w.rows)}}
    return facts;
  };
  const near=d=>memo().rows.reduce((b,r)=>!b||Math.abs(r.d-d)<Math.abs(b.d-d)?r:b,null);
  const points=()=>memo().peaks;

  // ---------- probar otra hora ----------
  // La ventana entera enseña cómo sería salir a esa hora; el plan no cambia hasta que se elige.
  const trying=api.tryout();
  function stop(){trying.stop();sel=null;if(base){const D=base;base=null;api.live(D)}}
  function trial(st,then){
    sel=st;base||=api.D;
    trying.ask(()=>{
      if(sel===null||!base)return;
      const D=st===base.wx.start?base:base.wx.at(st);if(D)api.live(D);then?.();
    });
  }
  /** Elige una hora: por la lista, por el día o por el botón del motor. */
  function choose(st){
    const D=plan();
    day=D.wx.dayOf(st);
    if(st===D.wx.start){stop();return api.render()}
    trial(st,()=>api.render());
  }

  // ---------- gráfica ----------
  const cells=(key=mag)=>{
    const rows=W().rows,out=[];
    rows.forEach((r,i)=>{const to=i<rows.length-1?rows[i+1].d:total;if(to>r.d&&!r.out)out.push({from:i?r.d:0,to,color:W().color(key,r),r})});
    return out;
  };
  const scale=(s,rows)=>{
    const vs=rows.flatMap(r=>[r[s.key],s.also&&s.also[2]===s.unit?r[s.also[0]]:null]).filter(ok);
    let lo=s.range?s.range[0]:Math.min(...vs),hi=s.range?s.range[1]:Math.max(...vs);
    if(s.zero)lo=0;if(!s.range&&!s.zero){lo-=1;hi+=1}if(hi-lo<1)hi=lo+1;
    return [lo,hi];
  };
  /** Barras con el color de cada tramo y, a trazos, el segundo dato (rachas, sensación, nubes…). */
  function wave(key,x,h,{label=true}={}){
    const s=SERIES[key],rows=seen();if(!rows.some(r=>ok(r[s.key])))return `<text class="nt-axis" x="${x(0)+4}" y="${h-6}">Sin datos</text>`;
    const [lo,hi]=scale(s,rows),room=h-(label?15:3),y=v=>h-Math.max(1.5,(clamp(v,lo,hi)-lo)/(hi-lo)*room);
    const bars=cells(key).filter(c=>ok(c.r[s.key])).map(c=>`<rect x="${x(c.from).toFixed(1)}" y="${y(c.r[s.key]).toFixed(1)}" width="${Math.max(.6,x(c.to)-x(c.from)+.3).toFixed(1)}" height="${(h-y(c.r[s.key])).toFixed(1)}" style="fill:${c.color}"/>`).join('');
    let line='',text='';
    if(s.also){
      const [k,,unit]=s.also,own=unit===s.unit?y:v=>{const vs=rows.map(r=>r[k]).filter(ok),a=Math.min(...vs)-1,b=Math.max(...vs)+1;return h-(v-a)/(b-a)*room};
      const pts=rows.filter(r=>ok(r[k]));if(pts.length>1)line=`<polyline class="wx-second" points="${pts.map(r=>x(r.d).toFixed(1)+','+own(r[k]).toFixed(1)).join(' ')}"/>`;
    }
    if(label){
      const k=key==='viento'&&rows.some(r=>ok(r.gust))?'gust':s.key,top=most(rows,k),t=(k==='gust'?'rachas ':'')+val(top[k],s.unit,s.fine),half=t.length*3.4;
      text=`<text class="nt-axis" x="${clamp(x(top.d),x(0)+half,Math.max(x(0)+half,x(total)-half)).toFixed(1)}" y="${Math.max(11,y(top[k])-4).toFixed(1)}" text-anchor="middle">${t}</text>`;
    }
    return bars+line+text;
  }
  const sky=x=>cells().map(c=>`<rect x="${x(c.from).toFixed(1)}" width="${Math.max(.6,x(c.to)-x(c.from)+.3).toFixed(1)}" height="6" style="fill:${SKY[skyKind(c.r)][0]}"/>`).join('');
  const roomy=()=>find('.nt-plot').clientHeight>=170;

  // ---------- Por horas ----------
  function watch(){
    const v=W().verdict;if(!v?.reasons.length)return '';
    return group('Qué vigilar',plural(v.reasons.length,'aviso','avisos'),'avisos')+v.reasons.map(r=>{
      const text=`${badge(r.level==='bad'?'dry':'alert')}<span><b>${esc(r.text)}</b>${r.hint?`<small>${esc(r.hint)}</small>`:''}</span>`;
      return ok(r.d)&&r.d>0?`<button type="button" class="wx-why is-${r.level}" data-wx-at="${r.d}">${text}</button>`:`<div class="wx-why is-${r.level}">${text}</div>`;
    }).join('');
  }
  const wind=r=>ok(r.wind)?`<b>${n0(r.wind)}</b> ${r.kind?SAID[r.kind]:''}`:'—';
  const wet=r=>ok(r.pop)?n0(r.pop)+' %':'—';
  function hours(){
    const w=plan().wx,rows=w.table(w.mode),list=w.mode===w.key?memo().hours:hourGroups(rows),key=memo().peaks;
    return (key.length?group('Lo que más se nota','toca para verlo en la ruta','claves')+key.map(p=>`<button type="button" class="rm-point rm-${p.kind}" data-nt-pick="${p.id}" aria-pressed="${api.sel===p.id}"><span class="rm-number">${numberKm(p.d)}</span><span class="rm-label">${badge(p.kind)}<span><b>${p.label}</b>${p.value?`<span class="rm-water-note">${p.value}</span>`:''}</span></span><strong>${esc(api.D.clock(p.d))}</strong></button>`).join(''):'')
      +group('Hora a hora',w.modes.length>1?'':'horario '+w.name,'horas')
      +(w.modes.length>1?edit(row('Horario de paso',pick({'data-wx-mode':true},w.mode,w.modes),'Solo cambia esta lista')):'')
      +`<div class="wx-head" aria-hidden="true"><span>Paso</span><span></span><span>Aire</span><span>Viento</span><span>Lluvia</span></div>`
      +list.map((g,i)=>{
        const a=g.rows[0],b=g.rows.at(-1),k='h'+i,name=ok(a.eta)?(i?String(g.h).padStart(2,'0')+':00':a.t):'—',end=list[i+1]?.rows[0].d??total;
        const good=g.rows.filter(r=>!r.out);
        return `<details class="wx-hour" data-nt-open="${k}" ${opened.has(k)?'open':''}><summary class="wx-line"><span><b>${name}</b><small>km ${numberKm(a.d)}–${numberKm(end)}</small></span>${g.out?'<span></span><span>Sin datos</span>':`<span role="img" aria-label="${esc(g.worst?.sky||'')}" title="${esc(g.worst?.sky||'')}">${g.worst?.icon||''}</span><span><b>${reach(good.map(r=>r.temp),'°')}</b><small>sens. ${reach(good.map(r=>r.feels),'°')}</small></span><span><b>${reach(good.map(r=>r.wind),'')}</b> ${g.kind?`<i class="wx-dot" style="background:${W().kinds[g.kind]}"></i>${SAID[g.kind]}`:''}<small>rachas ${val(most(good,'gust')?.gust,'')}</small></span><span><b>${wet(g)}</b><small>${g.mm>=.1?n1(g.mm)+' mm':''}</small></span>`}</summary>
          ${g.rows.map(r=>`<button type="button" class="wx-line" data-wx-at="${r.d}"><span><b>${esc(r.t)}</b><small>km ${numberKm(r.d)}</small></span>${r.out?'<span></span><span>Sin datos</span>':`<span role="img" aria-label="${esc(r.sky)}" title="${esc(r.sky)}">${r.icon}</span><span><b>${val(r.temp,'°')}</b><small>sens. ${val(r.feels,'°')}</small></span><span>${wind(r)}<small>${r.dir?'del '+r.dir+' · ':''}rachas ${val(r.gust,'')}</small></span><span><b>${wet(r)}</b><small>${r.mm>=.1?n1(r.mm)+' mm':''}</small></span>`}</button>`).join('')}</details>`;
      }).join('')+'<p class="nt-why1">Viento y rachas en km/h. La racha es la máxima de la hora en que pasas.</p>';
  }
  /** Las gráficas de siempre, una debajo de otra y con la misma línea que el perfil (wx-charts.js). */
  function charts(){
    const w=W(),on=w.charts.filter(k=>SERIES[k]),off=Object.keys(SERIES).filter(k=>!on.includes(k));
    plots=wxCharts({D:api.D,keys:on,width:clamp(body.clientWidth,240,1100),total,cells,ele:api.ele,active:mag});
    return group('Toda la ruta de un vistazo','','graficas')+'<p class="nt-why1">Pasa el dedo de lado a lado por cualquiera: la línea se mueve en todas y en el perfil.</p>'+plots.html
      +(off.length?group('Más gráficas','','masgraficas')+edit(...(off.length>1?[act('Todas','Añadir las '+off.length,{'data-wx-all':true})]:[]),...off.map(k=>act(SERIES[k].name,'Añadir',{'data-wx-show':k},reach(seen().map(r=>r[SERIES[k].key]),SERIES[k].unit)))):'')
      +'<p class="nt-why1">Toca el nombre de una gráfica para colorear con ella el perfil. En ruta salen estas mismas.</p>';
  }
  const values=()=>plots?.place(body,api.cur,{said:SAID,land:api.under(api.cur)});
  // Un dedo que va de lado lleva la línea; si baja, está moviendo la página y la línea vuelve a donde estaba.
  let rub=null;
  const lead=e=>{const box=body.querySelector('.wx-plots');if(!box||!plots)return;const d=plots.inv(e.clientX-box.getBoundingClientRect().left);api.explore(d);api.strip.show(d,false)};
  body.addEventListener('pointerdown',e=>{
    const box=e.target.closest('.wx-plots');if(!box||e.button||e.target.closest('button'))return;
    rub={was:api.cur,id:e.pointerId};box.setPointerCapture(e.pointerId);lead(e);
  },{signal:api.signal});
  body.addEventListener('pointermove',e=>{if(rub?.id===e.pointerId)lead(e)},{signal:api.signal});
  body.addEventListener('pointerup',()=>{rub=null},{signal:api.signal});
  body.addEventListener('pointercancel',()=>{if(!rub)return;const d=rub.was;rub=null;api.explore(d);api.strip.show(d,false)},{signal:api.signal});

  // ---------- Mejor hora ----------
  const WAIT={thinking:'Comparando las horas del día…',loading:'Calculando con la previsión…',out:'La previsión aún no llega a ese día',late:'Ese día no queda ninguna hora sin avisos',error:'Sin previsión para recomendar una hora'};
  const label=ms=>{const w=plan().wx,d=w.dayOf(ms),n=Math.round((d-w.today)/DAY);return n===0?'hoy':n===1?'mañana':'el '+w.dayName(d)};
  function days(){
    const w=plan().wx,wk=w.week();
    if(wk.error)return `<div class="nt-who is-ask"><span>${esc(wk.error)}</span><button type="button" data-act="week-retry">Reintentar</button></div>`;
    if(!wk.days)return '<p class="nt-why1 nt-wait"><i aria-hidden="true"></i>Mirando los próximos días…</p>';
    return `<div class="wx-days" role="group" aria-label="Día de la salida">${wk.days.map(d=>`<button type="button" data-wx-day="${d.day}" data-wx-st="${d.st||''}" aria-pressed="${day===d.day}" ${d.none?'class="is-none"':''}><b>${esc(d.label)}</b>${d.best?'<em>Mejor día</em>':''}${d.none?'<small>Sin hora libre de avisos</small>':`<span>${d.icon}<strong>${n0(d.tmin)}–${n0(d.tmax)}°</strong></span><small>${esc(d.sky)} · lluvia ${n0(d.rain)} %</small><small>De cara ${n0(d.head*100)} % · hasta ${n0(d.wind)} km/h</small>${d.dark>15?`<small class="nt-bad">${n0(d.dark)} min de noche</small>`:''}<small>${esc(d.reliability)}</small>`}</button>`).join('')}</div>`;
  }
  /** El día entero en el punto de salida, con tu ruta encima: se arrastra para probar otra hora. */
  const plotW=()=>clamp(body.clientWidth-28,240,900),at=(d,ms)=>clamp((ms-d.day)/DAY,0,1);
  function dayPlot(d,st,len){
    // Una franja por dato y cada una con su escala: juntas en la misma parecían cruzarse sin querer decir nada.
    const w=plotW(),h=154,base=h-18,x=ms=>at(d,ms)*w,hs=d.hours,peak=(k,f)=>{const v=hs.map(r=>r[k]).filter(ok);return v.length?f(...v):null};
    const lane=(y,tall,lo,hi)=>v=>y+tall-(v-lo)/(hi-lo||1)*tall,windMax=Math.max(20,peak('gust',Math.max)??0,peak('wind',Math.max)??0),yT=lane(18,24,peak('temp',Math.min)??0,peak('temp',Math.max)??1),yW=lane(62,28,0,windMax),yR=lane(110,26,0,100);
    const line=(k,y,cls)=>{const p=hs.filter(r=>ok(r[k]));return p.length>1?`<polyline class="${cls}" points="${p.map(r=>x(r.ms).toFixed(1)+','+y(r[k]).toFixed(1)).join(' ')}"/>`:''};
    const name=(y,text,value)=>`<text class="nt-axis" x="4" y="${y}">${text}</text><text class="nt-axis wx-lane" x="${w-4}" y="${y}" text-anchor="end">${value}</text>`,wet=peak('pop',Math.max),gust=peak('gust',Math.max)??peak('wind',Math.max),cold=peak('temp',Math.min);
    return `<div class="wx-day"><svg width="${w}" height="${h}" role="img" aria-label="Previsión del día en la salida, con temperatura, viento y lluvia">
      ${d.sun?`<rect class="wx-dark" width="${x(d.sun.rise).toFixed(1)}" height="${base}"/><rect class="wx-dark" x="${x(d.sun.set).toFixed(1)}" width="${(w-x(d.sun.set)).toFixed(1)}" height="${base}"/>`:''}
      ${[0,3,6,9,12,15,18,21].map(k=>`<path class="nt-tick" d="M${(k/24*w).toFixed(1)} 0V${base}"/>${k%6?'':`<text class="nt-axis" x="${clamp(k/24*w,14,w-14).toFixed(1)}" y="${h-4}" text-anchor="middle">${String(k).padStart(2,'0')}h</text>`}`).join('')}
      <path class="nt-tick" d="M0 46H${w}M0 94H${w}"/>
      ${hs.filter(r=>r.pop>0).map(r=>`<rect class="nt-wet" x="${(x(r.ms)-w/60).toFixed(1)}" y="${yR(r.pop).toFixed(1)}" width="${(w/30).toFixed(1)}" height="${(136-yR(r.pop)).toFixed(1)}"/>`).join('')}
      ${line('gust',yW,'wx-l-gust')}${line('wind',yW,'wx-l-wind')}${line('temp',yT,'wx-l-temp')}
      ${name(12,'Temperatura',cold===null?'—':[...new Set([n0(cold),n0(peak('temp',Math.max))])].join('–')+'°')}${name(58,'Viento y rachas',gust===null?'—':'hasta '+n0(gust)+' km/h')}${name(106,'Lluvia',wet===null?'—':wet>0?'hasta '+n0(wet)+' %':'nada')}</svg>
      <div class="wx-ride" style="left:${(at(d,st)*100).toFixed(2)}%;width:${(Math.min(1-at(d,st),len/DAY)*100).toFixed(2)}%"><i></i></div>
      <input type="range" data-wx-start min="${d.day}" max="${d.day+DAY-STEP}" step="${STEP}" value="${st}" aria-label="Hora de salida" aria-valuetext="${esc(W().hm(st))}"></div>
      <p class="nt-legend"><span><i class="is-ride"></i>Tu ruta</span><span><i class="is-wind"></i>Viento sostenido</span></p>`;
  }
  /** Tu hora y la que estás probando, dato a dato. */
  function versus(){
    const A=plan(),B=api.D,w=A.wx,v=B.wx,on=sel!==null&&sel!==w.start&&v.start===sel;
    const col=D=>{const x=D.wx,s=x.stats;return [D.arrive.at,n0(x.km.head/1000)+' km',val(s.gust,''),s.air+'°',val(s.pop,' %'),x.dark>0?span(x.dark*60000):'—']};
    const mine=col(A),other=on?col(B):null,names=['Llegada','De cara','Racha máxima','Aire','Lluvia','De noche'];
    return `<div class="wx-vs ${other?'has-two':''}" role="table" aria-label="Comparación de salidas"><div role="row"><span role="columnheader"></span><b role="columnheader">${tag(true)} ${esc(w.hm(w.start))}</b>${other?`<b role="columnheader">Probando ${esc(w.hm(sel))}</b>`:''}</div>${names.map((n,i)=>`<div role="row"><span role="rowheader">${n}</span><span role="cell">${esc(mine[i])}</span>${other?`<strong role="cell">${esc(other[i])}</strong>`:''}</div>`).join('')}</div>`;
  }
  function departure(){
    const w=plan().wx,b=w.best;
    day??=w.dayOf(w.start);
    const d=w.day(day),st=sel??(day===w.dayOf(w.start)?w.start:null),better=b.s==='better';
    const duo=`<div class="nt-guide"><div class="nt-duo"><div>El motor propone<strong>${better||b.s==='best'?esc(w.hm(better?b.st:w.start)):'—'}</strong><small>${better?esc(b.why||'mejor previsión'):b.s==='best'?'la misma que tú':esc(WAIT[b.s]||'')}</small></div><div class="is-own">Tú sales<strong>${esc(w.hm(w.start))}</strong><small>${esc(w.dayName(w.start))}</small></div></div>
      ${better&&sel!==b.st?`<button type="button" class="tv-action" data-wx-try="${b.st}">Probar las ${esc(w.hm(b.st))}</button>`:''}</div>`;
    const list=!d.ready?'':d.cands.length?`<div class="wx-deps" role="group" aria-label="Viento por hora de salida">${d.cands.map(c=>{
        const mine=c.st===w.start,motor=d.best===c.st;
        return `<button type="button" data-wx-try="${c.st}" aria-pressed="${st!==null&&Math.abs(st-c.st)<HOUR/2}"><b>${esc(w.hm(c.st))}</b><span><i class="wx-bar"><u style="width:${c.head/total*100}%;background:${w.kinds.cara}"></u><u style="width:${c.favor/total*100}%;background:${w.kinds.favor}"></u></i><small>${n0(c.head/1000)} km de cara · ${n0(c.favor/1000)} a favor</small></span><span><b class="${c.level?'nt-bad':''}">${val(c.gust,'')}</b><small>${c.level==='bad'?'peligro':c.level==='warn'?'aviso':'rachas'}${c.partial?' · parcial':''}</small></span>${motor?tag(false):mine?tag(true):''}</button>`;
      }).join('')}</div>`:'<p class="nt-why1">Ninguna hora de este día tiene luz y previsión para toda la ruta.</p>';
    return duo+group('Qué día','la hora buena de cada uno','dia')+days()+edit(act('Otra fecha','Calendario',{'data-act':'start-calendar'},'Hasta 16 días hay previsión'))
      +group('A qué hora',esc(d.name),'hora')
      +(d.ready?dayPlot(d,st??d.best??day+9*HOUR,api.D.total)+`<p class="nt-why1">Arrastra tu ruta por el día para probar otra hora. Las cifras de arriba cambian contigo.</p><p class="wx-said" data-wx-said role="status">${said(st)}</p>`:`<p class="nt-why1 ${d.thinking?'nt-wait':''}">${d.thinking?'<i aria-hidden="true"></i>':''}${esc(d.why)}</p>`)
      +group('Comparado con tu hora','','comparar')+versus()+(d.insight?`<p class="nt-why1">Si sales a las ${esc(w.hm(d.insight.st))}, ${d.insight.saveKm>=1?`te ahorras ${n0(d.insight.saveKm)} km de viento en contra`:`baja ${n0(d.insight.savePenalty)} km/h la media de viento de cara`}.</p>`:'')
      +(list?group('Viento según la hora','con luz y previsión completa','viento')+list:'')
      +'<p class="nt-why1">El motor busca la hora con menos viento de cara, sin lluvia y con luz. No tiene en cuenta horarios de paso ni logística: compruébalos tú.</p>';
  }
  /** Cómo está el tiempo en la salida y, si lo hay, el motivo para no elegir esa hora. */
  function said(st){
    if(st===null)return 'Elige una hora de este día.';
    const c=plan().wx.check(st);
    return `<b>Salida ${esc(plan().wx.hm(st))}</b> · ${val(c.temp,' °C')} · viento ${val(c.wind,'')} · rachas ${val(c.gust,' km/h')} · lluvia ${val(c.pop,' %')}${c.text?`<strong class="is-${c.level}">${esc(c.text)}</strong>`:''}`;
  }
  /** Mientras se arrastra solo cambian la ruta sobre el día, el resumen de arriba y estas cifras. */
  function dragged(t){
    const w=plan().wx,d=w.day(day),st=Math.max(+t.value,Math.ceil(w.now/STEP)*STEP),ride=body.querySelector('.wx-ride');
    if(+t.value!==st)t.value=st;
    ride.style.left=at(d,st)*100+'%';t.setAttribute('aria-valuetext',w.hm(st));
    trial(st,()=>{
      ride.style.width=Math.min(1-at(d,st),api.D.total/DAY)*100+'%';
      const vs=body.querySelector('.wx-vs');if(vs)vs.outerHTML=versus();
    });
    clearTimeout(timer);timer=setTimeout(()=>{const el=body.querySelector('[data-wx-said]');if(el&&sel!==null)el.innerHTML=said(sel)},120);
  }

  // ---------- Luz ----------
  /** Lo que hay que llevar, para ir marcándolo. Lo que pide la previsión va primero, con su motivo. */
  function gear(){
    const g=W().gear,done=g.items.filter(x=>x.done).length;
    const line=x=>`<div class="nt-pair wx-gear"><label class="${x.done?'is-done':''}"><input type="checkbox" data-gear="${esc(x.id)}" ${x.done?'checked':''}><span><b>${esc(x.label)}</b>${x.why?`<small>${esc(x.why)}</small>`:''}</span></label>${x.kind==='manual'?`<button type="button" data-act="gear-del" data-id="${esc(x.id)}" aria-label="Quitar ${esc(x.label)}">Quitar</button>`:x.kind==='base'?`<button type="button" data-act="gear-hide" data-id="${esc(x.id)}" aria-label="Ocultar ${esc(x.label)}">Ocultar</button>`:''}</div>`;
    const part=(title,k,note='')=>{const l=g.items.filter(x=>x.kind===k);return l.length?group(title,note)+l.map(line).join(''):''};
    return group('Equipo',`${done} de ${g.items.length} listo`,'equipo')+`<div class="wx-ready" role="progressbar" aria-label="Equipo preparado" aria-valuemin="0" aria-valuemax="${g.items.length}" aria-valuenow="${done}"><i style="width:${g.items.length?done/g.items.length*100:0}%"></i></div>`
      +(g.meteo?part('Por la previsión y la luz','meteo'):`<p class="nt-why1">${g.forecast?'Con la previsión de esta salida no hace falta nada extra.':'Sin previsión solo salen las luces y lo de siempre.'}</p>`)
      +part('Lo de siempre','base')+part('Lo tuyo','manual')
      +`<div class="wx-newgear"><input id="gearnew" maxlength="40" placeholder="Batería externa Garmin" aria-label="Añadir a la lista"><button type="button" class="tv-action" data-act="gear-add">Añadir</button></div>`
      +edit(...(done?[act('Desmarcar todo','Empezar',{'data-act':'gear-clear'})]:[]),...(g.hidden?[act(plural(g.hidden,'oculto','ocultos'),'Mostrar',{'data-act':'gear-show'})]:[]));
  }
  /** Primero los motivos (ropa por km, luz, cielo y suelo); después lo que hay que llevar por ellos y lo de siempre. */
  function wear(){
    const w=W(),sun=w.sun,dark=w.start<sun?.rise,late=sun&&w.end>sun.set;
    const light=group('Luz',dark&&late?'sales y llegas de noche':dark?'sales de noche':late?'llegas de noche':sun?'con luz de día':'','luz')
      +edit(info('Amanece',sun?esc(w.hm(sun.rise)):'—'),info('Se pone el sol',sun?`${esc(w.hm(sun.set))}<small class="rt-sub">${esc(w.lightNote)}</small>`:'—',late));
    // Amanecer y ocaso no dependen de la previsión: sin ella van delante, y se explica lo que falta.
    if(bare()||w.off)return light+group('Por qué, km a km','necesita la previsión','ropa')+none()+gear();
    return group('Por qué, km a km',w.clothes.length?'según la sensación a cada hora':'','ropa')
      +(w.clothes.length?w.clothes.map(c=>`<button type="button" class="wx-why is-${c.level==='warn'?'warn':'info'}" data-wx-at="${c.d}">${badge('shirt')}<span><b>${esc(c.title)}</b><small>${c.d>0?'km '+numberKm(c.d)+' · ':''}${esc(c.t)}</small><span>${esc(c.text)}</span></span></button>`).join('')+'<p class="nt-why1">Orientativo: ajústalo a lo friolero o caluroso que seas.</p>':'<p class="nt-why1">Con esta previsión no hace falta nada especial.</p>')
      +light
      +group('Cielo y suelo','','cielo')+edit(info('Cielo',`${esc(w.sky.main)}<small class="rt-sub">${esc(w.sky.sub)}</small>`),info('Lluvia',`${esc(w.rain.main)}<small class="rt-sub">${esc(w.rain.sub)}</small>`),info('Últimos 25 km',esc(w.final.text)),w.mud?`<div class="rm-set rm-info wx-mud"><span>Barro</span><strong>${w.mud}</strong></div>`:'')
      +gear()
      +group('De dónde sale','','fuente')+edit(info('Previsión',`Open-Meteo<small class="rt-sub">${esc(w.stale?.text||'al día')}</small>`,!!w.stale?.old),act('Actualizar la previsión','Actualizar',{'data-act':'retry'}));
  }

  const none=()=>{
    const w=W();
    if(w.off)return `<div class="nt-empty"><p>La previsión está desactivada para esta ruta.</p><button type="button" class="tv-action is-primary" data-act="retry">Activar la previsión</button><p class="nt-why1">Open-Meteo recibe unos puntos del recorrido y el día de la salida.</p></div>`;
    if(w.loading&&!w.rows.length)return '<div class="nt-empty"><p>Cargando la previsión…</p></div>';
    return `<div class="nt-empty"><p>${esc(w.err||'Todavía no hay previsión para esta salida.')}</p><button type="button" class="tv-action is-primary" data-act="retry">Volver a intentarlo</button>${edit(act('Cambiar la fecha','Calendario',{'data-act':'start-calendar'}))}</div>`;
  };
  const bare=()=>!memo().rows.length;

  const AT={avisos:'horas',claves:'horas',horas:'horas',graficas:'horas',dia:'salida',hora:'salida',equipo:'ropa',ropa:'ropa',luz:'ropa',cielo:'ropa',fuente:'ropa'};
  return {
    points,
    verdict(){
      const w=W(),v=w.verdict;
      const first=v?.reasons[0],more=v?.reasons.length>1?` y ${v.reasons.length-1} más`:'';
      // Lo crítico, como quedarse sin luz, no depende de tener previsión.
      if(v?.level==='bad'&&first)return {level:'bad',text:first.text+more,go:'avisos'};
      if(w.off)return {level:'warn',text:'Previsión desactivada',go:'horas'};
      if(bare())return {level:'warn',text:w.loading?'Cargando la previsión…':'Sin previsión',go:'horas'};
      if(first)return {level:'warn',text:first.text+more,go:'avisos'};
      if(w.stale)return {level:'warn',text:'Previsión guardada, sin actualizar',go:'fuente'};
      return {level:'ok',text:'Tiempo favorable',go:'horas'};
    },
    tiles(){
      const s=W().stats,tile=(k,glyph,name,value,small)=>({k,glyph,name,value,small,on:mag===k,off:bare()});
      return [tile('viento','wind','Viento',val(s.wind,' <i>km/h</i>'),'rachas '+val(s.gust,'')),tile('temp','temp','Aire',s.air+' <i>°C</i>','sensación '+val(s.feels,'°')),tile('lluvia','rain','Lluvia',val(s.pop,' <i>%</i>'),esc(W().rain.when))];
    },
    tile(k){mag=k;api.render()},
    /** Para el mapa que acompaña en pantallas grandes: lo mismo que cuenta la gráfica. */
    layer:()=>({cells:cells().map(c=>({from:c.from,to:c.to,color:c.color,key:c.color})),order:mag==='viento'?KINDS.map(([k])=>W().kinds[k]):[]}),
    marks:()=>mag==='viento'?api.D.mapa().marks.filter(m=>!m.html.startsWith('<b>')):[],
    strip(){
      const s=SERIES[mag],big=roomy(),h=big?48:30,some=!bare();
      return {label:'Perfil de la ruta y, debajo, '+s.name.toLowerCase()+' a cada hora de paso',lanes:some?[{h,draw:x=>wave(mag,x,h)},{h:6,draw:sky}]:[],
        pins:points().map(p=>({id:p.id,kind:p.kind,d:p.d,label:p.label,small:p.value||p.label}))};
    },
    read(d){const r=mixAt(W().rows,d);return r?`${val(r.wind,' km/h')} ${r.kind?SAID[r.kind]:''} · rachas ${val(r.gust,'')} · ${val(r.temp,' °C')} · lluvia ${val(r.pop,' %')}`:''},
    legend:()=>bare()?'':W().legend(mag).map(([c,t])=>`<span><i style="background:${c}"></i>${esc(t)}</span>`).join(''),
    notices(){
      const w=W(),none=bare()||w.off,list=(w.verdict?.reasons||[]).map(r=>({tab:'horas',level:r.level,text:r.text,shown:!none}));
      if(w.off||w.loading)return list;
      return none?[...list,{tab:'horas',level:'warn',text:'Sin previsión',shown:true}]:w.stale?[...list,{tab:'horas',level:'warn',text:'Previsión guardada, sin actualizar',go:'fuente'}]:list;
    },
    tabs:()=>[['horas','Horas'],['salida','Mejor hora',W().off],['ropa','Luz']],
    state(){
      const w=W();if(bare())return `<span><b>Previsión</b>${w.off?'Desactivada':w.loading?'Consultando Open-Meteo':'No disponible'}</span>`;
      const trying=sel!==null&&sel!==plan().wx.start;
      return `<span><b>${trying?'Probando las '+esc(w.hm(sel)):n0(w.head*100)+' % de cara'+(w.km.favor?` · ${n0(w.km.favor/total*100)} % a favor`:'')}</b>${trying?'El plan sigue a las '+esc(w.hm(plan().wx.start)):esc(w.stale?.text||'Horario '+w.name+', salida a las '+w.hm(w.start))}</span>${w.loading?'<span class="wx-load">Actualizando…</span>':''}`;
    },
    sheet(){
      if(api.tab==='ropa')return wear();
      if(bare()&&api.tab!=='salida'||W().off)return none();
      if(api.tab==='salida')return departure();
      return watch()+`<div class="nt-seg" role="group" aria-label="Cómo ver la previsión">${[['horas','Lista'],['graficas','Gráficas']].map(([k,t])=>`<button type="button" data-wx-view="${k}" aria-pressed="${view===k}">${t}</button>`).join('')}</div>`+(view==='horas'?hours():charts())
        +`<details class="nt-adv" data-nt-open="read" ${opened.has('read')?'open':''}><summary><span><b>Cómo se lee</b><small>Viento, temperatura, lluvia y luz</small></span></summary><div class="nt-why1"><p><b>Viento.</b> Es el sostenido y la racha a la hora a la que pasas por cada punto, según tu dirección. «De cara» es menos de 45° respecto a tu frente; por debajo de 6 km/h cuenta como poco viento. Los porcentajes son de distancia, y el máximo de viento y el de racha pueden darse en puntos distintos.</p><p><b>Temperatura.</b> La del aire, a 2 m del suelo. La sensación de Open-Meteo suma viento, humedad y radiación.</p><p><b>Lluvia.</b> La cifra de arriba es la probabilidad más alta de toda la ruta.</p><p><b>Luz.</b> Se calcula ${esc(W().lightNote)}.</p></div></details>`;
    },
    bottom(){
      const w=plan().wx;if(api.tab!=='salida'||sel===null||sel===w.start)return '';
      return `<button type="button" data-wx-stay>Dejar las ${esc(w.hm(w.start))}</button><button type="button" class="wx-go" data-wx-go>Salir ${esc(w.dayOf(sel)===w.dayOf(w.start)?'':label(sel)+' ')}a las ${esc(w.hm(sel))}</button>`;
    },
    go(to){
      if(to==='salida'||to==='ropa')return api.show(to);
      if(to==='graficas'||to==='horas')view=to;
      api.show(AT[to]||'horas');const el=api.group(to);if(el)api.reveal(el);
    },
    listOf:()=>'horas',
    opens:()=>null,
    place:()=>false,
    // Salir de la pestaña o de la cara deja el resumen con el plan de verdad.
    quit(){api.busy('best',false);if(sel!==null||base)stop();day=null},
    fresh(){base=null;facts=null;if(sel!==null&&sel===api.D.wx.start)sel=null;if(sel!==null)trial(sel)},
    shown(tab){if(tab==='salida')change({type:'load',what:'week'})},
    mounted(){
      api.busy('best',api.tab==='salida'&&!!plan().wx.think());
      values();
      const days=body.querySelector('.wx-days'),on=days?.querySelector('[aria-pressed=true]');
      if(on)days.scrollLeft=on.offsetLeft-days.clientWidth/2+on.clientWidth/2;
    },
    explored:values,
    click(s,b){
      if(s.wxMag){mag=s.wxMag;api.render()}
      else if(s.wxView){view=s.wxView;api.render()}
      else if(s.wxAt!==undefined){api.explore(+s.wxAt);api.strip.show(+s.wxAt)}
      else if(s.wxHide)change({type:'charts',list:W().charts.filter(k=>k!==s.wxHide)});
      else if(s.wxShow)change({type:'charts',list:[...W().charts,s.wxShow]});
      else if(s.wxAll!==undefined)change({type:'charts',list:[...W().charts,...Object.keys(SERIES).filter(k=>!W().charts.includes(k))]});
      else if(s.wxTry)choose(+s.wxTry);
      else if(s.wxDay){day=+s.wxDay;const w=plan().wx;if(day===w.dayOf(w.start)){stop();day=+s.wxDay;api.render()}else if(s.wxSt)choose(+s.wxSt);else{stop();day=+s.wxDay;api.render()}}
      else if(s.wxStay!==undefined){stop();day=null;api.render()}
      else if(s.wxGo!==undefined){const st=sel;stop();day=null;api.think(()=>change({type:'depart',st}))}
    },
    input(t,s){if(s.wxStart!==undefined)dragged(t)},
    change(t,s){
      if(s.wxMode!==undefined)change({type:'wx-mode',mode:t.value});
      else if(s.wxStart!==undefined){t.blur();choose(Math.max(+t.value,Math.ceil(plan().wx.now/STEP)*STEP))}
    }
  };
}
export const tiempoFace={key:'tiempo',label:'Tiempo',glyph:'sun',title:'Tiempo',list:'horas',make};
