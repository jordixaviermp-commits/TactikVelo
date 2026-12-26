// Análisis de la salida: el trabajo en kJ, el motor que calcula el plan y cuánto fiarse. Es la segunda pestaña de Ruta (ruta.js).
// Los números llegan hechos: `work-plan.js` estudia el trabajo y app.js añade el motor y la confianza. Aquí solo se explican.
import {numberKm} from './en-ruta-view.js';
import {workAt} from './work-plan.js';
import {n0,n1,esc,plural,act,info,group,edit} from './sheet-rows.js';

const two=v=>v.toLocaleString('es-ES',{minimumFractionDigits:2,maximumFractionDigits:2});
const kj=n=>(n>0&&n<.1?'&lt;0,1':n1(n))+' kJ';
const span=ms=>{const s=Math.round(ms/1000),m=Math.round(ms/60000);return s<60?s+' s':m>=60?Math.floor(m/60)+' h '+String(m%60).padStart(2,'0')+' min':m+' min'};
const signed=(n,fmt)=>(n<0?'−':n>0?'+':'')+fmt(Math.abs(n));
const stretch=s=>'km '+numberKm(s.a)+'–'+numberKm(s.b);
const cost=c=>signed(c.ms,span)+' · '+signed(c.kj,kj);
const matters=c=>c&&(Math.abs(c.ms)>=500||Math.abs(c.kj)>=.5);

/** Horas × IF² × 100: el mismo cálculo que el TSS. */
export const stress=load=>load?.if>0?load.movingMs/3600000*load.if*load.if*100:null;
/** Qué clase de esfuerzo es ese factor de intensidad, para una salida entera. */
export const effortName=f=>f<.65?'suave':f<.75?'de fondo':f<.85?'de resistencia':f<.95?'de tempo':f<=1.05?'de umbral':'por encima del umbral';

/** Trabajo acumulado frente al Conservador y al objetivo, con la misma escala de kJ para las tres líneas. */
export function workChart({curve,long,budget,last,label},total){
  const high=Math.max(curve.total,long?.total||0,budget,1),x=d=>+(400*d/total).toFixed(2),y=k=>+(110-k*104/high).toFixed(2);
  const path=c=>Array.from({length:161},(_,i)=>{const d=total*i/160;return (i?'L':'M')+x(d)+' '+y(workAt(c,d))}).join('');
  const route=path(curve);
  return `<figure class="ax-chart"><figcaption><b>Trabajo acumulado</b><span>${kj(high)}</span></figcaption>
    <svg role="img" aria-label="Trabajo acumulado por distancia. ${esc(label)} de ${n1(curve.total)} kJ${long?' y Conservador de '+n1(long.total)+' kJ':''}." viewBox="0 0 400 112" preserveAspectRatio="none">
      <path d="M0 6H400M0 58H400M0 110H400M100 6V110M200 6V110M300 6V110" fill="none" stroke="var(--line)"/>
      ${last?`<rect x="${x(last.start)}" width="${x(last.end-last.start)}" y="6" height="104" fill="var(--accent-2)"/>`:''}
      <path d="${route}L400 110H0Z" fill="var(--volt)" fill-opacity=".4"/><path d="${route}" fill="none" stroke="var(--navy)" stroke-width="2.5" vector-effect="non-scaling-stroke"/>
      ${long?`<path d="${path(long)}" fill="none" stroke="var(--meteo)" stroke-width="2" stroke-dasharray="6 3" vector-effect="non-scaling-stroke"/>`:''}
      <path d="M0 ${y(budget)}H400" stroke="var(--warn)" stroke-width="2" stroke-dasharray="2 4" vector-effect="non-scaling-stroke"/></svg>
    <div class="ax-axis"><span>0 km</span><span>${numberKm(total/2)} km</span><span>${numberKm(total)} km</span></div>
    <div class="ax-key"><span>${esc(label)}</span>${long?'<span class="is-long">Conservador</span>':''}<span class="is-goal">Objetivo</span>${last?'<span class="is-last">Última subida</span>':''}</div></figure>`;
}

