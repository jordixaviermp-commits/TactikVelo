// La ruta de un vistazo: perfil entero con franjas de color debajo y marcas encima. Al pasar el dedo dice qué hay en ese km.
// La usan Inicio y el Brífing. No guarda nada: quien la pinta da el lector de cada punto con `glanceRead`.
import {pointAt,simplifyRoute} from './logic.js';
import {numberKm} from './en-ruta-view.js';
import {icon} from './book-view.js';
import {esc,clamp} from './sheet-rows.js';

const READ={},AT={},say=(id,d)=>'<b>km '+numberKm(d)+'</b> · '+READ[id](d);
export const glanceRead=(id,read)=>{READ[id]=read};
/** `bands`: [{from,to,color}] · `walls`: muros, en grueso sobre el perfil, `{from,to,text}` · `lanes`: líneas bajo el perfil, `[{kind,cells:[{from,to,text,short}],dots:[d]}]`, con el texto dentro de cada tramo · `axis`: escala de kilómetros · `order`: una fila de símbolos por clase · `dry`: tramos sin agua · `pins`: [{d,kind,label}], todas con su símbolo · `ends`: textos bajo los extremos. */
export function glanceHtml(id,track,{bands=[],walls=[],highlight=null,lanes=[],axis=false,order=null,dry=[],pins=[],tapPins=false,ends=null,rest='',label='Perfil de la ruta'}={}){
  const T=track?.distance;if(!T)return '';
  const pts=track.points.length>800?simplifyRoute(track.points,800).map(i=>track.points[i]):track.points,X=d=>(clamp(d/T,0,1)*320).toFixed(1),low=track.minEle,rise=Math.max(120,track.maxEle-low);
  const spot=p=>X(p.d)+','+(48-(p.es-low)/rise*44).toFixed(1),line=track.hasEle?pts.map(spot).join(' '):'0,30 320,30';
  const section=(w,cls)=>{
    const part=[pointAt(track.points,w.from),...pts.filter(p=>p.d>w.from&&p.d<w.to),pointAt(track.points,w.to)].filter(p=>p&&Number.isFinite(p.es));
    return part.length>1?`<polyline class="${cls}" points="${part.map(spot).join(' ')}" vector-effect="non-scaling-stroke"/>`:'';
  };
  const steep=track.hasEle?(highlight?section(highlight,'gl-focus'):'')+walls.map(w=>section(w,'gl-wall')).join(''):'';
  // Si la página se repinta, se sigue leyendo el mismo km de la misma ruta.
  const at=READ[id]&&AT[id]?.track===track?AT[id].d:null;AT[id]={track,d:at};
  // Las que se pisarían bajan a otra fila: en el móvil caben menos por fila que en una pantalla ancha.
  const shown=[...pins].sort((a,b)=>a.d-b.d).map(p=>({...p,x:clamp(p.d/T*100,4,96)}));
  const rows=(gap,key)=>{let base=0;for(const kinds of order||[null]){const ends=[];for(const p of shown){if(kinds&&!kinds.includes(p.kind))continue;let i=ends.findIndex(x=>p.x-x>=gap);if(i<0)i=ends.length;ends[i]=p.x;p[key]=base+i}base+=ends.length}return base};
  const few=rows(tapPins?10:8.6,'a'),wide=rows(tapPins?4:3,'b');
  // Escala con marcas redondas, ocho como mucho; la última es la distancia total y aparta a la que se le acerque.
  const step=[1,2,5,10,20,25,50,100,200,500,1000,2000].find(n=>T/1000/n<=(tapPins?6:8))||5000,ticks=axis?[...Array.from({length:Math.ceil(T/1000/step)},(_,i)=>i*step*1000).filter(d=>d<T*(tapPins ? .71 : .8)),T]:[];
  return `<div class="gl-plot${shown.length?' has-pins':''}" style="--rows:${few};--wide:${wide};--lanes:${lanes.length};--axis:${axis?1:0}" data-glance-box="${id}">${shown.filter(p=>p.kind!=='wall').map(p=>`<i class="gl-stem" style="left:${p.x.toFixed(2)}%;--row:${p.a};--row-wide:${p.b}"></i>`).join('')}${shown.map(p=>`<span class="gl-pin rm-${p.kind}"${tapPins?' data-glance-at="'+p.d+'"':''} style="left:${p.x.toFixed(2)}%;--row:${p.a};--row-wide:${p.b}"${id==='planner'&&p.kind==='wall'?' data-wall-d="'+p.d+'"':''} title="${esc(p.label)}">${p.text?esc(p.text):icon(p.kind)}</span>`).join('')}
    <svg viewBox="0 0 320 50" preserveAspectRatio="none" role="img" aria-label="${esc(label)}"><polygon points="0,50 ${line} 320,50"/><polyline points="${line}" vector-effect="non-scaling-stroke"/>${steep}</svg>
    ${axis?`<div class="gl-axis" aria-hidden="true">${ticks.map((d,i)=>`<span class="${i?i===ticks.length-1?'is-end':'':'is-start'}" style="left:${(d/T*100).toFixed(2)}%">${i===ticks.length-1?'km ':''}${(d/1000).toLocaleString('es-ES',{maximumFractionDigits:i===ticks.length-1&&T<1e5?1:0})}</span>`).join('')}</div>`:''}
    ${bands.length?`<svg class="gl-band" viewBox="0 0 320 8" preserveAspectRatio="none" aria-hidden="true">${bands.map(b=>`<rect x="${X(b.from)}" width="${(X(b.to)-X(b.from)).toFixed(1)}" height="8" style="fill:${b.color}"/>`).join('')}</svg>`:''}
    ${lanes.map(l=>`<div class="gl-lane is-${l.kind}" aria-hidden="true">${l.cells.map(b=>`<span class="gl-cell" style="left:${(b.from/T*100).toFixed(2)}%;width:${((b.to-b.from)/T*100).toFixed(2)}%"><b>${esc(b.text)}</b><em>${icon(l.kind)}${esc(b.short)}</em></span>`).join('')}${(l.dots||[]).map(d=>`<i style="left:${clamp(d/T*100,2,98).toFixed(2)}%">${icon('drink')}</i>`).join('')}</div>`).join('')}
    ${dry.length?`<svg class="gl-dry" viewBox="0 0 320 4" preserveAspectRatio="none" aria-hidden="true">${dry.map(b=>`<rect x="${X(b.from)}" width="${(X(b.to)-X(b.from)).toFixed(1)}" height="4"/>`).join('')}</svg>`:''}
    <i class="gl-line" ${at===null?'hidden':`style="left:${at/T*100}%"`}></i><input type="range" data-glance="${id}" min="0" max="${T}" step="any" value="${at??0}" aria-label="Recorrer la ruta"></div>
    <div class="gl-read"><output data-glance-out="${id}">${at===null?rest||'Pasa el dedo por el perfil':say(id,at)}</output>${ends?`<span>${ends}</span>`:''}</div>`;
}
const NAMES={wall:['muro','muros'],drink:['trago','tragos'],stop:['parada','paradas'],water:['relleno','rellenos'],bottle:['bidón','bidones'],food:['toma','tomas']};
/** Qué es cada símbolo y cuántos hay. */
export function glanceKey(marks,short=false,names={}){
  const list=Object.entries(NAMES).map(([k,t])=>[k,names[k]||t,marks.filter(p=>p.kind===k).length]).filter(x=>x[2]);
  return list.length?`<p class="gl-key">${list.map(([k,t,n])=>short?`<span role="img" title="${n} ${t[n===1?0:1]}" aria-label="${n} ${t[n===1?0:1]}"><i class="rm-${k}">${icon(k==='wall'?'climb':k)}</i>${n}</span>`:`<span><i class="rm-${k}">${icon(k)}</i>${n} ${t[n===1?0:1]}</span>`).join('')}</p>`:'';
}
globalThis.document?.addEventListener('input',e=>{
  const el=e.target,id=el.dataset?.glance;if(!id||!READ[id])return;
  const box=el.closest('[data-glance-box]'),line=box.querySelector('.gl-line'),d=el.valueAsNumber;
  line.hidden=false;line.style.left=d/el.max*100+'%';
  const out=box.nextElementSibling.querySelector('output');
  out.innerHTML=say(id,d);
  if(AT[id])AT[id].d=d;
  el.setAttribute('aria-valuetext',out.textContent);
});
// El cursor nativo se desplaza por el ancho útil del control. Al tocar un
// símbolo, lee la distancia exacta aunque esté apilado o junto a un extremo.
globalThis.document?.addEventListener('pointerup',e=>{
  const el=e.target;
  if(!el.dataset?.glance||e.button!==0)return;
  const pins=el.closest('[data-glance-box]').querySelectorAll('[data-glance-at]');
  let closest=null,gap=22;
  for(const pin of pins){
    const r=pin.getBoundingClientRect();
    const distance=Math.hypot(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2);
    if(distance<gap){gap=distance;closest=pin}
  }
  if(closest){el.value=closest.dataset.glanceAt;el.dispatchEvent(new Event('input',{bubbles:true}))}
});
/** Altitud y pendiente de un punto, en texto. */
export function heightText(track,d,grade){const p=track.hasEle?pointAt(track.points,d):null;return p&&Number.isFinite(p.es)?Math.round(p.es).toLocaleString('es-ES')+' m · '+(grade>0?'+':'')+Math.round(grade*100)+' %':'Sin altitud'}
