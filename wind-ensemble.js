// Conjunto de previsiones de viento de Open-Meteo: la misma salida con unas 40 atmósferas posibles.
// Solo sirve para el margen de llegada. La hora prevista sale de la previsión de siempre.
const DAY=86400000, POINTS=8;

/** Puntos del recorrido que se consultan: como mucho 8, los mismos que ya usa la previsión. */
export function ensemblePoints(samples,max=POINTS) {
  if(samples.length<=max)return samples;
  return Array.from({length:max},(_,i)=>samples[Math.round(i*(samples.length-1)/(max-1))]);
}
/** ICON (40 previsiones) llega a 7 días. Más allá, ECMWF (51), hasta 14. */
export function ensembleUrl(points,start,ms,now=Date.now()) {
  const end=start+ms*1.3+3600000;
  if(end>now+14*DAY||end<now)return '';
  const day=t=>new Date(t).toISOString().slice(0,10);
  return 'https://ensemble-api.open-meteo.com/v1/ensemble?'+new URLSearchParams({
    latitude:points.map(p=>p.lat.toFixed(3)).join(','),longitude:points.map(p=>p.lon.toFixed(3)).join(','),
    hourly:'wind_speed_10m,wind_direction_10m',models:end>now+6.5*DAY?'ecmwf_ifs025':'icon_seamless',
    wind_speed_unit:'kmh',timezone:'GMT',timeformat:'unixtime',start_date:day(start-3600000),end_date:day(end)});
}
/** Una respuesta por previsión, con la misma forma que la previsión normal. */
export function ensembleMembers(json) {
  const list=Array.isArray(json)?json:[json],tails=Object.keys(list[0]?.hourly||{}).filter(k=>k.startsWith('wind_speed_10m')).map(k=>k.slice(14));
  const members=tails.map(t=>list.map(({hourly:h})=>({hourly:{time:h?.time,wind_speed_10m:h?.['wind_speed_10m'+t],wind_direction_10m:h?.['wind_direction_10m'+t]}})))
    .filter(m=>m.every(({hourly:h})=>h.time?.length>1&&h.wind_speed_10m?.some(Number.isFinite)&&h.wind_direction_10m?.some(Number.isFinite)));
  return members.length>=10?members:null;
}
