import {indexAt,pointAt} from './logic.js';
import {courseAt,zoomFor,matchFix} from './en-ruta-nav.js';
import {readPaths} from './en-ruta-paths.js';
import {km,icon} from './en-ruta-view.js';
const surfaceTypes = {
  carretera: ['Carretera', '#4b5563'], pista: ['Pista', '#a65413'],
  sendero: ['Sendero', '#167239'], '': ['Sin datos', '#8793a0']
};
const ll = p => [p.lat, p.lon];

// Recorta a la distancia exacta. Agrupa por firme para no crear una capa Leaflet por tramo.
function surfaceLines(points, segments) {
  const groups = new Map();
  for (const {d0, d1, cls} of segments) {
    if (!cls || !Object.hasOwn(surfaceTypes, cls) || !(d0 >= 0 && d1 > d0 && d1 <= points.at(-1).d)) continue;
    const line = [ll(pointAt(points, d0))];
    for (let i = indexAt(points, d0); i < points.length && points[i].d < d1; i++) line.push(ll(points[i]));
    line.push(ll(pointAt(points, d1)));
    if (!groups.has(cls)) groups.set(cls, []);
    groups.get(cls).push(line);
  }
  return groups;
}

// El encuadre y la selección se gestionan aparte de la posición del ciclista.
// Mover el mapa nunca detiene watchPosition ni cambia la chuleta.
export function makeRideMap(modal,route,points,events,select,explore,signal){
  const find=s=>modal.querySelector(s),box=find('.rm-mapbox'),el=find('.rm-map');
  const map=L.map(el,{attributionControl:false,zoomControl:false,zoomAnimation:false,fadeAnimation:false,maxZoom:18});
  const local=find('[data-rm-local]');
  const tiles=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:18,keepBuffer:1});
  const coords=points.map(ll);
  const outer=L.polyline(coords,{color:'#0b111e',weight:8,interactive:false}).addTo(map);
  const track=L.polyline(coords,{color:'#d2ff00',weight:5,interactive:false}).addTo(map);
  const covered=L.polyline([],{color:'#adb6c1',weight:5,interactive:false}).addTo(map);
  const fix=L.circleMarker(coords[0],{radius:8,color:'white',weight:3,fillColor:'#125bc4',fillOpacity:1,interactive:false}).addTo(map);
  const last=L.circleMarker(coords[0],{radius:5,color:'#0b111e',weight:2,fillColor:'white',fillOpacity:1,interactive:false});
  const preview=L.circleMarker(coords[0],{radius:14,color:'#0b111e',weight:3,fillOpacity:0,interactive:false});
  let failed=false,context=null,sketch=[],surface=null,surfaceOn=false;
  const pathKey=route.pathKey===undefined&&route.id?route.id+'|'+(route.reversed?'r':'n'):route.pathKey;
  function offline(){
    const online=!local.checked&&navigator.onLine;
    if(online&&!map.hasLayer(tiles))tiles.addTo(map);
    else if(!online&&map.hasLayer(tiles))tiles.remove();
    const offline=failed||!online,alert=find('.rm-offline');
    alert.hidden=!offline;
    alert.textContent=sketch.length?'Caminos locales · Parcial':'Solo track';
    if(context){
      if(offline&&!map.hasLayer(context))context.addTo(map);
      if(!offline&&map.hasLayer(context))context.remove();
    }
  }
  async function loadPaths(){
    const data=pathKey?await readPaths(pathKey):[];
    if(signal.aborted)return;
    sketch=data;
    context?.remove();context=L.layerGroup();
    for(const cls of Object.keys(surfaceTypes)){
      const paths=sketch.filter(p=>p.cls===cls).map(p=>p.coords);
      if(paths.length)L.polyline(paths,{pane:'rmPaths',interactive:false,weight:cls==='carretera'?3:1.75,
        color:'#8998a7',dashArray:cls==='sendero'?'4 4':null}).addTo(context);
    }
    find('.rm-paths').textContent=sketch.length?'Caminos guardados en este móvil. Cobertura parcial junto al track.':'Sin caminos guardados. Si faltan datos podrás ver el track, el perfil y la chuleta de la ruta cargada.';
    offline();
  }
  map.createPane('rmPaths').style.zIndex=280;
  void loadPaths();
  tiles.on('loading',()=>{failed=false});
  tiles.on('tileerror',()=>{failed=true;offline()});
  tiles.on('load',offline);
  window.addEventListener('offline',offline,{signal});
  window.addEventListener('online',offline,{signal});
  local.onchange=offline;
  offline();
  const compass=find('[data-rm-north]'),heading=find('[data-rm-heading]'),zoom=find('[data-rm-zoom]');
  let rotating=false,angle=0,free=false,whole=true,look=null,state=null,canFollow=false;
  const group=L.layerGroup().addTo(map);
  const visible=new Map();
  function rotate(value){
    const active=value!==null;
    angle=active?value:0;
    const size=active?Math.ceil(Math.hypot(box.clientWidth,box.clientHeight)):0;
    const width=size?size+'px':'100%';
    if(el.style.width!==width||active!==rotating){
      el.style.width=width;el.style.height=width;
      el.classList.toggle('rm-rotated',active);
      map.invalidateSize({pan:false,animate:false});
    }
    rotating=active;
    el.style.setProperty('--bearing',angle+'deg');
    compass.style.setProperty('--bearing',angle+'deg');
    compass.title=active?'Fijar norte arriba':'Orientar según la marcha';
    compass.setAttribute('aria-pressed',String(heading.checked));
  }
  function fit(){
    rotate(null);
    map.fitBounds(outer.getBounds(),{padding:[26,26],maxZoom:16,animate:false});
  }
  function showPins(){
    if(!state)return;
    const wanted=new Set(),boxes=[];
    if(find('[data-rm-points]').checked){
      // La prioridad es el primer evento visible del plan. Evitar montones de iconos en ultras.
      const bounds=map.getBounds().pad(.1);
      const put=p=>{
        const pt=ll(pointAt(points,p.d));if(!bounds.contains(pt))return;
        const xy=map.latLngToLayerPoint(pt);
        if(p!==look && boxes.some(q=>q.distanceTo(xy)<31))return;
        if(p!==look && state.live && xy.distanceTo(map.latLngToLayerPoint(fix.getLatLng()))<22)return;
        boxes.push(xy);wanted.add(p);
        if(!visible.has(p)){
          const marker=L.marker(pt,{icon:L.divIcon({className:'rm-pin rm-'+p.kind,iconSize:[28,28],html:icon(p.kind)}),
            title:p.label+' · '+km(p.d),alt:p.label,bubblingMouseEvents:false,keyboard:true,autoPanOnFocus:false});
          marker.on('click',()=>select(p));marker.addTo(group);visible.set(p,marker);
        }
      };
      if(look)put(look);
      for(const p of events)if(p.d>=state.d-1&&p!==look)put(p);
    }
    for(const [p,marker] of visible)if(!wanted.has(p)){group.removeLayer(marker);visible.delete(p)}
  }
  function camera(){
    if(!state||!box.clientHeight)return;
    const {d,nav,live,actual,off,turn,stale}=state;
    const center=actual||ll(pointAt(points,d));
    canFollow=nav&&live&&!off&&!stale;
    compass.hidden=!nav;
    if(free){
      rotate(null);
      if(look)map.setView(ll(pointAt(points,look.d)),Math.max(15,map.getZoom()),{animate:false});
      else if(whole)fit();
    }else if(off&&actual&&Number.isFinite(state.nearD)){
      // Mantener en pantalla al ciclista y al track. Esta proyección no es
      // una indicación para cruzar en línea recta ni avanzar el plan.
      rotate(null);
      const h=box.clientHeight;
      map.fitBounds([actual,ll(pointAt(points,state.nearD))],{
        paddingTopLeft:[25,Math.min(58,h*.33)],paddingBottomRight:[58,Math.min(30,h*.2)],
        maxZoom:17,animate:false
      });
    }else if(whole&&!live)fit();
    else{
      const orient=canFollow&&heading.checked;
      const desired=Number.isFinite(state.heading)&&state.speed>1?state.heading:courseAt(points,d);
      rotate(orient?desired:null);
      const level=canFollow&&zoom.checked?zoomFor(state.speed,turn?turn.d-d:null):
        (map.getZoom()>=14?map.getZoom():16);
      map.setView(center,level,{animate:false});
    }
    find('[data-rm-locate]').classList.toggle('is-primary',free);
    showPins();
  }
  function update(s){
    const first=!state?.live&&s.live;
    if(first&&!look){whole=false;free=false}
    const changed=!state||s.d!==state.d;
    state=s;
    const pt=ll(pointAt(points,s.d));
    fix.setLatLng(s.actual||pt).setStyle({fillColor:s.stale?'#687383':s.actual?'#125bc4':'#4b586b'});
    if(s.off&&s.actual&&s.hasProgress)last.setLatLng(pt).addTo(map);else last.remove();
    if(changed){
      const index=indexAt(points,s.d);
      covered.setLatLngs(s.d>0?[...coords.slice(0,index),pt]:[]);
    }
    camera();
  }
  function locate(){
    free=false;whole=false;look=null;preview.remove();camera();
  }
  function inspect(p){
    if(!p){locate();return}
    look=p;free=true;whole=false;
    preview.setLatLng(ll(pointAt(points,p.d))).addTo(map);camera();
  }
  function detach(){
    free=true;whole=false;look=null;preview.remove();
    find('[data-rm-locate]').classList.add('is-primary');
  }
  find('[data-rm-fit]').onclick=()=>{detach();whole=true;camera()};
  map.on('dragstart',detach);
  map.on('moveend',showPins);
  map.on('click',e=>{
    if(rotating)return;
    const hit=matchFix(points,{lat:e.latlng.lat,lon:e.latlng.lng},{hintD:state?.d});
    if(hit&&!hit.ambiguous)explore(hit.nearestD??hit.d);
  });
  compass.onclick=()=>{
    if(!state.live)return;
    heading.checked=free||!heading.checked;
    locate();
  };
  heading.onchange=zoom.onchange=locate;
  const resize=new ResizeObserver(()=>{
    if(!signal.aborted){map.invalidateSize({pan:true,animate:false});camera()}
  });
  resize.observe(box);
  function setSurface(on){
    surfaceOn=on;
    for(const b of modal.querySelectorAll('[data-rm-layer]')){
      const active=on===(b.dataset.rmLayer==='surface');
      b.classList.toggle('is-navy',active);b.setAttribute('aria-pressed',String(active));
    }
    const legend=find('.rm-legend');
    legend.hidden=!on;
    if(!on){surface?.remove();track.setStyle({color:'#d2ff00'});return}
    if(!surface){
      surface=L.layerGroup();
      const groups=surfaceLines(points,route.surface||[]);
      for(const [cls,paths] of groups)L.polyline(paths,{color:surfaceTypes[cls][1],weight:5,interactive:false}).addTo(surface);
      if(!groups.size)legend.textContent='Este plan no incluye datos de firme. Se muestra el recorrido.';
      else legend.innerHTML=Object.values(surfaceTypes).map(([label,color])=>'<span><i style="background:'+color+'"></i>'+label+'</span>').join('');
    }
    if(surface.getLayers().length){
      track.setStyle({color:surfaceTypes[''][1]});surface.addTo(map);covered.bringToFront();fix.bringToFront();
    }
  }
  for(const b of modal.querySelectorAll('[data-rm-layer]'))b.onclick=()=>setSurface(b.dataset.rmLayer==='surface');
  signal.addEventListener('abort',()=>{resize.disconnect();map.off('moveend',showPins);map.remove()},{once:true});
  fit();
  return {update,locate,inspect,loadPaths,setInitial(d){whole=!Number.isFinite(d)}};
}
