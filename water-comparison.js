import { fluidRange, waterCoverage, distAtTime } from './logic.js';

export const WATER_SWEAT = {low:'Baja',mediumLow:'Media-baja',normal:'Media',mediumHigh:'Media-alta',high:'Alta'};

export function waterScenarios({total,options,refills=[],picks=[],points,times,temp=null,sweat='normal'}) {
  if(!Number.isFinite(total)||total<=0||!Number.isFinite(options?.mlh)||options.mlh<=0 ||
     !points?.length||times?.length!==points.length)return null;
  const rate=options.mlh, range=fluidRange(temp,sweat);
  const start=(options.bottles||[]).filter(b=>!(b.pickMs>0)).reduce((sum,b)=>sum+b.ml0,0);
  // La carga y las paradas se mantienen fijas para aislar el efecto del consumo.
  const rates=range
    ? [range.lo, Math.round((range.lo+range.mid)/2),range.mid,Math.round((range.mid+range.hi)/2),range.hi]
    : [rate,Math.ceil(rate*11/10),Math.ceil(rate*12/10)];
  const cutoff=ms=>ms===null?null:{ms,d:distAtTime(points,times,ms)};
  const supplies=[...refills,...picks].filter(q=>q.ms>0&&q.ms<total&&!q.unavailable).sort((a,b)=>a.ms-b.ms);
  const rows=[...new Set([...rates,rate])].sort((a,b)=>a-b).map(mlh=>{
    const v=waterCoverage(total,{...options,mlh},refills,picks);
    const confirmed=cutoff(v.confirmedRunOut), planned=cutoff(v.runOut);
    const next=supplies.find(q=>q.confirmed&&q.ms>(confirmed?.ms??total));
    const pending=supplies.filter(q=>!q.confirmed&&q.ms<=(confirmed?.ms??total));
    return {mlh,state:v.state,over:v.over,confirmed,planned,need:mlh*total/3600000,
      initialMs:start*3600000/mlh, next:next?.d??null, pending:pending.map(q=>q.d)};
  });
  return {rate,range,rows,total,start,temp,sweat,hasPending:supplies.some(q=>!q.confirmed)};
}

