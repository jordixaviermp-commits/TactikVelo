// Las piezas de «Mejor hora», iguales en Tiempo (con el plan creado) y en «Fecha y hora de salida» (antes de crearlo).
// `w` es lo que da `bestView` en app.js: los cálculos son allí; aquí solo se pinta.
import {val} from './wx-charts.js';
import {n0,esc,clamp,tag} from './sheet-rows.js';

const HOUR=3600000,DAY=24*HOUR,STEP=900000,ok=Number.isFinite;
/** Qué parte del día ha pasado a esa hora, de 0 a 1. */
export const placeInDay=(d,ms)=>clamp((ms-d.day)/DAY,0,1);
const at=placeInDay;
const WAIT={thinking:'Comparando las horas del día…',loading:'Calculando con la previsión…',out:'La previsión aún no llega a ese día',late:'Ese día no queda ninguna hora sin avisos',error:'Sin previsión para recomendar una hora'};
export const BEST_NOTE='<p class="nt-why1">El motor busca la hora con menos viento de cara, sin lluvia y con luz. No tiene en cuenta horarios de paso ni logística: compruébalos tú.</p>';
/** La hora del motor junto a la tuya. `sel` es la que se está probando. */
export function bestDuo(w,sel){
  const b=w.best,better=b.s==='better';
  return `<div class="nt-guide"><div class="nt-duo"><div>El motor propone<strong>${better||b.s==='best'?esc(w.hm(better?b.st:w.start)):'—'}</strong><small>${better?esc([b.why||'mejor previsión'].flat().join(', ')):b.s==='best'?'la misma que tú':esc(WAIT[b.s]||'')}</small></div><div class="is-own">Tú sales<strong>${esc(w.hm(w.start))}</strong><small>${esc(w.dayName(w.start))}</small></div></div>
    ${better&&sel!==b.st?`<button type="button" class="tv-action" data-wx-try="${b.st}">Probar las ${esc(w.hm(b.st))}</button>`:''}</div>`;
}
/** Los próximos días, cada uno con su hora buena. */
export function bestDays(w,day){
  const wk=w.week();
  if(wk.error)return `<div class="nt-who is-ask"><span>${esc(wk.error)}</span><button type="button" data-act="week-retry">Reintentar</button></div>`;
  if(!wk.days)return '<p class="nt-why1 nt-wait"><i aria-hidden="true"></i>Mirando los próximos días…</p>';
  return `<div class="wx-days" role="group" aria-label="Día de la salida">${wk.days.map(d=>`<button type="button" data-wx-day="${d.day}" data-wx-st="${d.st||''}" aria-pressed="${day===d.day}" ${d.none?'class="is-none"':''}><b>${esc(d.label)}</b>${d.best?'<em>Mejor día</em>':''}${d.none?'<small>Sin hora libre de avisos</small>':`<span>${d.icon}<strong>${n0(d.tmin)}–${n0(d.tmax)}°</strong></span><small>${esc(d.sky)} · lluvia ${n0(d.rain)} %</small><small>De cara ${n0(d.head*100)} % · hasta ${n0(d.wind)} km/h</small>${d.dark>15?`<small class="nt-bad">${n0(d.dark)} min de noche</small>`:''}<small>${esc(d.reliability)}</small>`}</button>`).join('')}</div>`;
}
/** El día entero en el punto de salida, con tu ruta encima: se arrastra para probar otra hora. */
export function dayPlot(d,st,len,w,said){
  // Una franja por dato y cada una con su escala: juntas en la misma parecían cruzarse sin querer decir nada.
  const h=154,base=h-18,x=ms=>at(d,ms)*w,hs=d.hours,peak=(k,f)=>{const v=hs.map(r=>r[k]).filter(ok);return v.length?f(...v):null};
  const lane=(y,tall,lo,hi)=>v=>y+tall-(v-lo)/(hi-lo||1)*tall,windMax=Math.max(20,peak('gust',Math.max)??0,peak('wind',Math.max)??0),yT=lane(18,24,peak('temp',Math.min)??0,peak('temp',Math.max)??1),yW=lane(62,28,0,windMax),yR=lane(110,26,0,100);
  const line=(k,y,cls)=>{const p=hs.filter(r=>ok(r[k]));return p.length>1?`<polyline class="${cls}" points="${p.map(r=>x(r.ms).toFixed(1)+','+y(r[k]).toFixed(1)).join(' ')}"/>`:''};
  const name=(y,text,value)=>`<text class="nt-axis" x="4" y="${y}">${text}</text><text class="nt-axis wx-lane" x="${w-4}" y="${y}" text-anchor="end">${value}</text>`,wet=peak('pop',Math.max),gust=peak('gust',Math.max)??peak('wind',Math.max),cold=peak('temp',Math.min);
  return `<div class="wx-day"><svg width="${w}" height="${h}" role="img" aria-label="Previsión del día en la salida, con temperatura, viento y lluvia">
    ${d.sun?`<rect class="wx-dark" width="${x(d.sun.rise).toFixed(1)}" height="${base}"/><rect class="wx-dark" x="${x(d.sun.set).toFixed(1)}" width="${(w-x(d.sun.set)).toFixed(1)}" height="${base}"/>`:''}
    ${[0,3,6,9,12,15,18,21].map(k=>`<path class="nt-tick" d="M${(k/24*w).toFixed(1)} 0V${base}"/>${k%6?'':`<text class="nt-axis" x="${clamp(k/24*w,14,w-14).toFixed(1)}" y="${h-4}" text-anchor="middle">${String(k).padStart(2,'0')}h</text>`}`).join('')}
    <path class="nt-tick" d="M0 46H${w}M0 94H${w}"/>
    ${hs.filter(r=>r.pop>0).map(r=>`<rect class="nt-wet" x="${(x(r.ms)-w/60).toFixed(1)}" y="${yR(r.pop).toFixed(1)}" width="${(w/30).toFixed(1)}" height="${(136-yR(r.pop)).toFixed(1)}"/>`).join('')}
    ${line('gust',yW,'wx-l-gust')}${line('wind',yW,'wx-l-wind')}${line('temp',yT,'wx-l-temp')}
    ${name(12,'Temperatura',cold===null?'—':[...new Set([n0(cold),n0(peak('temp',Math.max))])].join('–')+'°')}${name(58,'Viento y rachas',gust===null?'—':'hasta '+n0(gust)+' km/h')}${name(106,'Lluvia',wet===null?'—':wet>0?'hasta '+n0(wet)+' %':'nada')}</svg>
    <div class="wx-ride" style="left:${(at(d,st)*100).toFixed(2)}%;width:${(Math.min(1-at(d,st),len/DAY)*100).toFixed(2)}%"><i></i></div>
    <input type="range" data-wx-start min="${d.day}" max="${d.day+DAY-STEP}" step="${STEP}" value="${st}" aria-label="Hora de salida" aria-valuetext="${esc(said)}"></div>
    <p class="nt-legend"><span><i class="is-ride"></i>Tu ruta</span><span><i class="is-wind"></i>Viento sostenido</span></p>`;
}
/** Las horas posibles de ese día, con el viento de cada una. */
export function bestHours(w,d,st,total){
  if(!d.cands.length)return '<p class="nt-why1">Ninguna hora de este día tiene luz y previsión para toda la ruta.</p>';
  return `<div class="wx-deps" role="group" aria-label="Viento por hora de salida">${d.cands.map(c=>
    `<button type="button" data-wx-try="${c.st}" aria-pressed="${st!==null&&Math.abs(st-c.st)<HOUR/2}"><b>${esc(w.hm(c.st))}</b><span><i class="wx-bar"><u style="width:${c.head/total*100}%;background:${w.kinds.cara}"></u><u style="width:${c.favor/total*100}%;background:${w.kinds.favor}"></u></i><small>${n0(c.head/1000)} km de cara · ${n0(c.favor/1000)} a favor</small></span><span><b class="${c.level?'nt-bad':''}">${val(c.gust,'')}</b><small>${c.level==='bad'?'peligro':c.level==='warn'?'aviso':'rachas'}${c.partial?' · parcial':''}</small></span>${d.best===c.st?tag(false):c.st===w.start?tag(true):''}</button>`).join('')}</div>`;
}
/** Cómo está el tiempo en la salida y, si lo hay, el motivo para no elegir esa hora. */
export function checkHtml(w,st){
  const c=w.check(st);
  return `<b>Salida ${esc(w.hm(st))}</b> · ${val(c.temp,' °C')} · viento ${val(c.wind,'')} · rachas ${val(c.gust,' km/h')} · lluvia ${val(c.pop,' %')}${c.text?`<strong class="is-${c.level}">${esc(c.text)}</strong>`:''}`;
}
export const insightHtml=(w,d)=>d.insight?`<p class="nt-why1">Si sales a las ${esc(w.hm(d.insight.st))}, ${d.insight.saveKm>=1?`te ahorras ${n0(d.insight.saveKm)} km de viento en contra`:`baja ${n0(d.insight.savePenalty)} km/h la media de viento de cara`}.</p>`:'';
