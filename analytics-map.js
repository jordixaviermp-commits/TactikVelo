// La geometría es la del plan congelado. El informe indica qué partes se reconocieron.
import { indexAt, pointAt } from './lib/track.js';
import { delta } from './analytics.js';

const navy = '#0b111e', loss = '#d23f31', gain = '#008267', even = '#5a6c85';
const color = ms => ms > 30000 ? loss : ms < -30000 ? gain : even;
const ll = q => [q.lat, q.lon];
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

// Intersección lineal de los rangos reconocidos con los parciales ordenados.
// Los informes antiguos no distinguen parciales. Ningún hueco hereda un color.
function sections(ranges, splits, total) {
  const parts = [];
  let i = 0, last = 0;
  for (const {a, b} of ranges) {
    let d = Math.max(a, last);
    const end = Math.min(b, total);
    while (d < end) {
      while (i < splits.length && splits[i].end <= d) i++;
      const s = splits[i], covered = s && s.start <= d;
      const next = Math.min(end, covered ? s.end : s?.start ?? end);
      parts.push({a:d, b:next, stroke:covered ? color(s.real-s.plan) : navy});
      d = next;
    }
    last = Math.max(last, end);
  }
  return parts;
}

function sectionLine(points, a, b) {
  const path = [ll(pointAt(points, a))];
  for (let i=indexAt(points, a); i<points.length && points[i].d<b; i++) {
    if (points[i].d>a) path.push(ll(points[i]));
  }
  path.push(ll(pointAt(points, b)));
  return path;
}

// Interpolación sobre cada segmento, no sobre el vértice más cercano. En el
// mismo cruce se favorece el paso más cercano a la selección actual.
function pickDistance(points, lat, lon, position, tolerance) {
  const k = Math.cos(lat * Math.PI / 180);
  let nearest = null, err = tolerance;
  for (let i=1; i<points.length; i++) {
    const a=points[i-1], b=points[i], x=(lon-a.lon)*k, y=lat-a.lat;
    const dx=(b.lon-a.lon)*k, dy=b.lat-a.lat;
    const t=clamp((x*dx+y*dy)/(dx*dx+dy*dy||1),0,1);
    const distance=Math.hypot(x-dx*t,y-dy*t), d=a.d+(b.d-a.d)*t;
    if (distance<err || (distance===err && Math.abs(position-d)<Math.abs(position-nearest))) {
      nearest=d; err=distance;
    }
  }
  return nearest;
}

