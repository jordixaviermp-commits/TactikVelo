import test from 'node:test';
import assert from 'node:assert/strict';
import {gravelGround,distancePlan,distanceHtml,nightWindows,dayClock,isUltra,supplyLegs,routeLight,segmentDemand,lightLabels} from '../gravel-ultra.js';
import {gearList,planVerdict,briefingStationName,parseGPX,stationsFromWpts} from '../logic.js';
import {peaks} from '../tiempo.js';
const H=3600000,DAY=24*H;
const sunAt=ms=>{const d=Math.floor(ms/DAY)*DAY;return {rise:d+7*H,set:d+19*H}};
const points=[0,20000,40000,60000,80000].map(d=>({d,lon:0}));
const plan={pace:{profile:'road_endurance'},start:18*H,tl:{total:8*H,t:[0,2*H,4*H,6*H,8*H]},points,sunAt};
const elapsed=d=>d*H/10000;
test('El nombre largo del archivo no pisa una edición manual ni inventa texto en planes anteriores',()=>{
  const point={name:'Avit. de la car',gpxLabel:'Avit. de la carretera del puerto',file:true};
  assert.equal(briefingStationName(point),point.gpxLabel);
  assert.equal(briefingStationName({...point,name:'Mi parada'}),'Mi parada');
  assert.equal(briefingStationName({file:true,name:'Avit. de la car'}),'Avit. de la car');
  assert.equal(point.name,'Avit. de la car');
});
test('Dos puestos con más de 80 caracteres conservan el final al importar el GPX',()=>{
  const base='Avituallamiento '+('Valle '.repeat(11));
  const gpx='<gpx>'+['norte','sur'].map((side,i)=>'<wpt lat="'+(41+i*.01)+'" lon="1"><name>'+base+side+' &amp; agua</name></wpt>').join('')+'</gpx>';
  const pts=[{lat:41,lon:1,d:0},{lat:41.01,lon:1,d:1112}];
  const st=stationsFromWpts(parseGPX(gpx).wpts,pts);
  assert.deepEqual(st.map(w=>briefingStationName({...w,file:true})),[base+'norte & agua',base+'sur & agua']);
  assert.ok(st.every(w=>w.name.length<=15));
  assert.equal(st[0].name,st[1].name);
});
test('La madrugada acaba al amanecer. Tiempo, luces y avisos distinguen una llegada de día',()=>{
  const start=21*H,end=33*H,sun=routeLight(start,end,0,sunAt);
  assert.equal(sun.minutes,600);
  assert.equal(sun.startsDark,true);assert.equal(sun.endsDark,false);
  const marks=peaks([],{sun,start,total:end-start,at:t=>t/H});
  assert.deepEqual(marks.map(p=>[p.id,p.d]),[['rise',10]]);
  const v=planVerdict({start,end,sun});
  assert.match(v.line,/Tramo de noche/);
  assert.doesNotMatch(v.line,/llegada .*de noche/i);
  assert.match(gearList({start,end,sun}).find(g=>g.id==='foco').why,/LLEGADA DE DÍA/);
  assert.equal(routeLight(2*H,3*H,0,sunAt).minutes,60);
  assert.equal(routeLight(9*H,18*H,0,sunAt).minutes,0);
  assert.equal(routeLight(12*H,58*H,0,sunAt).minutes,1440);
});
test('Las cantidades entre recargas suman el consumo total pese a los cambios de temperatura',()=>{
  const amount=ms=>Math.max(600*ms/H,402.5*Math.min(ms/H,4)+900*Math.max(0,ms/H-4));
  const parts=[0,4].map(t=>segmentDemand(amount,t*H,(t+4)*H,8*H,false));
  assert.deepEqual(parts,[2400,2810]);
  assert.equal(parts[0]+parts[1],5210);
  const rate=t=>t*501.3;
  for(const official of [true,false]){
    const legs=[0,1,2].map(n=>segmentDemand(rate,n,n+1,3,official));
    assert.equal(legs[0],official?502:510);
    assert.equal(legs.reduce((s,n)=>s+n),1510);
  }
});
test('Gravel no suma asfalto, huecos ni partes sin clasificar al tramo continuo',()=>{
  const parts=[[5000,9000,'sendero'],[0,5000,'pista'],[9000,12000,''],[12000,19000,'pista'],[20000,24000,'pista'],[24000,30000,'carretera']];
  const segs=parts.map(([d0,d1,cls])=>({d0,d1,cls}));
  const r=gravelGround(segs,28000);
  assert.deepEqual([r.key.from,r.key.to,r.known,r.pista,r.sendero],[0,9000,24000,16000,4000]);
  assert.equal(segs[0].d0,5000);
  assert.equal(gravelGround([],28000).key,null);
  assert.equal(gravelGround([{d0:0,d1:15000,cls:'pista',miss:true}],28000).known,0);
});
test('Las ocho horas dependen del Planner. El gravel corto también tiene tarjeta',()=>{
  assert.equal(isUltra(8*H-1),false);
  assert.equal(distancePlan({...plan,tl:{...plan.tl,total:7*H}}),null);
  const r=distancePlan({...plan,pace:{profile:'gravel'},tl:{total:4*H,t:[0,H,2*H,3*H,4*H]}});
  assert.equal(r.gravel,true);assert.equal(r.ultra,false);
  assert.match(distanceHtml(r),/Sin datos de firme/);
  assert.doesNotMatch(distanceHtml(r),/ ml| L previstos/);
  assert.equal(distancePlan(plan).ultra,true);
});
test('Noche recortada a la ruta. Antes de amanecer, después del ocaso y dos noches',()=>{
  const h=(a,b)=>nightWindows(a*H,b*H,0,sunAt).map(n=>[n.from/H,n.to/H]);
  assert.deepEqual(h(1,4),[[1,4]]);
  assert.deepEqual(h(3,10),[[3,7]]);
  assert.deepEqual(h(8,19),[]);
  assert.deepEqual(h(21,26),[[21,26]]);
  assert.deepEqual(h(14,58),[[19,31],[43,55]]);
  assert.equal(nightWindows(0,20*H,0,()=>null),null);
  const p=distancePlan(plan);
  assert.deepEqual([p.dark,p.nights[0].a,p.nights[0].b],[7*H,10000,80000]);
});
test('El reloj cuenta cambios de día locales y redondea una sola vez',()=>{
  const d=new Date(2026,6,31,20,0).getTime();
  assert.match(dayClock(d,d+4*H-5000),/00:00 \+1$/);
  assert.match(dayClock(d,d+2*DAY),/20:00 \+2$/);
});
test('Dos noches mantienen el orden de los avisos solares y el día de cada paso',()=>{
  const start=new Date(2026,0,8,17).getTime(),end=start+40*H;
  const sun={nights:[{from:start+2*H,to:start+14*H},{from:start+26*H,to:start+38*H}]};
  assert.deepEqual(lightLabels(start,end,sun),[['Se pone el sol','19:00'],['Amanece','07:00 +1'],
    ['Se pone el sol','19:00 +1'],['Amanece','07:00 +2']]);
  assert.deepEqual(lightLabels(start,end,{nights:[{from:start,to:end}]}),[]);
});
test('Las recargas no disponibles se excluyen y dos en la misma ubicación forman un solo tramo',()=>{
  const water={total:10*H,demand:(a,b)=>(b-a)/H*500,points:[
    {d:40000,ms:5*H,name:'Estación',confirmed:false},{d:40000,ms:5*H,ml:500,confirmed:true},
    {d:20000,ms:2*H,unavailable:true},{d:80000,ms:10*H},{d:0,ms:0}]};
  const legs=supplyLegs({total:80000,water,elapsed});
  assert.deepEqual(legs.map(l=>[l.to,l.need,l.span]),[[40000,2500,4*H],[80000,2500,4*H]]);
  assert.equal(legs[0].confirmed,false);
  assert.equal(water.points[0].d,40000);
});
test('El primer déficit precede al tramo más largo. Relojes de agua y paso independientes',()=>{
  const water={total:10*H,demand:(a,b)=>(b-a)/H*500,points:[{d:20000,ms:2.5*H,name:'<img src=x>'}],
    assessment:{state:'deficit',runOut:2*H}};
  const r=distancePlan({...plan,water,waterEnd:ms=>ms/H*8000,controls:[{margin:2*H},{d:70000,margin:-H,name:'<script>',at:22*H}]});
  assert.equal(r.key.to,20000);assert.equal(r.outD,16000);assert.equal(r.key.span,2*H);assert.equal(r.key.need,1250);
  const txt=distanceHtml(r,{volume:String});
  assert.doesNotMatch(txt,/<script>|<img/);assert.match(txt,/60 min tarde/);
  water.assessment={state:'pending',confirmedRunOut:0};
  const other=distancePlan({...plan,water,waterEnd:()=>0});
  assert.equal(other.outD,0);assert.equal(other.key.to,20000);
  water.assessment={state:'covered'};
  assert.equal(distancePlan({...plan,water}).key.from,20000);
});
test('Modo sencillo con paradas sin atribuirles agua e integración con XCM',()=>{
  const t=[...plan.tl.t];t.dw=[{d:30000,ms:15*60000},{d:30000,ms:4*60000}];
  const stops=[{d:10000,name:'No se para',stop:0},{d:30000,name:'Avituallamiento de la umbría',stop:15}];
  const r=distancePlan({...plan,tl:{...plan.tl,t},pace:{profile:'mtb'},stops});
  assert.equal(r.legs[0].name,stops[1].name);
  assert.equal(r.paused,19*60000);assert.equal(r.legs.length,2);
  const html=distanceHtml(r,{compact:true});assert.match(html,/19 min de paradas/);
  assert.doesNotMatch(html,/registrada|Por confirmar|\bml\b/);
});
