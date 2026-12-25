// «Mis estrategias»: varias estrategias para la misma ruta. La que se usa es el plan de siempre; las demás se guardan enteras junto a él,
// con las cifras que tenían. Aquí se comparan y se pinta la ventana; app.js las guarda, las recupera y crea otra de cero.
import {esc,plural} from './sheet-rows.js';
import {control} from './sheet-rows.js';

export const STRATEGIES_MAX=8;
/** Lo que distingue a una estrategia de otra sobre la misma ruta. */
export const STRATEGY_KEYS=['start','pace','bikeChoice','outing','priority','wps','history','exp','feeding','feedMode','view','gph','gphAuto','every','fuel','sources','cutoffs','arrivalGoal','range','rangeArchive','reversed','strategyRevision','strategyLock'];
const object=v=>!!v&&typeof v==='object'&&!Array.isArray(v),line=(v,d)=>typeof v==='string'&&v.trim()?v.trim().slice(0,40):d;
/** Las guardadas que se pueden usar: sin repetir y sin las que lleguen rotas. */
export function normalizeStrategies(rows){
  const seen=new Set();
  return (Array.isArray(rows)?rows:[]).filter(v=>object(v)&&typeof v.id==='string'&&/^[\w-]{1,40}$/.test(v.id)&&!seen.has(v.id)&&seen.add(v.id)&&object(v.plan)&&object(v.plan.pace)&&Array.isArray(v.plan.wps)&&Number.isFinite(v.plan.start))
    .slice(0,STRATEGIES_MAX).map(v=>({id:v.id,name:line(v.name,'Estrategia'),at:Number.isFinite(v.at)?v.at:0,plan:v.plan,facts:object(v.facts)?v.facts:{}}));
}
/** «Estrategia N», con el primer número que no esté en uso. */
export function nextName(names){let n=1;while(names.includes('Estrategia '+n))n++;return 'Estrategia '+n;}

