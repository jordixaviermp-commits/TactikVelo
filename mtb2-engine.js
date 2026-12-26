// Motor MTB 2.0 Opus: el cálculo del Motor Opus 5.6 corregido tramo a tramo (200 m) con lo aprendido de 86 salidas de
// montaña de UN ciclista, y promediado con el Motor MTB. Probado prediciendo cada salida solo con las anteriores y sin
// sus vatios (72 salidas): error típico 4,5 % y 4 de cada 5 dentro del 8,6 %; Opus 5.6, 5,5 %. No sabe cómo va otra persona.
import { paceTimeline, timeline } from './logic.js';
import { setLearningBase } from './lib/track.js';
import { motionStudy, matchGround } from './motion-engine.js';
import { mtbStudy } from './mtb-engine.js';
import { MODEL } from './mtb2-model.js';

const STEP=200, CODES='abtxsfde123456?';
export const ERROR80=.086;

export function mtb2Ratio(features) {
  let sum=MODEL.base;
  for(let node of MODEL.trees){
    while(Array.isArray(node))node=features[node[0]]<=node[1]?node[2]:node[3];
    sum+=node;
  }
  return Math.exp(sum);
}

/** Pendiente en una ventana de ±75 m, como en el entrenamiento. */
function slopes(points) {
  let lo=0,hi=0;
  return points.map((p,i)=>{
    while(p.d-points[lo].d>75)lo++;
    while(hi<points.length-1&&points[hi].d-p.d<75)hi++;
    return ((points[hi].es??points[hi].ele??0)-(points[lo].es??points[lo].ele??0))/Math.max(30,points[hi].d-points[lo].d);
  });
}

/**
 * Rasgos de cada tramo de 200 m. `ref`: horarios de Opus y MTB con el ritmo de referencia (Z2, o Competición si se
 * compite), que es con el que se entrenó. `ground`: [{d0,d1,k}] del mapa. Devuelve { rows, of } con el tramo de cada segmento.
 */
export function mtb2Features(points,{opus,mtb},ground,competing) {
  const slope=slopes(points),total=points.at(-1).d,ele=p=>p.es??p.ele??0;
  const codes=[...(ground||[])].sort((a,b)=>a.d0-b.d0);
  const rows=[],of=[];
  let row=null,g=0,climbed=0;
  for(let i=1;i<points.length;i++){
    const ds=points[i].d-points[i-1].d,m=(points[i].d+points[i-1].d)/2,id=Math.floor(m/STEP);
    while(g<codes.length-1&&codes[g].d1<=m)g++;
    const k=codes[g]&&m>=codes[g].d0&&m<=codes[g].d1?codes[g].k:'?';
    if(!row||row.id!==id){row={id,d:0,opus:0,mtb:0,up:0,dn:0,gmax:-9,gmin:9,ground:{},climbed,pos:m};rows.push(row);}
    const dz=ele(points[i])-ele(points[i-1]);
    if(dz>0){row.up+=dz;climbed+=dz;}else row.dn-=dz;
    row.d+=ds;row.opus+=opus.seg.dt[i-1]/1000;row.mtb+=mtb.seg.dt[i-1]/1000;
    row.gmax=Math.max(row.gmax,slope[i]);row.gmin=Math.min(row.gmin,slope[i]);
    row.ground[k]=(row.ground[k]||0)+ds;
    of.push(row);
  }
  const used=rows.filter(r=>r.d>30&&r.opus>2),km=total/1000,density=climbed/km;
  used.forEach((r,n)=>{
    const near=used[n+1]||r,back=used[n-1]||r,all=Object.values(r.ground).reduce((a,b)=>a+b,0)||1;
    r.features=[(r.up-r.dn)/r.d,r.gmax,r.gmin,r.up/r.d,r.dn/r.d,(near.up-near.dn)/Math.max(30,near.d),(back.up-back.dn)/Math.max(30,back.d),
      r.opus/r.d,r.mtb/r.d,r.pos/1000,r.pos/1000/km,r.climbed,km,density,competing?1:0,...[...CODES].map(c=>(r.ground[c]||0)/all)];
  });
  return {rows,of};
}

/** Horario de Opus con la duración de cada segmento corregida; las paradas se quedan donde estaban. */
function retimed(tl,dt) {
  const stops=tl.t.dw||[],t=new Float64Array(dt.length+1);
  let moving=0,stopped=0,k=0;
  for(let i=0;i<dt.length;i++){
    while(k<stops.length&&stops[k].j<=i)stopped+=stops[k++].ms;
    moving+=dt[i];
    t[i+1]=moving+stopped;
  }
  if(stops.length)t.dw=stops;
  return {...tl,t,total:t.at(-1),moving,seg:{...tl.seg,dt},movingAt:undefined};
}

const ratios=new WeakMap(); // la corrección no depende de la hora de salida ni del viento

export function mtb2Study({points,tl,pace,stops=[],surfaces=[],ground=null,forest,quality=[],samples=[],response=null,start=0,hasEle=true,noise=0}={}) {
  if(pace?.profile!=='mtb'||!tl)return null;
  const own=motionStudy({points,pace,stops,surfaces,ground,forest,samples,response,start,hasEle,noise});
  const climb=mtbStudy({points,tl,pace,surfaces,quality,hasEle,noise});
  if(!own||!climb)return null;
  const competing=pace.goal?pace.goal==='competir':pace.intent==='race';
  const base={profile:'mtb',terrain:'mtb',rider:pace.rider,bike:pace.bike,ftp:pace.ftp,intent:competing?'race':'z2',drift:{on:false},refillMin:0,stopMin:0};
  const key=JSON.stringify([base,competing,noise,hasEle,surfaces,ground,quality]);
  let saved=ratios.get(points);
  if(saved?.key!==key){
    const opus=motionStudy({points,pace:base,surfaces,ground,hasEle,noise});
    const plain=timeline(points,paceTimeline(base,[],{surfaces}));
    const mtb=mtbStudy({points,tl:plain,pace:base,surfaces,quality,hasEle,noise});
    if(!opus||!mtb)return null;
    const {rows,of}=mtb2Features(points,{opus:opus.timeline,mtb:mtb.timeline},ground,competing);
    const fixes=new Map(rows.map(row=>[row,row.features?mtb2Ratio(row.features):1]));
    saved={key,fix:Float64Array.from(of,row=>fixes.get(row))};
    ratios.set(points,saved);
  }
  // Mitad lo aprendido sobre Opus, mitad la media de Opus y MTB.
  const mine=own.timeline.seg.dt,other=climb.timeline.seg.dt;
  const dt=Float64Array.from(mine,(x,i)=>x*(.5*saved.fix[i]+.25)+.25*other[i]);
  const result=retimed(own.timeline,dt);
  // El modelo fijo y Opus sin historial son la base de MTB 2.0. Solo se
  // personaliza la cuarta parte procedente del horario de montaña.
  const neutral=climb.timeline.seg.unlearnedDt;
  if(neutral)setLearningBase(result.seg,Float64Array.from(mine,(x,i)=>x*(.5*saved.fix[i]+.25)+.25*neutral[i]));
  return {timeline:result,opus:own,mtb:climb,competing,margin:result.moving*ERROR80};
}