/** Trabajo y carga. `A`: datos del análisis; `sel`: sector abierto. */
export function workHtml(A,{total,sel}){
  const {load:L,study:w}=A;
  if(!w||!L)return '<p class="rm-empty">Trabajo sin estimar: falta la potencia por tramo para calcular los kJ.</p>';
  const own=A.config.budget>0,over=w.margin<-.001,slowOver=w.long&&w.long.total+w.slowProtection>w.budget+.001,f=A.ftp?L.if:null,points=stress(A.ftp?L:null);
  const alt=(a,name)=>{
    if(!a)return '';
    const c={ms:a.total-A.total,kj:a.curve.total-w.curve.total},lack=c.kj-w.margin;
    return matters(c)?info(`${name}<small>${a.pFlat} W en llano · ${a.pClimb} W en subida</small>`,`${cost(c)}<small class="rt-sub">${span(a.total)} · ${kj(a.curve.total)}${own?' · '+(lack>.001?'faltan '+kj(lack):'dentro del objetivo'):''}</small>`):'';
  };
  const ways=alt(w.saving,'Con menos potencia')+alt(w.faster,'Con más potencia'),hot=w.peak.perKm||1;
  return `<div class="rt-three"><div><b>${n0(L.kJ)}</b><small>kJ de trabajo</small></div><div><b>${f==null?'—':two(f)}</b><small>intensidad (IF)</small></div><div><b>${n0(L.np)} W</b><small>normalizada (NP)</small></div></div>`
    +(f==null?'':`<p class="nt-why1">Salida ${effortName(f)}: la normalizada es el ${n0(f*100)} % de tu FTP de ${n0(A.ftp)} W${A.ftpSure?'':', que está sin confirmar'}.</p>`)
    +edit(info('Potencia media',n0(L.avgW)+' W'),info('Variabilidad <small>Normalizada entre media</small>',two(L.np/Math.max(1,L.avgW))),points==null?'':info('Carga <small>Horas × IF² × 100, como el TSS</small>',n0(points)),
      info('Trabajo por hora',n0(L.kJ/L.movingMs*3600000)+' kJ/h'),info('Trabajo por km',n1(w.curve.total*1000/total)+' kJ/km'),A.ftp&&!A.ftpSure?act('Tu FTP','Confirmar',{'data-nt-cross':'ritmo:vatios'}):A.ftp?'':act('Tu FTP','Ponerlo',{'data-nt-cross':'ritmo:vatios'},'Sin él no hay IF ni carga'))
    +group('Reparto del trabajo',w.long?`Conservador, ${kj(w.long.total)}`:'')+workChart(w,total)
    +group(own?'Objetivo':'Objetivo automático',kj(w.budget),'objetivo-kj')
    +`<p class="nt-why1${over?' nt-bad':''}">${over?`Faltan ${kj(-w.margin)} para cubrir el ${esc(w.plan)} y su reserva.`:w.margin>.001?`Quedan ${kj(w.margin)} de margen en el ${esc(w.plan)}.`:`El ${esc(w.plan)} encaja sin margen adicional.`}${w.long?slowOver?` El Conservador lo supera en ${kj(w.long.total+w.slowProtection-w.budget)}.`:' El Conservador también encaja.':''}</p>`
    +edit(w.last?info(`Última subida · ${stretch({a:w.last.start,b:w.last.end})}`,`${kj(w.finalCost)}<small class="rt-sub">${w.atFoot>=0?'al pie quedan '+kj(w.atFoot):'el objetivo se supera antes del pie'}</small>`,w.atFoot<0):'',
      w.last?info('Reserva para esa subida',`${kj(w.reserve)}<small class="rt-sub">${A.config.reserve>0?w.reserve<w.finalCost?'elegida; se mantiene el coste completo':'elegida; el exceso queda como margen':'automática'}</small>`):A.config.reserve>0?info('Reserva','Sin aplicar<small class="rt-sub">no hay subida final</small>'):'',
      act('Objetivo y reserva','Cambiar',{'data-nt-link':'f-trabajo'},'En Nutrición, porque de ellos salen los avisos por kJ'),A.meals?act('Tomas del plan',A.meals,{'data-nt-link':'f-tomas'}):'')
    +(ways?group('Si cambias el ritmo','hasta un 5 %')+edit(ways)+(w.best?`<p class="nt-why1"><b>Donde más rinde apretar: ${stretch(w.best)}.</b> Ganas ${span(-w.best.faster.ms)} por ${kj(w.best.faster.kj)} más.${own?w.best.faster.kj>w.margin+.001?' No cabe en el margen.':' Cabe en el objetivo.':''}</p>`:'')
      +`<p class="nt-why1">Cambia el llano y las subidas; las bajadas, los senderos y lo que queda desde el último puerto se mantienen. El aumento no pasa de tu FTP. Se compara con el ${esc(w.plan)}, que no cambia.</p>`:'<p class="nt-why1">Sin tramos ajustables con los límites de este perfil.</p>')
    +group('Por tramos',`el más intenso, ${n1(w.peak.perKm)} kJ/km`,'tramos-kj')
    +w.sectors.map((s,i)=>{
      const id='s'+i,on=sel===id,name=s.climb?'Subida '+s.climb:stretch(s);
      return `<button type="button" class="rm-point ax-sector" data-nt-pick="${id}" aria-expanded="${on}"><span class="rm-number">${numberKm(s.a)}</span><span class="rm-label"><span><b>${name}${s===w.peak?' <em class="nt-tag">Más intenso</em>':''}</b><span class="rm-water-note">${n1(s.perKm)} kJ/km · ${span(s.ms)}${s.climb?' · '+stretch(s):''}</span><i class="ax-bar"><u style="width:${(100*s.perKm/hot).toFixed(1)}%"></u></i></span></span><strong>${n0(s.kj)} kJ</strong></button>`
        +(on?`<div class="rm-detail nt-detail">${edit(info('Parte del total',n0(100*s.kj/(w.curve.total||1))+' %'),info('Acumulado al terminarlo',kj(s.accumulated)),s.slow!=null?info('Con el Conservador',kj(s.slow)):'',s.protected?'':(matters(s.saving)?info('Con menos potencia',cost(s.saving)):'')+(matters(s.faster)?info('Con más potencia',cost(s.faster)):''))}<p class="nt-why1">${s.protected?'Desde el último puerto el ritmo se protege hasta la meta.':matters(s.saving)||matters(s.faster)?'Variación de hasta un 5 % solo en este tramo.':'Se mantiene el ritmo del plan.'}</p></div>`:'');
    }).join('')
    +`<details class="nt-adv" data-nt-open="kj" ${A.opened?.has('kj')?'open':''}><summary><span><b>Cómo se calculan los kJ</b><small>Potencia por tiempo, tramo a tramo</small></span></summary><div class="nt-why1">${L.energy?`<p>Los kJ llevan un ${L.energy>1?'+':'−'}${Math.round(Math.abs(L.energy-1)*100)} % aprendido de tus salidas con potenciómetro. Las horas y los vatios no cambian.</p>`:''}<p>Se suma el trabajo al pedalear con la potencia y el tiempo de cada tramo, según el ritmo, el perfil, el firme y el viento previsto. Un minuto a 300 W son 18 kJ.</p><p>El Garmin usa el potenciómetro. Las paradas y las bajadas a 0 W no suman kJ, aunque el pulso siga alto. Si se pierde la señal, el trabajo se muestra como parcial.</p></div></details>`;
}

