// Viento de AROME (Météo-France, 2,5 km) para las horas y los puntos en que la previsión de Open-Meteo no lo usa.
// Open-Meteo ya lo aplica por su cuenta desde la latitud 42,10. Más al sur usa ICON. AROME no tiene datos por debajo de la 38 ni al oeste de la −8.
const HOUR=3600000, HORIZON=51*HOUR, BLEND=3;
const AREA={south:38,north:42.1,west:-8,east:4.6};

const inside=p=>p.lat>=AREA.south&&p.lat<AREA.north&&p.lon>=AREA.west&&p.lon<=AREA.east;
/** Índices de los puntos que se consultan. */
export const aromePoints=samples=>samples.flatMap((p,i)=>inside(p)?[i]:[]);

/** Misma ventana de días que la previsión. Vacía si no hay puntos en la zona o AROME aún no llega a esa fecha. */
export function aromeUrl(samples,fromMs,toMs,now=Date.now()) {
  const points=aromePoints(samples).map(i=>samples[i]);
  if(!points.length||fromMs>now+HORIZON||toMs<now)return '';
  const day=t=>new Date(t).toISOString().slice(0,10);
  return 'https://api.open-meteo.com/v1/forecast?'+new URLSearchParams({
    latitude:points.map(p=>p.lat.toFixed(3)).join(','),longitude:points.map(p=>p.lon.toFixed(3)).join(','),
    hourly:'wind_speed_10m,wind_direction_10m,wind_gusts_10m',models:'meteofrance_arome_france',
    wind_speed_unit:'kmh',timezone:'GMT',timeformat:'unixtime',start_date:day(fromMs-HOUR),end_date:day(toMs+HOUR)});
}

const rad=d=>d*Math.PI/180;
/** Media de dos vientos como vectores, para que entre 350° y 10° no salga 180°. */
function mix(a,b,w) {
  if(w>=1)return b;
  const x=(1-w)*a.speed*Math.sin(rad(a.dir))+w*b.speed*Math.sin(rad(b.dir)),y=(1-w)*a.speed*Math.cos(rad(a.dir))+w*b.speed*Math.cos(rad(b.dir));
  return {speed:Math.hypot(x,y),dir:(Math.atan2(x,y)*180/Math.PI+360)%360};
}
function mergeHourly(h,extra) {
  const at=new Map((extra?.time||[]).map((t,k)=>[t,k]));
  const wind=h.time.map(t=>{
    const k=at.get(t),speed=extra?.wind_speed_10m?.[k],dir=extra?.wind_direction_10m?.[k],gust=extra?.wind_gusts_10m?.[k];
    return Number.isFinite(speed)&&speed>=0&&Number.isFinite(dir)?{speed,dir,gust:Number.isFinite(gust)&&gust>=0?gust:null}:null;
  });
  if(!wind.some(Boolean))return null;
  const out={...h,wind_speed_10m:[...(h.wind_speed_10m||[])],wind_direction_10m:[...(h.wind_direction_10m||[])],wind_gusts_10m:[...(h.wind_gusts_10m||[])],arome:h.time.map(()=>0)};
  wind.forEach((b,k)=>{
    if(!b)return;
    // Donde AROME se acaba se pasa a la previsión general en tres horas, sin salto.
    let left=1;while(left<=BLEND&&k+left<wind.length&&wind[k+left])left++;
    const ends=k+left<wind.length&&!wind[k+left];
    const a={speed:h.wind_speed_10m?.[k],dir:h.wind_direction_10m?.[k]},known=Number.isFinite(a.speed)&&Number.isFinite(a.dir);
    const w=ends&&known?Math.min(1,left/(BLEND+1)):1,m=mix(a,b,w),old=h.wind_gusts_10m?.[k];
    out.wind_speed_10m[k]=m.speed;out.wind_direction_10m[k]=m.dir;out.arome[k]=w;
    const gust=b.gust===null?old:Number.isFinite(old)?old+(b.gust-old)*w:b.gust;
    if(Number.isFinite(gust))out.wind_gusts_10m[k]=Math.max(gust,m.speed);
  });
  return out;
}
/** Previsión con el viento de AROME donde lo hay. Si la respuesta no sirve, devuelve la previsión sin tocar. */
export function withArome(json,extra,samples) {
  const index=aromePoints(samples),more=Array.isArray(extra)?extra:[extra],list=Array.isArray(json)?json:[json];
  if(!index.length||more.length!==index.length||list.length!==samples.length)return json;
  const out=[...list];let used=false;
  index.forEach((i,k)=>{
    if(!list[i]?.hourly?.time?.length)return;
    const hourly=mergeHourly(list[i].hourly,more[k]?.hourly);
    if(hourly){out[i]={...list[i],hourly};used=true;}
  });
  return used?(Array.isArray(json)?out:out[0]):json;
}
/** Parte de los puntos de la ruta que, a su hora de paso, llevan viento de AROME. */
export function aromeShare(json,rows) {
  if(!json||!rows?.length)return 0;
  const list=Array.isArray(json)?json:[json];
  return rows.filter((w,i)=>{
    const h=list[i]?.hourly,k=h?.time?.findIndex(t=>t*1000>=w.eta)??-1;
    return k>=0&&h.arome?.[k]>0;
  }).length/rows.length;
}
/** Consulta aparte: si falla o tarda, la previsión sigue adelante sin ella. */
export async function fetchArome(samples,fromMs,toMs,{signal,wait=5000}={}) {
  const url=aromeUrl(samples,fromMs,toMs);
  if(!url)return null;
  let timer;
  try{
    return await Promise.race([
      fetch(url,{signal}).then(r=>r.ok?r.json():null).then(j=>j&&!j.error?j:null),
      new Promise(done=>{timer=setTimeout(done,wait,null);})
    ]);
  }catch{return null;}
  finally{clearTimeout(timer);}
}
