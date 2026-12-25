// «Mis estrategias»: varias estrategias para la misma ruta. La que se usa es el plan de siempre; las demás se guardan enteras junto a él,
// con las cifras que tenían. Aquí se comparan y se pinta la ventana; app.js las guarda, las recupera y crea otra de cero.
import {esc,plural,control,badge,row,check,act,info,group,edit} from './sheet-rows.js';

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
/**
 * «Detalles»: qué da la estrategia de ahora, qué falta por revisar y, si un horario límite va justo, a qué otra hora salir.
 * `V` llega ya con los textos hechos. No cambia nada por mirarlo.
 */
export function detailsHtml(V){
  const list=rows=>edit(...rows.map(([n,v,bad])=>info(esc(n),esc(v),bad)));
  return `<div class="nt-who"><span><b>${esc(V.title)}</b>${esc(V.note)}</span></div>
    ${V.issues.map(x=>{const t=`${badge(x.kind)}<b>${esc(x.text)}</b>`,c='nt-note'+(x.bad?' is-bad':'');return x.go?`<button type="button" class="${c}" data-es-go="${esc(x.go)}">${t}<span aria-hidden="true">›</span></button>`:`<p class="${c}">${t}</p>`}).join('')}
    ${V.offer?group('Otra hora de salida','para llegar a tiempo')+list([['Sales ahora a las',V.offer.from],['Propuesta',V.offer.to]])+`<p class="nt-why1">Se conservan el ritmo y las paradas.</p><div class="es-acts es-pad"><button type="button" class="tv-action is-primary" data-es="apply" ${V.offer.ok?'':'disabled'}>Aplicar horario propuesto</button></div>`:''}
    ${group('Lo previsto',V.intent)}<div class="es-kpis">${list(V.facts)}</div>
    ${edit(row('Mantener fija la hora de salida',check({'data-es-lock':true},V.locked),'Quítalo y buscará otra hora si un horario límite va justo'))}
    <details class="nt-adv"><summary><span><b>Horarios comparados</b><small>${plural(V.hours.length,'hora','horas')} de salida</small></span></summary>
      <div class="es-pad"><table class="es-table es-hours"><thead><tr>${['Salida','Llegada',V.third,'Margen','Estado'].map(t=>`<th scope="col">${esc(t)}</th>`).join('')}</tr></thead><tbody>${V.hours.map(r=>`<tr${r.on?' class="is-diff"':''}>${r.cells.map(c=>`<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>
      <p class="tv-meta">Mismo recorrido y ritmo. Solo se prueban otras horas si has puesto un horario límite y el margen no llega a cinco minutos.</p></div></details>
    <details class="nt-adv"><summary><span><b>Agua y controles</b><small>${esc(V.waterNote)}</small></span></summary>
      ${V.water.length?list(V.water):'<p class="nt-why1">Sin recargas previstas.</p>'}${V.controls.length?group('Horarios límite','paso / límite')+list(V.controls):''}
      <p class="nt-why1">Comprueba tú que hay agua. Se usa el mismo cálculo que en Avituallamiento, con el tiempo de cada hora de paso.</p></details>
    <details class="nt-adv"><summary><span><b>Precisión de las horas</b><small>Con tus salidas anteriores</small></span></summary><p class="nt-why1">${esc(V.precision)}</p><p class="nt-why1">Es una comprobación aparte: no cambia el motor que usas.</p></details>
    ${group('Empezar de nuevo la comida y el agua')}${edit(...V.redo.map(r=>act(r.name,'Rehacer',{'data-es':r.op},esc(r.note))))}
    <p class="nt-why1">Se respetan tu despensa y las fuentes que hayas descartado. Puedes deshacerlo justo después. Si ya preparaste el Garmin, revisa luego el FIT.</p>`;
}
const TABS=[['mias','Estrategias'],['detalles','Detalles']];
/** `run(op,id,value)` devuelve true si la ventana debe cerrarse. `check(fija,sigue,dice)` calcula los detalles. */
export function openStrategies({tab='mias',data,run,check:review,go,say,onExit}){
  if(document.getElementById('race-mobile'))return;
  const el=document.createElement('dialog'),note=document.getElementById('toast'),home=note?.parentElement,from=document.activeElement;let pick=null,locked=true,job=0,then=null;
  el.id='race-mobile';el.className='tv-ui';el.dataset.sheet='';el.dataset.comida='';el.dataset.estrategias='';el.setAttribute('aria-labelledby','es-title');
  el.innerHTML=`<header class="rm-top"><img alt="" src="icons/mark.svg" width="32" height="32"><div><h2 class="tv-title" id="es-title">Mis estrategias</h2></div>${control('back','Volver','close')}</header>
    <div class="nt-bar fd-bar"><div class="nt-tabs" role="tablist" aria-label="Mis estrategias">${TABS.map(([k,t])=>`<button type="button" role="tab" id="es-tab-${k}" aria-controls="es-body" data-es-tab="${k}">${t}</button>`).join('')}</div></div>
    <div class="rm-scroll nt-body" id="es-body" role="tabpanel" tabindex="-1"></div>`;
  const body=el.querySelector('.nt-body');
  const mine=()=>{if(!el.open||tab!=='mias')return;const top=body.scrollTop;body.innerHTML=`<div class="es-mine">${strategiesHtml(data(),pick)}</div>`;body.scrollTop=top;};
  /** Los detalles tardan: se avisa mientras y se descartan si se cambia de pestaña o se cierra. */
  async function details(){
    const own=++job,alive=()=>own===job&&el.open&&tab==='detalles',top=body.scrollTop;
    body.innerHTML='<p class="nt-why1 nt-wait" role="status"><i aria-hidden="true"></i><span>Calculando con los datos de ahora…</span></p>';
    await new Promise(r=>setTimeout(r,30));if(!alive())return;
    let V=null,error='';
    try{V=await review(locked,alive,t=>{const s=body.querySelector('.nt-wait span');if(s)s.textContent=t});}catch(e){error=e.message;}
    if(!alive())return;
    if(!V)return body.innerHTML=`<p class="rm-empty">No se pudo calcular. Tu ruta no ha cambiado. ${esc(error)}</p>`;
    body.innerHTML=detailsHtml(V);body.scrollTop=top;
  }
  function render(){
    if(!el.open)return;
    for(const b of el.querySelectorAll('[data-es-tab]'))b.setAttribute('aria-selected',b.dataset.esTab===tab);
    body.setAttribute('aria-labelledby','es-tab-'+tab);
    if(tab==='mias'){job++;mine();}else details();
  }
  el.querySelector('.fd-bar').addEventListener('click',e=>{const k=e.target.closest('[data-es-tab]')?.dataset.esTab;if(k&&k!==tab){tab=k;body.scrollTop=0;render();}});
  body.addEventListener('change',e=>{const t=e.target;if(t.dataset.esLock!==undefined){locked=t.checked;return details();}if(t.dataset.esName===undefined)return;if(t.value.trim())run('name',t.dataset.esName,t.value.trim());else say('Escribe un nombre');setTimeout(mine);});
  body.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    // Deshacer lo atiende la app, con esta ventana ya cerrada.
    if(b.dataset.act)return el.close();
    if(b.dataset.esPick){pick=b.dataset.esPick;render();return body.querySelector('[aria-checked=true]')?.focus({preventScroll:true});}
    if(b.dataset.esGo){then=b.dataset.esGo;return el.close();}
    if(!b.dataset.es)return;
    const saved=data().saved,id=(saved.find(v=>v.id===pick)||saved[0])?.id;
    if(run(b.dataset.es,id))return el.close();
    render();
  });
  el.querySelector('[data-rm-back]').addEventListener('click',()=>el.close());
  el.addEventListener('close',()=>{if(note)home.append(note);el.remove();from?.isConnected&&from.focus({preventScroll:true});if(then)go(then);else onExit?.();},{once:true});
  document.body.append(el);if(note)el.append(note);
  el.showModal();render();
  return el;
}
