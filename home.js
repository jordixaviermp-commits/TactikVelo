// Inicio: el plan guardado en una tarjeta que se toca, los tres módulos en una fila y las demás rutas al lado.
import {glanceHtml,glanceRead,heightText} from './glance.js';
import {gradeAt} from './logic.js';
import {esc} from './sheet-rows.js';

const day=ms=>{const d=new Date(ms);return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000};

/** Cuánto falta para salir. */
export function untilText(start,now=Date.now()){
  const n=day(start)-day(now);
  return n<0?'Ya pasó':n===0?start<now?'Hoy':'Sales hoy':n===1?'Sales mañana':'Faltan '+n+' días';
}
// El horario describe la salida, sin cambiar los accesos del plan guardado.
function homeHint(start,summary,now=Date.now()){
  if(!Number.isFinite(start))return 'Último plan';
  const until=untilText(start,now);
  const duration=Math.max(summary?.total||0,summary?.marginTotal||0);
  if(day(start)<day(now))return now<start+duration?'Horario en curso':'Plan guardado';
  if(duration>0&&now>=start+duration)return 'Plan guardado';
  return until;
}
export function homeGarminHtml(code,changed){
  return `<span class="hm-reference" title="Código del plan de Garmin">Garmin <b class="num">TV${esc(code)}</b></span>${changed?'<span class="hm-changed">El plan ha cambiado</span>':''}`;
}
export function heroHtml({id,name,ready,when,facts,trace,track,close,arrival,start,summary}){
  if(track)glanceRead('home',d=>heightText(track,d,gradeAt(track.points,d,150)));
  return `<section class="welcome-resume hm-plan" aria-label="Última ruta">
    <button type="button" class="hm-main" data-act="resume-at">${trace}<span>
      <small class="hm-status">${ready?homeHint(start,summary):'En preparación'}${ready?`<span data-home-garmin="${esc(id)}"></span>`:''}</small>
      <b class="welcome-route-name" id="welcome-title" role="heading" aria-level="2">${esc(name)}</b><small class="num">${esc(when)}</small></span></button>
    <button type="button" class="welcome-dismiss" data-act="forget" aria-label="Ocultar última ruta" title="Ocultar última ruta">${close}</button>
    <p class="hm-facts num">${facts.filter(Boolean).map(([t,c])=>`<span class="${c||''}">${esc(t)}</span>`).join('')}</p>
    ${ready&&arrival?.at?`<p class="hm-clock"><span>Prevista <b>${esc(arrival.at)}</b></span>${arrival.margin?`<span>Con margen <b>${esc(arrival.margin)}</b></span>`:''}</p>`:''}
    ${glanceHtml('home',track,{label:'Perfil de altitud del recorrido'})}
    ${ready?`<nav class="hm-go" aria-label="Ir directamente a">
      <button type="button" class="pv-btn" data-act="resume-at" data-to="edit">Editar</button>
      <button type="button" class="pv-btn" data-act="resume-at" data-to="briefing">Brífing</button>
      <button type="button" class="pv-btn" data-act="resume-at" data-to="enruta">En ruta</button>
      <button type="button" class="pv-btn" data-act="lib-share" data-origin="home" data-id="${esc(id)}" data-next aria-haspopup="dialog">Compartir</button>
    </nav>`:''}</section>`;
}
export const othersHtml=list=>list.length?`<section class="hm-others" aria-label="Otras rutas"><h3>Otras rutas</h3><div>${list.map(r=>`<button type="button" data-act="open-rec" data-id="${esc(r.id)}">${r.trace}<b>${esc(r.name)}</b><small>${esc(r.note)}</small></button>`).join('')}</div></section>`:'';
