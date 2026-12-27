// Ruta: qué recorres, por dónde y con qué te encuentras. Es una cara de la ventana de detalle (sheet-view.js) y comparte
// gráfica y plan con Bicicleta y ritmo. Aquí solo se pinta: lo que ya existía conserva sus atributos `data-*` y lo atiende app.js.
import {numberKm} from './en-ruta-view.js';
import {icon} from './book-view.js';
import {n0,n1,esc,plural,badge,row,pick,act,info,group,edit,remove} from './sheet-rows.js';
import {PARTS,workHtml,engineHtml,trustHtml} from './analisis.js';
import {workAt} from './work-plan.js';

const span=ms=>{const m=Math.round(ms/60000);return m>=60?Math.floor(m/60)+' h '+String(m%60).padStart(2,'0')+' min':m+' min'};
const signed=ms=>{const m=Math.round(ms/60000);return (m<0?'−':'+')+Math.abs(m)+' min'};
const stamp=ms=>{const d=new Date(ms);return new Date(ms-d.getTimezoneOffset()*60000).toISOString().slice(0,16)};
const SURFACES=[['carretera','Carretera'],['pista','Pista'],['sendero','Sendero']];

/** Lo que hay que mirar antes de nada, lo más grave primero. */
let part='trabajo'; // qué parte del Análisis se lee: se recuerda, para volver del comparador al mismo sitio
export function routeTodo(D){
  const r=D.ruta,out=[],late=r.goals.filter(g=>g.margin<0).sort((a,b)=>a.margin-b.margin)[0];
  if(late)out.push({tab:'horarios',go:'objetivos',level:'bad',text:`${late.name}: llegas ${span(-late.margin)} tarde`});
  if(r.range)out.push({tab:'datos',go:'recorrido',level:'warn',text:`Solo el tramo del km ${numberKm(r.range[0])} al ${numberKm(r.range[1])}`});
  if(!D.hasEle)out.push({tab:'datos',go:'altitud',level:'bad',text:'El archivo no trae altitud'});
  else if(r.noisy)out.push({tab:'datos',go:'altitud',level:'warn',text:'La altitud del archivo tiene ruido'});
  if(r.known<.5&&!r.searching)out.push({tab:'datos',go:'firme',level:'warn',text:'Firme sin confirmar'});
  return out;
}
/** Junta los tramos seguidos del mismo color. */
export function joinCells(cells){
  const out=[];
  for(const c of cells){const last=out.at(-1);if(last&&last.color===c.color&&Math.abs(last.to-c.from)<1)last.to=c.to;else out.push({...c})}
  return out;
}

