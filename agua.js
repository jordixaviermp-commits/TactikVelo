// Avituallamiento: con cuánta agua sales, dónde rellenas o paras y qué fuentes hay. Es la otra cara de la ventana de Nutrición.
// Los controles llevan los mismos atributos `data-*` que las páginas de Bidones, Paradas, Fuentes y Servicios, y los atiende app.js.
import {numberKm} from './en-ruta-view.js';
import {icon} from './book-view.js';
import {n0,esc,plural,litres,badge,row,num,pick,check,act,info,group,edit,tag,decided,inRange,stepper,remove} from './sheet-rows.js';

/** Aviso principal: lo más urgente del agua. `go` dice adónde lleva tocarlo. */
/** Todo lo que hay que mirar en Avituallamiento, lo crítico primero. `shown`: la pestaña ya lo dice arriba. */
export function aguaNotices(D){
  const w=D.water,out=[];
  if(w.over)out.push({tab:'bidones',level:'bad',text:'Llevas más bidones que sitios',go:'bottles'});
  if(!D.feeding&&!D.official)return [...out,{tab:'paradas',level:'warn',text:'Plan de agua sin activar',go:'',shown:true}];
  if(w.state==='deficit')out.push({tab:'paradas',level:'bad',text:w.text,go:'dry',shown:true});
  else if(w.state!=='covered')out.push({tab:'paradas',level:'warn',text:w.text,go:w.points.some(p=>!p.confirmed)?'check':'',shown:true});
  return out;
}
export const aguaVerdict=D=>aguaNotices(D)[0]||{level:'ok',text:D.official?'Agua cubierta entre puestos':'Con agua hasta la meta',go:''};
/** Carril de la gráfica: qué bidón bebes en cada tramo y dónde te quedas sin agua. */
export const waterLane=D=>({h:20,draw:x=>D.water.bottles.map(b=>{
  const a=x(b.from),width=Math.max(0,x(b.to)-a-1),at=v=>v.toFixed(1);
  const label=(b.dry?['Sin agua']:[`${n0(b.ml)} ml · ${b.time}`,n0(b.ml)+' ml',n0(b.ml)]).find(t=>width>t.length*6.7+6)||'';
  return `<rect class="${b.dry?'nt-dry':'nt-wet'}" x="${at(a)}" width="${at(width)}" height="20"/>${label?`<text class="nt-on" x="${at(a+width/2)}" y="14" text-anchor="middle">${label}</text>`:''}`;
}).join('')+D.reminders.map(q=>`<path class="nt-cut" d="M${x(q.d).toFixed(1)} 0v5"/>`).join('')});

/** Parte de un bidón en cada trago. */
const PART={1:'¼',2:'½'};
/** Lo que falta se redondea hacia arriba, igual que en el aviso principal. */
const tens=ml=>Math.ceil(ml/10-.01)*10;
const CHECKED={dry:'Sin agua',working:'Con agua',expired:'Registro antiguo',unknown:'Sin comprobar'};

