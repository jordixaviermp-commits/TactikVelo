// Intercambio TV1 entre la web y el campo Connect IQ. Solo se transfiere el plan
// elegido por el ciclista. Distancias en metros, tiempos en segundos.
import { fitPlanSchedule } from './fit.js';
import { gradeAt } from './lib/track.js';
const HEADER = 15, ROW = 13, MAX_ROWS = 73;
const enc = (n, w) => {
  if (!Number.isInteger(n) || n < 0 || n >= 36 ** w) throw Error('Plan fuera de los límites del campo');
  return n.toString(36).toUpperCase().padStart(w, '0');
};
const num = (s) => parseInt(s,36);
export function raceChecksum(text) {
  let sum = 0;
  for (const ch of text) sum = (sum * 31 + ch.charCodeAt(0)) % 46656;
  return enc(sum,3);
}
export function decodeRacePlan(code) {
  if (typeof code !== 'string' || !/^TV1[0-9A-Z]+$/.test(code) || code.length < HEADER+ROW*2+3 ||
      (code.length-HEADER-3)%ROW || code.length>HEADER+ROW*MAX_ROWS+3 || raceChecksum(code.slice(0,-3))!==code.slice(-3)) throw Error('Código de plan inválido o incompleto');
  const mode=code[3]==='C'?'central':code[3]==='S'?'slow':null;
  const lat=num(code.slice(4,9))/10000-90, lon=num(code.slice(9,14))/10000-180;
  if (!mode || Math.abs(lat)>90 || Math.abs(lon)>180 || code[14]!=='0') throw Error('Cabecera inválida');
  const rows=[];
  for(let i=HEADER;i<code.length-3;i+=ROW){
    const r={d:num(code.slice(i,i+4)),t:num(code.slice(i+4,i+8)),stop:num(code.slice(i+8,i+11)),w:num(code.slice(i+11,i+13))-1};
    const prev=rows.at(-1);
    if ((!prev && (r.d!==0 || r.t!==0 || r.stop!==0)) || (prev && (r.d<=prev.d || r.t<prev.t+prev.stop)) || r.w>1000) throw Error('Puntos de plan inválidos');
    rows.push(r);
  }
  if(rows.at(-1).stop || rows.at(-1).t<=0 || rows.at(-1).w!==-1) throw Error('Meta inválida');
  return {id:code.slice(-3),mode,lat,lon,rows,distance:rows.at(-1).d,total:rows.at(-1).t};
}
// Reducir el horario por error temporal máximo. Cada parada y los extremos
// sobreviven; se conservan llegada y salida sin repartir la parada en el tramo.
export function buildRacePlan(points, timeline, mode='central', {maxRows=MAX_ROWS}={}) {
  if (!['central','slow'].includes(mode)) throw Error('Elige plan central o conservador');
  if (!Number.isInteger(maxRows)||maxRows<2||maxRows>MAX_ROWS) throw Error('Límite de puntos inválido');
  const schedule=fitPlanSchedule(points,timeline,timeline,mode);
  const raw=[], finish=Math.round(schedule.points.at(-1).d);
  for(let i=0;i<schedule.points.length;i++){
    const position=schedule.points[i].d, d=Math.round(position), t=Math.round(schedule.tSec[i]);
    // Detectar la pareja llegada/salida ANTES de pasar a metros enteros.
    // Una muestra de GPS próxima puede redondear al metro de la parada.
    const hasStop=schedule.points[i+1]?.d===position;
    const stop=hasStop ? Math.round(schedule.tSec[++i])-t : 0;
    if(stop && (d===0 || d===finish)) throw Error('Una parada coincide con la salida o la meta al redondear a metros');
    const prev=raw.at(-1);
    if(!prev || d!==prev.d) raw.push({d,t,stop});
    else if(stop){
      // Si dos paradas comparten el mismo metro, conservar ambas duraciones
      // y la primera llegada. El tiempo total sigue siendo el del FIT.
      if(!prev.stop) prev.t=t;
      prev.stop+=stop;
    } else if(!prev.stop && d!==0) prev.t=t;
  }
  if(raw.length<2 || raw[0].d!==0 || raw[0].t!==0) throw Error('Ruta demasiado corta o incoherente');
  const kept=new Set([0,raw.length-1]);
  raw.forEach((r,i)=>{if(r.stop)kept.add(i);});
  if(kept.size>maxRows) throw Error('Demasiadas paradas para el campo Garmin');
  function errorBetween(a,b){
    let best={i:-1,error:0}; const A=raw[a],B=raw[b];
    for(let i=a+1;i<b;i++){
      const p=raw[i]; const estimate=A.t+A.stop+(B.t-A.t-A.stop)*(p.d-A.d)/(B.d-A.d);
      const error=Math.abs(estimate-p.t); if(error>best.error)best={i,error};
    } return best;
  }
  let error=0;
  while(true){
    const order=[...kept].sort((a,b)=>a-b); let worst={i:-1,error:0};
    for(let j=1;j<order.length;j++){const v=errorBetween(order[j-1],order[j]);if(v.error>worst.error)worst=v;}
    error=worst.error;
    if(error<=2 || kept.size>=maxRows || worst.i<0)break;
    kept.add(worst.i);
  }
  const order=[...kept].sort((a,b)=>a-b);
  const rows=order.map((i,j)=>{
    const r=raw[i], b=raw[order[j+1]];
    let w=-1;
    if(b && timeline.seg?.w && gradeAt(points,(r.d+b.d)/2,100)>-.03){
      let sum=0,weight=0;
      for(let k=1;k<points.length;k++){
        const a=points[k-1].d,z=points[k].d, len=Math.max(0,Math.min(z,b.d)-Math.max(a,r.d));
        if(len && z>a){const dt=(timeline.seg.dt[k-1]||0)*len/(z-a);sum+=timeline.seg.w[k-1]*dt;weight+=dt;}
      }
      if(weight>0)w=Math.min(1000,Math.max(0,Math.round(sum/weight)));
    }
    return {...r,w};
  });
  const head='TV1'+(mode==='central'?'C':'S')+enc(Math.round((points[0].lat+90)*10000),5)+enc(Math.round((points[0].lon+180)*10000),5)+'0';
  const body=head+rows.map(r=>enc(r.d,4)+enc(r.t,4)+enc(r.stop,3)+enc(r.w+1,2)).join('');
  const code=body+raceChecksum(body);
  return {...decodeRacePlan(code),code,maxError:Math.ceil(error+1),fullPoints:raw.length};
}
// Al pasar una parada se acredita la duración prevista completa; si está todavía
// en ella, únicamente el margen consumido desde la llegada. El reloj real sigue.
export function raceReference(plan,d,stopConsumed=0,stopIndex=-1){
  const rows=plan.rows; d=Math.max(0,Math.min(plan.distance,d));
  let i=0;while(i+1<rows.length && rows[i+1].d<=d)i++;
  const a=rows[i], b=rows[i+1];
  if(stopIndex>=0){const s=rows[stopIndex];return {t:s.t+Math.min(s.stop,Math.max(0,stopConsumed)),w:-1,next:s.d,stop:true};}
  if(!b)return {t:a.t,w:-1,next:a.d,stop:false};
  // En el instante de llegada al punto de parada aún no se acredita su tiempo.
  const t=d===a.d?a.t:a.t+a.stop+(b.t-a.t-a.stop)*(d-a.d)/(b.d-a.d);
  return {t,w:a.w,next:b.d,stop:false};
}
export function raceDeltaLabel(delta){
  if(!Number.isFinite(delta))return {value:'—',status:'SIN REFERENCIA',tone:'neutral'};
  const s=Math.round(delta),a=Math.abs(s),value=(s<0?'−':s>0?'+':'')+(a>=3600?Math.floor(a/3600)+':':'')+String(Math.floor(a/60)%60).padStart(2,'0')+':'+String(a%60).padStart(2,'0');
  return {value,status:s < -10?'ADELANTADO':s>10?'RETRASADO':'EN TIEMPO',tone:s < -10?'ahead':s>10?'behind':'neutral'};
}