function make(api){
  const {total,opened,body,change}=api,R=()=>api.D.ruta,todo=()=>routeTodo(api.D);
  let latest;     // última salida encontrada: null si no hay ninguna
  let odd=false;  // se ha escrito una fecha que no puede ser
  let cut=null;   // tramo que se está eligiendo en la gráfica: [desde, hasta] en metros de lo que se ve
  const least=Math.min(1000,total/4),tab=()=>api.tab==='analisis';
  const A=()=>({...api.D.ruta.analysis(),opened});
  const points=()=>{
    const r=R();
    if(cut)return [{id:'from',kind:'start',d:cut[0],label:'Principio del tramo',move:true},{id:'to',kind:'finish',d:cut[1],label:'Final del tramo',move:true}];
    // En «Trabajo» se eligen los tramos del reparto de kJ: se recorren en la lista y se marcan en la gráfica, sin icono propio.
    if(tab()&&part==='trabajo'&&!cut)return (A().study?.sectors||[]).map((s,i)=>({id:'s'+i,kind:s.climb?'climb':'mark',d:s.a,end:s.b,label:s.climb?'Subida '+s.climb:'Tramo del km '+numberKm(s.a),quiet:true}));
    const goals=r.goals.filter(g=>g.d<total-1).map(g=>({id:'g'+g.id,kind:'clock',d:g.d,label:g.name,goal:g.id,at:g.at,move:true}));
    if(api.tab==='horarios')return goals;
    return [...r.climbs.map(c=>({id:'c'+c.i,kind:'climb',d:c.start,end:c.end,label:c.title,c:c.i})),
      ...r.points.map(p=>({id:'p'+p.i,kind:p.turn?'left':'stop',d:p.d,label:p.name,w:p.i})),
      ...goals].sort((a,b)=>a.d-b.d);
  };

  /** El tramo que vale: con un mínimo, dentro de la ruta y pegado al principio o al final si queda a un paso. */
  function fair([a,b]){
    if(b-a<least){const mid=(a+b)/2;a=Math.max(0,Math.min(total-least,mid-least/2));b=a+least}
    return [a<=310?0:a,b>=total-310?total:b];
  }

  // ---------- firme, bajo el perfil ----------
  function lane(){
    const cells=R().cells,h=14;
    return {h,draw(x){
      const x0=x(0),end=x(total);
      return `<rect class="rt-back" x="${x0}" width="${(end-x0).toFixed(1)}" height="${h}"/>`+cells.map(c=>`<rect x="${x(c.from).toFixed(1)}" width="${Math.max(.6,x(c.to)-x(c.from)+.3).toFixed(1)}" height="${h}" style="fill:${c.color}"/>`).join('');
    }};
  }

  /** Los kJ por km de cada tramo: cuanto más alta la barra, más caro sale cada kilómetro. */
  function effort(){
    const w=A().study,h=34;if(!w)return null;
    return {h,draw:x=>`<path class="nt-tick" d="M${x(0)} ${h}H${x(total)}"/>`+w.sectors.map((s,i)=>{const t=Math.max(2,(h-2)*s.perKm/(w.peak.perKm||1));return `<rect class="ax-kj${'s'+i===api.sel?' is-on':''}" x="${(x(s.a)+.8).toFixed(1)}" y="${(h-t).toFixed(1)}" width="${Math.max(1,x(s.b)-x(s.a)-1.6).toFixed(1)}" height="${t.toFixed(1)}"/>`}).join('')};
  }

  // ---------- Subidas ----------
  function climbs(){
    const r=R(),D=api.D,all=r.counts.todas;
    if(!all)return '<p class="rm-empty">Sin subidas: nada que suba 20 m o más al 3 % o más.</p>';
    return `<div class="nt-seg ru-three" role="group" aria-label="Qué subidas se ven">${[['todas','Todas'],['medianas','Medianas'],['grandes','Grandes']].map(([k,t])=>`<button type="button" data-climbview="${k}" aria-pressed="${r.view===k}">${t}<small>${r.counts[k]}</small></button>`).join('')}</div>`
      +(r.climbs.map(c=>{
        const id='c'+c.i,on=api.sel===id;
        const head=`<button type="button" class="rm-point rm-climb" data-nt-pick="${id}" aria-expanded="${on}"><span class="rm-number">${numberKm(c.start)}</span><span class="rm-label"><span class="ru-no" style="background:${c.color};color:${c.ink}">${c.no}</span><span><b>${esc(c.title)}</b><span class="rm-water-note">${n1((c.end-c.start)/1000)} km al ${n1(c.avg*100)} % · ${n0(c.gain)} m · ${span(c.ms)}</span></span></span><strong>${esc(D.clock(c.start))}</strong></button>`;
        return on?head+`<div class="rm-detail nt-detail">${edit(row('Nombre',`<input type="text" class="ru-name" data-ru-name="${c.i}" value="${esc(c.name)}" maxlength="40" placeholder="Ponle nombre">`),act('Vatios en esta subida',n0(c.watts)+' W',{'data-nt-cross':'ritmo:tramos'}))}<div class="ru-card">${c.card()}</div></div>`:head;
      }).join('')||'<p class="rm-empty">Ninguna con este filtro.</p>')
      +(r.walls.length?group('Muros',plural(r.walls.length,'tramo de más del 12 %','tramos de más del 12 %'))+edit(...r.walls.map(w=>info('km '+numberKm(w.d),`${n0(w.avg*100)} % · ${n0(w.length)} m`))):r.wallsWhy?`<p class="nt-why1">No se buscan muros: ${esc(r.wallsWhy)}.</p>`:'')
      +(r.climbed?`<p class="nt-why1">En subidas se acumulan ${n0(r.climbed)} m de los ${n0(r.gain)} m de desnivel.${r.walls.length||r.wallsWhy?'':' No hay muros: ninguna rampa pasa del 12 %.'}</p>`:'')
      +`<details class="nt-adv" data-nt-open="how" ${opened.has('how')?'open':''}><summary><span><b>Cómo se calculan</b><small>Puertos, repechos y categorías</small></span></summary><div class="nt-why1">${r.how}</div></details>`;
  }

  // ---------- Giros y puntos ----------
  function places(){
    const list=R().points;
    return group('Giros y puntos',list.length?String(list.length):'','puntos')+list.map(p=>{
      const id='p'+p.i,on=api.sel===id;
      return `<div class="nt-pair"><button type="button" class="rm-point rm-${p.turn?'left':'stop'}" data-nt-pick="${id}" aria-expanded="${on}"><span class="rm-number">${numberKm(p.d)}</span><span class="rm-label">${badge(p.turn?'left':'stop')}<span><b>${esc(p.name)}</b><span class="rm-water-note">${esc(p.kind)}</span></span></span><strong>${esc(api.D.clock(p.d))}</strong></button>${remove('Quitar '+p.name,{'data-act':'del-wp','data-i':p.i})}</div>${on&&p.edit?`<div class="rm-detail nt-detail">${edit(act('Giro',p.kind,{'data-act':'edit-turn','data-i':p.i}))}</div>`:''}`;
    }).join('')+edit(act(list.length?'Poner otro':'Poner un giro o un punto','En el mapa',{'data-nt-cross':'mapa:poner'},'Toca la ruta donde lo quieras'),...R().kinds.map(k=>act(`Quitar todos: ${esc(k.name)}`,String(k.n),{'data-act':'wp-clear-type','data-type':k.id})));
  }

  // Los minutos de cada punto se conservan al activar o quitar la propuesta del recorrido.
  function pauses(){
    const r=R(),p=api.D.pace,on=p.estimatedPauses===true,n=r.pauseMinutes||0,fixed=r.plannedMinutes||0;
    return group('Paradas',(fixed+(on?n:0))+' min en total','pausas')+edit(
      act('Paradas y avituallamientos','Editar',{'data-nt-cross':'agua:paradas'},'Elige los minutos en cada punto'),
      p.refillMin>0&&row('Minutos por recarga',pick({'data-stopsel':'refillMin'},p.refillMin,Array.from({length:16},(_,m)=>[m,m+' min']))),
      (n>0||on)&&act('Pausas estimadas',on?'Quitar':'Añadir '+n+' min',{'data-ru-pauses':true,'aria-pressed':String(on)},
        on?(n?n+' min añadidos al plan':'Las paradas previstas ya cubren la estimación'):
        (fixed?'Opcionales. Ya se han descontado '+fixed+' min previstos.':'Opcionales. Solo se suman si las añades.')));
  }

  // ---------- Horarios ----------
  function times(){
    const r=R(),D=api.D,end=r.goals.find(g=>g.goal),list=r.goals.filter(g=>!g.goal),tight=[...r.goals].sort((a,b)=>a.margin-b.margin)[0];
    const margin=g=>g.margin<0?`${span(-g.margin)} tarde`:`te sobran ${span(g.margin)}`;
    return `<div class="nt-who${tight?.margin<0?' is-ask':''}"><span><b>${!tight?'Sin horas límite':tight.margin<0?`${esc(tight.name)}: llegas ${span(-tight.margin)} tarde`:`Llegas a tiempo · lo más justo, ${esc(tight.name)}, con ${span(tight.margin)}`}</b>${r.engine?`Cuenta con el motor ${esc(r.engine)}`:`Cuenta con el paso prudente, algo más lento que el previsto: llegada a las ${esc(r.safe)}, no a las ${esc(D.arrive.at)}`}. No aprieta el ritmo ni recorta paradas.</span></div>`
      +pauses()
      +group('Llegada','','objetivos')+edit(row('Hora límite',`<span><input type="datetime-local" data-ru-goal value="${end?stamp(end.ms):''}"></span>`,odd?'<em class="nt-over">Esa fecha queda lejos de tu salida: no se ha guardado</em>':(r.engine?'Con tu plan, a las ':'Paso prudente: ')+esc(r.safe)),
        info('Margen',end?margin(end):'—',end?.margin<0),`<button type="button" class="rm-set" data-ru-goal-off ${end?'':'disabled'}><span>Hora límite de llegada</span><b>Quitar</b></button>`)
      +group('Controles de paso',list.length?plural(list.length,'control','controles'):'')+`<div>${list.map(g=>{
        const id='g'+g.id,on=api.sel===id;
        return `<button type="button" class="rm-point rm-clock" data-nt-pick="${esc(id)}" aria-expanded="${on}"><span class="rm-number">${numberKm(g.d)}</span><span class="rm-label">${badge('clock')}<span><b>${esc(g.name)}</b><span class="rm-water-note${g.margin<0?' nt-bad':''}">${r.engine?'pasas a las':'prudente'} ${esc(g.eta)} · ${margin(g)}</span></span></span><strong>${esc(g.at)}</strong></button>`
          +(on?`<div class="rm-detail nt-detail">${edit(row('Nombre',`<input type="text" class="ru-name" data-ru-cname="${esc(g.id)}" value="${g.name==='Control'?'':esc(g.name)}" maxlength="60" placeholder="Control">`),row('Km desde la salida',`<span><input type="number" data-ru-ckm="${esc(g.id)}" inputmode="decimal" min="0" max="${(total/1000).toFixed(1)}" step="0.1" value="${(g.d/1000).toFixed(1)}"><i>km</i></span>`),row('Cierra',`<span><input type="datetime-local" data-ru-cat="${esc(g.id)}" value="${stamp(g.ms)}"></span>`))}</div>`:'');
      }).join('')||'<p class="rm-empty">Pon la línea de la gráfica donde esté el control y pulsa «Control», abajo.</p>'}</div>`
      +group('Hora de salida','sales a las '+D.time)+edit(`<button type="button" class="rm-set" data-ru-latest ${r.goals.length?'':'disabled'}><span>Última salida para llegar a tiempo<small>${r.goals.length?'Ese mismo día, de 15 en 15 minutos':'Pon antes una hora límite o un control'}</small></span><b>Buscar</b></button>`)
      +`<div>${latest===undefined||!r.goals.length?'':latest?edit(act('Salir a las '+esc(latest.at),latest.st===r.start?'Ya la tienes':'Usar',{'data-ru-leave':String(latest.st),disabled:latest.st===r.start},latest.verified?'Con la previsión y la luz de esa hora':'Orientativa: falta la previsión completa')):'<p class="rm-empty nt-bad">Ese día no hay ninguna salida con la que llegues a todo.</p>'}</div>`;
  }

  // ---------- Datos ----------
  const bar=()=>{const r=R(),rest=Math.max(0,1-r.known);return `<div class="ru-bar" role="img" aria-label="Reparto del firme">${[...SURFACES.map(([k])=>[r.share[k],r.colors[k]]),[rest,r.colors.none]].filter(([v])=>v>.004).map(([v,c])=>`<i style="flex:${v};background:${c}"></i>`).join('')}</div><p class="ru-key">${SURFACES.filter(([k])=>r.share[k]>=.005).map(([k,t])=>`<span><i style="background:${r.colors[k]}"></i>${t} ${n0(r.share[k]*100)} %</span>`).join('')}${rest>.005?`<span><i style="background:${r.colors.none}"></i>Sin datos ${n0(rest*100)} %</span>`:''}</p>`};
  function data(){
    const D=api.D,r=R(),range=r.range||[0,r.full];
    return group('Horario',D.wind?'con el viento previsto':'sin previsión de viento','horario')+edit(act('Salida',D.day+' · '+D.time,{'data-nt-cross':'ritmo:llegada'},'Se cambia en Ritmo'),info('Llegada',`${esc(D.arrive.at)}<small class="rt-sub">${esc(D.arrive.range)}</small>`),info('Duración',span(D.total)+(D.total-D.moving>=60000?`<small class="rt-sub">${span(D.moving)} en marcha</small>`:'')),info('Media',D.moving>0?n1(total/D.moving*3600)+' km/h':'—'))
      +pauses()
      +group('Horas límite',r.goals.length?'margen con tu plan':'')+edit(...r.goals.map(g=>info(`${esc(g.name)} · km ${numberKm(g.d)}`,`${signed(g.margin)}<small class="rt-sub">límite ${esc(g.at)} · pasas ${esc(g.eta)}</small>`,g.margin<0)),act(r.goals.length?'Cambiarlos':'Hora límite o control',r.goals.length?'Horarios':'Añadir',{'data-ru-go':'objetivos'},r.goals.length?'':'Para saber si llegas a tiempo'))
      +group('Recorrido',D.hasEle?`+${n0(r.gain)} m · −${n0(r.loss)} m`:'','recorrido')
      +edit(row('Desde el km',`<span><input type="number" data-ru-range="0" inputmode="decimal" min="0" max="${(r.full/1000).toFixed(1)}" step="0.1" value="${(range[0]/1000).toFixed(1)}"><i>km</i></span>`),row('Hasta el km',`<span><input type="number" data-ru-range="1" inputmode="decimal" min="0" max="${(r.full/1000).toFixed(1)}" step="0.1" value="${(range[1]/1000).toFixed(1)}"><i>km</i></span>`,'Para planificar solo una parte'),act('Marcarlo en la gráfica',cut?'Marcando…':'Con el dedo',{'data-ru-cut':true},'Pasa el dedo por el perfil, de un extremo a otro'),r.range?act('Ruta entera',numberKm(r.full)+' km',{'data-ru-whole':true}):'',act('Sentido','Invertir',{'data-ru-reverse':true}),info('Dureza',`${esc(r.hard.label)}<small class="rt-sub">${n0(r.hard.points)} puntos</small>`))
      +`<details class="nt-adv" data-nt-open="hard" ${opened.has('hard')?'open':''}><summary><span><b>Cómo se mide la dureza</b><small>Desnivel, distancia y rampas</small></span></summary><div class="nt-why1"><p>Un punto por cada 10 m de desnivel, uno por cada 2 km y cinco más por cada km de rampa por encima del 8 % (aquí, ${n1(r.hard.steepKm)} km).</p><p>Muy suave hasta 40, suave hasta 80, moderada hasta 130, exigente hasta 200, muy exigente hasta 300 y extrema por encima.</p>${r.tech?`<p>Geometría: ${n0(r.tech.turnShare*100)} % con giros cerrados${r.tech.steepShare===null?'':` y ${n0(r.tech.steepShare*100)} % con pendiente del 12 % o más`}. No mide obstáculos ni el estado del suelo.</p>`:''}</div></details>`
      +group('Firme',r.known>=.995?'':n0(r.known*100)+' % conocido','firme')+bar()+edit(act('Firme de OpenStreetMap',r.searching?'Buscando…':r.known>=.005?'Volver a buscar':'Buscar',{'data-act':'surf-reload'},r.surfErr?esc(r.surfErr):''))+(r.known>=.005?`<p class="nt-why1">El ritmo usa el porcentaje de sendero sobre el firme conocido${r.known<.995?`; queda un ${n0(Math.max(0,1-r.known)*100)} % sin identificar`:''}. Es el camino de OpenStreetMap más cercano en tu misma dirección${r.surfAt?', con datos del '+esc(r.surfAt):''}.</p>`:'')
      +group('Altitud','','altitud')+`<div class="nt-seg" role="group" aria-label="De dónde sale la altitud"><button type="button" data-elesrc="file" aria-pressed="${D.ele.src!=='dem'}" ${D.ele.file?'':'disabled'}>Del archivo</button><button type="button" data-elesrc="dem" aria-pressed="${D.ele.src==='dem'}">Del terreno</button></div>${D.hasEle?'':'<p class="rm-empty nt-bad">El archivo no trae altitud: sin la del terreno, los tiempos salen como si todo fuera llano.</p>'}${r.noisy?'<p class="rm-empty nt-bad">La altitud del archivo tiene mucho ruido, como suele pasar con el GPS del móvil o del reloj. Con la del terreno, el desnivel y las subidas salen más fiables.</p>':''}<p class="nt-why1">${esc(D.ele.note)}</p>${D.ele.error?`<p class="rm-empty nt-bad">${esc(D.ele.error)}</p>`:''}${D.ele.reload?edit(act('Altitud del terreno','Actualizar',{'data-act':'dem-reload'})):''}`
      +group('Perfil','','perfil')+edit(row('Eje',pick({'data-ru-set':'profAxis'},r.axis,[['km','Kilómetros'],['horas','Hora de paso']])),row('Color',pick({'data-ru-set':'profColor'},r.color,[['pendiente','Pendiente'],['subidas','Categoría de la subida']])),act('Pantalla completa','Abrir',{'data-act':'prof-full'}))
      +places();
  }

  // ---------- Análisis ----------
  function study(){
    const a=A(),small={trabajo:a.load?n0(a.load.kJ)+' kJ':'—',motor:a.engine,confianza:a.trust.level};
    return `<div class="nt-seg ru-three" role="group" aria-label="Qué analizar">${PARTS.map(([k,t])=>`<button type="button" data-an="${k}" aria-pressed="${part===k}">${t}<small>${esc(small[k])}</small></button>`).join('')}</div>`
      +(part==='trabajo'?workHtml(a,{total,sel:api.sel}):part==='motor'?engineHtml(a):trustHtml(a));
  }

  const AT={horario:'datos',pausas:'datos',objetivos:'horarios',recorrido:'datos',firme:'datos',altitud:'datos',puntos:'datos',perfil:'datos'};
  return {
    points,
    verdict(){const t=todo()[0];return t?{level:t.level,text:t.text,go:t.go}:{level:'ok',text:'Ruta revisada',go:''}},
    tiles(){
      const D=api.D,r=R();
      return [{k:'recorrido',glyph:'wide',name:'Distancia',value:n1(total/1000)+' <i>km</i>',small:r.range?'tramo de '+numberKm(r.full):esc(r.hard.label)},
        {k:'subidas',glyph:'climb',name:'Desnivel',value:D.hasEle?'+'+n0(r.gain)+' <i>m</i>':'—',small:plural(r.counts.todas,'subida','subidas')},
        {k:'horario',glyph:'finish',name:'Llegada',value:esc(D.arrive.at),small:span(D.total)}];
    },
    tile(k){this.go(k)},
    /** Para el mapa que acompaña en pantallas grandes: lo mismo que cuenta la gráfica. */
    layer:()=>({cells:R().cells.map(c=>({...c,key:c.color})),order:[]}),
    strip(){
      const r=R(),D=api.D,p=points().find(p=>p.id===api.sel);
      if(cut)return {axis:'km',label:'Perfil de la ruta para elegir un tramo',lanes:[lane()],climbs:D.line.climbs,pins:points().map(p=>({...p,small:numberKm(p.d)})),
        sweep:{range:cut,set(to,done){cut=fair(to);done?api.render():api.trace()}},
        over:(x,y,base)=>`<rect class="nt-void" x="${x(0)}" width="${Math.max(0,x(cut[0])-x(0))}" height="${base}"/><rect class="nt-void" x="${x(cut[1])}" width="${Math.max(0,x(total)-x(cut[1]))}" height="${base}"/>`+cut.map((d,i)=>`<g class="nt-grip"><path d="M${x(d).toFixed(1)} 0V${base}"/><rect x="${(x(d)-(i?18:0)).toFixed(1)}" y="${(base/2-22).toFixed(1)}" width="18" height="44" rx="3"/></g>`).join('')};
      if(tab()&&part==='trabajo'){const l=effort();return {axis:'km',label:'Perfil de la ruta y, debajo, los kJ por kilómetro de cada tramo',lanes:l?[l]:[],climbs:D.line.climbs,pins:[],
        over:(x,y,base)=>p?.end?`<rect class="rt-sel" x="${x(p.d).toFixed(1)}" y="0" width="${Math.max(2,x(p.end)-x(p.d)).toFixed(1)}" height="${base}"/>`:''};}
      return {axis:r.axis==='km'?'km':'time',label:'Perfil de la ruta y, debajo, el firme',lanes:[lane()],
        ...(r.color==='subidas'?{fill:d=>D.line.climbs.find(c=>d>=c.d0&&d<c.d1)?.color||''}:{}),
        climbs:D.line.climbs.map(c=>({...c,on:p?.kind==='climb'&&Math.abs(c.d0-p.d)<1})),
        pins:points().map(p=>{const c=p.c===undefined?null:r.climbs.find(c=>c.i===p.c);return {id:p.id,kind:p.kind,d:c?(c.start+c.end)/2:p.d,at:p.d,label:p.label,small:c?n1(c.avg*100)+' %':p.goal?p.at:'',move:p.move}})};
    },
    read(d){
      if(cut)return '';
      const w=tab()&&part==='trabajo'&&A().study;if(!w)return R().read(d);
      const done=workAt(w.curve,d);return `<b>${n0(done)} kJ</b> · quedan ${n0(Math.max(0,w.curve.total-done))}`;
    },
    legend:()=>cut?'<span>Pasa el dedo por la gráfica para marcar el tramo</span>':tab()&&part==='trabajo'?'<span><i class="ax-swatch"></i>kJ por kilómetro</span>':[...SURFACES,['none','Sin datos']].filter(([k])=>(k==='none'?1-R().known:R().share[k])>=.005).map(([k,t])=>`<span><i style="background:${R().colors[k]}"></i>${t}</span>`).join(''),
    quit(){cut=null},
    fresh(){latest=undefined},
    holds:()=>!!cut,
    notices:()=>todo().map(t=>({...t,shown:t.tab==='horarios'})),
    tabs:()=>[['datos','Datos'],['analisis','Análisis'],['subidas','Subidas'],['horarios','Horarios']],
    state(){
      const r=R(),h=r.hardest;
      if(tab()){const a=A(),L=a.load;return `<span><b>${L?n0(L.kJ)+' kJ'+(a.ftp&&L.if?` · IF ${L.if.toLocaleString('es-ES',{minimumFractionDigits:2,maximumFractionDigits:2})}`:''):'Trabajo sin estimar'}</b>Motor ${esc(a.engine)} · confianza ${a.trust.level}</span>`}
      return `<span><b>${esc(r.hard.label)} · ${plural(r.counts.todas,'subida','subidas')}</b>${h?`La mayor: ${esc(h)}`:'Sin subidas destacadas'}</span>`},
    sheet:()=>api.tab==='horarios'?times():api.tab==='subidas'?climbs():tab()?study():data(),
    adds:()=>api.tab==='horarios'&&!cut?[['clock','clock','Control']]:[],
    add(k,d){api.want('clock',d,()=>change({type:'control',op:'add',d}))},
    drop:p=>p.goal?{'data-ru-control-off':p.goal}:null,
    bottom:()=>!cut?'':cut[0]<=0&&cut[1]>=total?'<button type="button" data-ru-cut-off>Cancelar</button><button type="button" disabled>Marca el tramo</button>'
      :`<button type="button" data-ru-cut-off>Cancelar</button><button type="button" class="wx-go" data-ru-cut-ok>Solo del km ${numberKm(cut[0])} al ${numberKm(cut[1])}</button>`,
    go(to){
      if(['subidas','analisis','datos'].includes(to))return api.show(to);
      const [root,deep]=to.split(':');
      if(PARTS.some(([k])=>k===root)){part=root;api.show('analisis');if(deep)api.reveal(api.group(deep));return}
      if(AT[to]){api.show(AT[to]);api.reveal(api.group(to))}
    },
    opens:(open,list)=>open?.kind==='point'?list.filter(p=>p.w!==undefined).sort((a,b)=>Math.abs(a.d-open.d)-Math.abs(b.d-open.d))[0]:null,
    place(p,d){if(p.goal){return change({type:'control',id:p.goal,d})}if(!cut)return false;cut=fair(p.id==='from'?[Math.min(d,cut[1]-least),cut[1]]:[cut[0],Math.max(d,cut[0]+least)]);api.render()},
    // Lo que se elige en la lista vuelve a su pestaña.
    listOf:p=>p.goal?'horarios':p.c!==undefined?'subidas':p.quiet?'analisis':'datos',
    click(s){
      if(s.an){part=s.an;api.pickNone(false);api.render()}
      else if(s.ruGo)this.go(s.ruGo);
      else if(s.ruPauses!==undefined){latest=undefined;change({type:'estimatedPauses',on:api.D.pace.estimatedPauses!==true})}
      else if(s.ruWhole!==undefined)api.leave('!range');
      else if(s.ruCut!==undefined){cut=[0,total];api.render();if(!api.strip.fit)api.strip.zoom(true);api.find('.nt-plot').scrollIntoView?.({block:'nearest'});api.home?.()}
      else if(s.ruCutOff!==undefined){cut=null;api.render()}
      else if(s.ruCutOk!==undefined){const o=R().range?.[0]||0;api.leave(cut[0]<=0&&cut[1]>=total&&!o?'!range':`!range:${Math.round(o+cut[0])}:${Math.round(o+cut[1])}`)}
      else if(s.ruGoalOff!==undefined){odd=false;change({type:'goal',at:null})}
      else if(s.ruControlOff!==undefined){change({type:'control',op:'remove',id:s.ruControlOff})}
      else if(s.ruLatest!==undefined)api.think(()=>{latest=R().latest();api.render()});
      else if(s.ruLeave)change({type:'depart',st:+s.ruLeave});
      else if(s.ruReverse!==undefined)api.leave('!reverse');
    },
    change(t,s){
      if(s.ruSet)change({type:'view',key:s.ruSet,value:t.value});
      else if(s.ruGoal!==undefined||s.ruCat){
        // Al teclear la fecha pasan por aquí valores a medias: solo cuenta la que cae cerca de la salida.
        const at=new Date(t.value).getTime();odd=!(Math.abs(at-R().start)<31*86400000);
        if(odd)return t.addEventListener('blur',()=>setTimeout(()=>{if(odd)api.render()},350),{once:true});
        s.ruCat?change({type:'control',id:s.ruCat,at}):change({type:'goal',at});
      }
      else if(s.ruCname)change({type:'control',id:s.ruCname,name:t.value});
      else if(s.ruCkm){const d=t.valueAsNumber*1000;d>0&&d<=total?change({type:'control',id:s.ruCkm,d}):api.render()}
      else if(s.ruName)change({type:'climb-name',i:+s.ruName,name:t.value});
      else if(s.ruRange!==undefined){
        const [a,b]=[0,1].map(i=>body.querySelector(`[data-ru-range="${i}"]`).valueAsNumber*1000),full=R().full;
        if(!(b-a>=500)||a<0)return api.render();
        api.leave(a<50&&b>full-50?'!range':`!range:${Math.round(a)}:${Math.round(Math.min(b,full))}`);
      }
    }
  };
}
export const rutaFace={key:'ruta',label:'Ruta',glyph:'layers',title:'Ruta',list:'subidas',make};
