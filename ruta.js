// Ruta: qué recorres, por dónde y con qué te encuentras. Es una cara de la ventana de detalle (sheet-view.js) y comparte mapa,
// gráfica y plan con Bicicleta y ritmo. Aquí solo se pinta: lo que ya existía conserva sus atributos `data-*` y lo atiende app.js.
import {numberKm} from './en-ruta-view.js';
import {icon} from './book-view.js';
import {n0,n1,esc,clamp,plural,attrs,badge,row,pick,check,act,info,group,edit,remove} from './sheet-rows.js';

const span=ms=>{const m=Math.round(ms/60000);return m>=60?Math.floor(m/60)+' h '+String(m%60).padStart(2,'0')+' min':m+' min'};
const signed=ms=>{const m=Math.round(ms/60000);return (m<0?'−':'+')+Math.abs(m)+' min'};
const SURFACES=[['carretera','Carretera'],['pista','Pista'],['sendero','Sendero']];

/** Lo que hay que mirar antes de nada, lo más grave primero. */
export function routeTodo(D){
  const r=D.ruta,out=[],late=r.goals.filter(g=>g.margin<0).sort((a,b)=>a.margin-b.margin)[0];
  if(late)out.push({tab:'datos',go:'horario',level:'bad',text:`${late.name}: llegas ${span(-late.margin)} tarde`});
  if(r.range)out.push({tab:'datos',go:'recorrido',level:'warn',text:`Solo el tramo del km ${numberKm(r.range[0])} al ${numberKm(r.range[1])}`});
  if(!D.hasEle)out.push({tab:'datos',go:'altitud',level:'bad',text:'El archivo no trae altitud'});
  else if(r.noisy)out.push({tab:'datos',go:'altitud',level:'warn',text:'La altitud del archivo tiene ruido'});
  if(r.known<.5&&!r.searching)out.push({tab:'mapa',go:'color',level:'warn',text:'Firme sin confirmar'});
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
  let cut=null;   // tramo que se está eligiendo en la gráfica: [desde, hasta] en metros de lo que se ve
  const least=Math.min(2000,total/4);
  const points=()=>{
    const r=R();
    if(cut)return [{id:'from',kind:'start',d:cut[0],label:'Principio del tramo',move:true},{id:'to',kind:'finish',d:cut[1],label:'Final del tramo',move:true}];
    return [...r.climbs.map(c=>({id:'c'+c.i,kind:'climb',d:c.start,end:c.end,label:c.title,c:c.i})),
      ...r.points.map(p=>({id:'p'+p.i,kind:p.turn?'left':'stop',d:p.d,label:p.name,w:p.i})),
      ...r.goals.filter(g=>g.d<total-1).map((g,i)=>({id:'g'+i,kind:'clock',d:g.d,label:g.name,goal:true}))].sort((a,b)=>a.d-b.d);
  };

  // ---------- color del recorrido ----------
  const mode=()=>R().modes.find(m=>m.on);
  function lane(){
    const cells=R().cells,h=14;
    return {h,draw(x){
      const x0=x(0),end=x(total);
      return `<rect class="rt-back" x="${x0}" width="${(end-x0).toFixed(1)}" height="${h}"/>`+cells.map(c=>`<rect x="${x(c.from).toFixed(1)}" width="${Math.max(.6,x(c.to)-x(c.from)+.3).toFixed(1)}" height="${h}" style="fill:${c.color}"/>`).join('');
    }};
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

  // ---------- Mapa ----------
  function mapTab(){
    const r=R(),list=r.points;
    return group('Color del recorrido','en el mapa y bajo el perfil','color')+`<div role="radiogroup" aria-label="Color del recorrido">${r.modes.map(m=>`<button type="button" class="ru-mode" role="radio" aria-checked="${!!m.on}" data-ru-mode="${m.k}"><i class="rt-dot"></i><span><b>${m.name}</b><small>${m.what}</small></span><strong>${m.value}</strong></button>`).join('')}</div>`
      +edit(act(r.searching?'Buscando el firme…':r.known<.995?`Firme conocido: ${n0(r.known*100)} %`:'Firme de toda la ruta',r.searching?'':r.known<.005?'Buscar':'Volver a buscar',{'data-act':'surf-reload',disabled:r.searching||false},r.surfErr?'La última búsqueda no se pudo completar':'De OpenStreetMap'))
      +group('Qué se ve en el mapa','','capas')+edit(...r.layers.map(l=>row(l.name,check({'data-ru-layer':l.k},l.on),l.note)),r.arrows?row('Una flecha cada',pick({'data-ru-set':'arrowsKm'},r.arrowsKm,[2,3,4,5,6,7,8,9,10].map(n=>[n,n+' km']))):'',row('Animar el viento',check({'data-ru-anim':true},r.anim),'Las partículas van hacia donde sopla'))
      +`<div class="ru-pair"><button type="button" data-ru-all="0">Solo el recorrido</button><button type="button" data-ru-all="1">Todo</button></div>`
      +group('Gráfica','','grafica')+edit(act('Perfil a pantalla completa','Abrir',{'data-act':'prof-full'},'Se amplía con los dedos hasta 400 m, con el % de cada tramo'),row('Eje',pick({'data-ru-set':'profAxis'},r.axis,[['km','Kilómetros'],['horas','Horas']])),row('Color del terreno',pick({'data-ru-set':'profColor'},r.color,[['subidas','Por subidas'],['pendiente','Por pendiente']])))
      +group('Giros y puntos',list.length?String(list.length):'','puntos')+(list.length?list.map(p=>{
        const id='p'+p.i,on=api.sel===id;
        return `<div class="nt-pair"><button type="button" class="rm-point rm-${p.turn?'left':'stop'}" data-nt-pick="${id}" aria-expanded="${on}"><span class="rm-number">${numberKm(p.d)}</span><span class="rm-label">${badge(p.turn?'left':'stop')}<span><b>${esc(p.name)}</b><span class="rm-water-note">${esc(p.kind)}</span></span></span><strong>${esc(api.D.clock(p.d))}</strong></button>${remove('Quitar '+p.name,{'data-act':'del-wp','data-i':p.i})}</div>${on&&p.edit?`<div class="rm-detail nt-detail">${edit(act('Giro',p.kind,{'data-act':'edit-turn','data-i':p.i}))}</div>`:''}`;
      }).join(''):'<p class="nt-why1">Pon la línea de la gráfica en el sitio, o toca el recorrido en el mapa, y usa los botones de abajo.</p>');
  }

  // ---------- Datos ----------
  const bar=()=>{const r=R(),rest=Math.max(0,1-r.known);return `<div class="ru-bar" role="img" aria-label="Reparto del firme">${[...SURFACES.map(([k])=>[r.share[k],r.colors[k]]),[rest,r.colors.none]].filter(([v])=>v>.004).map(([v,c])=>`<i style="flex:${v};background:${c}"></i>`).join('')}</div><p class="ru-key">${SURFACES.filter(([k])=>r.share[k]>=.005).map(([k,t])=>`<span><i style="background:${r.colors[k]}"></i>${t} ${n0(r.share[k]*100)} %</span>`).join('')}${rest>.005?`<span><i style="background:${r.colors.none}"></i>Sin datos ${n0(rest*100)} %</span>`:''}</p>`};
  function data(){
    const D=api.D,r=R(),range=r.range||[0,r.full];
    return group('Horario',D.wind?'con el viento previsto':'sin previsión de viento','horario')+edit(act('Salida',D.day+' · '+D.time,{'data-nt-cross':'ritmo:llegada'},'Se cambia en Ritmo'),info('Llegada',`${esc(D.arrive.at)}<small class="rt-sub">${esc(D.arrive.range)}</small>`),info('Duración',span(D.total)+(D.total-D.moving>=60000?`<small class="rt-sub">${span(D.moving)} en marcha</small>`:'')),info('Media',D.moving>0?n1(total/D.moving*3600)+' km/h':'—'))
      +group('Objetivos de paso',r.goals.length?'margen con tu plan':'','objetivos')+edit(...r.goals.map(g=>info(`${esc(g.name)} · km ${numberKm(g.d)}`,`${signed(g.margin)}<small class="rt-sub">límite ${esc(g.at)} · pasas ${esc(g.eta)}</small>`,g.margin<0)),act(r.goals.length?'Cambiar objetivos':'Hora límite o control',r.goals.length?'Abrir':'Añadir',{'data-act':'deadlines'},r.goals.length?'':'Para saber si llegas a tiempo'))
      +group('Recorrido',D.hasEle?`+${n0(r.gain)} m · −${n0(r.loss)} m`:'','recorrido')
      +edit(row('Desde el km',`<span><input type="number" data-ru-range="0" inputmode="decimal" min="0" max="${(r.full/1000).toFixed(1)}" step="0.1" value="${(range[0]/1000).toFixed(1)}"><i>km</i></span>`),row('Hasta el km',`<span><input type="number" data-ru-range="1" inputmode="decimal" min="0" max="${(r.full/1000).toFixed(1)}" step="0.1" value="${(range[1]/1000).toFixed(1)}"><i>km</i></span>`,'Para planificar solo una parte'),act('Elegirlo en la gráfica',cut?'Eligiendo…':'Arrastrar',{'data-ru-cut':true},'Mueve el principio y el final con el dedo'),r.range?act('Ruta entera',numberKm(r.full)+' km',{'data-ru-whole':true}):'',act('Sentido','Invertir',{'data-ru-reverse':true}),info('Dureza',`${esc(r.hard.label)}<small class="rt-sub">${n0(r.hard.points)} puntos</small>`))
      +`<details class="nt-adv" data-nt-open="hard" ${opened.has('hard')?'open':''}><summary><span><b>Cómo se mide la dureza</b><small>Desnivel, distancia y rampas</small></span></summary><div class="nt-why1"><p>Un punto por cada 10 m de desnivel, uno por cada 2 km y cinco más por cada km de rampa por encima del 8 % (aquí, ${n1(r.hard.steepKm)} km).</p><p>Muy suave hasta 40, suave hasta 80, moderada hasta 130, exigente hasta 200, muy exigente hasta 300 y extrema por encima.</p>${r.tech?`<p>Geometría: ${n0(r.tech.turnShare*100)} % con giros cerrados${r.tech.steepShare===null?'':` y ${n0(r.tech.steepShare*100)} % con pendiente del 12 % o más`}. No mide obstáculos ni el estado del suelo.</p>`:''}</div></details>`
      +group('Firme',r.known>=.995?'':n0(r.known*100)+' % conocido','firme')+bar()+(r.known>=.005?`<p class="nt-why1">El ritmo usa el porcentaje de sendero sobre el firme conocido${r.known<.995?`; queda un ${n0(Math.max(0,1-r.known)*100)} % sin identificar`:''}. Es el camino de OpenStreetMap más cercano en tu misma dirección${r.surfAt?', con datos del '+esc(r.surfAt):''}.</p>`:'')
      +group('Altitud','','altitud')+`<div class="nt-seg" role="group" aria-label="De dónde sale la altitud"><button type="button" data-elesrc="file" aria-pressed="${D.ele.src!=='dem'}" ${D.ele.file?'':'disabled'}>Del archivo</button><button type="button" data-elesrc="dem" aria-pressed="${D.ele.src==='dem'}">Del terreno</button></div>${D.hasEle?'':'<p class="rm-empty nt-bad">El archivo no trae altitud: sin la del terreno, los tiempos salen como si todo fuera llano.</p>'}${r.noisy?'<p class="rm-empty nt-bad">La altitud del archivo tiene mucho ruido, como suele pasar con el GPS del móvil o del reloj. Con la del terreno, el desnivel y las subidas salen más fiables.</p>':''}<p class="nt-why1">${esc(D.ele.note)}</p>${D.ele.error?`<p class="rm-empty nt-bad">${esc(D.ele.error)}</p>`:''}${D.ele.reload?edit(act('Altitud del terreno','Actualizar',{'data-act':'dem-reload'})):''}`
      +group('Cuánto fiarte','','confianza')+`<div class="ru-folds">${r.folds}</div>`;
  }

  const AT={horario:'datos',objetivos:'datos',recorrido:'datos',firme:'datos',altitud:'datos',confianza:'datos',color:'mapa',capas:'mapa',grafica:'mapa',puntos:'mapa'};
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
    strip(){
      const r=R(),D=api.D,p=points().find(p=>p.id===api.sel);
      if(cut)return {axis:'km',label:'Perfil de la ruta para elegir un tramo',lanes:[lane()],climbs:D.line.climbs,pins:points().map(p=>({...p,small:numberKm(p.d)})),
        over:(x,y,base)=>`<rect class="nt-void" x="${x(0)}" width="${Math.max(0,x(cut[0])-x(0))}" height="${base}"/><rect class="nt-void" x="${x(cut[1])}" width="${Math.max(0,x(total)-x(cut[1]))}" height="${base}"/>`};
      return {axis:r.axis==='km'?'km':'time',label:'Perfil de la ruta y, debajo, '+mode().name.toLowerCase(),lanes:[lane()],
        ...(r.color==='subidas'?{fill:d=>D.line.climbs.find(c=>d>=c.d0&&d<c.d1)?.color||''}:{}),
        climbs:D.line.climbs.map(c=>({...c,on:p?.kind==='climb'&&Math.abs(c.d0-p.d)<1})),
        pins:points().map(p=>{const c=p.c===undefined?null:r.climbs.find(c=>c.i===p.c);return {id:p.id,kind:p.kind,d:c?(c.start+c.end)/2:p.d,at:p.d,label:p.label,small:c?n1(c.avg*100)+' %':p.goal?'control':''}})};
    },
    read:d=>R().read(d),
    legend:()=>R().legend.map(([c,t])=>`<span>${c?`<i style="background:${c}"></i>`:''}${esc(t)}</span>`).join(''),
    layer:()=>({cells:R().cells.map(c=>({...c,key:c.color})),order:R().order}),
    pois:()=>R().pois,
    poi(p){api.explore(p.d);api.strip.show(p.d)},
    marks:()=>R().marks,
    flow:()=>R().flow,
    quit(){cut=null},
    holds:()=>!!cut,
    tabs(){const n=todo();return [['subidas','Subidas'],['mapa','Mapa'],['datos','Datos']].map(([k,t])=>{const m=n.filter(x=>x.tab===k).length;return [k,t+(m?`<em aria-label="${m} por mirar">${m}</em>`:'')]})},
    state(){const r=R(),h=r.hardest;return `<span><b>${esc(r.hard.label)} · ${plural(r.counts.todas,'subida','subidas')}</b>${h?`La mayor: ${esc(h)}`:'Sin subidas destacadas'}</span>`},
    sheet:()=>api.tab==='subidas'?climbs():api.tab==='mapa'?mapTab():data(),
    bottom({at,k}){return cut?`<button type="button" data-ru-cut-off>Cancelar</button><button type="button" class="wx-go" data-ru-cut-ok>Solo del km ${numberKm(cut[0])} al ${numberKm(cut[1])}</button>`:api.tab!=='mapa'?'':at?`<button type="button" data-ru-put="turn">${icon('left')}Giro<small>${k}</small></button><button type="button" data-ru-put="point">${icon('stop')}Punto<small>${k}</small></button>`:'<button type="button" class="nt-aim" data-nt-aim>Elige en la gráfica dónde poner un giro o un punto</button>'},
    go(to){
      if(['subidas','mapa','datos'].includes(to))return api.show(to);
      if(to==='poner'){api.show('mapa');return api.aim()}
      if(AT[to]){api.show(AT[to]);api.reveal(api.group(to))}
    },
    pick(id){if(!id.startsWith('g'))return false;this.go('objetivos');return true},
    opens:(open,list)=>open?.kind==='point'?list.filter(p=>p.w!==undefined).sort((a,b)=>Math.abs(a.d-open.d)-Math.abs(b.d-open.d))[0]:null,
    place(p,d){if(!cut)return false;cut=p.id==='from'?[Math.min(d,cut[1]-least),cut[1]]:[cut[0],Math.max(d,cut[0]+least)];if(cut[0]<=310)cut[0]=0;if(cut[1]>=total-310)cut[1]=total;api.render()},
    // Lo que se elige en la lista vuelve a su pestaña.
    listOf:p=>p.c!==undefined?'subidas':'mapa',
    click(s){
      if(s.ruMode)change({type:'view',key:'mode',value:s.ruMode});
      else if(s.ruAll)change({type:'layers',on:s.ruAll==='1'});
      else if(s.ruPut)change({type:'put',turn:s.ruPut==='turn',d:api.cur});
      else if(s.ruWhole!==undefined)api.leave('!range');
      else if(s.ruCut!==undefined){cut=[0,total];api.render();if(!api.strip.fit)api.strip.zoom(true);api.find('.nt-plot').scrollIntoView?.({block:'nearest'});api.home?.()}
      else if(s.ruCutOff!==undefined){cut=null;api.render()}
      else if(s.ruCutOk!==undefined){const o=R().range?.[0]||0;api.leave(cut[0]<=0&&cut[1]>=total&&!o?'!range':`!range:${Math.round(o+cut[0])}:${Math.round(o+cut[1])}`)}
      else if(s.ruReverse!==undefined)api.leave('!reverse');
    },
    change(t,s){
      if(s.ruLayer)change({type:'view',key:s.ruLayer,value:t.checked});
      else if(s.ruAnim!==undefined)change({type:'anim',on:t.checked});
      else if(s.ruSet)change({type:'view',key:s.ruSet,value:s.ruSet==='arrowsKm'?+t.value:t.value});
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
