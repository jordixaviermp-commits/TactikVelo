// Nutrición: el plan de comida y agua con la pantalla del Rutómetro. Resumen fijo arriba y tres pestañas debajo.
// Aquí solo se pinta y se recoge el cambio. Los controles llevan los mismos atributos `data-*` que las páginas del
// Planner, así que los atiende app.js; lo propio de esta pantalla (arrastrar, volver al motor) va por `onChange`.
import {pointAt} from './logic.js';
import {numberKm} from './en-ruta-view.js';
import {makeBookMap} from './book-map.js';
import {icon} from './book-view.js';
import {editorFor} from './book-edit.js';
import {makeSheetFlow} from './sheet-flow.js';

const n0=v=>Math.round(v).toLocaleString('es-ES'),n1=v=>v.toLocaleString('es-ES',{minimumFractionDigits:1,maximumFractionDigits:1});
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),plural=(n,one,many)=>n+' '+(n===1?one:many);
const litres=ml=>n1(ml/1000)+' l';
const attrs=o=>Object.entries(o).map(([k,v])=>v===false||v==null?'':v===true?` ${k}`:` ${k}="${esc(v)}"`).join('');
const badge=k=>`<span class="rm-badge rm-${k}">${icon(k)}</span>`;
const control=(key,label,glyph)=>`<button type="button" class="tv-action" data-rm-${key} aria-label="${label}" title="${label}">${icon(glyph)}</button>`;

// ---------- filas ----------
const row=(name,ctl,note='')=>`<label class="rm-set"><span>${name}${note?`<small>${note}</small>`:''}</span>${ctl}</label>`;
const num=(at,value,unit,min,max,step=1)=>`<span><input type="number"${attrs({...at,value,min,max,step,inputmode:step<1?'decimal':'numeric'})}><i>${unit}</i></span>`;
const pick=(at,value,options)=>`<select${attrs(at)}>${options.map(([v,t])=>`<option value="${esc(v)}"${String(v)===String(value)?' selected':''}>${esc(t)}</option>`).join('')}</select>`;
// La casilla no es hija directa de la etiqueta: así no recoge el estilo de las casillas sueltas.
const check=(at,on)=>`<span class="nt-check"><input type="checkbox"${attrs({...at,checked:!!on})}></span>`;
const act=(name,value,at,note='')=>`<button type="button" class="rm-set"${attrs(at)}><span>${name}${note?`<small>${note}</small>`:''}</span><b>${esc(value)}</b></button>`;
const info=(name,value,bad)=>`<div class="rm-set rm-info ${bad?'is-bad':''}"><span>${name}</span><strong>${value}</strong></div>`;
const group=(title,note='')=>`<div class="nt-group"><h3 class="tv-section">${title}</h3><span>${note}</span></div>`;
const edit=(...rows)=>`<div class="rm-edit">${rows.filter(Boolean).join('')}</div>`;
const tag=own=>`<em class="nt-tag ${own?'is-own':''}">${own?'Tú':'Motor'}</em>`;
/** Quién ha decidido el dato y, si es tuyo, qué propone el motor y cómo volver a ello. */
const decided=(name,own,ctl,{note='',motor='',back}={})=>row(name+' '+tag(own),ctl,note)+
  (own&&back?`<button type="button" class="rm-set nt-use"${attrs(back)}><span>${motor?'El motor propone '+esc(motor):'Lo decide el motor'}</span><b>Usar</b></button>`:'');
const inRange=(v,[lo,hi],own)=>`Rango del motor: ${n0(lo)}–${n0(hi)}${own?` · estás ${v<lo?'por debajo de':v>hi?'por encima de':'dentro de'} él`:''}`;

/** Aviso principal: lo más urgente del plan. `go` dice adónde lleva tocarlo. */
export function nutriVerdict(D){
  if(!D.feeding&&!D.official)return {level:'warn',text:'Nutrición sin configurar',go:''};
  if(D.water.over)return {level:'bad',text:'Llevas más bidones que sitios',go:'bottles'};
  if(D.water.state==='deficit')return {level:'bad',text:D.water.text,go:'dry'};
  if(D.official)return D.water.state==='covered'?{level:'ok',text:'Agua cubierta entre puestos',go:''}:{level:'warn',text:D.water.text,go:'water'};
  const low=D.hours.filter(h=>h.low);
  if(D.pct<85)return {level:'warn',text:'Faltan '+n0(D.target-D.hc)+' g de hidratos',go:'food'};
  if(low.length)return {level:'warn',text:(low.length>1?low.length+' horas':'Hora '+(low[0].h+1))+' por debajo del objetivo',go:'food'};
  if(D.caf>D.cafMax)return {level:'warn',text:'Demasiada cafeína: '+n0(D.caf)+' mg',go:'food'};
  if(D.pct>115)return {level:'warn',text:'Un '+(D.pct-100)+' % más de hidratos que tu objetivo',go:'food'};
  if(D.water.state!=='covered')return {level:'warn',text:D.water.text,go:'water'};
  return {level:'ok',text:'Hidratos y agua cubiertos',go:''};
}
/** Qué supone tu g/h frente a lo que propone el motor para tu ritmo. */
export function carbMessage({value,proposal,lo,hi,label,hours,bands}){
  if(proposal==null)return {text:'Confirma tu FTP en Ritmo y el motor te propondrá los g/h según tu intensidad.',off:false};
  if(value===proposal)return {text:`Sale de tu ritmo, ${label}: entre ${lo} y ${hi} g/h.`,off:false};
  if(value>=lo&&value<=hi)return {text:`Sigues dentro del rango para tu ritmo, ${label}: entre ${lo} y ${hi} g/h.`,off:false};
  const diff=Math.round(Math.abs(value-proposal)*hours);
  if(value<lo)return {text:`Por debajo del rango para ${label}: ${n0(diff)} g menos en toda la ruta.`,off:true};
  const other=bands.find(b=>!b.mine&&value>=b.lo&&value<=b.hi);
  return {text:`${other?`Es lo que el motor propone para ${other.label}, no para ${label}`:`Por encima del rango para ${label}`}: ${n0(diff)} g más en toda la ruta. Pruébalo antes en un entrenamiento.`,off:true};
}

const TABS=[['tomas','Tomas'],['ajustes','Ajustes'],['llevar','Llevar']];
const MODES=[['kj','Por kJ'],['time','Por tiempo'],['adaptive','Adaptativa'],['off','Del plan']];

