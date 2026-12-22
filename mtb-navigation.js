// Señal experimental MTB. Las distancias siguen el track del plan (m), los
// tiempos son los originales de la actividad (ms). No se altera la proyección.
import { bearing, haversine, matchRide, pointAt } from './logic.js';

const finite = Number.isFinite;
const distance = (a,b) => haversine(a.lat,a.lon,b.lat,b.lon);
const corridor = 18, anchor = 8, maxAccuracy = 35;

// Una rama paralela o una horquilla pueden estar a muchos km de distancia
// acumulada. Acotar grupos de segmentos por su caja geográfica permite
// verificar todo el track sin volver a proyectar la actividad entera.
function proximity(points) {
  const blocks=[];
  for (let a=0;a<points.length-1;a+=64) {
    const b=Math.min(a+64,points.length-1);
    let south=90,north=-90,west=180,east=-180;
    for (let i=a;i<=b;i++) {
      const {lat,lon}=points[i];
      south=Math.min(south,lat); north=Math.max(north,lat);
      west=Math.min(west,lon); east=Math.max(east,lon);
    }
    blocks.push({a,b,south,north,west,east});
  }
  return p => {
    const ky=111195, kx=ky*Math.cos(p.lat*Math.PI/180);
    for (const {a,b,south,north,west,east} of blocks) {
      if (p.lat<south-25/ky || p.lat>north+25/ky || p.lon<west-25/kx || p.lon>east+25/kx) continue;
      for (let i=a;i<b;i++) {
        const u=points[i],v=points[i+1];
        const x=(p.lon-u.lon)*kx, y=(p.lat-u.lat)*ky;
        const dx=(v.lon-u.lon)*kx, dy=(v.lat-u.lat)*ky;
        const f=Math.max(0,Math.min(1,(x*dx+y*dy)/(dx*dx+dy*dy||1)));
        if (Math.hypot(x-f*dx,y-f*dy)<25) return true;
      }
    }
    return false;
  };
}

/**
 * Clasifica intervalos disjuntos (start, end] con señal deficiente o salida
 * y vuelta a un mismo cruce. Una ausencia de señal no acredita un desvío.
 * Recibe registros ya validados y ordenados como los de Analytics. Si se
 * aporta "matched", se aprovecha la proyección ya hecha sobre el plan.
 */