/** El motor del plan, por qué da ese horario y la comparación con los demás. */
export const engineHtml=A=>group('Motor de tu plan',esc(A.engine),'motor')
  +(A.auto?'<p class="nt-why1">En automático, el '+A.autoName+' marca las horas y el Conservador, sobre ese mismo horario, calcula el agua y la comida para que no falten si vas más lento.</p>':'')
  +`<div class="ru-folds">${A.engines}</div>`+edit(act('Comparar motores','Abrir',{'data-act':'step-compare'},'Con tu ruta y su diferencia en minutos'),act('Cambiar de motor',esc(A.engine),{'data-nt-link':'!engine'}))
  +(A.pinned?group('Plan A','guardado en esta sesión')+edit(info('Plan A',A.pinned.total+`<small class="rt-sub">${A.pinned.work}</small>`),info('Ahora',A.pinned.now+`<small class="rt-sub">${A.pinned.change}</small>`),act('Plan A','Quitar',{'data-act':'precision-unpin'})):group('Plan A','para comparar después'))
  +edit(act(A.pinned?'Fijar otro plan A':'Fijar este horario como plan A','Fijar',{'data-act':'precision-pin'},A.pinned?'':'Cambia lo que quieras y verás la diferencia. No modifica la ruta'))+A.fit;