function makeView(){
  const el=document.createElement('dialog');
  // Mismo identificador que En ruta y Rutómetro: comparten hoja de estilos y nunca están abiertos a la vez.
  el.id='race-mobile';el.className='tv-ui';el.dataset.book='';el.dataset.nutri='';el.dataset.mode='consult';el.setAttribute('aria-labelledby','rm-title');
  el.innerHTML=`
    <header class="rm-top"><img alt="" src="icons/mark.svg" width="32" height="32">
      <div><h2 class="tv-title" id="rm-title">Nutrición</h2><small></small></div>
      ${control('options','Opciones de nutrición','options')}${control('back','Volver','close')}</header>
    <div class="rm-grid">
      <section class="rm-view" aria-label="Resumen de la nutrición">
        <div class="rm-mapbox"><div class="rm-map" aria-label="Mapa con las tomas y el agua"></div>
          <div class="rm-guidance"><div class="nt-status" role="status"></div></div>
          <div class="rm-map-tools">${control('fit','Ampliar mapa','fit')}</div>
          <div class="rm-mapnote"><span class="rm-offline" hidden></span><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a></div>
          <div class="rm-foot"><div class="rm-legend" aria-label="Leyenda del mapa"><span><i class="nt-wet"></i>Con agua</span><span><i class="nt-dry"></i>Sin agua</span></div></div></div>
        <div class="rm-metrics rm-glance nt-tiles"></div>
        <div class="nt-plot"></div>
        <div class="rm-read"></div>
      </section>
      <section class="rm-sheet" aria-label="Detalle de la nutrición">
        <div class="nt-bar"><div class="nt-tabs" role="tablist" aria-label="Detalle"></div><span class="nt-back"></span>
          <button type="button" class="nt-tool nt-fold" data-nt-fold aria-expanded="false" aria-label="Ampliar el detalle" title="Ampliar el detalle">${icon('up')}</button></div>
        <div class="nt-state"></div>
        <div class="rm-scroll nt-body" role="tabpanel" tabindex="0"></div>
        <div class="rm-bottom"></div>
      </section>
    </div>
    <section class="rm-settings" aria-label="Opciones de nutrición" hidden><div class="nt-options"></div>
      <h3 class="tv-section">Mapa</h3>
      <label class="rm-set"><span>Usar solo el mapa local<small>Con el mapa en línea, OpenStreetMap recibe solicitudes de la zona visible.</small></span><span class="nt-check"><input type="checkbox" data-rm-local></span></label>
      <label class="rm-set"><span>Puntos del plan en el mapa</span><span class="nt-check"><input type="checkbox" checked data-rm-points></span></label>
      <button type="button" class="tv-action is-navy" data-rm-done>Volver a Nutrición</button></section>`;
  return el;
}

