// Mapa: la ruta a pantalla completa, con todos los colores y capas en un solo sitio. Es una pestaña más de la ventana de detalle
// (sheet-view.js) y sale en las tres: la de Ruta, la de Nutrición y la de Avisos. Las demás pestañas ya no llevan mapa.
// Aquí solo se pinta: qué colores hay, qué puntos y adónde lleva cada uno lo prepara app.js en `D.mapa()`.
import {numberKm} from './en-ruta-view.js';
import {icon} from './book-view.js';
import {esc,attrs,badge,row,check,pick,act,group,edit} from './sheet-rows.js';

function make(api){
  const {change}=api,M=()=>api.D.mapa(),modal=api.find('.rm-grid').parentElement;
  let place=null;                                                    // fuente o servicio tocado: no es un punto del plan
  let putting=false,moving=null;                                     // eligiendo qué poner, o adónde llevar el punto `moving`
  const open=()=>modal.classList.contains('mp-open'),panel=on=>modal.classList.toggle('mp-open',on);
  const points=()=>M().points,mode=()=>M().mode;
  const close=()=>{place=null;putting=false;moving=null;api.pickNone()};

  // ---------- ajustes ----------
  const themes=()=>M().groups.map(([title,list])=>group(title)+`<div role="radiogroup" aria-label="Color del recorrido: ${title.toLowerCase()}">${list.map(m=>`<button type="button" class="ru-mode" role="radio" aria-checked="${!!m.on}" data-ru-mode="${m.k}"><i class="rt-dot"></i><span><b>${m.name}</b><small>${m.what}</small></span><strong>${m.value}</strong></button>`).join('')}</div>`).join('');
  function layers(){
    const m=M();
    return `<div class="ru-pair"><button type="button" data-ru-all="0">Solo el recorrido</button><button type="button" data-ru-all="1">Todo</button></div>`
      +m.layers.map(([title,list])=>group(title)+edit(...list.map(l=>row(l.name+(l.count?` <small class="mp-n">${l.count}</small>`:''),check({'data-ru-layer':l.k},l.on),l.note||'')),
        ...(title!=='Viento'?[]:[m.arrows?row('Una flecha cada',pick({'data-ru-set':'arrowsKm'},m.arrowsKm,[2,3,4,5,6,7,8,9,10].map(n=>[n,n+' km']))):'',row('Animar el viento',check({'data-ru-anim':true},m.anim),'Las partículas van hacia donde sopla')]))).join('')
      +group('Mapa de fondo')+edit(row('Usar solo el mapa local',check({'data-mp-local':true},api.find('[data-rm-local]').checked),'Con el mapa en línea, OpenStreetMap recibe solicitudes de la zona visible'));
  }

  // ---------- poner y mover ----------
  /** Lo que se puede poner en el km de la línea. Sin plan de comida y agua, solo lo que no depende de él. */
  const PUT=[['stop','stop','Parada'],['water','water','Relleno'],['bottle','bottle','Bidón'],['food','food','Toma'],['turn','left','Giro'],['peligro','alert','Peligro'],['point','mark','Otro']];
  const SHOWN={stop:'mapStops',water:'mapStops',bottle:'mapStops',food:'mapFood'};
  const inside=()=>api.cur>=300&&api.cur<=api.total-300;
  const spot=()=>`km ${numberKm(api.cur)} · ${esc(api.D.clock(api.cur))}`;
  const x='<button type="button" class="mp-x" data-mp-close aria-label="Cerrar" title="Cerrar">'+icon('close')+'</button>';
  function palette(){
    const m=M(),full=m.fed&&!m.official,list=PUT.filter(([k])=>full||!['water','bottle','food'].includes(k));
    return `<div class="mp-card mp-adding"><span><b>${inside()?'Añadir en el '+spot():'Toca la ruta donde quieras añadir'}</b></span>${x}<div class="mp-puts">${list.map(([k,glyph,name])=>`<button type="button" data-mp-put="${k}" ${inside()?'':'disabled'}>${icon(glyph)}<span>${name}</span></button>`).join('')}</div>${full||m.official?'':'<small class="mp-why">Tomas, rellenos y bidones: crea antes el plan en Nutrición.</small>'}</div>`;
  }
  const mover=()=>`<div class="mp-card">${badge(moving.kind)}<span><b>Mover: ${esc(moving.label)}</b><small>Toca el sitio nuevo en el mapa o en la gráfica</small></span>${x}<div><button type="button" class="tv-action" data-mp-here ${inside()&&Math.abs(api.cur-moving.d)>1?'':'disabled'}>Mover al ${spot()}</button></div></div>`;
  /** Lo nuevo queda elegido, con su ficha abierta. Si su capa estaba apagada, se enciende: si no, no se vería. */
  function put(k){
    const d=api.cur;if(!inside())return;
    putting=false;
    if(k==='turn'||k==='point'||k==='peligro'){api.render();return change({type:'put',turn:k==='turn',as:k==='peligro'?k:'',d})}
    const key=SHOWN[k];if(!M().layers.some(([,l])=>l.some(y=>y.k===key&&y.on)))change({type:'view',key,value:true});
    api.want(k,d,()=>k==='stop'?change({type:'station',d}):k==='bottle'?change({type:'pick',d}):k==='food'?change({type:'add',d}):api.native('click',{act:'refill-add',d:String(Math.round(d)),name:''}));
    api.render();
  }
  function here(){
    const p=moving,d=api.cur;moving=null;
    if(p.kind==='food')change({type:'toma',i:p.i,op:'at',d});
    else if(p.w!==undefined)change({type:'wp-move',i:p.w,d});
    else api.want(p.kind,d,()=>api.native('change',p.kind==='water'?{refkm:p.i}:p.kind==='bottle'?{bpickkm:p.i}:{officialKm:p.i},(d/1000).toFixed(p.kind==='stop'?3:2)));
    api.render();
  }

  // ---------- ficha de lo que se toca ----------
  function card(){
    if(putting)return palette();
    if(moving)return mover();
    const p=place||points().find(p=>p.id===api.sel);if(!p)return '';
    const links=(p.links||[]).map(([text,at])=>`<button type="button" class="tv-action" ${attrs(at)}>${text}</button>`).join('')+(p.move?'<button type="button" class="tv-action" data-mp-move>Mover</button>':'')+(p.drop?`<button type="button" class="tv-action" ${attrs(p.drop)}>Quitar</button>`:'');
    return `<div class="mp-card">${badge(p.kind)}<span><b>${esc(p.label)}</b><small>km ${numberKm(p.d)} · ${esc(api.D.clock(p.d))}${p.note?' · '+esc(p.note):''}</small></span><button type="button" class="mp-x" data-mp-close aria-label="Cerrar la ficha" title="Cerrar">${icon('close')}</button>${links?`<div>${links}</div>`:''}</div>`;
  }

  return {
    map:true,points,card,
    verdict:()=>({level:'ok',text:'',go:''}),
    tiles:()=>[],
    /** Los colores más usados, a un toque. El resto está en Ajustes; si se elige uno de esos, aparece aquí el primero. */
    modes(){
      const m=M(),all=m.groups.flatMap(([,list])=>list),quick=m.quick.map(k=>all.find(x=>x.k===k)),now=mode();
      return (quick.some(x=>x.k===now.k)?quick:[now,...quick]).map(x=>`<button type="button" data-ru-mode="${x.k}" aria-pressed="${!!x.on}">${x.name}</button>`).join('')+'<button type="button" data-mp-more>Más…</button>';
    },
    strip(){
      const m=M();
      return {axis:m.axis==='km'?'km':'time',label:'Perfil de la ruta y, debajo, '+mode().name.toLowerCase(),climbs:api.D.line.climbs,pins:[],
        lanes:m.cells.length?[{h:12,draw:x=>`<rect class="rt-back" x="${x(0)}" width="${(x(api.total)-x(0)).toFixed(1)}" height="12"/>`+m.cells.map(c=>`<rect x="${x(c.from).toFixed(1)}" width="${Math.max(.6,x(c.to)-x(c.from)+.3).toFixed(1)}" height="12" style="fill:${c.color}"/>`).join('')}]:[]};
    },
    read:d=>M().read(d),
    /** Todo se pone en el km de la línea: se toca el mapa o la gráfica y se elige qué. */
    tools:()=>`<button type="button" class="mp-put" data-mp-add aria-expanded="${putting}" aria-label="Añadir en el km ${numberKm(api.cur)}">${icon('plus')}<span>Añadir</span></button>`,
    legend(){
      const m=M();
      return m.need?`<span>${esc(m.need.text)}</span>${m.need.what?`<button type="button" data-mp-load="${m.need.what}">Buscar</button>`:''}`:m.legend.map(([c,t])=>`<span>${c?`<i style="background:${c}"></i>`:''}${esc(t)}</span>`).join('');
    },
    layer:()=>({cells:M().cells.map(c=>({...c,key:c.color})),order:M().order}),
    pois:()=>M().pois,
    explored(){
      if(!putting&&!moving)return;
      const row=()=>api.find('.mp-puts'),at=row()?.scrollLeft||0;api.find('.mp-slot').innerHTML=card();if(row())row().scrollLeft=at;
    },
    poi(p){if(putting||moving){api.explore(p.d);return api.strip.show(p.d)}place=p;panel(false);api.pickNone(false);api.explore(p.d);api.strip.show(p.d);api.render()},
    marks:()=>M().marks,
    flow:()=>M().flow,
    tabs:()=>[['color','Color'],['capas','Capas']],
    state:()=>`<span><b>${mode().name}</b>${mode().value||mode().what}</span><button type="button" class="mp-done" data-mp-panel>Hecho</button>`,
    sheet:()=>api.tab==='color'?themes():layers(),
    bottom:()=>'',
    pick(id){
      const p=(moving||putting)&&points().find(p=>p.id===id);if(p){api.explore(p.d);api.strip.show(p.d);return true}
      place=null;putting=false;panel(false);return false;
    },
    listOf:()=>api.tab,
    /** «Atrás» cierra antes lo que esté abierto encima del mapa. */
    back(){if(open()){panel(false);return true}if(place||api.sel||putting||moving){close();return true}return false},
    quit(){place=null;putting=false;moving=null},
    fresh(){if(moving)moving=null;if(place)place=M().pois.find(p=>p.id===place.id)||null},
    go(to){
      if(to==='color'||to==='capas'){api.show(to);panel(true)}
      else if(to==='poner'){api.aim();putting=true;api.render()}
      else if(to.startsWith('mode-'))change({type:'view',key:'mode',value:to.slice(5)});
    },
    opens:(open,list)=>open?.kind==='food'?list.find(p=>p.kind==='food'&&p.i===open.i):open?.kind==='point'?list.filter(p=>p.w!==undefined).sort((a,b)=>Math.abs(a.d-open.d)-Math.abs(b.d-open.d))[0]:null,
    place:()=>false,
    click(s){
      if(s.ruMode)change({type:'view',key:'mode',value:s.ruMode});
      else if(s.ruAll)change({type:'layers',on:s.ruAll==='1'});
      else if(s.mpAdd!==undefined){place=null;panel(false);api.pickNone(false);putting=!putting;moving=null;api.render()}
      else if(s.mpPut)put(s.mpPut);
      else if(s.mpMove!==undefined){moving=points().find(p=>p.id===api.sel)||null;api.render()}
      else if(s.mpHere!==undefined)here();
      else if(s.mpDrop!==undefined)change({type:'toma',i:+s.mpDrop,op:'remove'});
      else if(s.mpMore!==undefined)this.go('color');
      else if(s.mpPanel!==undefined){place=null;const on=!open();if(on)api.pickNone();panel(on)}
      else if(s.mpClose!==undefined)close();
      else if(s.mpLoad)change({type:'load',what:s.mpLoad});
    },
    change(t,s){
      if(s.ruLayer){
        change({type:'view',key:s.ruLayer,value:t.checked});
        // Una capa sin datos se pide al encenderla.
        const what=t.checked&&M().missing[s.ruLayer];if(what)change({type:'load',what});
      }
      else if(s.ruAnim!==undefined)change({type:'anim',on:t.checked});
      else if(s.ruSet)change({type:'view',key:s.ruSet,value:+t.value});
      else if(s.mpLocal!==undefined){const el=api.find('[data-rm-local]');el.checked=t.checked;el.onchange?.()}
    }
  };
}
export const mapaFace={key:'mapa',label:'Mapa',glyph:'map',title:'Mapa',list:'color',make};
