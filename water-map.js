import { drinkPlan, waterCoverage, distAtTime, pointAt, haversine } from './logic.js';
import { climateStockGaps } from './water-comparison.js';

// Same conservative itinerary and same verification policy as the Planner.
// No pathfinding: connectors from track to source are straight-line distances.
export function waterMapCoverage({points,times,total,options,refills=[],picks=[],assessment=null,climateProfile=null}) {
  const state=assessment?.integrated&&climateProfile?assessment:waterCoverage(total,options,refills,picks);
  const valid=r=>Number.isFinite(r.ms)&&r.ms>0&&r.ms<total&&!r.unavailable;
  const confirmed=state.state==='pending';
  const usable=r=>valid(r)&&(!confirmed||r.confirmed);
  const supply={...options,refills:refills.filter(usable).map(r=>r.ms),
    bottles:(options.bottles||[]).filter(b=>!(b.pickMs>0)||(!picks.some(p=>p.unavailable&&p.ms===b.pickMs)&&(!confirmed||picks.some(p=>p.ms===b.pickMs&&usable(p)))))};
  const drink=drinkPlan(total,supply);
  const gaps=[];let end=0;
  const add=stop=>{if(stop-end>1e-3)gaps.push([distAtTime(points,times,end),distAtTime(points,times,stop)])};
  for(const leg of drink.legs){add(leg.ms0);end=Math.max(end,leg.ms1)}
  add(total);
  if(state.integrated&&climateProfile)for(const [a,b] of climateStockGaps(climateProfile,supply))
    gaps.push([distAtTime(points,times,a),distAtTime(points,times,b)]);
  gaps.sort((a,b)=>a[0]-b[0]);const merged=[];
  for(const gap of gaps){const last=merged.at(-1);if(last&&gap[0]<=last[1])last[1]=Math.max(last[1],gap[1]);else merged.push(gap.slice());}
  const cut=confirmed?state.confirmedRunOut:state.runOut;
  return {state:state.state,over:state.over,cut:cut==null?null:distAtTime(points,times,cut),ms:cut,gaps:merged};
}
export function waterMapSource(points,source) {
  const p=pointAt(points,source.d);
  const lat=Number.isFinite(source.lat)?source.lat:p.lat,lon=Number.isFinite(source.lon)?source.lon:p.lon;
  return {...source,lat,lon,trackLat:p.lat,trackLon:p.lon,off:haversine(p.lat,p.lon,lat,lon)};
}
export function waterMapSegment(points,a,b) {
  const p=pointAt(points,a),q=pointAt(points,b);
  return [[p.lat,p.lon],...points.filter(t=>t.d>a&&t.d<b).map(t=>[t.lat,t.lon]),[q.lat,q.lon]];
}
export function createWaterMap(L,el,{points,rows,coverage,onSelect,onTileError}) {
  const map=L.map(el,{scrollWheelZoom:false,keyboard:true,zoomControl:true});
  const path=points.map(p=>[p.lat,p.lon]),bounds=L.latLngBounds(path);
  const tile=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap'});
  tile.on('tileerror',onTileError);tile.addTo(map);
  L.control.scale({imperial:false}).addTo(map);
  const line=L.polyline(path,{color:'#fff',weight:8,interactive:false}).addTo(map);
  L.polyline(path,{color:'#0b111e',weight:5,interactive:false}).addTo(map);
  const hue=coverage?.state==='pending'?'#a96708':'#c43523';
  for(const [a,b] of coverage?.gaps||[]) {
    const seg=waterMapSegment(points,a,b);
    L.polyline(seg,{color:'#fff',weight:8,interactive:false}).addTo(map);
    L.polyline(seg,{color:hue,weight:5,dashArray:'8 7',interactive:false}).addTo(map);
  }
  const markers=new Map(),connector=L.layerGroup().addTo(map);
  const label=(r,selected=false)=>L.divIcon({className:'wm-pin-wrap',iconSize:[32,32],iconAnchor:[16,16],
    html:'<span class="wm-pin '+(selected?'chosen ':'')+(r.dry?'dry':r.planned?(r.verified?'used':'pending'):r.late?'late':'')+'">'+r.number+'</span>'});
  for(const r of rows){
    const marker=L.marker([r.lat,r.lon],{icon:label(r),title:r.name,alt:r.name,keyboard:true,zIndexOffset:0}).addTo(map);
    marker.on('click',()=>onSelect(r.key,true));markers.set(r.key,marker);
  }
  if(coverage?.cut!=null){
    const p=pointAt(points,coverage.cut);
    L.marker([p.lat,p.lon],{interactive:false,keyboard:false,zIndexOffset:900,icon:L.divIcon({className:'wm-pin-wrap',iconSize:[28,28],
      html:'<span class="wm-cut" style="background:'+hue+'">!</span>'})}).addTo(map);
  }
  const setMarker=r=>{for(const x of rows){const m=markers.get(x.key);m.setIcon(label(x,x.key===r?.key));m.setZIndexOffset(x.key===r?.key?1000:0)}
    connector.clearLayers();
    if(r&&r.off>5){
      L.polyline([[r.trackLat,r.trackLon],[r.lat,r.lon]],{color:'#005fc5',weight:3,dashArray:'5 6',interactive:false}).addTo(connector);
      L.circleMarker([r.trackLat,r.trackLon],{radius:5,color:'#005fc5',fillColor:'white',fillOpacity:1,weight:2,interactive:false}).addTo(connector);
    }
  };
  const full=()=>map.fitBounds(bounds,{padding:[22,22],maxZoom:16,animate:false});
  const risk=()=>{
    if(coverage?.cut==null)return full();
    const cut=coverage.cut,near=rows.filter(r=>!r.dry&&!r.avoid&&r.d<=cut).slice(-3),a=near.length?Math.min(near[0].d,Math.max(0,cut-800)):Math.max(0,cut-1800);
    const b=Math.min(points.at(-1).d,cut+1200);
    const ls=waterMapSegment(points,a,b);for(const r of near)ls.push([r.lat,r.lon]);
    map.fitBounds(ls,{padding:[32,32],maxZoom:16,animate:false});
  };
  const focus=r=>{
    if(!r)return;
    const p=pointAt(points,Math.max(0,r.d-75)),q=pointAt(points,Math.min(points.at(-1).d,r.d+75));
    map.fitBounds([[p.lat,p.lon],[q.lat,q.lon],[r.lat,r.lon],[r.trackLat,r.trackLon]],{padding:[35,35],maxZoom:18,animate:false});
  };
  const resize=()=>map.invalidateSize({pan:false});
  full();
  const ro=typeof ResizeObserver==='function'?new ResizeObserver(resize):null;
  ro?.observe(el);
  return {map,full,risk,focus,resize,select:setMarker,destroy(){ro?.disconnect();map.remove()}};
}
