// Filas y cifras de las pantallas de detalle: nombre a la izquierda, dato o control a la derecha.
// Las comparten Nutrición, Avituallamiento y Bicicleta y ritmo, para que un mismo control se vea y se toque igual en todas.
import {icon} from './book-view.js';

export const n0=v=>Math.round(v).toLocaleString('es-ES'),n1=v=>v.toLocaleString('es-ES',{minimumFractionDigits:1,maximumFractionDigits:1});
export const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),plural=(n,one,many)=>n+' '+(n===1?one:many);
export const litres=ml=>n1(ml/1000)+' l';
export const attrs=o=>Object.entries(o).map(([k,v])=>v===false||v==null?'':v===true?` ${k}`:` ${k}="${esc(v)}"`).join('');
export const badge=k=>`<span class="rm-badge rm-${k}">${icon(k)}</span>`;
export const control=(key,label,glyph)=>`<button type="button" class="tv-action" data-rm-${key} aria-label="${label}" title="${label}">${icon(glyph)}</button>`;

export const row=(name,ctl,note='')=>`<label class="rm-set"><span>${name}${note?`<small>${note}</small>`:''}</span>${ctl}</label>`;
export const num=(at,value,unit,min,max,step=1)=>`<span><input type="number"${attrs({...at,value,min,max,step,inputmode:step<1?'decimal':'numeric'})}><i>${unit}</i></span>`;
export const pick=(at,value,options)=>`<select${attrs(at)}>${options.map(([v,t])=>`<option value="${esc(v)}"${String(v)===String(value)?' selected':''}>${esc(t)}</option>`).join('')}</select>`;
// La casilla no es hija directa de la etiqueta: así no recoge el estilo de las casillas sueltas.
export const check=(at,on)=>`<span class="nt-check"><input type="checkbox"${attrs({...at,checked:!!on})}></span>`;
export const act=(name,value,at,note='')=>`<button type="button" class="rm-set"${attrs(at)}><span>${name}${note?`<small>${note}</small>`:''}</span><b>${esc(value)}</b></button>`;
export const info=(name,value,bad)=>`<div class="rm-set rm-info ${bad?'is-bad':''}"><span>${name}</span><strong>${value}</strong></div>`;
export const group=(title,note='',id='')=>`<div class="nt-group"${id?` data-g="${id}"`:''}><h3 class="tv-section">${title}</h3><span>${note}</span></div>`;
export const edit=(...rows)=>`<div class="rm-edit">${rows.filter(Boolean).join('')}</div>`;
export const tag=own=>`<em class="nt-tag ${own?'is-own':''}">${own?'Tú':'Motor'}</em>`;
/** Quién ha decidido el dato y, si es tuyo, qué propone el motor y cómo volver a ello. */
export const decided=(name,own,ctl,{note='',motor='',back}={})=>row(name+' '+tag(own),ctl,note)+
  (own&&back?`<button type="button" class="rm-set nt-use"${attrs(back)}><span>${motor?'El motor propone '+esc(motor):'Lo decide el motor'}</span><b>Usar</b></button>`:'');
export const inRange=(v,[lo,hi],own)=>`Rango del motor: ${n0(lo)}–${n0(hi)}${own?` · estás ${v<lo?'por debajo de':v>hi?'por encima de':'dentro de'} él`:''}`;
/** Cuántos hay, con quitar y añadir a la vista. */
export const stepper=(name,value,less,more,note='')=>`<div class="rm-set nt-steps"><span>${name}${note?`<small>${note}</small>`:''}</span><span class="nt-step"><button type="button"${attrs(less)}>${icon('minus')}</button><b>${value}</b><button type="button"${attrs(more)}>${icon('plus')}</button></span></div>`;
/** Botón pequeño para quitar, siempre visible. */
export const remove=(label,at)=>`<button type="button" class="nt-del"${attrs(at)} aria-label="${esc(label)}" title="${esc(label)}">${icon('trash')}</button>`;

/** Volver: la equis en pantallas anchas; en el móvil, flecha y nombre en la barra de abajo. */
export const backButton=(label='Volver',name='Atrás')=>`<button type="button" class="tv-action" data-rm-back aria-label="${label}" title="${label}">${icon('close')}${icon('back')}<span>${name}</span></button>`;