export function openNutrition({data,tab='tomas',from=null,onChange,onLink,onExit}){
  if(document.getElementById('race-mobile')||!window.L)return;
  let D=data;
  const total=D.points?.at(-1)?.d;
  if(!Number.isFinite(total)||total<=0)return;
  const points=D.points.map(p=>({lat:p.lat,lon:p.lon,d:p.d,es:p.es??p.ele}));
  const life=new AbortController(),{signal}=life,modal=makeView(),find=s=>modal.querySelector(s);
  const origin=document.activeElement,note=document.getElementById('toast'),home=note?.parentElement,body=find('.nt-body'),plot=find('.nt-plot'),settings=find('.rm-settings');
  let cur=0,sel=null,filter='',adv=false,big=false,undo=false,next=null,committed=false,pressing=false,acting=false,aiming=false,waiting=null,wanted=null,gx,ug;
  find('.rm-top small').textContent=D.name||'';
  document.body.append(modal);
  // El aviso inferior tiene que verse encima de esta pantalla.
  if(note)modal.append(note);
  modal.showModal();
  const map=makeBookMap(modal,D,points,p=>choose(p.id),d=>{cur=clamp(d,0,total);drawRead();drawBottom();map.update(cur)},signal,{past:true,snap:.25});
  map.setInitial(NaN);
  const flow=makeSheetFlow(modal,signal);
  // En la página deslizante, un dedo sobre el mapa pequeño la mueve. Para recorrer el mapa está «Ampliar mapa».
  const touchMap=()=>map.setDrag(big||!flow.flows());

  const ele=d=>{const p=pointAt(points,d);return Number.isFinite(p?.es)?p.es:0};
  const chosen=()=>D.points2.find(p=>p.id===sel)||null;
  const change=c=>onChange(c);
  /** Repite el gesto de un control del Planner sin tenerlo en pantalla (arrastrar un relleno, por ejemplo). */
  function native(type,data,value,checked=false){
    const el=document.createElement(type==='click'?'button':'input');
    Object.assign(el.dataset,data);el.hidden=true;if(checked){el.type='checkbox';el.checked=true}else if(value!==undefined)el.value=value;
    modal.append(el);
    if(type==='click')el.click();else el.dispatchEvent(new Event('change',{bubbles:true}));
    el.remove();
  }

  // ---------- resumen fijo ----------
  function drawTop(){
    const v=nutriVerdict(D),w=D.water,off=!D.feeding&&!D.official;
    find('.nt-status').innerHTML=`<button type="button" class="nt-verdict is-${v.level}" data-nt-go="${v.go}">${esc(v.text)}${v.go?' ›':''}</button>`;
    const tile=(k,glyph,name,value,small,cls='')=>`<button type="button" data-nt-tile="${k}" aria-pressed="${tab==='tomas'&&filter===k}" ${off?'disabled':''}><span>${icon(glyph)}${name}</span><strong class="${cls}">${value}</strong><small>${small}</small></button>`;
    const dry=w.dry[0];
    find('.nt-tiles').innerHTML=off?tile('food','food','Hidratos','—','sin plan')+tile('water','water','Agua','—','sin plan')+tile('na','bottle','Sodio','—','sin plan')
      :tile('food','food','Hidratos',D.official?n0(D.target)+' g':D.pct+' %',D.official?D.gph+' g/h · oficial':n0(D.hc)+' de '+n0(D.target)+' g',D.official?'':D.pct<85?'is-bad':D.pct>115?'is-warn':'')
      +tile('water','water','Agua',dry?'Km '+numberKm(dry.from):litres(w.need),dry?'faltan '+n0(w.missing)+' ml':w.state==='covered'?'hasta la meta':'por confirmar',dry?'is-bad':w.state==='covered'?'':'is-warn')
      +tile('na','bottle','Sodio',D.official?'—':n0(D.naH),D.official?'no se calcula':D.na.value?'de '+n0(D.na.value)+' mg/h':'mg/h',!D.official&&D.na.value&&D.naH<D.na.value*.85?'is-warn':'');
    find('.rm-legend').hidden=off||!w.spans.length;
  }
  function drawPlot(){
    const W=plot.clientWidth,H=plot.clientHeight;if(!W)return;
    const pad=14,base=H-74,w=D.water;
    gx=d=>pad+(W-2*pad)*d/total;ug=x=>clamp((x-pad)/(W-2*pad)*total,300,total-300);
    const E=Array.from({length:161},(_,i)=>ele(total*i/160)),lo=Math.min(...E),rise=Math.max(1,Math.max(...E)-lo),gy=d=>base-4-(base-34)*(ele(d)-lo)/rise;
    const line=E.map((_,i)=>gx(total*i/160).toFixed(1)+','+gy(total*i/160).toFixed(1)).join(' ');
    const text=(x,y,t,cls='',an='middle')=>`<text x="${x.toFixed(1)}" y="${y}" class="${cls}" text-anchor="${an}">${t}</text>`,hy=H-52,wy=H-25;
    const hours=D.hours.map(h=>{
      const a=gx(h.from)+(h.h?1:0),b=gx(h.to)-1,width=Math.max(1,b-a),f=Math.min(1,h.food/(h.target||1))*width,dr=Math.min(width-f,h.drink/(h.target||1)*width);
      const label=D.official?n0(h.target)+' g':D.feeding?n0(h.hc)+'/'+n0(h.target)+' g':'—';
      return `<g><rect class="nt-h" x="${a}" y="${hy}" width="${width}" height="22"/><rect class="nt-f" x="${a}" y="${hy}" width="${f}" height="22"/><rect class="nt-d" x="${a+f}" y="${hy}" width="${dr}" height="22"/><rect class="nt-o ${h.low&&D.feeding?'is-low':''}" x="${a+.5}" y="${hy+.5}" width="${Math.max(0,width-1)}" height="21"/>${width>label.length*6.6+4?text((a+b)/2,hy+15,label):''}</g>`;
    }).join('');
    const bars=w.spans.map(s=>{const l=gx(s.from),width=Math.max(0,gx(s.to)-l),t=s.dry?'Sin agua':'Con agua';return `<rect class="${s.dry?'nt-dry':'nt-wet'}" x="${l}" y="${wy}" width="${width}" height="18"/>${width>62?text(l+width/2,wy+13,t,'nt-on'):''}`}).join('');
    plot.innerHTML=`<svg role="img" aria-label="Perfil con las tomas, los hidratos de cada hora y el agua"><polygon class="nt-ele" points="${pad},${base} ${line} ${W-pad},${base}"/>
      ${[0,.25,.5,.75,1].map((f,i)=>text(gx(total*f),base+14,numberKm(total*f),'nt-km',i?i===4?'end':'middle':'start')).join('')}${hours}${bars}
      <path class="nt-cur" d="M0 4V${H-7}" transform="translate(${gx(cur)})"/></svg>
      <input type="range" data-nt-cursor min="0" max="${total}" step="any" value="${cur}" aria-label="Explorar la ruta por distancia" aria-valuetext="${numberKm(cur)} km">`
      +D.points2.filter(p=>p.kind!=='dry').map(p=>`<button type="button" class="rm-pin rm-${p.kind} ${p.id===sel?'is-on':''}" data-nt-pick="${p.id}" ${p.move?'data-nt-drag':''} style="left:${gx(p.d).toFixed(1)}px;top:${Math.max(15,gy(p.d)-14).toFixed(1)}px" aria-label="${esc(p.label)}, km ${numberKm(p.d)}${p.move?'. Flechas para moverla':''}">${icon(p.kind)}</button>`).join('');
  }
  function drawRead(d=cur,moving=false){
    const w=D.water,dry=w.dry.some(s=>d>=s.from&&d<s.to),left=w.left(d);
    find('.rm-read').innerHTML=`<strong>${numberKm(d)} km</strong><span>${D.clock(d)}</span><span>${D.hasEle?n0(ele(d))+' m':'Sin altitud'}</span><b>${moving?'Suelta para mover':!w.spans.length?'Sin plan de agua':dry?'Sin agua':'Quedan unos '+n0(Math.round(left/10)*10)+' ml'}</b>`;
    const line=plot.querySelector('.nt-cur');if(line)line.setAttribute('transform',`translate(${gx(d)})`);
  }
  function drawBottom(){
    const hide=tab!=='tomas'||!D.feeding&&!D.official,at=cur>=300&&cur<=total-300,box=find('.rm-bottom'),k=`km <i>${numberKm(cur)}</i>`;
    box.hidden=hide;
    // En la salida o en la meta no se añade nada: el botón lleva al perfil, que puede no estar a la vista.
    box.innerHTML=hide?'':!at?`<button type="button" data-nt-aim>${icon('plus')}Elige en el perfil dónde añadir</button>`:D.official?`<button type="button" data-nt-add="station">${icon('plus')}Puesto en ${k}</button>`
      :`<button type="button" data-nt-add="meal">${icon('plus')}Toma ${k}</button><button type="button" data-nt-add="refill">${icon('plus')}Relleno</button><button type="button" data-nt-add="station">${icon('plus')}Parada</button>`;
  }

  // ---------- Tomas ----------
  function stopEditor(s){
    if(s.plain)return edit(row('Tiempo parado',pick({'data-nt-stop':s.d},s.min,s.mins.map(m=>[m,m?m+' min':'Sin parar']))));
    return edit(
      s.move?row('Kilómetro',num({'data-official-km':s.i},(s.d/1000).toFixed(s.exact?3:1),'km',.1,Math.floor(total/100)/10,s.exact?.001:.1)):info('Kilómetro',numberKm(s.d)),
      row('Tiempo parado',pick({'data-ststop':s.i},s.min,s.mins.map(m=>[m,m?m+' min':'Sin parar']))),
      row('Relleno los bidones',check({'data-stwater':s.i},s.water)),
      D.official?'':row('Comida',pick({'data-stfood':s.i},s.food,s.foods)),
      act(D.official?'Avituallamiento':'Parada','Quitar',{'data-act':'del-wp','data-i':s.i}))+(s.bring||'');
  }
  function bottleFields(b){
    return row('Tamaño',pick({'data-bottle':'ml','data-i':b.i},b.ml,b.sizes.map(v=>[v,v+' ml'])))+row('Hidratos',num({'data-bottle':'hc','data-i':b.i},b.hc,'g',0,250))+
      row('Sodio',num({'data-bottle':'na','data-i':b.i},b.na,'mg',0,3000,10),b.auto?'Automático: unos 10 mg por g de hidratos':'Puesto por ti')+
      row('Lo llevo',pick({'data-bpick':b.i},b.where,b.places))+(b.km!=null?row('Lo recojo en el km',num({'data-bpickkm':b.i},(b.km/1000).toFixed(1),'km',.5,Math.floor(total/100)/10,.1)):'')+
      act('Bidón '+(b.i+1),'Quitar',{'data-act':'bottle-del','data-i':b.i});
  }
  function editor(p){
    if(p.kind==='stop')return stopEditor(p.stop);
    if(p.kind==='bottle')return edit(bottleFields(D.bottles.list.find(b=>b.i===p.i)));
    if(p.kind==='water')return edit(row('Kilómetro',num({'data-refkm':p.i},(p.d/1000).toFixed(1),'km',.5,Math.floor(total/100)/10,.1)),act('Relleno','Quitar',{'data-act':'refill-del','data-i':p.i}),act('Comprobar la fuente','Bidones y fuentes',{'data-nt-link':'f-bidones'}));
    if(p.kind==='dry')return edit(row('Rellenar antes, en el km',num({'data-nt-fixkm':true},(p.fix/1000).toFixed(1),'km',.5,Math.floor(total/100)/10,.1)),act('Añadir ese relleno','Añadir',{'data-nt-add':'fix'}),act('Recoger un bidón en ese km','Añadir',{'data-nt-add':'pick'}),act('Buscar una fuente','Bidones y fuentes',{'data-nt-link':'f-bidones'}));
    if(p.kind==='food'&&p.station)return edit(act('Se come en '+esc(p.station),'Ver la parada',{'data-nt-at':p.d}));
    return p.kind==='food'?'<div data-nt-meal></div>':'';
  }
  const line=p=>`<button type="button" class="rm-point rm-${p.kind}" data-nt-pick="${p.id}" aria-expanded="${p.id===sel}"><span class="rm-number">${numberKm(p.d)}</span><span class="rm-label">${badge(p.kind)}<span><b>${esc(p.label)}</b>${p.own?tag(true):''}${p.note?`<span class="rm-water-note">${esc(p.note)}</span>`:''}</span></span><strong>${D.clock(p.d)}</strong></button>${p.id===sel?`<div class="rm-detail nt-detail">${editor(p)}</div>`:''}`;
  function sheetTomas(){
    if(D.official)return '<div class="rm-head nt-legs"><span>Tramo</span><span>Líquido</span><span>Hidratos</span></div>'+D.legs.map(l=>`<div class="nt-leg ${l.over?'is-bad':''}"><span><b>Km ${numberKm(l.from)} – ${numberKm(l.to)}</b><small>${esc(l.name)}${l.over?' · supera tus '+n0(D.capacity)+' ml':''}${l.until!=null?' · agua hasta km '+numberKm(l.until):''}</small></span><strong>${n0(l.ml)} ml</strong><strong>${n0(l.hc)} g</strong></div>`
      +D.points2.filter(p=>p.d>l.from+1&&p.d<=l.to+1&&p.kind!=='food').map(line).join('')).join('')+(D.legs.some(l=>l.over)?`<p class="rm-empty nt-bad">Hay tramos que superan los ${n0(D.capacity)} ml que llevas. Comprueba los suministros antes de salir.</p>`:'');
    const all=[...D.points2,...(filter==='water'?D.reminders.map(q=>({reminder:true,d:q.d,label:q.label})):[])].sort((a,b)=>a.d-b.d);
    const show=p=>!filter||(filter==='food'?p.kind==='food'||p.kind==='stop':p.kind!=='food');
    let h='';
    D.hours.forEach((o,i)=>{
      const last=i===D.hours.length-1,list=all.filter(p=>p.d>=o.from&&(p.d<o.to||last)&&show(p)),max=Math.max(o.target,o.hc)||1;
      if(filter!=='water')h+=`<div class="nt-hour" data-nt-hour="${o.h}"><span>Hora ${o.h+1} · ${D.clock(o.from)}</span><i><u style="width:${100*o.food/max}%"></u><s style="width:${100*o.drink/max}%"></s></i><b class="${o.low?'is-bad':''}">${n0(o.hc)}/${n0(o.target)} g</b>${o.low?`<small>Faltan ${n0(o.target-o.hc)} g en esta hora</small>`:!list.some(p=>p.kind==='food')&&o.drink>=.8*o.target&&o.target>0?'<small class="nt-calm">La bebida ya cubre la hora</small>':''}</div>`;
      h+=list.map(p=>p.reminder?`<div class="rm-point rm-drink"><span class="rm-number">${numberKm(p.d)}</span><span class="rm-label">${badge('drink')}<span><b>${esc(p.label)}</b></span></span><strong>${D.clock(p.d)}</strong></div>`:line(p)).join('');
    });
    if(filter==='water')h+=(D.reminders.length?'':edit(act('Avisos de bebida','Sin avisos',{'data-nt-go':'alerts'})))+group('Agua prevista',litres(D.water.need))+`<div class="nt-water">${D.water.html}</div>`;
    return h||'<p class="rm-empty">Sin tomas previstas. Elige un km en el perfil y añade la primera.</p>';
  }

  // ---------- Ajustes ----------
  const pos=g=>100*(clamp(g,20,120)-20)/100;
  function carbs(){
    const c=D.carb,own=c.own,msg=carbMessage(c);
    // Con muchos rangos juntos solo se nombran los que caben.
    const names=c.bands.filter((b,i)=>i===0||pos((b.lo+b.hi)/2)-pos((c.bands[i-1].lo+c.bands[i-1].hi)/2)>12);
    return `<div class="nt-guide"><div class="nt-duo"><div><span>El motor propone</span><strong>${c.proposal??'—'}<small> g/h</small></strong></div><div class="${own?'is-own':''}"><span>${own?'Tú decides':'Tu plan'}</span><strong><i data-nt-live>${c.value}</i><small> g/h</small></strong></div></div>
      <div class="nt-scale"><div class="nt-track">${c.bands.map(b=>`<i class="${b.mine?'is-mine':''}" style="left:${pos(b.lo)}%;width:${Math.max(1,pos(b.hi)-pos(b.lo))}%"></i>`).join('')}${c.proposal!=null?`<u style="left:${pos(c.proposal)}%"></u>`:''}</div><input type="range" data-nt-carbs min="20" max="120" step="1" value="${clamp(c.value,20,120)}" aria-label="Hidratos por hora"></div>
      <div class="nt-names">${names.map(b=>`<span class="${b.mine?'is-mine':''}" style="left:${pos((b.lo+b.hi)/2)}%"><b>${esc(b.short)}</b>${b.mine?'tu ritmo':b.lo+'–'+b.hi}</span>`).join('')}</div>
      <p class="${own&&msg.off?'is-off':''}">${esc(msg.text)}</p>${c.note?`<p class="nt-why1">${esc(c.note)}</p>`:''}${own&&c.proposal!=null?`<button type="button" class="tv-action is-navy" data-nt-op="gph-auto">Usar ${c.proposal} g/h</button>`:''}</div>`;
  }
  const officialRow=()=>edit(row('Solo avituallamientos oficiales',check({'data-official-only':true},D.official),'Para carreras con puestos fijos'));
  function sheetAjustes(){
    if(D.official)return officialRow()+group('Consumo',n0(D.target)+' g · '+litres(D.water.need))+edit(row('Líquido por hora',num({'data-official-rate':'officialMlh'},D.fluid.value,'ml/h',1,2000)),row('Hidratos por hora',num({'data-official-rate':'officialGph'},D.gph,'g/h',0,200)),row('Capacidad que llevas',num({'data-official-rate':'officialCapacity'},D.capacity,'ml',0,6000,50)))+'<p class="rm-empty">Tus ajustes de comida, bidones y fuentes se conservan y vuelven al desactivar este modo.</p>';
    const own=D.own,c=D.carb,W=D.work,kj=W.mode==='kj'||W.mode==='adaptive',set=(k,v,unit,max)=>num({'data-nt-work':k},v||'',unit,k==='budget'||k==='reserve'?0:1,max),auto=!W.auto&&W.enabled;
    const presets=[[40,'Rodaje suave'],[80,'Ritmo de marcha'],[100,'Competición / Ultra']].filter(([v])=>v!==c.proposal);
    const known=c.value===c.proposal||presets.some(([v])=>v===c.value),B=D.bottles,F=D.fluid,N=D.na;
    return `<div class="nt-who"><span>${own.length?`<b>${plural(own.length,'ajuste tuyo','ajustes tuyos')}</b>${esc(own.slice(0,3).join(', ').replace(/^./,x=>x.toUpperCase()))}${own.length>3?'…':''}. El resto, del motor.`:'<b>Sigues al motor en todo</b>Cambia lo que quieras: siempre verás su propuesta.'}</span>${own.length?'<button type="button" data-nt-op="engine">Volver al motor</button>':''}</div>`
    +group('Hidratos',n0(D.target)+' g en la ruta')+carbs()+edit(row('Cantidad exacta',num({'data-nt-gph':true},c.value,'g/h',1,200)),
      row('Atajos',pick({'data-nt-preset':true},known?c.value:'own',[...(c.proposal!=null?[[c.proposal,'El motor · '+c.proposal]]:[]),...presets.map(([v,t])=>[v,t+' · '+v]),...(known?[]:[['own','A medida']])])),
      act('¿Vas a ir más rápido?',D.pace,{'data-nt-link':'pace'},'Cambia el ritmo y el motor ajusta su propuesta'))
    +group('Bebida y sodio',litres(D.water.need)+' · '+n0(D.naTotal)+' mg')+edit(
      decided('Bebida por hora',F.own,num({'data-fuel':'mlh'},F.value,'ml/h',200,1500),{note:F.range?inRange(F.value,F.range,F.own):'Sin previsión de temperatura: valor por defecto',motor:F.proposal+' ml/h',back:{'data-act':'fluid-auto'}}),
      decided('Sodio por hora',N.own,num({'data-fuel':'naTarget'},N.value||'','mg/h',100,2500,10),{note:N.skip?'En menos de 90 minutos no suele hacer falta añadir sal':N.range?inRange(N.value||0,N.range,N.own):'Sin previsión de temperatura: ponlo tú',motor:N.proposal?N.proposal+' mg/h':'no añadir sal',back:{'data-act':'na-auto'}}),
      row('Sudoración habitual',pick({'data-water-sweat':true},D.sweat.level,D.sweat.levels)),row('Sal en el sudor',pick({'data-sweat-salt':true},D.sweat.salt,[['low','Poca'],['normal','Normal'],['high','Mucha']])),
      info('Lo que da el plan',n0(D.naH)+' mg/h'))+`<p class="nt-why1">Bebida ${n0(N.parts.drink)} mg, comida ${n0(N.parts.food)} mg y pastillas ${n0(N.parts.salts)} mg. ${esc(D.weather)}</p>`
    +group('Cantidades',plural(D.meals.length,'toma','tomas'))+edit(
      decided('Reparto',D.spread.own,D.spread.hour?`<b class="nt-plain">Tu hora tipo</b>`:pick({'data-nt-spread':true},D.spread.mode,[['smart','Inteligente'],['manual','Cada X minutos']]),{motor:'el reparto inteligente',back:D.spread.own?{'data-nt-op':'spread-auto'}:null}),
      D.spread.hour||D.spread.mode==='smart'?'':row('Una toma cada',pick({id:'every'},D.spread.every,[20,30,40,45,60].map(m=>[m,m+' min']))),
      act('Mi hora tipo',D.spread.hour?'En uso':'Sin usar',{'data-nt-link':'f-hora'}))
    +group('Bidones',litres(B.load)+' al salir')+edit(
      decided('Bidones',B.own,`<b class="nt-plain">${esc(B.text)}</b>`,{motor:B.proposal,back:{'data-act':'bottles-smart'}}),
      B.own?'':row('Tamaño habitual',pick({'data-fuel':'bottleSize'},B.size,B.sizes.map(v=>[v,v+' ml']))),
      row('Sitios para bidón en la bici',pick({'data-fuel':'holders'},B.holders,[1,2,3,4,5,6].map(n=>[n,n]))),
      B.list.length?row('Los mismos hidratos en todos',pick({'data-nt-all':true},'',[['','Elegir…'],...[0,30,60,90,120].map(g=>[g,g+' g'])])):'',
      decided('Al rellenar llevan',B.refillOwn,pick({'data-fuel':'refillWith'},B.refill,B.refills),{motor:'solo agua',back:{'data-nt-op':'refill-auto'}}),
      decided('Dónde relleno',B.mode==='manual',pick({'data-nt-drinkmode':true},B.mode,[['smart','Lo busca la app'],['manual','Lo elijo yo']]),{note:plural(B.refillCount,'relleno previsto','rellenos previstos'),motor:'buscar los rellenos por ti',back:{'data-act':'drinkmode','data-v':'smart'}}))
      +(D.water.over?`<p class="rm-empty nt-bad">En la bici caben ${B.holders} y sales con ${B.holders+D.water.over}.</p>`+edit(act('Son rellenos','Rellenar en el km '+numberKm(B.suggest),{'data-act':'over-refill'}),act('Los recojo en ruta','En el km '+numberKm(B.suggest),{'data-act':'over-pick'})):'')
      +B.list.map(b=>`<details class="nt-adv nt-bottle" data-nt-open="b${b.i}" ${opened.has('b'+b.i)?'open':''}><summary><span><b>Bidón ${b.i+1}</b><small>${esc(b.text)}</small></span></summary>${edit(bottleFields(b))}</details>`).join('')
      +edit(act('Otro bidón','Añadir',{'data-act':'bottle-add',disabled:B.list.length>=6}),act('Fuentes, servicios y autonomía','Bidones y fuentes',{'data-nt-link':'f-bidones'}))
    +`<details class="nt-adv" data-nt-open="adv" ${opened.has('adv')?'open':''}><summary><span><b>Avanzado</b> ${W.own?tag(true):''}<small>${esc(W.text)} · ${W.portion?'bebida cada '+(W.portion===1?'¼':'½')+' de bidón':'bebida sin avisos'}</small></span></summary>`
      +group('Avisos de comida',esc(W.text))+edit(
        decided('Modalidad',W.own,pick({'data-nt-work':'mode'},W.enabled?W.mode:'off',MODES),{note:W.enabled?(W.auto?'El motor calcula los intervalos':'Intervalos puestos por ti'):'Conserva las horas del reparto',motor:W.proposal,back:{'data-nt-op':'work-auto'}}),
        ...(W.enabled?[kj?row('Primera '+tag(auto),set('firstKj',W.firstKj,'kJ',3000)):'',kj?row('Después, cada '+tag(auto),set('everyKj',W.everyKj,'kJ',3000)):'',
          row((kj?'Primera, por tiempo ':'Primera ')+tag(auto),set('firstMin',W.firstMin,'min',180),kj?'Si falla el potenciómetro':''),row((kj?'Después, por tiempo ':'Después, cada ')+tag(auto),set('everyMin',W.everyMin,'min',180)),
          kj?row('Tiempo máximo entre avisos '+tag(auto),set('backupMin',W.backupMin,'min',180)):'']:[]),
        act('Comparar horarios','Central y Conservador',{'data-act':'work-settings'}))+(W.enabled&&W.reason?`<p class="nt-why1">${esc(W.reason)}</p>`:'')
      +group('Avisos de bebida',D.reminders.length?plural(D.reminders.length,'previsto','previstos'):'Sin avisos')+edit(row('Recordar cada',pick({'data-nt-work':'drinkPortion'},W.portion||0,[[0,'Sin avisos'],[1,'¼ de bidón'],[2,'½ bidón']])),W.portion?row('Separar bebida y recargas',check({'data-nt-work':'drinkDisplay'},W.drinkDisplay),'En Race Display v56 o posterior'):'')
      +group('Trabajo',W.total?n0(W.total)+' kJ previstos':'Sin potencia prevista')+edit(row('Objetivo total '+tag(!!W.budget),set('budget',W.budget,'kJ',99999),'Vacío: lo calcula el motor'),W.climb?row('Reserva para la última subida '+tag(!!W.reserve),set('reserve',W.reserve,'kJ',99999),'Vacío: la calcula el motor'):'',
        row('Llevar los kJ a Race Display',check({'data-nt-work':'live'},W.live),'Requiere v53 o posterior'),act('Recordar para rutas nuevas','Guardar',{'data-nt-op':'work-remember'},'Avisos y versión del Garmin'))
      +group('Carrera')+officialRow()+'</details>';
  }

  // ---------- Llevar ----------
  function sheetLlevar(){
    if(D.official)return group('Por tramos',n0(D.target)+' g')+edit(...D.legs.map(l=>info(`Km ${numberKm(l.from)} – ${numberKm(l.to)}`,n0(l.ml)+' ml · '+n0(l.hc)+' g',l.over)))+'<p class="rm-empty">Confirma con la organización la comida y el agua de cada puesto.</p>';
    const K=D.pack,item=r=>`<label class="nt-item"><span class="nt-check"><input type="checkbox" data-inv="${esc(r.id)}" ${r.done?'checked':''}></span><span>${r.html}</span></label>`;
    const zone=z=>z.rows.length?group(esc(z.title),esc(z.note||''))+z.rows.map(item).join(''):'';
    return `<div class="nt-who"><span><b>Llevas ${n0(K.hc)} g de ${n0(K.objective)} g</b>${esc(K.text)}</span><strong class="nt-count" data-briefing-progress>${K.progress}</strong></div>`+(K.warn?`<p class="rm-empty nt-bad">${esc(K.warn)}</p>`:'')
      +K.zones.map(zone).join('')+edit(act('Lista para llevar','Copiar',{'data-act':'pack-copy'}),row('Organizar por bolsillos',check({'data-inv-pockets':true},K.pockets),'Izquierdo, derecho y central'),row('Planificar solo con lo que llevo',check({id:'onlystock'},K.only),'Indica tus unidades y el plan no pasará de ahí'))
      +(K.only?K.foods.filter(f=>f.on).map(f=>`<div class="nt-item"><span></span><span>${esc(f.name)}<small class="${f.use>f.stock?'is-bad':''}">El plan usa ${f.use}</small></span><span class="nt-step"><button type="button" data-act="stock" data-id="${esc(f.id)}" data-n="-1" aria-label="Llevar uno menos de ${esc(f.name)}" ${f.stock<1?'disabled':''}>${icon('minus')}</button><b>${f.stock}</b><button type="button" data-act="stock" data-id="${esc(f.id)}" data-n="1" aria-label="Llevar uno más de ${esc(f.name)}">${icon('plus')}</button></span></div>`).join(''):'')
      +group('Despensa','Lo que el plan puede usar')+edit(act('Bidón y geles habituales',K.habits,{'data-act':'route-habits'}),...K.foods.map(f=>row(esc(f.name),f.habit!=null?check({'data-nt-habit':f.id},f.on):check({'data-pon':f.id},f.on),f.note)),act('Productos y gramos','Editar o añadir',{'data-act':'pantry-edit'}))
      +(K.foods.some(f=>f.on)?'':'<p class="rm-empty nt-bad">No has elegido ningún alimento: el plan solo reparte la bebida.</p>');
  }
  const empty=()=>`<div class="nt-empty"><h3 class="tv-section">¿Cómo quieres comer en esta ruta?</h3>
    <button type="button" class="tv-action is-primary" data-nt-op="start">Crear el plan automático</button><button type="button" class="tv-action" data-nt-op="start-own">Poner las tomas a mano</button><button type="button" class="tv-action" data-nt-op="start-official">Solo avituallamientos oficiales</button>
    <p class="tv-meta">El automático parte de ${D.carb.value} g/h. Podrás cambiar cualquier toma.</p></div>`;

  const opened=new Set();
  function drawSheet(){
    const off=!D.feeding&&!D.official;
    if(off)tab='tomas';
    find('.nt-tabs').innerHTML=TABS.map(([k,t])=>`<button type="button" role="tab" data-nt-tab="${k}" aria-selected="${tab===k}" ${off&&k!=='tomas'?'disabled':''}>${k==='tomas'&&D.official?'Tramos':t}</button>`).join('');
    const count=plural(D.meals.length,'toma','tomas')+(D.caf?' · '+n0(D.caf)+' mg cafeína'+(D.caf>D.cafMax?' <em class="nt-over">demasiada</em>':''):'');
    find('.nt-state').innerHTML=(off?'<span><b>Sin plan de nutrición</b>Elige cómo empezar</span>':D.official?`<span><b>Avituallamientos oficiales</b>${plural(D.points2.filter(p=>p.kind==='stop').length,'puesto','puestos')}</span>`
      :D.manual?`<span><b>Editado por ti · ${plural(D.meals.length,'toma','tomas')} · ${n0(D.foodHc)} g</b>El motor propone ${plural(D.engine.n,'toma','tomas')} · ${n0(D.engine.hc)} g${D.caf>D.cafMax?' · <em class="nt-over">'+n0(D.caf)+' mg de cafeína</em>':''}</span><button type="button" data-act="fuel-auto">Volver a automático</button>`
      :`<span><b>Automático · ${esc(D.work.text)}</b>${count}${D.own.length?' · '+plural(D.own.length,'ajuste tuyo','ajustes tuyos'):''}</span>`);
    find('.nt-back').innerHTML=undo?`<button type="button" class="nt-tool" data-nt-op="undo" aria-label="Deshacer el último cambio" title="Deshacer">${icon('undo')}</button>`:'';
    body.setAttribute('aria-label',TABS.find(([k])=>k===tab)[1]);
    body.innerHTML=(D.stale&&!off&&!D.official?`<p class="rm-empty nt-bad">Tus tomas llevan ${esc(D.stale)}, que ya no está en tu despensa.</p>`:'')+(off?empty():tab==='tomas'?sheetTomas():tab==='ajustes'?sheetAjustes():sheetLlevar());
    const slot=body.querySelector('[data-nt-meal]'),p=chosen();
    if(slot&&p){const el=editorFor({kind:'food',i:p.i},{meals:D.meals,foods:D.foods},c=>change(c),()=>{});if(el)slot.replaceWith(el);}
    drawBottom();
  }
  function drawOptions(){
    find('.nt-options').innerHTML=(D.why.length?`<h3 class="tv-section">Qué ha decidido el plan</h3><ul class="nt-why">${D.why.map(t=>`<li>${esc(t)}</li>`).join('')}</ul>`:'')
      +'<h3 class="tv-section">Plan</h3>'+edit(row('Ver las tomas en el Planner',check({id:'feedmap'},D.feedOnMap),'En su perfil y su mapa'),
        act('Vista anterior de Nutrición','Abrir',{'data-nt-link':'sec-avit'}),D.feeding?act('Plan de nutrición','Quitar el avituallamiento',{'data-act':'feed-off'}):'');
  }

  // ---------- pintar ----------
  // El foco vuelve al mismo control después de repintar.
  const mark=el=>el&&modal.contains(el)&&Object.keys(el.dataset).length+el.id.length?el.tagName+(el.id?'#'+el.id:'')+[...el.attributes].filter(a=>a.name.startsWith('data-')).map(a=>`[${a.name}="${CSS.escape(a.value)}"]`).join(''):'';
  const where=el=>['.nt-plot','.nt-body','.nt-tiles','.nt-tabs','.nt-back','.nt-state','.rm-bottom','.nt-options','.nt-status'].find(s=>el?.closest(s))||'';
  function render(){
    if(!sel&&!aiming)flow.pin(false);
    const top=flow.top,had=document.activeElement,key=mark(had),part=where(had);
    drawTop();drawPlot();drawRead();drawSheet();drawOptions();
    map.setEvents(D.points2);
    map.setLayer(D.water.spans.map(s=>({from:s.from,to:s.to,key:s.dry?'dry':'wet',color:s.dry?'var(--bad)':'var(--k-lluvia)'})),['dry','wet']);
    const p=chosen();
    if(p){map.inspect(p)}else map.fit();
    flow.measure();flow.restore(top);
    if(key&&part&&!document.activeElement?.matches(key))modal.querySelector(part+' '+key)?.focus({preventScroll:true});
  }
  const reveal=el=>flow.reveal(el),rowOf=id=>body.querySelector(`.rm-point[data-nt-pick="${id}"]`);
  /** Elegir un punto. Si se veía el perfil, se queda a la vista mientras se edita. Una fila de la lista no se mueve si su editor cabe. */
  function choose(id,listed=false){
    const seen=flow.seen();
    aiming=false;sel=sel===id?null:id;
    const p=chosen();
    if(p){cur=p.d;tab='tomas';if(filter==='food'&&!['food','stop'].includes(p.kind)||filter==='water'&&p.kind==='food')filter=''}
    if(big)setBig(false);
    flow.pin(!!p&&seen);
    render();
    if(p){const el=rowOf(p.id);flow.reveal(el,!listed,el?.nextElementSibling)}
  }
  /** Abre una pestaña desde el principio y con todo el alto. */
  function show(k,f=''){const smooth=!flow.folded();aiming=false;tab=k;filter=f;sel=null;render();flow.start(smooth)}
  /** Pone el cursor en mitad de la ruta, con el perfil a la vista, para elegir dónde añadir. */
  function aim(){aiming=true;flow.pin(true);if(!flow.seen())flow.home();explore(total/2);plot.querySelector('[data-nt-cursor]').focus({preventScroll:true})}
  function go(to){
    if(to==='dry'){const p=D.points2.find(p=>p.kind==='dry');if(p){if(sel!==p.id)choose(p.id);return}to='water'}
    if(to==='bottles'){show('ajustes');reveal([...body.querySelectorAll('.nt-group')].find(g=>/^Bidones/.test(g.textContent)));return}
    if(to==='alerts'){opened.add('adv');show('ajustes');reveal([...body.querySelectorAll('.nt-group')].find(g=>/^Avisos de bebida/.test(g.textContent)));return}
    if(to==='food'){show('tomas');const low=D.hours.find(h=>h.low);if(low)reveal(body.querySelector(`[data-nt-hour="${low.h}"]`));return}
    if(to)show('tomas',to);
  }
  function setBig(on){
    big=on;modal.classList.toggle('rm-bigmap',on);
    const b=find('[data-rm-fit]');b.title=on?'Volver a Nutrición':'Ampliar mapa';b.setAttribute('aria-label',b.title);b.innerHTML=icon(on?'close':'fit');
    if(!on)drawPlot();
    touchMap();map.fit();
  }
  function setOptions(on){
    settings.hidden=!on;find('.rm-grid').inert=on;
    const b=find('[data-rm-options]');b.setAttribute('aria-expanded',String(on));b.hidden=on;
    if(on){settings.scrollTop=0;find('[data-rm-back]').focus({preventScroll:true})}else if(settings.contains(document.activeElement))b.focus({preventScroll:true});
  }
  /** Mueve un punto al soltarlo en el perfil. Rellenos, paradas y recogidas usan el control de km del Planner. */
  function place(p,d){
    d=clamp(d,300,total-300);cur=d;flow.pin(true);
    if(p.kind==='food')return change({type:'toma',i:p.i,op:'at',d});
    wanted={kind:p.kind,d};
    if(p.kind==='water')native('change',{refkm:p.i},(d/1000).toFixed(2));
    else if(p.kind==='bottle')native('change',{bpickkm:p.i},(d/1000).toFixed(2));
    else if(p.kind==='stop')native('change',{officialKm:p.stop.i},(d/1000).toFixed(3));
    // Un km no válido no recalcula nada: el punto vuelve a su sitio.
    if(wanted){wanted=null;render()}
  }
  function refresh(fresh,{open,text,undo:can}={}){
    if(!modal.open||fresh.points.length!==points.length)return;
    // Un dato que llega solo (previsión, fuentes) espera a que se suelte el dedo o se acabe de escribir.
    if(pressing||!acting&&!text&&document.activeElement?.matches?.('.nt-body :is(input:not([type=checkbox]),select)')){waiting={fresh,extra:{open,text,undo:can}};return}
    waiting=null;
    const before=chosen();
    D=fresh;undo=!!can;
    fresh.points.forEach((p,i)=>{points[i].es=p.es??p.ele});
    const near=(kind,d)=>D.points2.filter(p=>p.kind===kind).sort((a,b)=>Math.abs(a.d-d)-Math.abs(b.d-d))[0];
    const aim=open?.kind==='food'?D.points2.find(p=>p.kind==='food'&&p.i===open.i):wanted?near(wanted.kind,wanted.d):before?D.points2.find(p=>p.id===before.id&&Math.abs(p.d-before.d)<2000)||near(before.kind,before.d):null;
    const moved=!!open?.kind&&open.kind==='food'||!!wanted;
    wanted=null;sel=aim&&(moved||Math.abs(aim.d-(before?.d??aim.d))<2000)?aim.id:null;
    if(sel&&moved){tab='tomas';if(filter==='food'&&!['food','stop'].includes(aim.kind)||filter==='water'&&aim.kind==='food')filter='';cur=aim.d}
    render();
    if(sel&&moved){const el=rowOf(sel);flow.reveal(el,false,el?.nextElementSibling)}
  }

  // ---------- gestos ----------
  const ops={undo:()=>change({type:'undo'}),'gph-auto':()=>change({type:'gph-auto'}),engine:()=>change({type:'engine'}),'spread-auto':()=>change({type:'spread',value:'smart'}),
    'refill-auto':()=>native('change',{fuel:'refillWith'},'agua'),'work-auto':()=>change({type:'work',key:'auto'}),'work-remember':()=>change({type:'work-remember'}),
    start:()=>change({type:'start'}),'start-own':()=>change({type:'start',own:true}),'start-official':()=>native('change',{officialOnly:''},undefined,true)};
  modal.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b||b.disabled)return;
    const s=b.dataset;
    if(s.ntPick!==undefined)return choose(s.ntPick,body.contains(b));
    if(s.ntTab){sel=null;return show(s.ntTab)}
    if(s.ntTile)return s.ntTile==='na'?(show('ajustes'),reveal([...body.querySelectorAll('.nt-group')].find(g=>/^Bebida/.test(g.textContent)))):show('tomas',tab==='tomas'&&filter===s.ntTile?'':s.ntTile);
    if(s.ntGo!==undefined)return go(s.ntGo);
    if(s.ntLink)return leave(s.ntLink);
    if(s.ntOp)return ops[s.ntOp]?.();
    if(s.ntAt){const p=D.points2.filter(p=>p.kind==='stop').sort((a,b)=>Math.abs(a.d-s.ntAt)-Math.abs(b.d-s.ntAt))[0];if(p)choose(p.id);return}
    if(s.ntAim!==undefined)return aim();
    if(s.ntAdd){
      const typed=body.querySelector('[data-nt-fixkm]')?.valueAsNumber*1000;
      const d=['fix','pick'].includes(s.ntAdd)?typed:cur;
      if(!Number.isFinite(d))return;
      // Lo que se añade se ve en el perfil, donde se puede arrastrar.
      aiming=false;flow.pin(true);
      if(s.ntAdd==='meal')return change({type:'add',d});
      wanted={kind:s.ntAdd==='station'?'stop':s.ntAdd==='pick'?'bottle':'water',d};
      if(s.ntAdd==='station')change({type:'station',d});
      else if(s.ntAdd==='pick')change({type:'pick',d});
      else native('click',{act:'refill-add',d:String(Math.round(d)),name:''});
      wanted=null;
    }
  });
  modal.addEventListener('change',e=>{
    const t=e.target,s=t.dataset;
    if(s.ntCarbs!==undefined||s.ntGph!==undefined){const v=Math.round(t.valueAsNumber);if(v>0&&v<=200&&v!==D.carb.value)change({type:'setup',key:'gph',value:v});else render()}
    else if(s.ntPreset!==undefined){if(t.value!=='own')change(+t.value===D.carb.proposal?{type:'gph-auto'}:{type:'setup',key:'gph',value:+t.value})}
    else if(s.ntSpread!==undefined)change({type:'spread',value:t.value});
    else if(s.ntAll!==undefined){if(t.value!=='')native('click',{act:'bottle-all',g:t.value})}
    else if(s.ntDrinkmode!==undefined){native('click',{act:'drinkmode',v:t.value});render()}
    else if(s.ntWork)change({type:'work',key:s.ntWork,value:t.type==='checkbox'?t.checked:t.value});
    else if(s.ntHabit){native('click',{act:'pantry-toggle',id:s.ntHabit});render()}
    else if(s.ntStop)change({type:'stop',kind:'stop',d:+s.ntStop,min:+t.value});
  });
  modal.addEventListener('input',e=>{
    const t=e.target;
    if(t.dataset.ntCursor!==undefined)explore(t.valueAsNumber);
    else if(t.dataset.ntCarbs!==undefined)find('[data-nt-live]').textContent=t.value;
  });
  /** Mueve el cursor del perfil y lo que depende de él. */
  function explore(d){cur=d;const t=plot.querySelector('[data-nt-cursor]');t.value=d;t.setAttribute('aria-valuetext',numberKm(d)+' km');drawRead();drawBottom();map.update(d)}
  // Un dedo que baja por el perfil está moviendo la página: el cursor vuelve a donde estaba.
  let held=null;
  plot.addEventListener('pointerdown',e=>{held=e.target.dataset.ntCursor!==undefined?cur:null},true);
  plot.addEventListener('pointercancel',()=>{if(held!==null&&held!==cur)explore(held);held=null});
  // Desplegables propios: se recuerdan mientras la pantalla está abierta.
  body.addEventListener('click',e=>{const d=e.target.closest('summary')?.parentElement,k=d?.dataset.ntOpen;if(k)d.open?opened.delete(k):opened.add(k)});
  for(const type of ['click','change'])modal.addEventListener(type,()=>{acting=true;setTimeout(()=>{acting=false})},true);
  const resume=()=>setTimeout(()=>{if(waiting&&modal.open){const {fresh,extra}=waiting;refresh(fresh,extra)}});
  modal.addEventListener('pointerdown',()=>{pressing=true},true);
  for(const type of ['pointerup','pointercancel'])window.addEventListener(type,()=>{pressing=false;resume()},{capture:true,signal});
  modal.addEventListener('focusout',resume);
  let drag=null,dragged=false;
  plot.addEventListener('pointerdown',e=>{
    const b=e.target.closest('[data-nt-drag]');if(!b||e.button)return;
    drag={b,x:e.clientX,p:D.points2.find(p=>p.id===b.dataset.ntPick),d:null};dragged=false;b.setPointerCapture(e.pointerId);
  });
  plot.addEventListener('pointermove',e=>{
    if(!drag||drag.d===null&&Math.abs(e.clientX-drag.x)<5)return;
    drag.d=ug(e.clientX-plot.getBoundingClientRect().left);drag.b.classList.add('is-drag');drag.b.style.left=gx(drag.d)+'px';drawRead(drag.d,true);
  });
  const drop=(e,cancel)=>{
    if(!drag)return;
    const {p,d}=drag;drag=null;
    if(d===null)return;
    dragged=true;setTimeout(()=>{dragged=false});pressing=false;
    if(cancel)render();else{acting=true;place(p,d);setTimeout(()=>{acting=false})}
  };
  plot.addEventListener('pointerup',e=>drop(e,false));
  plot.addEventListener('pointercancel',e=>drop(e,true));
  // Soltar tras arrastrar no es también un toque.
  modal.addEventListener('click',e=>{if(dragged){e.stopImmediatePropagation();e.preventDefault()}},true);
  plot.addEventListener('keydown',e=>{
    const b=e.target.closest('[data-nt-drag]'),step={ArrowLeft:-500,ArrowRight:500}[e.key];if(!b||!step)return;
    e.preventDefault();acting=true;const p=D.points2.find(p=>p.id===b.dataset.ntPick);if(p)place(p,p.d+step);setTimeout(()=>{acting=false});
    plot.querySelector(`[data-nt-pick="${sel}"]`)?.focus({preventScroll:true});
  });
  find('[data-rm-points]').onchange=render;
  find('[data-rm-fit]').onclick=()=>setBig(!big);
  find('[data-rm-options]').onclick=()=>setOptions(true);
  find('[data-rm-done]').onclick=()=>setOptions(false);
  find('[data-rm-back]').onclick=()=>settings.hidden?back():setOptions(false);

  // ---------- salir ----------
  const observer=new ResizeObserver(()=>{drawPlot();drawRead();touchMap()});observer.observe(plot);
  const push=()=>{try{history.pushState({raceMobile:true},'');committed=true}catch{}};
  push();
  window.addEventListener('popstate',()=>{
    // «Atrás» cierra primero el editor que esté encima.
    const over=[...document.querySelectorAll('dialog[open]')].find(x=>x!==modal);
    if(over){over.close();push();return}
    committed=false;modal.close();
  },{signal});
  const back=()=>{if(committed&&history.state?.raceMobile)history.back();else modal.close()};
  function leave(id){next=()=>onLink(id,{tab});back()}
  modal.addEventListener('cancel',e=>{
    if(e.target!==modal)return;
    e.preventDefault();
    if(!settings.hidden)setOptions(false);else if(big)setBig(false);else back();
  });
  modal.addEventListener('close',e=>{
    if(e.target!==modal)return;
    if(note)home.append(note);
    observer.disconnect();life.abort();modal.remove();
    if(origin?.isConnected)origin.focus({preventScroll:true});
    onExit?.(!!next);next?.();
  });
  if(from?.tab)tab=from.tab;
  setOptions(false);touchMap();render();
  // Quien llega directo a Ajustes o Llevar los encuentra ya ampliados.
  if(tab!=='tomas')flow.start(false);
  find('[data-rm-back]').focus({preventScroll:true});
  return {refresh};
}
