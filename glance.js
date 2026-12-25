// La ruta de un vistazo: perfil entero con franjas de color debajo y marcas encima. Al pasar el dedo dice qué hay en ese km.
// La usan Inicio y el Brífing. No guarda nada: quien la pinta da el lector de cada punto con `glanceRead`.
import {pointAt,simplifyRoute} from './logic.js';
import {numberKm} from './en-ruta-view.js';
import {icon} from './book-view.js';
import {esc,clamp} from './sheet-rows.js';

const READ={},AT={},say=(id,d)=>'<b>km '+numberKm(d)+'</b> · '+READ[id](d);
export const glanceRead=(id,read)=>{READ[id]=read};
/** `bands`: [{from,to,color}] · `lanes`: más franjas como esa, una debajo de otra · `climbs`: tramos del perfil con su color · `dry`: tramos sin agua · `pins`: [{d,kind,label}], todas con su símbolo · `ends`: textos bajo los extremos. */
export function glanceHtml(id,track,{bands=[],lanes=[],climbs=[],dry=[],pins=[],ends=null,rest='',label='Perfil de la ruta'}={}){
  const T=track?.distance;if(!T)return '';
  const pts=track.points.length>800?simplifyRoute(track.points,800).map(i=>track.points[i]):track.points,X=d=>(clamp(d/T,0,1)*320).toFixed(1),low=track.minEle,rise=Math.max(120,track.maxEle-low);
  const spot=p=>X(p.d)+','+(48-(p.es-low)/rise*44).toFixed(1),line=track.hasEle?pts.map(spot).join(' '):'0,30 320,30';
  const hills=track.hasEle?climbs.map(c=>{const part=pts.filter(p=>p.d>=c.from&&p.d<=c.to);return part.length>1?`<polygon class="gl-hill" style="fill:${c.color}" points="${X(part[0].d)},50 ${part.map(spot).join(' ')} ${X(part.at(-1).d)},50"/>`:''}).join(''):'';
  const strips=[bands,...lanes].filter(b=>b.length);
  // Si la página se repinta, se sigue leyendo el mismo km de la misma ruta.
  const at=READ[id]&&AT[id]?.track===track?AT[id].d:null;AT[id]={track,d:at};
  // Las que se pisarían bajan a otra fila: en el móvil caben menos por fila que en una pantalla ancha.
  const shown=[...pins].sort((a,b)=>a.d-b.d).map(p=>({...p,x:clamp(p.d/T*100,4,96)})),rows=(gap,key)=>{const ends=[];for(const p of shown){let i=ends.findIndex(x=>p.x-x>=gap);if(i<0)i=ends.length;ends[i]=p.x;p[key]=i}return ends.length};
  const few=rows(8.6,'a'),wide=rows(3,'b');
  return `<div class="gl-plot${shown.length?' has-pins':''}" style="--rows:${few};--wide:${wide};--lanes:${Math.max(0,strips.length-1)}" data-glance-box="${id}">${shown.map(p=>`<span class="gl-pin rm-${p.kind}" style="left:${p.x.toFixed(2)}%;--row:${p.a};--row-wide:${p.b}" title="${esc(p.label)}">${icon(p.kind)}</span>`).join('')}
    <svg viewBox="0 0 320 50" preserveAspectRatio="none" role="img" aria-label="${esc(label)}"><polygon points="0,50 ${line} 320,50"/>${hills}<polyline points="${line}" vector-effect="non-scaling-stroke"/></svg>
    ${strips.map(cells=>`<svg class="gl-band" viewBox="0 0 320 8" preserveAspectRatio="none" aria-hidden="true">${cells.map(b=>`<rect x="${X(b.from)}" width="${(X(b.to)-X(b.from)).toFixed(1)}" height="8" style="fill:${b.color}"/>`).join('')}</svg>`).join('')}
    ${dry.length?`<svg class="gl-dry" viewBox="0 0 320 4" preserveAspectRatio="none" aria-hidden="true">${dry.map(b=>`<rect x="${X(b.from)}" width="${(X(b.to)-X(b.from)).toFixed(1)}" height="4"/>`).join('')}</svg>`:''}
    <i class="gl-line" ${at===null?'hidden':`style="left:${at/T*100}%"`}></i><input type="range" data-glance="${id}" min="0" max="${T}" step="any" value="${at??0}" aria-label="Recorrer la ruta"></div>
    <div class="gl-read"><output data-glance-out="${id}">${at===null?rest||'Pasa el dedo por el perfil':say(id,at)}</output>${ends?`<span>${ends}</span>`:''}</div>`;
}
const NAMES={stop:['parada','paradas'],water:['relleno','rellenos'],bottle:['bidón','bidones'],food:['toma','tomas']};
/** Qué es cada símbolo y cuántos hay. */
export function glanceKey(marks){
  const list=Object.entries(NAMES).map(([k,t])=>[k,t,marks.filter(p=>p.kind===k).length]).filter(x=>x[2]);
  return list.length?`<p class="gl-key">${list.map(([k,t,n])=>`<span><i class="rm-${k}">${icon(k)}</i>${n} ${t[n===1?0:1]}</span>`).join('')}</p>`:'';
}
globalThis.document?.addEventListener('input',e=>{
  const el=e.target,id=el.dataset?.glance;if(!id||!READ[id])return;
  const box=el.closest('[data-glance-box]'),line=box.querySelector('.gl-line'),d=el.valueAsNumber;
  line.hidden=false;line.style.left=d/el.max*100+'%';
  document.querySelector(`[data-glance-out="${id}"]`).innerHTML=say(id,d);if(AT[id])AT[id].d=d;el.setAttribute('aria-valuetext','Km '+numberKm(d)+', '+READ[id](d));
});
/** Altitud y pendiente de un punto, en texto. */
export function heightText(track,d,grade){const p=track.hasEle?pointAt(track.points,d):null;return p&&Number.isFinite(p.es)?Math.round(p.es).toLocaleString('es-ES')+' m · '+(grade>0?'+':'')+Math.round(grade*100)+' %':'Sin altitud'}
