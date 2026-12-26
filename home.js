// Inicio: el plan guardado en una tarjeta que se toca, los tres módulos en una fila y las demás rutas al lado.
import {glanceHtml,glanceRead,heightText} from './glance.js';
import {gradeAt} from './logic.js';
import {esc} from './sheet-rows.js';

/** Cuánto falta para salir. */
export function untilText(start,now=Date.now()){
  const day=ms=>{const d=new Date(ms);return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000},n=day(start)-day(now);
  return n<0?'Ya pasó':n===0?start<now?'Hoy':'Sales hoy':n===1?'Sales mañana':'Faltan '+n+' días';
}
export function heroHtml({name,ready,when,until,facts,trace,track,go,close,arrival}){
  if(track)glanceRead('home',d=>heightText(track,d,gradeAt(track.points,d,150)));
  return `<section class="welcome-resume hm-plan" aria-label="Última ruta">
    <button type="button" class="hm-main" data-act="resume-at">${trace}<span><small>${ready?until||'Último plan':'En preparación'}</small><b class="welcome-route-name" id="welcome-title" role="heading" aria-level="2">${esc(name)}</b><small class="num">${esc(when)}</small></span></button>
    <button type="button" class="welcome-dismiss" data-act="forget" aria-label="Ocultar última ruta" title="Ocultar última ruta">${close}</button>
    <p class="hm-facts num">${facts.filter(Boolean).map(([t,c])=>`<span class="${c||''}">${esc(t)}</span>`).join('')}</p>
    ${ready&&arrival?.at?`<p class="hm-clock"><span>Prevista <b>${esc(arrival.at)}</b></span>${arrival.margin?`<span>Con margen <b>${esc(arrival.margin)}</b></span>`:''}</p>`:''}
    ${glanceHtml('home',track,{label:'Perfil de altitud del recorrido'})}
    ${ready?`<nav class="hm-go" aria-label="Ir directamente a">${go.map(([id,text])=>`<button type="button" class="pv-btn" data-act="resume-at" data-to="${id}">${text}</button>`).join('')}</nav>`:''}</section>`;
}
export const othersHtml=list=>list.length?`<section class="hm-others" aria-label="Otras rutas"><h3>Otras rutas</h3><div>${list.map(r=>`<button type="button" data-act="open-rec" data-id="${esc(r.id)}">${r.trace}<b>${esc(r.name)}</b><small>${esc(r.note)}</small></button>`).join('')}</div></section>`:'';
