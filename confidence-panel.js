// Confianza del plan: qué datos hay, qué aporta cada uno y qué falta para subir de nivel. La misma lectura
// sirve en Ruta y en «Actualiza tu estrategia». El nivel lo decide `estimationConfidence`; aquí solo se explica.
import { STRATEGY_ENGINES } from './logic.js';

const RIDES=3; // salidas comparables que pide la confianza alta
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pct=x=>(x>0&&x<.01?'<1':x<1&&x>.99?'>99':Math.round(x*100))+' %';
const list=a=>a.length>1?a.slice(0,-1).join(', ')+' y '+a.at(-1):a[0]||'';
const count=(n,one,many)=>n+' '+(n===1?one:many);
const paceNames={ftp:'el FTP',watts:'los vatios',kg:'los pesos',profile:'el tipo de bici'};

function surfaceItem({coverage,loading,off,manual,fallback}) {
  const ok=coverage>=.9;
  return {key:'surface',name:'Firme',ok,low:coverage<.5,
    state:ok?'Listo':loading?'Buscando':off?'Desactivado':coverage>0?'Parcial':'Sin datos',
    have:coverage<.999?`Sin confirmar en el ${pct(1-coverage)} del recorrido.`:manual?'Completado con el firme que has elegido.':'Confirmado en todo el recorrido.',
    gives:ok?'Cada tramo usa su rodadura y su límite de velocidad.':`Esa parte se estima${fallback?' '+fallback:''}. Con el 90 % confirmado cuenta como completo.`,
    todo:[['completa','el firme']],note:'Firme sin confirmar'};
}
function elevationItem({hasEle,noise,dem}) {
  const ok=hasEle&&noise<4;
  return {key:'elevation',name:'Altitud',ok,low:!hasEle,state:ok?'Listo':hasEle?'Con ruido':'Sin datos',
    have:hasEle?(dem?'Del terreno':'Del archivo')+(ok?'.':`, con saltos de ±${Math.round(noise)} m.`):'El track no la trae.',
    gives:ok?'Marca dónde subes, dónde bajas y a qué ritmo.':hasEle?'Falsea las pendientes. Prueba la del terreno en Ruta → Altitud y sentido.':'El horario se calcula sin pendientes.',
    todo:[['usa',hasEle?'una altitud sin ruido':'un track con altitud']],note:hasEle?'Altitud con ruido':'Sin altitud'};
}
function weatherItem({weather,stale,loading,off}) {
  const ok=weather===1&&!stale;
  return {key:'weather',name:'Previsión',ok,low:stale||weather<.5,
    state:ok?'Listo':loading?'Buscando':off?'Desactivado':stale?'Guardada':weather>0?'Parcial':'Sin datos',
    have:stale?'Es la última guardada y puede haber cambiado.':ok?'Toda la ruta, a la hora de paso.':weather>0?pct(weather)+' de la ruta.':'Aún no hay previsión para esta salida.',
    gives:ok?'Pone el viento, la lluvia y la temperatura de cada tramo.':stale?'Se actualiza al recuperar la conexión.':'Sin ella se calcula sin viento. Llega hasta 16 días antes.',
    todo:[['completa','la previsión']],note:stale?'Previsión guardada':weather>0&&weather<.5?'Previsión incompleta':'Sin previsión completa'};
}
/** `pace`: lo que falta por confirmar, { id, value, text }. `text` explica lo que no basta con confirmar. */
function paceItem({pace}) {
  // El ruido de la altitud también deja el ritmo sin confirmar, pero ya se explica en su propia línea.
  const missing=pace.filter(i=>paceNames[i.id]),ok=!missing.length;
  const confirm=missing.filter(i=>!i.text),values=confirm.map(i=>paceNames[i.id]+(i.value?` (${i.value})`:''));
  return {key:'pace',name:'Tu ritmo',ok,state:ok?'Listo':'Sin confirmar',
    have:ok?'FTP, pesos y bici confirmados.':[values.length?'Falta confirmar '+list(values)+'.':'',...missing.map(i=>i.text)].filter(Boolean).join(' '),
    gives:'De ahí salen los vatios y la velocidad de todo el plan.',
    todo:missing.map(i=>[i.text?'revisa':'confirma',paceNames[i.id]]),note:'Ritmo sin confirmar'};
}
const change=f=>Math.abs(f-1)<.005?'coinciden con la previsión: no hace falta corregir':
  (f>1?'alargan':'acortan')+' el horario un '+Math.abs((f-1)*100).toLocaleString('es-ES',{maximumFractionDigits:1})+' %';
