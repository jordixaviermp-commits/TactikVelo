// Mapa de Rutómetro: el de la Consulta de En ruta, sin GPS, con capas de viento, firme y pendiente, y resaltado de tramos.
import {indexAt,pointAt} from './logic.js';
import {passesAt} from './book-layers.js';
import {readPaths} from './en-ruta-paths.js';
import {km} from './en-ruta-view.js';
import {icon} from './book-view.js';
import {windFlow} from './wind-flow.js';
const ll=p=>[p.lat,p.lon];

export function makeBookMap(modal,route,points,select,explore,signal,{past=false,snap=1,calm=()=>false}={}){
  const find=s=>modal.querySelector(s),box=find('.rm-mapbox');
  const map=L.map(find('.rm-map'),{attributionControl:false,zoomControl:false,zoomAnimation:false,fadeAnimation:false,maxZoom:18,zoomSnap:snap});
  const local=find('[data-rm-local]'),coords=points.map(ll);
  const tiles=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:18,keepBuffer:1});
  const outer=L.polyline(coords,{color:'#0b111e',weight:8,interactive:false}).addTo(map);
  const track=L.polyline(coords,{color:'#d2ff00',weight:5,interactive:false}).addTo(map);
  const here=L.circleMarker(coords[0],{radius:8,color:'white',weight:3,fillColor:'#4b586b',fillOpacity:1,interactive:false}).addTo(map);
  const preview=L.circleMarker(coords[0],{radius:14,color:'#0b111e',weight:3,fillOpacity:0,interactive:false});
  const span=L.polyline([],{color:'#0b111e',weight:18,opacity:.3,interactive:false});
  const group=L.layerGroup().addTo(map),visible=new Map();
  const places=L.layerGroup().addTo(map),signs=L.layerGroup().addTo(map);
  let marks=[],events=[],d=0,free=false,whole=true,look=null,failed=false,context=null,paint=null,pois=[],shownPois=[],spot=false;

  function offline(){
    const online=!local.checked&&navigator.onLine;
    if(online&&!map.hasLayer(tiles))tiles.addTo(map);
    else if(!online&&map.hasLayer(tiles))tiles.remove();
    const missing=failed||!online,alert=find('.rm-offline');
    alert.hidden=!missing;
    alert.textContent=context?'Caminos locales · Parcial':'Solo track';
    if(context&&missing!==map.hasLayer(context))missing?context.addTo(map):context.remove();
  }
  map.createPane('rmPaths').style.zIndex=280;
  if(route.pathKey)void readPaths(route.pathKey).then(paths=>{
    if(signal.aborted||!paths.length)return;
    context=L.layerGroup();
    for(const cls of new Set(paths.map(p=>p.cls)))L.polyline(paths.filter(p=>p.cls===cls).map(p=>p.coords),{pane:'rmPaths',interactive:false,
      weight:cls==='carretera'?3:1.75,color:'#8998a7',dashArray:cls==='sendero'?'4 4':null}).addTo(context);
    offline();
  }).catch(()=>{});
  tiles.on('loading',()=>{failed=false});
  tiles.on('tileerror',()=>{failed=true;offline()});
  tiles.on('load',offline);
  window.addEventListener('offline',offline,{signal});
  window.addEventListener('online',offline,{signal});
  local.onchange=offline;
  offline();

  const between=(a,b)=>{
    const line=[ll(pointAt(points,a))];
    for(let i=indexAt(points,a);i<points.length&&points[i].d<b;i++)line.push(ll(points[i]));
    line.push(ll(pointAt(points,b)));
    return line;
  };
  // Lo que tapan los controles de arriba y la leyenda de abajo.
  const edge=()=>[Math.min(find('.rm-guidance').offsetHeight+24,box.clientHeight*.3),modal.dataset.mapa!==undefined?Math.min(find('.rm-foot').offsetHeight+34,box.clientHeight*.62):modal.classList.contains('rm-bigmap')?Math.min(find('.rm-foot').offsetHeight+38,box.clientHeight*.3):44];
  const fit=()=>{const [top,bottom]=edge();map.fitBounds(outer.getBounds(),{paddingTopLeft:[26,top],paddingBottomRight:[26,bottom],maxZoom:16,animate:false})};
  function showPins(){
    const wanted=new Set(),boxes=[];
    if(find('[data-rm-points]')?.checked!==false){
      const bounds=map.getBounds().pad(.1);
      const put=p=>{
        const pt=ll(pointAt(points,p.d));if(!bounds.contains(pt))return;
        const xy=map.latLngToLayerPoint(pt);
        if(p!==look&&boxes.some(q=>q.distanceTo(xy)<31))return;
        boxes.push(xy);wanted.add(p);
        if(visible.has(p))return;
        const marker=L.marker(pt,{icon:L.divIcon({className:'rm-pin rm-'+p.kind,iconSize:[28,28],html:icon(p.kind)}),
          title:p.label+' · '+km(p.d),alt:p.label,bubblingMouseEvents:false,keyboard:true,autoPanOnFocus:false});
        marker.on('click',()=>select(p));marker.addTo(group);visible.set(p,marker);
      };
      if(look?.kind)put(look);
      for(const p of events)if((past||p.d>=d-1)&&p!==look)put(p);
    }
    for(const [p,marker] of visible)if(!wanted.has(p)){group.removeLayer(marker);visible.delete(p)}
    showPois(boxes);
  }
  // Fuentes y servicios: con el mapa alejado solo salen los que caben sin pisarse.
  function showPois(boxes){
    const bounds=map.getBounds().pad(.1),next=[];
    for(const v of pois){
      if(!bounds.contains([v.lat,v.lon]))continue;
      const xy=map.latLngToLayerPoint([v.lat,v.lon]);
      if(boxes.some(q=>q.distanceTo(xy)<27))continue;
      boxes.push(xy);next.push(v);
    }
    if(next.length===shownPois.length&&next.every((v,i)=>v===shownPois[i]))return;
    shownPois=next;places.clearLayers();
    for(const v of next)L.marker([v.lat,v.lon],{icon:L.divIcon({className:'rm-pin rm-poi rm-'+(v.kind==='water'?'water':'stop'),iconSize:[24,24],html:icon(v.kind==='water'?'water':'stop')}),
      title:v.name+' · '+km(v.d),alt:v.name,bubblingMouseEvents:false,keyboard:true,autoPanOnFocus:false}).on('click',()=>explore(v.d,[],v)).addTo(places);
  }
  // Flechas de viento y kilómetros: solo informan, y se ven los que caben con este zoom.
  function showMarks(){
    signs.clearLayers();if(!marks.length||!box.clientHeight)return;
    const bounds=map.getBounds().pad(.1),used=[];
    for(const m of marks){
      const pt=ll(pointAt(points,m.d));if(!bounds.contains(pt))continue;
      const xy=map.latLngToLayerPoint(pt);if(used.some(q=>q.distanceTo(xy)<m.gap))continue;
      used.push(xy);L.marker(pt,{interactive:false,keyboard:false,zIndexOffset:-600,icon:L.divIcon({className:'rm-sign',iconSize:[24,24],html:m.html})}).addTo(signs);
    }
  }
  function setMarks(list){marks=list;showMarks()}
  function camera(){
    if(!box.clientHeight)return;
    if(calm()&&look){showPins();return}
    if(look?.end>look?.d)map.fitBounds(span.getBounds(),{paddingTopLeft:[24,edge()[0]],paddingBottomRight:[62,edge()[1]],maxZoom:16,animate:false});
    else if(look)map.setView(ll(pointAt(points,look.d)),Math.max(15,map.getZoom()),{animate:false});
    else if(whole)fit();
    else if(!free)map.setView(ll(pointAt(points,d)),map.getZoom()>=14?map.getZoom():16,{animate:false});
    else if(spot)map.panInside(here.getLatLng(),{paddingTopLeft:[40,edge()[0]+20],paddingBottomRight:[64,edge()[1]+20],animate:false});
    showPins();
  }
  function clearLook(){look=null;preview.remove();span.remove()}
  function update(at,keep=false){d=at;spot=keep;if(keep){free=true;whole=false}here.setLatLng(ll(pointAt(points,d)));camera()}
  function locate(){free=false;whole=false;clearLook();camera()}
  function inspect(p){
    if(!p){if(calm()){clearLook();showPins()}else locate();return}
    look=p;if(!calm()){free=true;whole=false}
    if(p.end>p.d){span.setLatLngs(between(p.d,p.end)).addTo(map);track.bringToFront();paint?.eachLayer(l=>l.bringToFront());here.bringToFront()}else span.remove();
    preview.setLatLng(ll(pointAt(points,p.d))).addTo(map);camera();
  }
  // Se mide antes de encuadrar: al ampliar, el mapa no se mueve una segunda vez.
  function showAll(){map.invalidateSize({pan:false,animate:false});free=true;whole=true;clearLook();camera()}
  /** Con toda la ruta a la vista, la reencuadra si cambia lo que la tapa. */
  function settle(){if(whole&&!look&&box.clientHeight){fit();showPins()}}
  map.on('dragstart',()=>{free=true;whole=false;clearLook()});
  map.on('moveend',showPins);map.on('moveend',showMarks);
  map.on('click',e=>{
    const line=points.map(p=>{const q=map.latLngToLayerPoint(ll(p));return {x:q.x,y:q.y,d:p.d}});
    const passes=passesAt(line,e.layerPoint);
    if(passes.length)explore(passes[0],passes);
  });
  const resize=new ResizeObserver(()=>{if(!signal.aborted){map.invalidateSize({pan:true,animate:false});camera()}});
  resize.observe(box);
  signal.addEventListener('abort',()=>{resize.disconnect();map.off('moveend',showPins);map.off('moveend',showMarks);map.remove()},{once:true});
  // La capa elegida colorea todo el recorrido. Sin datos queda la línea de la ruta.
  // Donde se pasa dos veces queda encima lo primero de `order`: el viento de cara o la rampa más dura.
  function setLayer(cells,order=[]){
    paint?.remove();paint=null;
    if(!cells?.length)return;
    const style=getComputedStyle(modal),real=c=>c.startsWith('var(')?style.getPropertyValue(c.slice(4,-1)).trim():c;
    paint=L.featureGroup([...new Set([...cells].sort((a,b)=>order.indexOf(b.key)-order.indexOf(a.key)).map(c=>c.color))].map(color=>L.polyline(cells.filter(c=>c.color===color).map(c=>between(c.from,c.to)),
      {color:real(color),weight:5,lineCap:'butt',interactive:false}))).addTo(map);
    here.bringToFront();
  }
  const flow=windFlow(map);signal.addEventListener('abort',()=>flow.stop(),{once:true});
  /** Partículas que se mueven con el viento previsto. Sin puntos, se apagan. */
  function setFlow(rows){rows?.length?flow.start(rows):flow.stop()}
  /** Tu posición, solo si la pides y sin seguirte: un punto azul en el mapa. */
  let mine=null;
  function me(say){
    say('Buscando tu posición…');
    map.once('locationfound',e=>{mine?.remove();mine=L.circleMarker(e.latlng,{radius:8,color:'white',weight:3,fillColor:'#1e88e5',fillOpacity:1}).bindTooltip('Estás aquí').addTo(map);free=true;whole=false;clearLook();map.setView(e.latlng,Math.max(14,map.getZoom()),{animate:false});say('');offline()});
    map.once('locationerror',()=>{map.off('locationfound');say('No se ha podido saber dónde estás')});
    map.locate({enableHighAccuracy:true,timeout:10000});
  }
  function setPois(list){pois=list;shownPois=[];places.clearLayers();showPins()}
  function setEvents(list){
    events=list;look=null;
    for(const marker of visible.values())group.removeLayer(marker);
    visible.clear();
  }
  fit();
  /** Con la página deslizante, el dedo y la rueda mueven la página y no el mapa. Dos dedos siguen ampliándolo. */
  function setDrag(on){for(const k of ['dragging','scrollWheelZoom'])on?map[k].enable():map[k].disable()}
  return {settle,update,locate,inspect,setLayer,setPois,setMarks,setFlow,me,setEvents,setDrag,fit:showAll,setInitial(at){whole=!Number.isFinite(at)}};
}