export function mountRideMap(container,{plan,report,onSelect,position,selected}) {
  const L=globalThis.L, points=plan.points, total=points.at(-1).d;
  const splits=report.splits || [], parts=sections(report.ranges,splits,total);
  const at=d=>ll(pointAt(points,clamp(d,0,total)));
  const paths=new Map();
  for (const {a,b,stroke} of parts) {
    if (!paths.has(stroke)) paths.set(stroke,[]);
    paths.get(stroke).push(sectionLine(points,a,b));
  }
  const stops=report.stopRows.filter(s=>s.covered && s.actual>0);
  container.replaceChildren();
  if (!L) return schematic(container,points,paths,stops,position,onSelect);

  const map=L.map(container,{zoomControl:false,scrollWheelZoom:false,zoomSnap:.25,
    zoomAnimation:false,fadeAnimation:false,maxZoom:18,preferCanvas:true});
  map.attributionControl.setPrefix(false);
  L.control.zoom({position:'topright',zoomInTitle:'Acercar',zoomOutTitle:'Alejar'}).addTo(map);
  const padding={paddingTopLeft:[22,24],paddingBottomRight:[68,43],maxZoom:17,animate:false};
  const bounds=L.latLngBounds(points.map(ll));
  const fit=()=>map.fitBounds(bounds,padding);
  const reset=L.control({position:'topright'});
  reset.onAdd=()=>{
    const box=L.DomUtil.create('div','leaflet-bar');
    const btn=L.DomUtil.create('a','',box);
    btn.href='#'; btn.title='Ver todo el recorrido'; btn.setAttribute('aria-label',btn.title);
    btn.setAttribute('role','button');
    btn.innerHTML='<svg width="20" height="20" style="vertical-align:middle" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6"/></svg>';
    L.DomEvent.disableClickPropagation(box);
    L.DomEvent.on(btn,'click',e=>{ L.DomEvent.stop(e); fit(); });
    return box;
  };
  reset.addTo(map);
  fit();

  // La capa de rutas sigue funcionando aunque fallen todas las teselas.
  const status=L.control({position:'bottomleft'});
  const notice=L.DomUtil.create('div','an-map-status');
  notice.setAttribute('role','status');
  status.onAdd=()=>notice;
  status.addTo(map);
  const failed=new Set();
  const tiles=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
    maxZoom:18,attribution:'© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'
  });
  function tileStatus() {
    notice.hidden=navigator.onLine && !failed.size;
    notice.textContent=notice.hidden?'':'Sin mapa base';
  }
  function reconnect(){failed.clear();tileStatus();tiles.redraw();}
  window.addEventListener('online',reconnect);
  window.addEventListener('offline',tileStatus);
  tiles.on('tileerror',e=>{failed.add(e.tile);tileStatus();})
    .on('tileunload',e=>{if(failed.delete(e.tile))tileStatus();}).addTo(map);
  tileStatus();

  const line=(coords,stroke,weight,style={})=>L.polyline(coords,{
    color:stroke,weight,interactive:false,smoothFactor:.6,...style
  }).addTo(map);
  line(points.map(ll),'#8492a8',3,{dashArray:'5 6'});
  for (const coords of paths.values()) line(coords,'#fff',8);
  const colored=[];
  for (const [stroke,coords] of paths) colored.push(line(coords,stroke,5));
  const halo=line([],navy,11);
  const focus=line([],'#d2ff00',6);
  for (const s of stops) {
    L.circleMarker(at(s.d),{radius:6,color:navy,weight:2,fillColor:'#ffb129',fillOpacity:1,
      bubblingMouseEvents:false}).on('click',()=>onSelect(s.d)).addTo(map);
  }
  const cursor=L.circleMarker(at(position),{radius:9,color:navy,weight:4,fillColor:'#d2ff00',
    fillOpacity:1,interactive:false}).addTo(map);
  map.on('click',e=>{
    const {lat,lng}=e.latlng;
    const tolerance=Math.abs(map.containerPointToLatLng(e.containerPoint.add([0,24])).lat-lat);
    const d=pickDistance(points,lat,lng,position,tolerance);
    if (d!=null) onSelect(d);
  });

  // Como máximo dos rótulos, fuera de la zona de controles, paradas y cursor.
  const extrema=[];
  for (const sign of [1,-1]) {
    let best=null, score=0;
    for(const s of splits) {
      const n=(s.real-s.plan)*sign;
      if (n>score && s.end>s.start) {score=n;best=s;}
    }
    if (!best || score<500) continue;
    const d=(best.start+best.end)/2, ms=best.real-best.plan;
    if (!report.ranges.some(r=>r.a<=d && r.b>=d)) continue;
    const text=delta(ms).replace(/^([+−])00:/,'$1');
    const icon=L.divIcon({className:'an-map-label',iconSize:[86,26],iconAnchor:[43,13],html:text});
    const marker=L.marker(at(d),{icon,title:'Desfase del tramo '+text,keyboard:true})
      .on('click',()=>onSelect(best.end,best)).addTo(map);
    const label=marker.getElement();
    label.style.color=Math.abs(ms)<=30000?even:ms>0?'#b32921':'#006f59';
    label.addEventListener('keydown',e=>{
      if (e.key==='Enter'||e.key===' ') {
        e.preventDefault();
        onSelect(best.end,best);
      }
    });
    extrema.push({marker,d});
  }
  const project=d=>map.latLngToContainerPoint(at(d));
  let stopPixels=[];
  function layoutLabels(moved=false) {
    if (!extrema.length) return;
    if (moved) stopPixels=stops.map(s=>project(s.d));
    const size=map.getSize(), occupied=[project(position),...stopPixels];
    for (const {marker,d} of extrema) {
      const q=project(d), label=marker.getElement();
      const offset=[-23,23].find(dy=>q.x>49 && q.x<size.x-105 && q.y+dy>18 && q.y+dy<size.y-47 &&
        !occupied.some(p=>Math.abs(p.x-q.x)<(p.label?91:58)&&Math.abs(p.y-q.y-dy)<29));
      label.style.display=offset?'':'none';
      if (offset) {
        label.style.marginTop=offset-13+'px';
        occupied.push({x:q.x,y:q.y+offset,label:true});
      }
    }
  }
  let previous=null, followTimer;
  function update(d,selection) {
    clearTimeout(followTimer);
    position=clamp(d,0,total);
    const next=selection && selection.start<selection.end ? selection : null;
    cursor.setLatLng(at(position));
    if (previous?.start!==next?.start || previous?.end!==next?.end) {
      const lines=[];
      if (next) for (const part of parts) {
        const a=Math.max(next.start,part.a), b=Math.min(next.end,part.b);
        if (a<b) lines.push(sectionLine(points,a,b));
      }
      halo.setLatLngs(lines); focus.setLatLngs(lines);
      for (const layer of colored) layer.setStyle({opacity:lines.length ? .52 : 1});
      if (lines.length) map.fitBounds(halo.getBounds(),padding);
      else if (position===total) fit();
      previous=next;
    }
    // Durante un arrastre del gráfico solo desplazamos el cursor. Al soltar,
    // recentramos si ha salido de la vista, evitando ráfagas de teselas.
    if (!next) followTimer=setTimeout(()=>map.panInside(at(position),padding),180);
    layoutLabels();
  }
  map.on('moveend',layoutLabels);
  layoutLabels(true);
  update(position,selected);
  const observer=new ResizeObserver(()=>{
    if (!container.clientWidth || !container.clientHeight) return;
    map.invalidateSize({animate:false,pan:false});
    if (previous && halo.getBounds().isValid()) map.fitBounds(halo.getBounds(),padding);
    else fit();
  });
  observer.observe(container);
  return {update,destroy(){
    clearTimeout(followTimer);
    observer.disconnect();
    window.removeEventListener('online',reconnect);
    window.removeEventListener('offline',tileStatus);
    map.remove();
  }};
}