/** Lo que aportan las actividades incluidas. Opus 5.6 y Road 2.0 aprenden por su cuenta, sin el factor general.
 *  `n`: las que corrigen el horario (las últimas); `all`: las comparables incluidas; `other`: las de otra bici o ritmo. */
function ridesItem({rides:{n,all=n,other=0,factor=1,typical=null},engine,learned=0}) {
  const ok=n>=RIDES,own=engine==='motion'||engine==='road',name=STRATEGY_ENGINES[engine];
  const learning=own?learned?`El ${name} ya se ajusta con ${count(learned,'salida','salidas')}.`:`El ${name} se ajusta a ti desde la primera que incluyas.`:'';
  const terrain=engine==='mtb'?' Con más salidas, el Motor MTB corrige además cada terreno por separado.':'';
  const general=(ok?`Tus salidas ${change(factor)}.${typical===null?'':` Su diferencia típica con el plan era del ${pct(typical)}.`}`:
    `Con ${RIDES}, el horario se corrige con tus tiempos reales y se ve cuánto suele fallar.`)+terrain;
  return {key:'rides',name:'Tus salidas',ok,state:ok?'Listo':n+' de '+RIDES,
    have:n?count(all,'actividad comparable incluida','actividades comparables incluidas')+'.'+(all>n?` Cuentan las ${n} últimas.`:''):'Ninguna actividad comparable incluida.',
    gives:[engine==='astra'?name+' estima el tiempo por terreno y esfuerzo. Las salidas con potenciómetro pueden ajustar el gasto en kJ.':own?learning:general,own&&!ok?`Con ${RIDES} se comprueba además cuánto suele fallar el plan.`:'',
      other?`Tienes ${count(other,'más','más')} con otra bici, ritmo, FTP o peso: aquí no ${other===1?'cuenta':'cuentan'}.`:''].filter(Boolean).join(' '),
    todo:[['incluye',count(RIDES-n,'actividad comparable','actividades comparables')]],note:n?(RIDES-n===1?'Falta ':'Faltan ')+count(RIDES-n,'actividad comparable','actividades comparables'):'Sin actividades comparables'};
}

/**
 * Lectura de la confianza. `level` viene de `estimationConfidence`. Devuelve { level, note, path, items }:
 * `path` dice qué falta para el nivel siguiente y queda vacío si no falta nada.
 */
export function confidenceView({level,surface,elevation,weather,pace,rides,engine,learned}) {
  const items=[surfaceItem(surface),elevationItem(elevation),weatherItem(weather),paceItem({pace}),ridesItem({rides,engine,learned})];
  const byKey=Object.fromEntries(items.map(i=>[i.key,i]));
  // Primero lo que impide pasar de baja; después, lo que más pesa en el horario.
  const order=['elevation','weather','surface','pace','rides'].map(k=>byKey[k]);
  const missing=order.filter(i=>!i.ok),low=order.filter(i=>i.low);
  // Lo que se resuelve igual se dice de una vez: «confirma el FTP y los pesos».
  const steps=new Map();
  for(const [verb,what] of (level==='baja'?low:missing).flatMap(i=>i.todo))steps.set(verb,[...steps.get(verb)||[],what]);
  const path=[...steps].map(([verb,what])=>verb+' '+list(what)).join('; ');
  return {level,items,note:(low[0]||missing[0])?.note||'Datos completos',path:level==='alta'||!path?'':`Para subir a ${level==='baja'?'media':'alta'}: ${path}.`};
}

/** Lo que falta, en una frase. */
export const confidencePath=({path})=>path||'Están todos los datos que mejoran el cálculo.';
/** Detalle de la ventana. `actions`: botones ya compuestos, que dependen de la pantalla. */
export function confidenceBody({items},actions='') {
  const ready=items.filter(i=>i.ok).length;
  return `<p class="hint">Mide la calidad de los datos. No garantiza la hora de llegada.</p>
    <ul class="confidence-list" aria-label="${ready} de ${items.length} datos listos">${items.map(i=>`<li class="${i.ok?'is-ok':'is-pending'}" data-confidence="${i.key}">
      <b>${i.name}</b><strong>${i.ok?'✓ ':''}${esc(i.state)}</strong><span>${esc(i.have)}</span><small>${esc(i.gives)}</small></li>`).join('')}</ul>${actions}`;
}
export function confidenceFold(view,actions='') {
  return `<details class="confidence">
    <summary><b>Confianza ${view.level.toUpperCase()}</b><small class="planner-note">${esc(view.note)}</small><span>Detalles</span></summary>
    <p class="hint"><b>${esc(confidencePath(view))}</b></p>${confidenceBody(view,actions)}</details>`;
}