export function waterPanel(data,{selected,official=false,manual=false,stale=false,automatic=false}={}) {
  if(!data)return '<p class="hint">Faltan datos de la ruta para calcular la autonomía.</p>';
  const {rate,range,rows,total,start,temp,sweat,hasPending}=data;
  const row=rows.find(r=>r.mlh===selected)||rows.find(r=>r.mlh===rate);
  const testing=row.mlh!==rate;
  const fmt=(n,d=1)=>n.toLocaleString('es-ES',{maximumFractionDigits:d});
  const km=d=>fmt(Math.floor(d/100+1e-8)/10);
  const time=ms=>{
    const mins=Math.floor(ms/60000+1e-8);
    return mins<1&&ms>0?'&lt;1 min':mins<60?mins+' min':Math.floor(mins/60)+' h '+String(mins%60).padStart(2,'0')+' min';
  };
  const cell=(r,c)=>r.over?'—':c===null?'Meta':c.ms===0?'Sin agua':km(c.d)+' km';
  const notice=()=>{
    if(row.over)return ['bad','Capacidad superada','Hay más bidones de salida que espacios disponibles. Revisa la carga antes de calcular la autonomía.'];
    if(row.state==='deficit'&&row.planned&&(!row.confirmed||row.planned.ms<row.confirmed.ms)){
      return ['bad','Falta agua en el km '+km(row.planned.d),'Revisa los bidones de sustitución. La carga prevista deja un tramo sin cubrir.'];
    }
    if(row.confirmed===null){
      const direct=row.initialMs+0.001>=total;
      const title=direct?'Alcanza sin recargar':'Alcanza con las paradas confirmadas';
      if(!range)return ['review',title+' en esta simulación','Comprueba la temperatura y el consumo previsto antes de salir.'];
      if(direct&&Math.abs(row.initialMs-total)<0.001)return ['review','Llegada sin margen de agua','Lo previsto al salir se agotaría justo en meta sin recargas. Prevé una alternativa.'];
      return ['ok',title,direct?'El agua de salida cubre el consumo simulado.':'Comprueba que los puntos siguen operativos y el agua es potable.'];
    }
    const stop=row.confirmed;
    const title=stop.ms===0?'Sin agua al salir':`Agua hasta el km ${km(stop.d)} · ${time(stop.ms)}`;
    if(row.state==='pending'){
      const places=[...new Set(row.pending.map(d=>fmt(d/1000)))];
      return ['review',title,'El plan depende de agua sin verificar. '+(places.length?'Revisa '+(places.length===1?'el km ':'los km ')+places.join(' · ')+'. ':'')+'Si falta agua, cambia la ruta o aplázala.'];
    }
    const gap=row.next!==null?`El siguiente suministro confirmado está en el km ${fmt(row.next/1000)}. `:'';
    const action=stop.ms===0?'Revisa lo que llevas al salir.':`Prevé agua potable antes del km ${km(stop.d)} o lleva más agua desde la salida.`;
    return ['bad',title,gap+action+' Si no puedes cubrir el tramo, cambia la ruta o aplázala.'];
  };
  const [level,title,advice]=notice();
  const higher=rows.at(-1);
  const stress=row.state==='covered'&&higher.mlh>row.mlh&&higher.confirmed;
  const rateField=official?'':`<label class="wa-input"><span>Plan · ml/h</span><input type="number" inputmode="numeric" min="200" max="1500" step="1" data-fuel="mlh" value="${Math.round(rate)}"></label>`;
  const condition=range?`${fmt(temp)} °C de media · intervalo orientativo de <b>${range.lo}–${range.hi} ml/h</b>`:
    (stale?'Previsión guardada o incompleta.':'Sin previsión de temperatura.')+' Comparamos el plan con un consumo un 10 % y un 20 % mayor.';
  return `<section class="wa-panel" aria-label="Autonomía de agua">
    <div class="wa-head"><strong>Autonomía de agua</strong><span>${official?'Modo oficial':'Bidones'}</span></div>
    <div class="wa-settings">${rateField}<label class="wa-input"><span>Sudoración habitual</span><select data-water-sweat>${Object.entries(WATER_SWEAT).map(([v,label])=>`<option value="${v}" ${sweat===v?'selected':''}>${label}</option>`).join('')}</select></label></div>
    <div class="wa-info">${condition}${!range&&!manual?' La cifra de partida es provisional.':manual&&range?' El plan conserva tu valor manual.':''}</div>
    <div class="wa-strip"><div>Al salir<b>${fmt(start/1000,3)} L</b></div><div>Sin recargar<b>${row.over?'—':time(row.initialMs)}</b></div><div>Duración<b>${time(total)}</b></div></div>
    <div class="wa-result wa-${level}" role="status"><div>${testing?'Simulación':'Tu plan'} · ${row.mlh} ml/h</div><strong>${title}</strong><p>${advice}</p>${stress?`<p>Con ${higher.mlh} ml/h, el agua confirmada se agotaría en el km ${km(higher.confirmed.d)}.</p>`:''}</div>
    <div class="wa-how">Elige una fila para comparar sin cambiar tu plan.</div>
    <table class="wa-table" aria-label="Autonomía según el consumo"><thead><tr><th scope="col">ml/h</th><th scope="col">Total</th><th scope="col">Agua confirmada</th>${hasPending?'<th scope="col">Con pendientes</th>':''}</tr></thead>
      <tbody>${rows.map(r=>`<tr data-water-row="${r.mlh}" class="${r.mlh===row.mlh?'wa-chosen':''}"><th scope="row"><button type="button" class="wa-rate" data-act="water-preview" data-v="${r.mlh}" aria-pressed="${r.mlh===row.mlh}" aria-label="Comparar ${r.mlh} ml/h${r.mlh===rate?', plan actual':''}">${r.mlh}${r.mlh===rate?'<small>Plan</small>':''}</button></th><td>${fmt(r.need/1000,2)} L</td><td class="${r.over||r.confirmed?'wa-cut':''}">${cell(r,r.confirmed)}</td>${hasPending?`<td class="wa-uncertain">${cell(r,r.planned)}</td>`:''}</tr>`).join('')}</tbody>
    </table>
    <p class="wa-note">Los km marcan el primer punto donde faltaría agua, con el tiempo conservador y las paradas actuales.${hasPending?' La última columna supone que funcionan los puntos pendientes.':''}</p>
    ${testing?`<div class="wa-actions">${range?`<button type="button" class="btn primary" data-act="water-apply" data-v="${row.mlh}">Usar ${row.mlh} ml/h</button>`:''}<button type="button" class="btn" data-act="water-preview" data-v="${rate}">Volver al plan</button></div>${range&&automatic?'<p class="wa-note">Al aplicar, se recalculan los bidones o las paradas automáticas.</p>':''}`:''}
    ${manual&&!official?'<button type="button" class="linkbtn wa-auto" data-act="fluid-auto">Volver al cálculo automático</button>':''}
    <p class="wa-caution">Estimación logística. No reduzcas lo que bebes para que cuadre el recorrido ni fuerces una cantidad. Deja margen para imprevistos.</p>
  </section>`;
}
