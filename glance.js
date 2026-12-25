// La ruta de un vistazo: perfil entero con franjas de color debajo y marcas encima. Al pasar el dedo dice qué hay en ese km.
// La usan Inicio y el Brífing. No guarda nada: quien la pinta da el lector de cada punto con `glanceRead`.
import {pointAt,simplifyRoute} from './logic.js';
import {numberKm} from './en-ruta-view.js';
import {icon} from './book-view.js';
import {esc,clamp} from './sheet-rows.js';

const READ={},AT={},say=(id,d)=>'<b>km '+numberKm(d)+'</b> · '+READ[id](d);
export const glanceRead=(id,read)=>{READ[id]=read};
/** `bands`: [{from,to,color}] · `dry`: tramos sin agua · `pins`: [{d,kind,label}] · `ends`: textos bajo los extremos. */
export function glanceHtml(id,track,{bands=[],dry=[],pins=[],more=[],ends=null,rest='',label='Perfil de la ruta'}={}){
  const T=track?.distance;if(!T)return '';
  const pts=track.points.length>800?simplifyRoute(track.points,800).map(i=>track.points[i]):track.points,X=d=>(clamp(d/T,0,1)*320).toFixed(1),low=track.minEle,rise=Math.max(120,track.maxEle-low);
  const line=track.hasEle?pts.map(p=>X(p.d)+','+(48-(p.es-low)/rise*44).toFixed(1)).join(' '):'0,30 320,30';
  // Si la página se repinta, se sigue leyendo el mismo km de la misma ruta.
  const at=READ[id]&&AT[id]?.track===track?AT[id].d:null;AT[id]={track,d:at};
  // Marcas que se pisarían: se queda la primera.
  let last=-9;const shown=[...pins].sort((a,b)=>a.d-b.d).filter(p=>{const x=p.d/T*100;if(x-last<8)return false;last=x;return true});
  return `<div class="gl-plot${shown.length?' has-pins':''}" data-glance-box="${id}">${shown.map(p=>`<span class="gl-pin rm-${p.kind}" style="left:${clamp(p.d/T*100,4,96).toFixed(2)}%" title="${esc(p.label)}">${icon(p.kind)}</span>`).join('')}${more.map(p=>`<i class="gl-dot rm-${p.kind}" style="left:${clamp(p.d/T*100,1,99).toFixed(2)}%" title="${esc(p.label)}"></i>`).join('')}
    <svg viewBox="0 0 320 50" preserveAspectRatio="none" role="img" aria-label="${esc(label)}"><polygon points="0,50 ${line} 320,50"/><polyline points="${line}" vector-effect="non-scaling-stroke"/></svg>
    ${bands.length?`<svg class="gl-band" viewBox="0 0 320 8" preserveAspectRatio="none" aria-hidden="true">${bands.map(b=>`<rect x="${X(b.from)}" width="${(X(b.to)-X(b.from)).toFixed(1)}" height="8" style="fill:${b.color}"/>`).join('')}</svg>`:''}
    ${dry.length?`<svg class="gl-dry" viewBox="0 0 320 4" preserveAspectRatio="none" aria-hidden="true">${dry.map(b=>`<rect x="${X(b.from)}" width="${(X(b.to)-X(b.from)).toFixed(1)}" height="4"/>`).join('')}</svg>`:''}
    <i class="gl-line" ${at===null?'hidden':`style="left:${at/T*100}%"`}></i><input type="range" data-glance="${id}" min="0" max="${T}" step="any" value="${at??0}" aria-label="Recorrer la ruta"></div>
    <div class="gl-read"><output data-glance-out="${id}">${at===null?rest||'Pasa el dedo por el perfil':say(id,at)}</output>${ends?`<span>${ends}</span>`:''}</div>`;
}
const NAMES={stop:['parada','paradas'],water:['relleno','rellenos'],bottle:['bidón','bidones'],food:['toma','tomas']};
/** Qué es cada símbolo y cuántos hay, también los que no caben en el perfil. */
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
