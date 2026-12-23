// Mapa de Mi roadbook: el de la Consulta de En ruta, sin GPS, con tramos de viento y resaltado de subidas y muros.
import {indexAt,pointAt} from './logic.js';
import {matchFix} from './en-ruta-nav.js';
import {readPaths} from './en-ruta-paths.js';
import {km} from './en-ruta-view.js';
import {icon} from './book-view.js';
const ll=p=>[p.lat,p.lon];

export function makeBookMap(modal,route,points,select,explore,signal){
  const find=s=>modal.querySelector(s),box=find('.rm-mapbox');
  const map=L.map(find('.rm-map'),{attributionControl:false,zoomControl:false,zoomAnimation:false,fadeAnimation:false,maxZoom:18});
  const local=find('[data-rm-local]'),coords=points.map(ll);
  const tiles=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:18,keepBuffer:1});
  const outer=L.polyline(coords,{color:'#0b111e',weight:8,interactive:false}).addTo(map);
  const track=L.polyline(coords,{color:'#d2ff00',weight:5,interactive:false}).addTo(map);
  const here=L.circleMarker(coords[0],{radius:8,color:'white',weight:3,fillColor:'#4b586b',fillOpacity:1,interactive:false}).addTo(map);
  const preview=L.circleMarker(coords[0],{radius:14,color:'#0b111e',weight:3,fillOpacity:0,interactive:false});
  const span=L.polyline([],{color:'#0b111e',weight:18,opacity:.3,interactive:false});
  const group=L.layerGroup().addTo(map),visible=new Map();
  let events=[],d=0,free=false,whole=true,look=null,failed=false,context=null,gusts=null;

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
  const fit=()=>map.fitBounds(outer.getBounds(),{padding:[26,26],maxZoom:16,animate:false});
  function showPins(){
    const wanted=new Set(),boxes=[];
    if(find('[data-rm-points]').checked){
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
      for(const p of events)if(p.d>=d-1&&p!==look)put(p);
    }
    for(const [p,marker] of visible)if(!wanted.has(p)){group.removeLayer(marker);visible.delete(p)}
  }
  function camera(){
    if(!box.clientHeight)return;
    if(look?.end>look?.d)map.fitBounds(span.getBounds(),{paddingTopLeft:[24,Math.min(58,box.clientHeight*.3)],paddingBottomRight:[62,Math.min(60,box.clientHeight*.28)],maxZoom:16,animate:false});
    else if(look)map.setView(ll(pointAt(points,look.d)),Math.max(15,map.getZoom()),{animate:false});
    else if(whole)fit();
    else if(!free)map.setView(ll(pointAt(points,d)),map.getZoom()>=14?map.getZoom():16,{animate:false});
    find('[data-rm-locate]').classList.toggle('is-primary',free);
    showPins();
  }
  function clearLook(){look=null;preview.remove();span.remove()}
  function update(at){d=at;here.setLatLng(ll(pointAt(points,d)));camera()}
  function locate(){free=false;whole=false;clearLook();camera()}
  function inspect(p){
    if(!p){locate();return}
    look=p;free=true;whole=false;
    if(p.end>p.d){span.setLatLngs(between(p.d,p.end)).addTo(map);track.bringToFront();gusts?.bringToFront();here.bringToFront()}else span.remove();
    preview.setLatLng(ll(pointAt(points,p.d))).addTo(map);camera();
  }
  function showAll(){free=true;whole=true;clearLook();camera()}
  find('[data-rm-fit]').onclick=showAll;
  map.on('dragstart',()=>{free=true;whole=false;clearLook();find('[data-rm-locate]').classList.add('is-primary')});
  map.on('moveend',showPins);
  map.on('click',e=>{
    const hit=matchFix(points,{lat:e.latlng.lat,lon:e.latlng.lng},{hintD:d});
    if(hit&&!hit.ambiguous)explore(hit.nearestD??hit.d);
  });
  const resize=new ResizeObserver(()=>{if(!signal.aborted){map.invalidateSize({pan:true,animate:false});camera()}});
  resize.observe(box);
  signal.addEventListener('abort',()=>{resize.disconnect();map.off('moveend',showPins);map.remove()},{once:true});
  // Tramos con viento de cara sobre el recorrido, en el rojo de viento de la app.
  function setWind(stretches){
    gusts?.remove();gusts=null;
    if(!stretches?.length)return;
    const color=getComputedStyle(modal).getPropertyValue('--w-cara').trim();
    gusts=L.polyline(stretches.map(s=>between(s.from,s.to)),{color,weight:5,interactive:false}).addTo(map);
    here.bringToFront();
  }
  function setEvents(list){
    events=list;look=null;
    for(const marker of visible.values())group.removeLayer(marker);
    visible.clear();
  }
  fit();
  return {update,locate,inspect,setWind,setEvents,fit:showAll,setInitial(at){whole=!Number.isFinite(at)}};
}
