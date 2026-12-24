// Fila desplegable de un motor, en «Actualiza tu estrategia» y en Ruta → Motor y precisión. Todos comparten formato:
// cerrada basta para comparar (duración, diferencia, llegada y motivo); abierta explica el tiempo.
import { clock, delta } from './analytics.js';

const n=x=>Math.round(x).toLocaleString('es-ES');
const same=diff=>Math.round(diff/1000)===0;
/** Minutos entre dos duraciones, tal como se ven: la diferencia entre las dos horas de llegada mostradas. */
export const minuteGap=(from,to)=>Math.round(to/60000)-Math.round(from/60000);

/** `total` y `base`: duración del motor y del que sirve de referencia (el Central si no se indica otro), en ms.
 *  `reference`: texto que sustituye a la diferencia en el motor de referencia.
 *  `tag`: papel en el plan (Elegido, Automático). `mark`: otra etiqueta, como Recomendado. */
export function engineFold({sec,name,tag='',mark='',total,base,reference=sec==='central-study'?'referencia':'',arrival,extra='',why='',open=false,body}) {
  const minutes=minuteGap(base,total);
  const change=reference||(same(total-base)?'igual':minutes?(minutes>0?'+':'−')+Math.abs(minutes)+' min':'casi igual');
  return `<details class="planner-detail engine-fold${tag?' is-active':''}" data-sec="${sec}" ${open?'open':''}>
    <summary><b>${name}${tag?` <em>${tag}</em>`:''}${mark?` <em>${mark}</em>`:''}</b><small class="planner-note">${clock(total)} · ${change} · llega ${arrival(total)}${extra.replaceAll(' ','&nbsp;')}</small><span>Detalles</span>${why?`<small class="engine-why">${why}</small>`:''}</summary>
    <div class="precision-body">${body}</div></details>`;
}

/** Tabla frente al Central. `load`: {kJ,np}, o null si no hay potencia prevista. */
export function engineTable({name,total,base,arrival,load,baseLoad}) {
  const row=(label,a,b)=>`<tr><th scope="row">${label}</th><td class="num">${a}</td><td class="num">${b}</td></tr>`;
  const value=(l,key,unit)=>Number.isFinite(l?.[key])?n(l[key])+' '+unit:'—';
  return `<table class="precision-table"><thead><tr><th>Estimación</th><th>Central</th><th>${name.replace(/ (?=\d)/,'&nbsp;')}</th></tr></thead><tbody>
      ${row('Duración',clock(base),clock(total))}
      ${row('Llegada',arrival(base),arrival(total))}
      ${row('Trabajo',value(baseLoad,'kJ','kJ'),value(load,'kJ','kJ'))}
      ${row('Potencia NP',value(baseLoad,'np','W'),value(load,'np','W'))}
      </tbody></table>
      <p class="hint">${same(total-base)?'Misma duración que el Central':delta(total-base)+' frente al Central'}.</p>`;
}