const num=(v,u='')=>Number.isFinite(v)?Math.round(v).toLocaleString('es-ES')+u:'—';
const span=ms=>Number.isFinite(ms)?Math.floor(Math.round(ms/60000)/60)+' h '+String(Math.round(ms/60000)%60).padStart(2,'0'):'—';
const ROWS=[
  ['Duración','total',span,(a,b)=>{const d=Math.round(b/60000)-Math.round(a/60000);return d?(d>0?'+':'−')+Math.abs(d)+' min':''}],
  ['Salida','leave'],['Llegada','arrive'],['Intensidad','intent'],['Motor','engine'],
  ['Potencia normalizada','np',v=>num(v,' W'),' W'],['Trabajo','kj',v=>num(v,' kJ'),' kJ'],['Subidas con vatios tuyos','climbs',num,''],
  ['Tiempo parado','stopped',span,(a,b)=>{const d=Math.round(b/60000)-Math.round(a/60000);return d?(d>0?'+':'−')+Math.abs(d)+' min':''}],
  ['Paradas','stops',num,''],['Rellenos','refills',num,''],['Bidones','bottles',num,''],['Tomas','meals',num,''],
  ['Hidratos','carbs',v=>num(v,' g'),' g'],['Objetivo por hora','gph',v=>num(v,' g'),' g']
];
/** Filas de la comparación: `{name,a,b,diff,same}`. Las que no tiene ninguna de las dos no salen. */
export function compareStrategies(a,b){
  return ROWS.filter(([,k])=>a[k]!=null||b[k]!=null).map(([name,k,show=v=>v??'—',step])=>{
    const x=show(a[k]),y=show(b[k]),n=Number.isFinite(a[k])&&Number.isFinite(b[k]),d=n?Math.round(b[k])-Math.round(a[k]):0;
    return {name,a:String(x),b:String(y),same:x===y,diff:!n||x===y?'':typeof step==='function'?step(a[k],b[k]):(d>0?'+':'−')+Math.abs(d).toLocaleString('es-ES')+(step||'')};
  });
}
const brief=f=>[span(f.total),f.intent,Number.isFinite(f.stops)&&plural(f.stops,'parada','paradas'),f.carbs>0&&num(f.carbs,' g')].filter(Boolean).join(' · ');
export function strategiesHtml(D,pick){
  const other=D.saved.find(v=>v.id===pick)||D.saved[0],full=D.saved.length>=STRATEGIES_MAX;
  const rename=(id,name)=>`<input type="text" maxlength="40" value="${esc(name)}" data-es-name="${esc(id)}" aria-label="Nombre de la estrategia">`;
  const rows=other?compareStrategies(D.facts,other.facts):[],changed=rows.filter(r=>!r.same).length;
  return `<div class="nt-who"><span><b>${plural(D.saved.length+1,'estrategia','estrategias')} para esta ruta</b>Cada una guarda su ritmo, salida, paradas, bidones y tomas. Cambiar una no toca las demás.</span></div>
    <section class="es-now"><small>La que usas ahora</small>${rename('',D.name)}<p>${esc(brief(D.facts))}</p>
      <div class="es-acts"><button type="button" class="tv-action" data-es="copy" ${full?'disabled':''}>Guardar una copia</button><button type="button" class="tv-action is-navy" data-es="fresh" ${full?'disabled':''}>Crear otra de cero</button></div>
      ${full?`<p class="tv-meta">Has llegado a ${STRATEGIES_MAX} guardadas. Borra una para añadir otra.</p>`:''}</section>
    ${other?`<h3 class="tv-section">Guardadas</h3><div class="es-list" role="radiogroup" aria-label="Con cuál comparar">${D.saved.map(v=>`<button type="button" role="radio" aria-checked="${v===other}" data-es-pick="${esc(v.id)}"><b>${esc(v.name)}</b><span>${esc(brief(v.facts))}</span></button>`).join('')}</div>
      <h3 class="tv-section">Comparación</h3><p class="tv-meta">${changed?plural(changed,'dato distinto','datos distintos')+', en negrita.':'Las dos dan las mismas cifras.'}</p>
      <table class="es-table"><thead><tr><th scope="col">Dato</th><th scope="col">Ahora<small>${esc(D.name)}</small></th><th scope="col">Guardada<small>${esc(other.name)}</small></th></tr></thead>
      <tbody>${rows.map(r=>`<tr${r.same?'':' class="is-diff"'}><th scope="row">${esc(r.name)}</th><td>${esc(r.a)}</td><td>${esc(r.b)}${r.diff?`<small>${esc(r.diff)}</small>`:''}</td></tr>`).join('')}</tbody></table>
      <p class="tv-meta">Las cifras de la guardada son las del día en que la guardaste. Al usarla se calcula otra vez con la previsión de hoy.</p>
      <label class="es-name">Nombre de la guardada ${rename(other.id,other.name)}</label>
      <div class="es-acts"><button type="button" class="tv-action" data-es="del">Borrar</button><button type="button" class="tv-action is-navy" data-es="use">Usar esta</button></div>
      <p class="tv-meta">Al usarla, la de ahora pasa a guardadas.</p>`
    :'<p class="rm-empty">Aún no hay otra con la que comparar. Guarda una copia y sigue cambiando esta, o crea otra de cero: la de ahora se guardará sola.</p>'}
    ${D.info?`<h3 class="tv-section es-more">Más sobre la de ahora</h3>${D.info}`:''}`;
}
/** `run(op,id,value)` devuelve true si la ventana debe cerrarse. */
export function openStrategies({data,run,say,onExit}){
  if(document.getElementById('race-mobile'))return;
  const el=document.createElement('dialog'),note=document.getElementById('toast'),home=note?.parentElement,from=document.activeElement;let pick=null;
  el.id='race-mobile';el.className='tv-ui';el.dataset.sheet='';el.dataset.comida='';el.dataset.estrategias='';el.setAttribute('aria-labelledby','es-title');
  el.innerHTML=`<header class="rm-top"><img alt="" src="icons/mark.svg" width="32" height="32"><div><h2 class="tv-title" id="es-title">Mis estrategias</h2></div>${control('back','Volver','close')}</header><div class="rm-scroll nt-body" tabindex="-1"></div>`;
  const body=el.querySelector('.nt-body');
  const render=()=>{if(!el.open)return;const top=body.scrollTop;body.innerHTML=strategiesHtml(data(),pick);body.scrollTop=top;};
  body.addEventListener('change',e=>{const t=e.target;if(t.dataset.esName===undefined)return;if(t.value.trim())run('name',t.dataset.esName,t.value.trim());else say('Escribe un nombre');setTimeout(render);});
  body.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    // Deshacer y los detalles los atiende la app, con esta ventana ya cerrada.
    if(b.dataset.act)return el.close();
    if(b.dataset.esPick){pick=b.dataset.esPick;render();return body.querySelector('[aria-checked=true]')?.focus({preventScroll:true});}
    const saved=data().saved,id=(saved.find(v=>v.id===pick)||saved[0])?.id;
    if(run(b.dataset.es,id))return el.close();
    render();
  });
  el.querySelector('[data-rm-back]').addEventListener('click',()=>el.close());
  el.addEventListener('close',()=>{if(note)home.append(note);el.remove();from?.isConnected&&from.focus({preventScroll:true});onExit?.();},{once:true});
  document.body.append(el);if(note)el.append(note);
  el.showModal();render();
  return el;
}