function make(api){
  const {change,native,opened,body,total}=api,kmMax=Math.floor(total/100)/10;
  let what='water',src=null,kind='todos',find='';
  const off=()=>!api.D.feeding&&!api.D.official;
  const points=()=>api.D.points2.filter(p=>p.kind!=='food');
  /** Qué hay en cada punto donde se carga agua: una fuente, un puesto, una parada o un relleno sin sitio conocido. */
  const spot=p=>p.kind==='water'?api.D.sources.list.some(f=>f.refill===p.i)?'fuente':'relleno':p.kind==='bottle'?p.ml+' ml':p.stop.water?'rellena':p.stop.min?p.stop.min+' min':'paso';
  const near=(kinds,d)=>points().filter(p=>kinds.includes(p.kind)).sort((a,b)=>Math.abs(a.d-d)-Math.abs(b.d-d))[0];
  const kmField=(at,d)=>num(at,(d/1000).toFixed(1),'km',.5,kmMax,.1);

  // ---------- Paradas ----------
  function stopEditor(s){
    const official=api.D.official;
    if(s.plain)return edit(row('Tiempo parado',num({'data-nt-stop':s.d},s.min,'min',0,180)));
    return edit(
      s.move?row('Kilómetro',s.exact?num({'data-official-km':s.i},(s.d/1000).toFixed(3),'km',.001,null,.001):num({'data-official-km':s.i},(s.d/1000).toFixed(1),'km',.1,kmMax,.1)):info('Kilómetro',numberKm(s.d)),
      row('Tiempo parado',num({'data-ststop':s.i},s.min,'min',0,180)),row('Relleno los bidones',check({'data-stwater':s.i},s.water)),verify(s.d),
      official?'':row('Comida',pick({'data-stfood':s.i},s.food,s.foods)),
      act(official?'Avituallamiento':'Parada','Quitar',{'data-act':'del-wp','data-i':s.i}))+(s.bring||'');
  }
  /** El ciclista puede anotar que ha comprobado el agua de ese punto. */
  function verify(d){
    const p=api.D.water.points.find(p=>Math.abs(p.d-d)<50);
    return !p?'':p.local?act('Agua comprobada por ti','Quitar',{'data-act':'water-verify','data-d':p.d,'data-v':'clear'}):p.confirmed?info('Agua','Registrada'):act('¿Has comprobado que hay agua?','Confirmar',{'data-act':'water-verify','data-d':p.d,'data-v':'working'},'Disponible, potable y con acceso');
  }
  function editor(p){
    if(p.kind==='stop')return stopEditor(p.stop);
    if(p.kind==='bottle')return edit(fields(api.D.bottles.list.find(b=>b.i===p.i)));
    if(p.kind==='water')return edit(row('Kilómetro',kmField({'data-refkm':p.i},p.d)),row('Tiempo parado',num({'data-nt-refill-min':p.d},p.min,'min',0,180),'Al editarlo se fija esta parada en la ruta'),verify(p.d),act('Relleno','Quitar',{'data-act':'refill-del','data-i':p.i}),act('Elegir otra fuente','Ver fuentes',{'data-nt-go':'sources:'+p.d}));
    return edit(row('Rellenar antes, en el km',kmField({'data-nt-fixkm':true},p.fix)),act('Añadir ese relleno','Añadir',{'data-nt-add':'fix'}),act('Recoger un bidón en ese km','Añadir',{'data-nt-add':'pick'}),act('Buscar una fuente','Ver fuentes',{'data-nt-go':'sources:'+p.fix}));
  }
  const line=p=>`<button type="button" class="rm-point rm-${p.kind}" data-nt-pick="${p.id}" aria-expanded="${p.id===api.sel}"><span class="rm-number">${numberKm(p.d)}</span><span class="rm-label">${badge(p.kind)}<span><b>${esc(p.label)}</b>${p.own?tag(true):''}${p.note?`<span class="rm-water-note">${esc(p.note)}</span>`:''}</span></span><strong>${api.D.clock(p.d)}</strong></button>${p.id===api.sel?`<div class="rm-detail nt-detail">${editor(p)}</div>`:''}`;
  function stops(){
    const D=api.D,w=D.water,list=points(),inside=(a,b,first)=>list.filter(p=>p.d<=b+1&&(p.d>a+1||first)).map(line).join('');
    const official=row('Solo avituallamientos oficiales',check({'data-official-only':true},D.official),'Para carreras con puestos fijos: no cuentan fuentes ni recogidas');
    const typed=group(D.official?'Añadir puestos':'Añadir escribiendo el km','','typed')+edit(row('Kilómetros','<span><input type="text" inputmode="decimal" data-nt-kms placeholder="42, 85, 131" autocomplete="off"></span>','Uno o varios'),act(D.official?'Puestos en esos km':'Paradas en esos km','Añadir',{'data-nt-op':'stops'}),D.official||off()?'':act('Rellenos en esos km','Añadir',{'data-nt-op':'refills'}));
    const ack=!off()&&w.state!=='covered'?`<div class="nt-who"><span><b>${esc(w.text)}</b>Confirma agua potable y suficiente antes de salir.</span><button type="button" data-act="water-ack" ${w.ack?'disabled':''}>${w.ack?'Leído':'Marcar leído'}</button></div>`:'';
    const fixes=[w.short?.includes('sin-fuente')&&'El motor no encuentra un punto de agua a tiempo: busca un pueblo, un bar o una gasolinera, o mira en Fuentes.',w.short?.includes('no-llega')&&'Entre rellenos tus bidones no llegan: añade uno o ponlos más grandes.'].filter(Boolean).map(t=>`<p class="rm-empty nt-bad">${t}</p>`).join('');
    const kinds=D.official?'':`<details class="nt-adv" data-nt-open="stops" ${opened.has('stops')?'open':''}><summary><span><b>Qué cuenta cada parada</b><small>Tiempo, agua y comida</small></span></summary><div class="nt-why1"><p>Apunta un bar, una fuente o el puesto de una carrera: rellenas allí, comes lo que indiques y el rato que pares se suma a las horas de paso.</p><p>«Como lo mío»: la toma cae allí, con lo que llevas. «Como de lo que dan»: no sale de tus bolsillos. «Como otra cosa que indico»: lo de un bar o lo que te traen, con sus hidratos.</p>${D.manual?'<p>Con las tomas editadas, los cambios de comida se ven al volver a automático.</p>':''}</div></details>`;
    if(D.official)return ack+'<div class="rm-head nt-legs"><span>Tramo</span><span>Líquido</span></div>'+D.legs.map((l,i)=>`<div class="nt-leg ${l.over?'is-bad':''}"><span><b>Km ${numberKm(l.from)} – ${numberKm(l.to)}</b><small>${esc(l.name)}${l.over?' · supera tus '+n0(D.capacity)+' ml':''}${l.until!=null?' · agua hasta km '+numberKm(l.until):''}</small></span><strong>${n0(Math.round(l.ml/10)*10)} ml</strong></div>`+inside(l.from,l.to,!i)).join('')
      +(D.legs.some(l=>l.over)?`<p class="rm-empty nt-bad">Hay tramos que superan los ${n0(D.capacity)} ml que llevas. Comprueba los suministros antes de salir.</p>`:'')+typed+group('Carrera')+edit(official);
    const legs=w.legs.map((l,i)=>{
      const max=Math.max(l.need,D.bottles.load)||1,note=[plural(l.bottles,'bidón','bidones')+' de '+n0(l.size)+' ml',l.climate!=null&&Math.abs(l.climate-l.need)>=10?'con la previsión, '+n0(l.climate)+' ml':'',l.missing>1?`<span class="is-bad">faltan ${n0(tens(l.missing))} ml</span>`:''].filter(Boolean).join(' · ');
      return `<div class="nt-hour" data-nt-leg="${i}"><span>Hasta km ${numberKm(l.to)}</span><i><u class="nt-sip" style="width:${100*(l.need-l.missing)/max}%"></u><s class="nt-lack" style="width:${100*l.missing/max}%"></s></i><b class="${l.missing>1?'is-bad':''}">${n0(Math.round(l.need/10)*10)} ml</b><small class="nt-calm">${esc(l.name)} · ${note}</small></div>`+inside(l.from,l.to,!i);
    }).join('')||list.map(line).join('');
    return ack+fixes+(legs||'<p class="rm-empty">Sin paradas. Elige un km en la gráfica y añade la primera, o búscala en Fuentes.</p>')
      +(off()?'':group('Dónde bebes',D.reminders.length?plural(D.reminders.length,'trago','tragos'):'')+edit(act(D.reminders.length?`Cada ${PART[D.work.portion]} de bidón`:'Sin repartir en tragos',D.reminders.length?'Cambiar':'Elegir ¼ o ½',{'data-nt-go':'alerts'},D.reminders.length?'Cada gota de la gráfica es un trago':'Al elegirlo salen en la gráfica y como avisos en el Garmin')))+(w.html?`<div class="nt-water">${w.html}</div>`:'')+typed+kinds+group('Carrera')+edit(official);
  }

  // ---------- Bidones ----------
  function fields(b){
    return row('Tamaño',pick({'data-bottle':'ml','data-i':b.i},b.ml,b.sizes.map(v=>[v,v+' ml'])))+row('Hidratos',num({'data-bottle':'hc','data-i':b.i},b.hc,'g',0,250))+
      row('Sodio',num({'data-bottle':'na','data-i':b.i},b.na,'mg',0,3000,10),b.auto?'Automático: unos 10 mg por g de hidratos':'Fijo: no cambia con los hidratos')+
      row('Lo llevo',pick({'data-bpick':b.i},b.where,b.places))+(b.km!=null?row('Lo recojo en el km',kmField({'data-bpickkm':b.i},b.km)):'');
  }
  const bottle=b=>{
    const key='b'+b.i,on=opened.has(key);
    return `<div class="nt-cell ${b.start?'':'is-later'}"><button type="button" data-nt-bottle="${b.i}" aria-expanded="${on}">${badge('bottle')}<span><b>Bidón ${b.i+1} · ${b.ml} ml</b><small>${esc(b.mix)}</small><small>${esc(b.place)}</small></span></button>${remove('Quitar el bidón '+(b.i+1),{'data-act':'bottle-del','data-i':b.i})}</div>${on?`<div class="rm-detail nt-detail">${edit(fields(b))}</div>`:''}`;
  };
  // La de esta ruta. La habitual se cambia en Mi perfil › Mi comida y bebida.
  const sweat=D=>decided('Sudoración en esta ruta',D.sweat.own,pick({'data-water-sweat':true},D.sweat.level,D.sweat.levels),{note:esc(D.sweat.why)+'. No cambia tu perfil',motor:D.sweat.proposal.toLowerCase(),back:{'data-act':'sweat-auto'}});
  function bottles(){
    const D=api.D,B=D.bottles,F=D.fluid,N=D.na,own=D.own.water,start=B.list.filter(b=>b.start).length;
    const low=N.own?N.value>0&&D.naH<N.value*.85:!!N.range&&D.naH<N.range[0];
    if(off())return '<div class="nt-empty"><h3 class="tv-section">Plan de agua sin activar</h3><p class="tv-meta">Al activarlo, el motor calcula cuánto bebes, con qué bidones sales y dónde rellenas. También crea el plan de comida, en Nutrición.</p><button type="button" class="tv-action is-primary" data-nt-op="start">Activar el plan de agua</button><button type="button" class="tv-action" data-nt-op="start-official">Solo avituallamientos oficiales</button></div>';
    if(D.official)return group('Consumo',litres(D.water.need),'rates')+edit(row('Líquido por hora',num({'data-official-rate':'officialMlh'},F.value,'ml/h',1)),row('Capacidad que llevas',num({'data-official-rate':'officialCapacity'},D.capacity,'ml',0)),act('Hidratos por hora',D.gph+' g/h',{'data-nt-cross':'nutri:ajustes'}))
      +group('Cuánto bebes','','sweat')+edit(sweat(D),info('Líquido que propone el motor',F.range?n0(F.range[0])+'–'+n0(F.range[1])+' ml/h':'Sin previsión de temperatura'),act('Comparar autonomía','Abrir',{'data-act':'water-compare'},'Hasta dónde llegas según los ml por hora'))
      +'<p class="rm-empty">Tus bidones, rellenos y fuentes se conservan y vuelven al desactivar este modo.</p>';
    return `<div class="nt-who"><span>${own.length?`<b>${plural(own.length,'ajuste tuyo','ajustes tuyos')}</b>${esc(own.slice(0,3).join(', ').replace(/^./,x=>x.toUpperCase()))}${own.length>3?'…':''}. El resto, del motor.`:'<b>Sigues al motor en todo</b>Cambia lo que quieras: siempre verás su propuesta.'}</span>${own.length?'<button type="button" data-nt-op="engine">Volver al motor</button>':''}</div>`
    +(D.water.over?`<p class="rm-empty nt-bad">En la bici caben ${B.holders} y sales con ${B.holders+D.water.over}.</p>`+edit(act('Son rellenos','Rellenar en el km '+numberKm(B.suggest),{'data-act':'over-refill'}),act('Los recojo en ruta','En el km '+numberKm(B.suggest),{'data-act':'over-pick'})):'')
    +group('Bidones',litres(B.load)+' al salir','bottles')+edit(stepper('Bidones '+tag(B.own),B.list.length,{'data-act':'bottle-del','data-i':B.list.length-1,'aria-label':'Quitar el último bidón',disabled:!B.list.length},{'data-act':'bottle-add','aria-label':'Añadir un bidón',disabled:B.list.length>=6},B.list.length>start?`${start} al salir y ${B.list.length-start} en ruta`:'')
      +(B.own?act('El motor propone '+esc(B.proposal),'Usar',{'data-act':'bottles-smart',class:'rm-set nt-use'}):''))
    +B.list.map(bottle).join('')+edit(
      row('Sitios para bidón en la bici',pick({'data-fuel':'holders'},B.holders,[1,2,3,4,5,6].map(n=>[n,n])),'Los que no caben los recoges en ruta'),
      B.own?'':row('Tamaño habitual',pick({'data-fuel':'bottleSize'},B.size,B.sizes.map(v=>[v,v+' ml']))),
      B.list.length?row('Los mismos hidratos en todos',pick({'data-nt-all':true},'',[['','Elegir…'],...[0,30,60,90,120].map(g=>[g,g+' g'])])):'',
      decided('Al rellenar llevan',B.refillOwn,pick({'data-fuel':'refillWith'},B.refill,B.refills),{motor:'solo agua',back:{'data-nt-op':'refill-auto'},note:B.sachets||''}))
    +group('Cuánto bebes',litres(D.water.need)+' en la ruta','sweat')+edit(
      sweat(D),
      decided('Bebida por hora',F.own,num({'data-fuel':'mlh'},F.value,'ml/h',200,1500),{note:F.range?inRange(F.value,F.range,F.own):'Sin previsión de temperatura: valor por defecto',motor:F.proposal+' ml/h',back:{'data-act':'fluid-auto'}}),
      act('Comparar autonomía','Abrir',{'data-act':'water-compare'},'Hasta dónde llegas según sudes más o menos'))
    +group('Sodio',n0(D.naTotal)+' mg en la ruta','sodium')+edit(
      decided('Sal en el sudor',D.sweat.saltOwn,pick({'data-sweat-salt':true},D.sweat.salt,[['low','Poca'],['normal','Normal'],['high','Mucha']]),{note:'Solo en esta ruta',motor:D.sweat.saltProposal.toLowerCase()+', tu habitual',back:{'data-act':'salt-auto'}}),
      decided('Sodio por hora',N.own,num({'data-fuel':'naTarget'},N.value||'','mg/h',100,2500,10),{note:N.skip?'En menos de 90 minutos no suele hacer falta añadir sal':N.range?inRange(N.value||0,N.range,N.own):'Sin previsión de temperatura: ponlo tú',motor:N.proposal?N.proposal+' mg/h':'no añadir sal',back:{'data-act':'na-auto'}}),
      info('Lo que da el plan',n0(D.naH)+' mg/h'))+`<p class="nt-why1">Bebida ${n0(N.parts.drink)} mg, comida ${n0(N.parts.food)} mg y pastillas ${n0(N.parts.salts)} mg. ${esc(D.weather)}</p>`+(low?`<p class="rm-empty nt-bad">${N.own?'No llegas al sodio que quieres':'Vas por debajo de la referencia'}: marca pastillas de sales en tu despensa y el plan las reparte, o sube el sodio de los bidones.</p>`+edit(act('Pastillas de sales','Abrir la despensa',{'data-nt-cross':'nutri:despensa'})):'')
      +`<details class="nt-adv" data-nt-open="salts" ${opened.has('salts')?'open':''}><summary><span><b>Cómo se calculan las sales</b><small>Sudor, temperatura y duración</small></span></summary><div class="nt-why1"><p>Dependen de cuánto sudas, de lo salado que es tu sudor, de la temperatura media prevista y de la duración. Si te quedan marcas blancas en el maillot o el sudor te escuece en los ojos, elige «Mucha» sal.</p><p>Cuenta lo que bebes durante la salida, no lo que comas en las paradas. Si disuelves una pastilla en el bidón, pon su sodio en el bidón y quítala de la despensa para no contarla dos veces.</p><p>Es un punto de partida: pruébalo en salidas largas.</p></div></details>`
    +group('Avisos de bebida',D.reminders.length?plural(D.reminders.length,'previsto','previstos'):'Sin avisos','alerts')+edit(row('Recordar cada',pick({'data-nt-work':'drinkPortion'},D.work.portion||0,[[0,'Sin avisos'],[1,'¼ de bidón'],[2,'½ bidón']]),D.work.portion?'Race Display distingue los tragos de las recargas':'En el Garmin'))
      +(D.reminders.length?`<details class="nt-adv" data-nt-open="sips" ${opened.has('sips')?'open':''}><summary><span><b>Ver los avisos</b><small>Km y hora de cada trago</small></span></summary>${D.reminders.map(q=>`<div class="rm-point rm-drink"><span class="rm-number">${numberKm(q.d)}</span><span class="rm-label">${badge('drink')}<span><b>${esc(q.label)}</b></span></span><strong>${D.clock(q.d)}</strong></div>`).join('')}</details>`:'');
  }

  // ---------- Fuentes ----------
  const off5=m=>m<30?'en la ruta':'a '+n0(m)+' m';
  function sourceEditor(f){
    const D=api.D;
    return edit(!D.feeding||D.official?'':f.refill>=0?act('Relleno previsto aquí','Quitar',{'data-act':'refill-del','data-i':f.refill}):f.station?act('Ya paras aquí','Ver la parada',{'data-nt-go':'stop:'+f.d}):f.status==='dry'||f.avoid?info('Relleno',f.avoid?'Has pedido no usarla':'Marcada sin agua'):act('Rellenar aquí','Añadir',{'data-act':'refill-add','data-d':f.d,'data-name':f.name}),
      act(f.saved?'Parada en tu ruta':'Guardar como parada',f.saved?'Editar':'Guardar',{'data-act':'poi-edit','data-kind':'water','data-id':f.id},'Con minutos y relleno'),
      row('Estado',pick({'data-nt-state':f.id},f.status==='expired'?'unknown':f.status,[['unknown','Sin comprobar'],['working','Con agua hoy'],['dry','Sin agua']]),f.when?CHECKED[f.status]+' · '+esc(f.when):'No acredita que sea potable'),
      f.refill>=0||f.station?'':row('El plan puede usarla',check({'data-nt-avoid':f.d},!f.avoid)));
  }
  const sourceRow=f=>`<button type="button" class="rm-point rm-water nt-src ${f.status==='dry'||f.avoid?'is-off':''}" data-nt-src="${esc(f.id)}" aria-expanded="${src===f.id}"><span class="rm-number">${numberKm(f.d)}</span><span class="rm-label">${badge('water')}<span><b>${esc(f.name)}</b><span class="rm-water-note">${[off5(f.off),f.town,f.refill>=0||f.station?'<b>En tu plan</b>':f.avoid?'No usar':CHECKED[f.status]].filter(Boolean).join(' · ')}</span></span></span><strong>${api.D.clock(f.d)}</strong></button>${src===f.id?`<div class="rm-detail nt-detail">${sourceEditor(f)}${f.late?'<p class="nt-why1">El cálculo indica que hace falta agua antes de este punto.</p>':''}</div>`:''}`;
  const placeRow=v=>`<button type="button" class="rm-point rm-stop nt-src" data-nt-src="${esc(v.id)}" data-nt-name="${esc((v.name+' '+v.type).toLowerCase())}" aria-expanded="${src===v.id}"><span class="rm-number">${numberKm(v.d)}</span><span class="rm-label">${badge('stop')}<span><b>${esc(v.name)}</b><span class="rm-water-note">${[off5(v.off),esc(v.type.toLowerCase()),v.saved?'<b>En tu ruta</b>':''].filter(Boolean).join(' · ')}</span></span></span><strong>${api.D.clock(v.d)}</strong></button>${src===v.id?`<div class="rm-detail nt-detail">${edit(info('Horario',esc(v.hours||'Sin confirmar')),act(v.saved?'Parada en tu ruta':'Parar aquí',v.saved?'Editar':'Añadir',{'data-act':'poi-edit','data-kind':'service','data-id':v.id},'Con minutos, relleno y comida'))}</div>`:''}`;
  function sources(){
    const D=api.D,S=D.sources,V=D.services,data=what==='water'?S:V;
    const seg=`<div class="nt-seg" role="group" aria-label="Qué buscas"><button type="button" data-nt-what="water" aria-pressed="${what==='water'}">Fuentes${S.at?' · '+S.list.length:''}</button><button type="button" data-nt-what="service" aria-pressed="${what==='service'}">Servicios${V.at?' · '+V.list.length:''}</button></div>`;
    const reload=what==='water'?'fuentes-reload':'serv-reload',limit=what==='water'?500:400,name=what==='water'?'fuentes':'servicios';
    const head=`<div class="nt-who"><span><b>${data.loading?'Buscando…':data.error&&!data.at?'No se han podido consultar':data.at?'A menos de '+limit+' m de la ruta':'Sin buscar todavía'}</b>${esc(data.loading?data.progress||'Puede tardar unos segundos por cada 30 km.':data.error?data.at?data.error:'OpenStreetMap no responde. Comprueba la cobertura y vuelve a buscar.':(data.at?'OpenStreetMap, '+data.at+'. Comprueba acceso y potabilidad: los desvíos no se cuentan y las dudosas no se añaden solas.':'Se consultan en OpenStreetMap y se guardan en este móvil.'))}</span><button type="button" data-act="${reload}" ${data.loading?'disabled':''}>${data.at?'Actualizar':'Buscar'}</button></div>`;
    if(what==='water')return seg+head+(S.list.map(sourceRow).join('')||(S.at?`<p class="rm-empty">Ninguna fuente marcada cerca de la ruta. Puedes añadir un relleno o una parada en Paradas.</p>`:''));
    const list=V.list.filter(v=>kind==='todos'||v.kind===kind);
    return seg+head+(V.list.length?edit(row('Buscar',`<span><input type="search" data-nt-find placeholder="Nombre" value="${esc(find)}" autocomplete="off"></span>`),row('Tipo',pick({'data-nt-kind':true},kind,[['todos',`Todos · ${V.list.length}`],...V.kinds.map(([k,t,n])=>[k,`${t} · ${n}`])]))):'')+list.map(placeRow).join('')
      +(V.at&&!list.length?`<p class="rm-empty">Ningún sitio de este tipo cerca de la ruta.</p>`:'');
  }
  /** El buscador solo oculta filas: así el teclado no pierde el foco. */
  function filter(){for(const b of body.querySelectorAll('[data-nt-name]')){const hide=!!find&&!b.dataset.ntName.includes(find.trim().toLowerCase());b.hidden=hide;const d=b.nextElementSibling;if(d?.classList.contains('nt-detail'))d.hidden=hide}}
  /** Una capa sin datos se pide al abrirla. */
  function need(){const d=what==='water'?api.D.sources:api.D.services;if(!d.at&&!d.loading&&!d.error)change({type:'load',what:what==='water'?'water':'services'})}
  const places=()=>what==='water'?api.D.sources.list:api.D.services.list.filter(v=>kind==='todos'||v.kind===kind);
  function open(id){
    src=src===id?null:id;const p=places().find(p=>p.id===src);
    if(p)api.explore(p.d);
    api.render();
    if(p){api.strip.show(p.d);const el=body.querySelector(`[data-nt-src="${CSS.escape(p.id)}"]`);api.reveal(el,false,el?.nextElementSibling)}
  }

  return {
    points,
    verdict:()=>aguaVerdict(api.D),
    notices:()=>aguaNotices(api.D),
    tiles(){
      const D=api.D,w=D.water,B=D.bottles,dry=w.dry[0],none=off(),t=api.tab;
      return [{k:'paradas',glyph:'water',name:'Agua',value:none?'—':dry?'Km '+numberKm(dry.from):litres(w.need),small:none?'sin plan':dry?'faltan '+n0(w.missing)+' ml':w.state==='covered'?'hasta la meta':'por confirmar',cls:none?'':dry?'is-bad':w.state==='covered'?'':'is-warn',on:t==='paradas'},
        {k:'bidones',glyph:'bottle',name:'Al salir',value:none?'—':litres(D.official?D.capacity:B.load),small:none?'sin plan':D.official?'de capacidad':B.short,cls:w.over?'is-bad':'',on:t==='bidones'},
        {k:'sodio',glyph:'salt',name:'Sodio',value:none||D.official?'—':n0(D.naH),small:none?'sin plan':D.official?'no se calcula':D.na.value?'de '+n0(D.na.value)+' mg/h':'mg/h',cls:!none&&!D.official&&D.na.value&&D.naH<D.na.value*.85?'is-warn':'',off:none||D.official}];
    },
    tile(k){if(k==='sodio'){api.show('bidones');api.reveal(api.group('sodium'))}else api.show(k)},
    legend:()=>api.D.water.spans.length?'<span><i class="nt-wet"></i>Con agua</span><span><i class="nt-dry"></i>Sin agua</span>':'',
    /** Para el mapa que acompaña en pantallas grandes: lo mismo que cuenta la gráfica. */
    layer:()=>({cells:api.D.water.spans.map(s=>({from:s.from,to:s.to,key:s.dry?'dry':'wet',color:s.dry?'var(--bad)':'var(--k-lluvia)'})),order:['dry','wet']}),
    pois:()=>api.tab==='fuentes'?places().map(p=>({id:p.id,lat:p.lat,lon:p.lon,d:p.d,name:p.name,kind:what==='water'?'water':'service'})):[],
    poi(p){if(src!==p.id)open(p.id)},
    strip(){
      const D=api.D;
      return {label:'Perfil de la ruta con dónde bebes, los rellenos, las paradas y el agua de cada bidón',sips:D.reminders.map(q=>({d:q.d,text:PART[q.portion],label:q.label})),lanes:D.water.bottles.length?[waterLane(D)]:[],
        pins:points().filter(p=>p.kind!=='dry').map(p=>({id:p.id,kind:p.kind,d:p.d,label:p.label,small:spot(p),move:p.move,own:p.own})),
        over:(x,y,base)=>D.water.dry.map(s=>`<rect class="nt-void" x="${x(s.from).toFixed(1)}" y="0" width="${Math.max(1,x(s.to)-x(s.from)).toFixed(1)}" height="${base}"/>`).join('')};
    },
    legend(){
      const D=api.D;
      return D.reminders.length?`<span class="nt-sipkey"><svg viewBox="-5 0 10 18" aria-hidden="true"><path d="M0 0c-1.5 3-4.5 5-4.5 8.5a4.5 4.5 0 0 0 9 0c0-3.5-3-5.5-4.5-8.5Z"/></svg>Bebes ${PART[D.work.portion]} de bidón</span><span><i class="nt-wet"></i>Lo que dura cada bidón</span>`:'';
    },
    read(d){
      const w=api.D.water,sip=api.D.reminders.find(q=>Math.abs(q.d-d)<250);
      return !w.spans.length?'Sin plan de agua':w.dry.some(s=>d>=s.from&&d<s.to)?'<span class="is-bad">Sin agua</span>':(sip?`Bebes ${PART[sip.portion]} de bidón · quedan `:'Quedan unos ')+n0(Math.round(w.left(d)/10)*10)+' ml';
    },
    drop:p=>p.kind==='water'?{'data-act':'refill-del','data-i':p.i}:p.kind==='bottle'?{'data-act':'bottle-del','data-i':p.i}:p.kind==='stop'&&!p.stop.plain?{'data-act':'del-wp','data-i':p.stop.i}:null,
    tabs:()=>[['paradas',api.D.official?'Puestos':'Paradas'],['bidones',api.D.official?'Consumo':'Bidones'],['fuentes','Fuentes']],
    state(){
      const D=api.D,n=D.bottles.refillCount,s=points().filter(p=>p.kind==='stop').length,has=[n?plural(n,'relleno','rellenos'):'sin rellenos',s&&plural(s,'parada','paradas')].filter(Boolean).join(' · ');
      return off()?`<span><b>Sin plan de agua</b>${s?plural(s,'parada','paradas')+' en la ruta':'Puedes marcar paradas y fuentes'}</span><button type="button" data-nt-op="start">Activar plan</button>`
        :D.official?`<span><b>Avituallamientos oficiales</b>${plural(s,'puesto','puestos')}</span>`
        :D.bottles.mode==='manual'?`<span><b>Rellenos elegidos por ti</b>${has}</span><button type="button" data-act="drinkmode" data-v="smart">Volver a automático</button>`
        :`<span><b>Automático · ${has}</b>La app busca dónde rellenar${D.own.water.length?' · '+plural(D.own.water.length,'ajuste tuyo','ajustes tuyos'):''}</span>`;
    },
    sheet:()=>api.tab==='paradas'?stops():api.tab==='bidones'?bottles():sources(),
    mounted(){if(api.tab==='fuentes')filter()},
    shown(k){if(k==='fuentes')need()},
    adds:()=>api.tab!=='paradas'?[]:api.D.official?[['stop','stop','Puesto']]:off()?[['stop','stop','Parada']]:[['water','water','Relleno'],['stop','stop','Parada'],['bottle','bottle','Bidón']],
    add(k,d){
      if(k==='fix'||k==='pick'){d=body.querySelector('[data-nt-fixkm]')?.valueAsNumber*1000;k=k==='fix'?'water':'bottle';if(!Number.isFinite(d))return}
      api.want(k,d,()=>k==='stop'?change({type:'station',d}):k==='bottle'?change({type:'pick',d}):native('click',{act:'refill-add',d:String(Math.round(d)),name:''}));
    },
    options(){
      const D=api.D;
      return (D.why.water.length?`<h3 class="tv-section">Qué ha decidido el plan</h3><ul class="nt-why">${D.why.water.map(t=>`<li>${esc(t)}</li>`).join('')}</ul>`:'')
        ||'<p class="rm-empty">Sin decisiones del motor que explicar: el agua se ajusta en Paradas, Bidones y Fuentes.</p>';
    },
    go(to){
      const [k,v]=to.split(':');
      if(k==='dry'){const p=points().find(p=>p.kind==='dry');if(p){if(api.sel!==p.id)api.choose(p.id);return}return api.show('paradas')}
      if(k==='check'){const q=api.D.water.points.find(p=>!p.confirmed),p=q&&near(['water','stop'],q.d);if(p&&Math.abs(p.d-q.d)<300){if(api.sel!==p.id)api.choose(p.id);return}return api.show('paradas')}
      if(k==='stop'){const p=near(['stop'],+v);if(p&&api.sel!==p.id)api.choose(p.id);return}
      if(k==='sources'){
        what='water';src=null;api.show('fuentes');
        const f=api.D.sources.list.filter(f=>!v||f.d<=+v+300).at(-1);
        if(f)open(f.id);return;
      }
      if(k==='services'){what='service';src=null;return api.show('fuentes')}
      if(['bottles','sweat','sodium','alerts','rates'].includes(k)){api.show('bidones');return api.reveal(api.group(k)||api.group('bottles')||api.group('rates'))}
      if(['paradas','bidones','fuentes'].includes(k))api.show(k);
    },
    /** Rellenos, paradas y recogidas usan el control de km del Planner. */
    place(p,d){
      const km=(d/1000).toFixed(p.kind==='stop'?3:2),data=p.kind==='water'?{refkm:p.i}:p.kind==='bottle'?{bpickkm:p.i}:{officialKm:p.stop.i};
      return api.want(p.kind,d,()=>native('change',data,km));
    },
    ops:{engine:()=>change({type:'engine-water'}),start:()=>change({type:'food-start'}),'start-official':()=>native('change',{officialOnly:''},undefined,true),'refill-auto':()=>native('change',{fuel:'refillWith'},'agua'),
      stops:()=>change({type:'stations',text:body.querySelector('[data-nt-kms]').value}),refills:()=>change({type:'refills',text:body.querySelector('[data-nt-kms]').value})},
    click(s){
      if(s.ntBottle!==undefined){const k='b'+s.ntBottle;opened.has(k)?opened.delete(k):opened.add(k);api.render();const el=body.querySelector(`[data-nt-bottle="${s.ntBottle}"]`)?.parentElement;return api.reveal(el,false,el?.nextElementSibling)}
      if(s.ntWhat){what=s.ntWhat;src=null;api.render();return need()}
      if(s.ntSrc!==undefined)return open(s.ntSrc);
      // Los números de bidón cambian al añadir o quitar: lo desplegado se cierra y se enseña la lista nueva.
      if(s.act==='bottle-del'||s.act==='bottle-add'){for(const k of [...opened])if(/^b\d/.test(k))opened.delete(k);if(s.act==='bottle-add')setTimeout(()=>{const el=[...body.querySelectorAll('.nt-cell')].at(-1);api.reveal(el,false,el)})}
    },
    change(t,s){
      if(s.ntAll!==undefined){if(t.value!=='')native('click',{act:'bottle-all',g:t.value})}
      else if(s.ntWork)change({type:'work',key:s.ntWork,value:t.type==='checkbox'?t.checked:t.value});
      else if(s.ntStop||s.ntRefillMin){
        const min=t.valueAsNumber;
        if(!Number.isInteger(min)||min<0||min>180)return api.render();
        if(s.ntStop)change({type:'stop',kind:'stop',d:+s.ntStop,min});
        else api.want('stop',+s.ntRefillMin,()=>change({type:'refillTime',d:+s.ntRefillMin,min}));
      }
      else if(s.ntState){native('click',{act:'source-check',id:s.ntState,v:t.value});api.render()}
      else if(s.ntAvoid){native('click',{act:'fuente-avoid',d:s.ntAvoid});api.render()}
      // Cambian todas las pestañas: se enseña el principio.
      else if(s.officialOnly!==undefined)setTimeout(()=>api.show('paradas'));
      else if(s.ntKind!==undefined){kind=t.value;src=null;api.render()}
    },
    input(t,s){if(s.ntFind!==undefined){find=t.value;filter()}}
  };
}
export const aguaFace={key:'agua',data:'food',label:'Avituallamiento',short:'Agua',glyph:'water',title:'Avituallamiento',list:'paradas',make};
