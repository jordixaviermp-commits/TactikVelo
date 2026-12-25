// «Fecha y hora de salida»: el calendario con la llegada y la luz del día a la vista. No cambia nada hasta pulsar «Salir».
// Calendario propio: los selectores nativos de fecha y hora de algunos móviles son ruletas.
import {esc,control,group} from './sheet-rows.js';

const DAY=86400000,WEEK=['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'];
/** Días de previsión que da el servicio, contando hoy. */
export const FORECAST_DAYS=16;
const midnight=ms=>{const d=new Date(ms);return new Date(d.getFullYear(),d.getMonth(),d.getDate()).getTime();};
const addDays=(ms,n)=>{const d=new Date(ms);return new Date(d.getFullYear(),d.getMonth(),d.getDate()+n).getTime();};
export const monthOf=ms=>{const d=new Date(ms);return new Date(d.getFullYear(),d.getMonth(),1).getTime();};
const two=n=>String(n).padStart(2,'0'),clock=ms=>{const d=new Date(ms);return two(d.getHours())+':'+two(d.getMinutes());};
const dayLong=ms=>new Date(ms).toLocaleDateString('es-ES',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
const dayShort=ms=>new Date(ms).toLocaleDateString('es-ES',{weekday:'short',day:'numeric',month:'short'});
const span=ms=>{const m=Math.round(ms/60000);return m<60?m+' min':Math.floor(m/60)+' h '+two(m%60);};
/** Las casillas del mes, de lunes a domingo. `null` es un hueco. */
export function monthCells(month){
  const d=new Date(month),y=d.getFullYear(),m=d.getMonth(),lead=(new Date(y,m,1).getDay()+6)%7,n=new Date(y,m+1,0).getDate();
  return [...Array(lead).fill(null),...Array.from({length:n},(_,i)=>new Date(y,m,i+1).getTime())];
}
/** Fecha elegida y hora escrita, o null si la hora no existe. */
export function startValue(p){
  if(!p||!/^\d{1,2}$/.test(p.h)||!/^\d{1,2}$/.test(p.min)||+p.h>23||+p.min>59)return null;
  const d=new Date(p.day);d.setHours(+p.h,+p.min,0,0);
  return d.getHours()===+p.h&&d.getMinutes()===+p.min?d.getTime():null;
}
/** Días a un toque: hoy, mañana y el próximo fin de semana. */
export function quickDays(now){
  const today=midnight(now),w=new Date(today).getDay(),out=[['Hoy',today],['Mañana',addDays(today,1)],['Sábado',addDays(today,(6-w+7)%7)],['Domingo',addDays(today,(7-w)%7)]];
  return out.filter(([,d],i)=>out.findIndex(x=>x[1]===d)===i);
}
/** Qué supone esa salida: llegada, luz y si habrá previsión. */
export function startNotes(ms,D){
  const end=ms+D.total,late=midnight(end)!==midnight(ms),dark=D.dark(ms),out=[];
  if(ms<D.now)out.push(['warn','Esa hora ya ha pasado']);
  if(dark>=1)out.push(['warn',span(dark*60000)+' sin luz de día']);else if(dark!=null)out.push(['ok','Con luz en toda la ruta']);
  if(D.weather&&midnight(end)>=addDays(D.now,FORECAST_DAYS))out.push(['info','Aún no hay previsión para ese día']);
  return {arrive:clock(end)+(late?' del '+dayShort(end):''),notes:out};
}
function calendarHtml(p,D){
  const last=addDays(D.now,FORECAST_DAYS-1),today=midnight(D.now);
  return `<div class="sd-nav"><button type="button" class="tv-action" data-sd-month="-1" aria-label="Mes anterior">‹</button><b aria-live="polite">${esc(new Date(p.month).toLocaleDateString('es-ES',{month:'long',year:'numeric'}))}</b><button type="button" class="tv-action" data-sd-month="1" aria-label="Mes siguiente">›</button></div>
    <div class="sd-grid" role="group" aria-label="Calendario">${WEEK.map(n=>`<span aria-label="${n}">${n==='Miércoles'?'X':n[0]}</span>`).join('')}${monthCells(p.month).map(d=>d===null?'<span></span>':
      `<button type="button" data-sd-day="${d}" class="${d<today?'is-past':D.weather&&d<=last?'has-wx':''}" aria-pressed="${d===p.day}" aria-label="${esc(dayLong(d))}"${d===today?' aria-current="date"':''}>${new Date(d).getDate()}</button>`).join('')}</div>
    ${D.weather?`<p class="tv-meta sd-key"><i></i>Días con previsión del tiempo</p>`:''}`;
}
export function openStart({data,apply,onExit}){
  if(document.getElementById('race-mobile'))return;
  const D=data(),now=new Date(D.start),p={month:monthOf(D.start),day:midnight(D.start),h:two(now.getHours()),min:two(now.getMinutes())};
  const el=document.createElement('dialog'),note=document.getElementById('toast'),home=note?.parentElement,from=document.activeElement;
  el.id='race-mobile';el.className='tv-ui';el.dataset.sheet='';el.dataset.comida='';el.dataset.salida='';el.setAttribute('aria-labelledby','sd-title');
  el.innerHTML=`<header class="rm-top"><img alt="" src="icons/mark.svg" width="32" height="32"><div><h2 class="tv-title" id="sd-title">Fecha y hora de salida</h2></div>${control('back','Volver sin cambiar','close')}</header>
    <div class="rm-scroll nt-body" tabindex="-1"><div class="sd-quick" role="group" aria-label="Días a un toque"></div>
      <div class="sd-time"><button type="button" class="tv-action" data-sd-min="-15" aria-label="15 minutos antes">−15</button>
        <label><span>Hora</span><input id="start-hour" type="text" inputmode="numeric" maxlength="2" value="${p.h}" autocomplete="off"></label><b>:</b><label><span>Minutos</span><input id="start-minute" type="text" inputmode="numeric" maxlength="2" value="${p.min}" autocomplete="off"></label>
        <button type="button" class="tv-action" data-sd-min="15" aria-label="15 minutos después">+15</button></div>
      <p id="start-error" class="sd-error" role="alert" hidden>Introduce una hora válida entre 00:00 y 23:59.</p>
      <div class="sd-sum" role="status"></div>
      ${group('Otro día')}<div class="sd-cal"></div></div>
    <footer class="sd-bar"><button type="button" class="tv-action is-primary" data-sd-apply></button></footer>`;
  const cal=el.querySelector('.sd-cal'),hour=el.querySelector('#start-hour'),minute=el.querySelector('#start-minute'),error=el.querySelector('#start-error');
  const read=()=>startValue({day:p.day,h:hour.value.trim(),min:minute.value.trim()});
  /** Lo de abajo sigue a lo que se escribe, sin tocar los campos. */
  function sum(){
    const ms=read(),box=el.querySelector('.sd-sum'),go=el.querySelector('[data-sd-apply]');
    if(ms!==null)error.hidden=true;
    go.textContent=ms===null?'Salir a esa hora':'Salir el '+dayShort(ms)+' a las '+clock(ms);
    if(ms===null)return box.innerHTML='';
    const x=startNotes(ms,D);
    box.innerHTML=`<p><span>Llegarías hacia las</span><b>${esc(x.arrive)}</b></p>${x.notes.map(([k,t])=>`<p class="is-${k}">${esc(t)}</p>`).join('')}<small>Con la duración de ahora, ${esc(span(D.total))}. Al aplicarla se calcula con el viento de esa hora.</small>`;
  }
  const paint=()=>{
    el.querySelector('.sd-quick').innerHTML=quickDays(D.now).map(([t,d])=>`<button type="button" data-sd-day="${d}" aria-pressed="${d===p.day}">${t}<small>${new Date(d).getDate()}</small></button>`).join('');
    cal.innerHTML=calendarHtml(p,D);sum();
  };
  el.addEventListener('input',sum);
  el.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('input')){e.preventDefault();done()}});
  function done(){
    const ms=read();if(ms===null){error.hidden=false;return hour.focus()}
    el.close();if(ms!==D.start)apply(ms);
  }
  el.addEventListener('click',e=>{
    const b=e.target.closest('button'),s=b?.dataset;if(!s)return;
    if(s.sdMonth){const d=new Date(p.month);p.month=new Date(d.getFullYear(),d.getMonth()+ +s.sdMonth,1).getTime();paint();return cal.querySelector(`[data-sd-month="${s.sdMonth}"]`).focus()}
    if(s.sdDay){const quick=!!b.closest('.sd-quick');p.day=+s.sdDay;p.month=monthOf(p.day);paint();return el.querySelector((quick?'.sd-quick':'.sd-grid')+` [data-sd-day="${p.day}"]`).focus()}
    if(s.sdMin){
      const ms=read();if(ms===null){error.hidden=false;return}
      const d=new Date(ms);d.setMinutes(d.getMinutes()+ +s.sdMin);p.day=midnight(d);p.month=monthOf(p.day);hour.value=two(d.getHours());minute.value=two(d.getMinutes());return paint();
    }
    if(s.sdApply!==undefined)done();
  });
  el.querySelector('[data-rm-back]').addEventListener('click',()=>el.close());
  // `apply` va antes de volver: quien lo abrió se encuentra ya la hora nueva.
  el.addEventListener('close',()=>{if(note)home.append(note);el.remove();from?.isConnected&&from.focus({preventScroll:true});onExit?.()},{once:true});
  document.body.append(el);if(note)el.append(note);
  el.showModal();paint();el.querySelector('.nt-body').focus({preventScroll:true});
  return el;
}