// Si ni siquiera se pudo cargar Leaflet, conserva el trazado y la selección.
function schematic(container,points,paths,stops,position,onSelect) {
  const k=Math.max(.001,Math.cos(points[0].lat*Math.PI/180));
  let x=Infinity,y=Infinity,x1=-Infinity,y1=-Infinity;
  for (const p of points) {
    x=Math.min(x,p.lon);x1=Math.max(x1,p.lon);y=Math.min(y,p.lat);y1=Math.max(y1,p.lat);
  }
  const cx=(x+x1)/2,cy=(y+y1)/2,s=Math.min(560/((x1-x)*k||1e-10),238/(y1-y||1e-10));
  const xy=([lat,lon])=>[300+(lon-cx)*s*k,147-(lat-cy)*s];
  const draw=(pts,color,extra='')=>'<polyline points="'+pts.map(p=>xy(p).map(n=>n.toFixed(2)).join(',')).join(' ')+'" fill="none" stroke="'+color+'" stroke-width="6" '+extra+'/>';
  const spot=(p,r,c)=>{const [a,b]=xy(ll(p));return '<circle cx="'+a+'" cy="'+b+'" r="'+r+'" fill="'+c+'" stroke="'+navy+'" stroke-width="3"/>';};
  container.innerHTML='<svg width="100%" height="100%" viewBox="0 0 600 320" role="img" aria-label="Esquema de la ruta">'+
    draw(points.map(ll),'#8492a8','stroke-dasharray="6 8"')+
    [...paths].map(([color,lines])=>lines.map(l=>draw(l,color)).join('')).join('')+
    stops.map(q=>spot(pointAt(points,q.d),8,'#ffb129')).join('')+
    spot(pointAt(points,position),11,'#d2ff00')+'<text x="300" y="310" text-anchor="middle" font-size="19">Mapa base no disponible · Trazado del plan</text></svg>';
  const svg=container.firstChild, cursor=svg.querySelector('circle:last-of-type');
  svg.onclick=e=>{
    const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
    const d=pickDistance(points,cy-(p.y-147)/s,cx+(p.x-300)/s/k,position,35/s);
    if(d!=null)onSelect(d);
  };
  return {update(d){
    position=d;
    const [a,b]=xy(ll(pointAt(points,d)));
    cursor.setAttribute('cx',a);cursor.setAttribute('cy',b);
  },destroy(){svg.remove();}};
}