/** Dónde se arregla cada dato. */
const FIX={surface:{'data-ru-go':'firme'},elevation:{'data-ru-go':'altitud'},weather:{'data-nt-cross':'tiempo:horas'},pace:{'data-nt-cross':'ritmo:vatios'},rides:{'data-act':'step-trust'}};
/** Cuánto fiarse del horario y qué falta para que mejore. */
export function trustHtml(A){
  const t=A.trust,q=A.quality,ready=t.items.filter(i=>i.ok).length;
  return `<div class="ax-trust is-${t.level}"><b>Confianza ${t.level}</b><span>${ready} de ${t.items.length} datos listos</span><i aria-hidden="true">${t.items.map(i=>`<u class="${i.ok?'is-ok':''}"></u>`).join('')}</i></div>`
    +`<p class="nt-why1">${esc(t.path||'Están todos los datos que mejoran el cálculo.')} Mide la calidad de los datos: no garantiza la hora de llegada.</p>`
    +t.items.map(i=>`<div class="ax-item${i.ok?' is-ok':''}" data-confidence="${i.key}"><span><b>${i.name}</b> <em class="nt-tag">${i.ok?'✓ ':''}${esc(i.state)}</em><small>${esc(i.have)} ${esc(i.gives)}</small></span>${i.ok?'':`<button type="button" class="tv-action" ${Object.entries(FIX[i.key]).map(([k,v])=>`${k}="${v}"`).join(' ')} aria-label="${i.key==='rides'?'Añadir salidas':'Revisar: '+i.name}">${i.key==='rides'?'Añadir':'Revisar'}</button>`}</div>`).join('')
    +edit(act('Cómo mejorarla','Ver los pasos',{'data-act':'step-trust'}))
    +(q?group('Calidad por tramos',`${n0(q.high*100)} % con datos de calidad alta`,'calidad')
      +`<div class="ru-bar" role="img" aria-label="Precisión de los datos a lo largo de la ruta">${q.levels.map(l=>`<i style="flex:${Math.max(.001,l.share)};background:${l.color}"></i>`).join('')}</div><p class="ru-key">${q.levels.map(l=>`<span><i style="background:${l.color}"></i>${l.name} · ${plural(l.n,'tramo','tramos')}</span>`).join('')}</p>`
      +edit(info('Horquilla orientativa',`${q.lower} – ${q.upper}`),act('Mapa de precisión','Ver',{'data-act':'precision-map'}))
      +`<details class="nt-adv" data-nt-open="doubt" ${A.opened?.has('doubt')?'open':''}><summary><span><b>Tramos con incertidumbre</b><small>${q.doubts.length} de ${q.n}</small></span></summary>${q.doubts.slice(0,20).map(d=>info(stretch(d),`<small class="rt-sub">${esc(d.why)}</small>`)).join('')||'<p class="nt-why1">Sin incidencias de calidad detectadas.</p>'}</details>`
      +`<details class="nt-adv" data-nt-open="fork" ${A.opened?.has('fork')?'open':''}><summary><span><b>De dónde sale la horquilla</b><small>${esc(q.checked)}</small></span></summary><div class="nt-why1">${q.notes.map(n=>`<p>${n}</p>`).join('')}</div></details>`:'');
}
export const PARTS=[['trabajo','Trabajo'],['motor','Motor'],['confianza','Confianza']];