export function mtbDeviations(points, ride, {matched, powerWindowMs=5000, stationary}={}) {
  const result = {events:[], detourMs:0, uncertainMs:0, workKj:null, workMs:0};
  if (!(points?.length>=2 && ride?.length>=2)) return result;
  const projected = (matched || matchRide(points,ride)).pts;
  const n=ride.length, d=new Float64Array(n).fill(NaN), off=new Float64Array(n).fill(Infinity);
  const suspect=new Uint8Array(n), broken=new Uint8Array(n);

  // Un punto sin pareja puede estar realmente lejos del track. Se conservan
  // sus coordenadas reales para comprobar la continuidad de ida y vuelta.
  for (let i=0,j=0; i<n; i++) {
    const p=ride[i];
    if (projected[j]?.t===p.t) {
      d[i]=projected[j++].d;
      off[i]=distance(p,pointAt(points,d[i]));
    }
    suspect[i]=p.accuracy!=null && (!finite(p.accuracy) || p.accuracy>maxAccuracy || p.accuracy<0);
    if (!i) continue;
    const dt=p.t-ride[i-1].t;
    const limit=25*dt/1000+15;
    broken[i]=dt<=0 || dt>60000 || distance(ride[i-1],p)>limit || d[i]-d[i-1]>limit;
  }

  let nearTrack;
  function record(a,b) {
    const start=ride[a].t, end=ride[b].t, ms=end-start;
    if (ms<=0) return;
    let reliable=off[a]<=corridor && off[b]<=corridor && !suspect[a] &&
      ms>=20000 && Math.abs(d[b]-d[a])<=25 && distance(ride[a],ride[b])<=25;
    let peak=a, radius=0, far=0, work=0, workMs=0;
    for (let k=a+1;k<=b;k++) {
      const dt=ride[k].t-ride[k-1].t, r=distance(ride[a],ride[k]), w=ride[k].w;
      // Una interrupción entre las dos visitas impide atribuir todo el tiempo.
      if (broken[k] || suspect[k] || dt>15000) reliable=false;
      if (off[k]>30 && r>30) far++;
      if (r>radius) { peak=k; radius=r; }
      // Potencia de la muestra que cierra el intervalo, sin rellenar huecos.
      if (!stationary?.[k] && finite(w) && w>=0 && w<=3000 && dt>0 && dt<=powerWindowMs) {
        work+=w*dt; workMs+=dt;
      }
    }
    // Exigir posiciones intermedias en ambos sentidos. Algunas pérdidas
    // de GPS desplazan varios puntos de golpe y luego vuelven a la ruta.
    let detour=false;
    if (reliable && radius>=45 && far>=3 && peak-a>=2 && b-peak>=2) {
      let outbound=false,inbound=false;
      for (let k=a+1;k<b;k++) {
        const r=distance(ride[a],ride[k]);
        if (r<radius*.2 || r>radius*.8) continue;
        if (k<peak) outbound=true;
        if (k>peak) inbound=true;
      }
      nearTrack??=proximity(points);
      detour=outbound && inbound && !nearTrack(ride[peak]);
    }
    const event={type:detour?'detour':'uncertain', start, end, ms,
      d:finite(d[a]) ? d[a] : finite(d[b]) ? d[b] : null,
      workKj:detour && workMs ? work/1e6 : null, workMs:detour ? workMs : 0};
    if (detour) {
      result.detourMs+=ms;
      result.workMs+=workMs;
      if (workMs) result.workKj=(result.workKj??0)+event.workKj;
    } else {
      result.uncertainMs+=ms;
      const prev=result.events.at(-1);
      if (prev?.type==='uncertain' && prev.end===start) {
        prev.end=end; prev.ms+=ms;
        return;
      }
    }
    result.events.push(event);
  }

  // Histéresis: confirmar la salida fuera del corredor, pero medir desde
  // la última posición firme para no perder la aproximación al cruce.
  let last=0, open=null, reenter=null;
  for (let i=1;i<n;i++) {
    const outside=off[i]>corridor || suspect[i];
    if (open===null && (outside || broken[i] || off[i-1]>corridor || suspect[i-1])) {
      open=ride[i-1].t-ride[last].t<=15000 && Math.abs(d[i-1]-d[last])<=15 ? last : i-1;
    }
    if (outside) { reenter=null; continue; }
    if (open!==null) {
      reenter??=i;
      if (off[i]>anchor && Math.abs(d[i]-d[open])<=25 && ride[i].t-ride[reenter].t<15000) continue;
      record(open,i);
      open=reenter=null;
      last=i;
    } else if (off[i]<=anchor) last=i;
  }
  if (open!==null) record(open,n-1);
  return result;
}

// Filtro adicional de una lectura móvil MTB. No sustituye a routePos ni
// modifica el último punto fiable. En una curva se admite cualquiera de los
// dos rumbos contiguos. El rumbo de un GPS casi inmóvil no aporta evidencia.
export function mtbPositionOK(points,coords,pos,prevD=null,dtMs=0) {
  if (!points?.length || !pos || pos.outside || !finite(pos.d) || pos.d<0 || pos.d>points.at(-1).d ||
      !finite(coords?.latitude) || !finite(coords?.longitude) ||
      !finite(coords.accuracy) || coords.accuracy<0 || coords.accuracy>maxAccuracy) return false;
  if (finite(prevD) && (!finite(dtMs) || dtMs<0 || pos.d<prevD-25 || pos.d>prevD+40+dtMs*.022)) return false;
  const here={lat:coords.latitude,lon:coords.longitude};
  const center=pointAt(points,pos.d);
  // El muestreo de routePos puede separar los vértices 40 m.
  const before=pointAt(points,pos.d-20), after=pointAt(points,pos.d+20);
  if (Math.min(distance(before,here),distance(center,here),distance(after,here))>Math.max(corridor,coords.accuracy)) return false;
  if (!(coords.speed>=2 && finite(coords.heading))) return true;
  return [[before,center],[center,after]].some(([a,b])=>
    distance(a,b)>2 && Math.abs((bearing(a.lat,a.lon,b.lat,b.lon)-coords.heading+540)%360-180)<=80);
}
