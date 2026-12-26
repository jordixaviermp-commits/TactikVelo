import test from 'node:test';
import assert from 'node:assert/strict';
import {MEASURED,TRAIL_SHARE,bikeKind,contestErrors,engineAdvice,engineComparison,engineGuide,engineTraits,engineVerdict,groundParts,ownErrors,recommendEngine,routeKind,splitDifference,trailTime} from '../engine-compare.js';
import {minuteGap} from '../engine-fold.js';
import {buildTrack,paceTimeline,timeline,STRATEGY_ENGINES} from '../logic.js';
import {motionSnapshot} from '../motion-engine.js';
import {motionComparison} from '../motion-learning.js';
import {parallelMotion} from '../motion-planner.js';

const unit=180/Math.PI/6371008.8;
const road={profile:'road_endurance',terrain:'road',intent:'z2',ftp:240,pFlat:150,pClimb:180,pDown:60,rider:72,bike:8,ok:{},drift:{on:false}};
const mtb={...road,profile:'mtb',terrain:'mtb'},gravel={...road,profile:'gravel',terrain:'gravel'};
// 40 km: llano, puerto, bajada y llano
const height=d=>d<10000?200:d<20000?200+(d-10000)*.06:d<30000?800-(d-20000)*.06:200;
const track=buildTrack(Array.from({length:801},(_,i)=>({lat:41+i*50*unit,lon:1,ele:height(i*50)})));
const points=track.points,total=track.distance;
const grounds=[{d0:0,d1:total/2,cls:'carretera'},{d0:total/2,d1:total*.75,cls:'pista'},{d0:total*.75,d1:total,cls:'sendero'}];
const plan=(pace,dwells=[])=>timeline(points,paceTimeline(pace,dwells,{surfaces:grounds}));
const load={kJ:1200,np:180};
const plain=html=>html.replace(/<[^>]+>/g,' ').replaceAll('&nbsp;',' ').replace(/\s+/g,' ');

test('la recomendación sigue la bici y el terreno, y dice si está medida',()=>{
  const known={known:1,off:0};
  assert.deepEqual([recommendEngine({pace:road}).key,recommendEngine({pace:road}).state],['road','Medido']);
  assert.deepEqual([recommendEngine({pace:gravel}).key,recommendEngine({pace:gravel}).state],['motion','Sin medir']);
  assert.equal(recommendEngine({pace:mtb,...known,trail:TRAIL_SHARE}).key,'motion');
  assert.equal(recommendEngine({pace:mtb,...known,trail:TRAIL_SHARE-.01}).key,'mtb');
  assert.match(recommendEngine({pace:mtb,...known,trail:0}).why,/^No hay sendero\./);
  assert.match(recommendEngine({pace:mtb,...known,trail:.4,off:.1}).why,/40 % del tiempo en marcha va por sendero o fuera de los caminos del mapa/);
  // Sin el firme de media ruta no se da por bueno el reparto.
  const early=recommendEngine({pace:mtb,known:.3,trail:.3,loading:true});
  assert.deepEqual([early.key,early.state],['mtb','Provisional']);
  assert.match(early.why,/aún se está buscando/);
  assert.match(recommendEngine({pace:mtb,known:.3}).why,/^Falta el firme/);
});

test('las salidas del ciclista solo mandan con cinco o más y una ventaja clara',()=>{
  const pick=(a,b,n=5)=>recommendEngine({pace:road,own:[{key:'motion',n,error:a},{key:'road',n,error:b}].sort((x,y)=>x.error-y.error)});
  assert.equal(pick(2,4).key,'motion');
  assert.equal(pick(2,4).state,'Tus salidas');
  assert.match(pick(2,4).why,/En tus 5 salidas falló menos: 2 % frente al 4 % del Road 2\.0/);
  assert.equal(pick(2,4,4).key,'road');
  assert.equal(pick(3.2,4).key,'road');
  assert.equal(pick(4,2).state,'Medido');
  // Sin datos propios del recomendado no hay con qué compararlo.
  assert.equal(recommendEngine({pace:mtb,known:1,trail:0,own:[{key:'central',n:9,error:1}]}).key,'mtb');
});

test('el error propio separa la clase de bici y cuenta cada salida una vez',()=>{
  // Salida simulada sobre la previsión que guarda el plan, con un tiempo real `real` veces el previsto.
  const ride=(pace,engine,real)=>{
    const s=parallelMotion({engine,track,tl:plan(pace),pace,start:0,surfaces:()=>grounds,ground:()=>[]}),{raw,track:{n,ds}}=s;
    let clock=0;
    const intervals=Array.from({length:n},(_,i)=>{
      const ms=(raw.T[i+1]-raw.T[i])*1000*real,t0=clock;clock+=ms;
      return {a:i*ds,b:(i+1)*ds,t0,t1:clock,ms,powerOK:false,uncertain:false};
    });
    return motionComparison({motion:motionSnapshot(s),points,pace},intervals,[],(a,b)=>(b-a)*200);
  };
  const motion=[{at:1,m:ride(mtb,'motion',1.1)},{at:2,m:ride(road,'road',1.25)}];
  const rows=[{realMs:100,predictedMs:95,baseMs:80}],old=[{at:1,mtb:{rows}},{at:3,mtb:{rows}}];
  const mine=Object.fromEntries(ownErrors(mtb,{motion,mtb:old}).map(q=>[q.key,q]));
  assert.equal(mine.motion.n,1);
  assert.ok(Math.abs(mine.motion.error-100*(1-1/1.1))<.01);
  assert.deepEqual([mine.mtb.n,Math.round(mine.mtb.error)],[2,5]);
  assert.equal(mine.central.n,2,'la salida con los dos estudios no se cuenta dos veces en el Central');
  assert.equal(mine.road,undefined);
  const asphalt=ownErrors(road,{motion,mtb:old});
  assert.deepEqual(asphalt.map(q=>q.key).sort(),['central','road']);
  assert.deepEqual(ownErrors(gravel,{motion,mtb:old}),[]);
  assert.deepEqual(ownErrors(road),[]);
});

test('lo que no tiene camino en el mapa cuenta como sendero y se dice aparte',()=>{
  const segs=[{d0:0,d1:1000,cls:'pista'},{d0:1000,d1:3000,cls:''},{d0:3000,d1:4000,cls:'carretera'}];
  const parts=groundParts(segs,[{q:'mapped',d0:0,d1:1000},{q:'unmapped',d0:500,d1:1500},{q:'unmapped',d0:2500,d1:3500}]);
  assert.deepEqual(parts.map(p=>[p.d0,p.d1,p.cls]),[[0,1000,'pista'],[1000,1500,'unmapped'],[1500,2500,''],[2500,3000,'unmapped'],[3000,4000,'carretera']]);
  assert.deepEqual(groundParts(segs),segs,'sin calidad del trazado no cambia nada');
  const tl=plan(mtb),all=trailTime(points,tl,[{d0:0,d1:total/2,cls:'carretera'},{d0:total/2,d1:total,cls:'unmapped'}]);
  assert.ok(Math.abs(all.known-1)<1e-9);
  assert.ok(all.trail>.3&&all.trail<.7);
  assert.equal(all.trail,all.off);
  assert.deepEqual(trailTime(points,tl,[]),{known:0,trail:0,off:0});
});

test('el reparto de la diferencia suma la diferencia total, con las paradas aparte',()=>{
  const a=plan(mtb),b=plan({...mtb,intent:'custom',pFlat:170,pClimb:160},[{d:5000,min:5}]);
  const {slope,ground,stops}=splitDifference(points,a,b,grounds),sum=rows=>rows.reduce((x,r)=>x+r.ms,0);
  assert.equal(stops,300000);
  for(const rows of [slope,ground]){
    assert.ok(Math.abs(sum(rows)+stops-(b.total-a.total))<1);
    assert.ok(Math.abs(rows.reduce((x,r)=>x+r.metres,0)-total)<1);
  }
  assert.deepEqual(slope.map(r=>r.label),['Subidas','Llano','Bajadas']);
  assert.deepEqual(ground.map(r=>r.label),['Carretera','Pista','Sendero']);
});

test('el veredicto compara la diferencia con el error habitual',()=>{
  const H=36e5,say=o=>engineVerdict({from:'central',to:'mtb',moving:3*H,pace:mtb,...o});
  assert.equal(say({diff:0}).level,'same');
  // 6,5 % de tres horas son unos 12 minutos.
  assert.deepEqual([say({diff:12}).level,say({diff:13}).level],['close','apart']);
  assert.match(say({diff:-4}).text,/^Llegas 4 min antes que con el Central\. Da casi igual: su error habitual en una salida así ronda los 12 min\./);
  assert.match(say({diff:20}).text,/aquí la elección cuenta/);
  assert.match(say({diff:5,name:'Automático'}).text,/^Llegas 5 min después que en automático\./);
  assert.match(say({diff:1,moving:H/4}).text,/ronda el minuto\./);
  assert.equal(say({diff:9,pace:gravel,to:'motion'}).level,'unknown');
  // El Conservador no busca acertar: no se mide por su error.
  assert.match(say({diff:30,to:'slow'}).text,/^Añade 30 min de margen a tu plan\./);
  assert.match(say({diff:-3,from:'motion',to:'slow'}).text,/no añade margen/);
  assert.match(say({diff:-30,from:'slow'}).text,/lleva margen añadido/);
});

test('todos los motores tienen pros y contras con las tres clases de bici',()=>{
  for(const key of Object.keys(STRATEGY_ENGINES))for(const pace of [road,mtb,gravel]){
    const text=plain(engineTraits(key,pace));
    assert.match(text,/A favor \S.{8,} En contra \S.{8,}/,key+' '+bikeKind(pace));
    assert.doesNotMatch(text,/undefined|NaN|null/);
  }
  for(const {error} of Object.values(MEASURED))for(const key of Object.keys(error))assert.ok(STRATEGY_ENGINES[key]);
});

test('la comparación enseña cifras, dónde cambia y pros y contras, sin huecos',()=>{
  const a=plan(mtb),b=plan({...mtb,intent:'custom',pFlat:120,pClimb:140}),arrival=ms=>'h'+Math.round(ms/60000);
  const html=(from,to,pace=mtb)=>engineComparison({points,grounds,pace,arrival,from:{key:'central',tl:a,load,...from},to:{key:'mtb',tl:b,load,...to}});
  const text=plain(html({name:'Automático'}));
  assert.match(text,new RegExp(`Llegas ${minuteGap(a.total,b.total)} min después que en automático`));
  for(const part of ['Central · el que usa el automático','Duración','Llegada','Trabajo 1200 kJ','Potencia NP 180 W','Error medido 6,5 % 5 %','Por pendiente','Subidas','Por firme','Sendero 10 km'])assert.ok(text.includes(part),part);
  assert.doesNotMatch(html({name:'Automático'}),/undefined|NaN|is-primary/);
  assert.doesNotMatch(text,/Paradas/);
  assert.match(plain(html({},{load:null})),/Trabajo 1200 kJ —/);
  assert.doesNotMatch(plain(html({},{},gravel)),/Error medido/);
  // Con el mismo horario no se inventa un reparto ni se repite el motor.
  const same=plain(html({name:'Automático'},{key:'central',tl:a}));
  assert.match(same,/Da la misma hora de llegada que tu plan/);
  assert.doesNotMatch(same,/Dónde cambia/);
  assert.equal(same.match(/A favor/g).length,1);
});

test('el consejo ofrece el motor sin aplicarlo y calla el botón si ya está elegido',()=>{
  const advice=recommendEngine({pace:road}),html=engineAdvice(advice,{pace:road});
  assert.match(html,/<button type="button" class="tv-action" data-act="step-pick" data-engine="road">Usar Motor Road 2\.0<\/button>/);
  assert.match(plain(html),/Medido: 33 salidas de carretera de un ciclista, con un 2,5 % de error medio\./);
  assert.doesNotMatch(engineAdvice(advice,{pace:road,selected:'road'}),/<button/);
  const own=[{key:'motion',n:6,error:1.5},{key:'road',n:5,error:3}],mine=plain(engineAdvice(recommendEngine({pace:road,own}),{pace:road,own}));
  assert.match(mine,/Tus salidas\. Error en tus salidas incluidas: Opus 5\.6 1,5 % \(6\) · Road 2\.0 3 % \(5\)\./);
  assert.doesNotMatch(mine,/de un ciclista/);
  assert.match(plain(engineAdvice(recommendEngine({pace:gravel}),{pace:gravel})),/Sin medir\. Usar/);
});

test('la guía general dice lo mismo que la recomendación',()=>{
  const text=plain(engineGuide());
  assert.match(text,/Carretera Road 2\.0 2,5 %/);
  assert.match(text,/MTB con un 20 % o más de sendero Opus 5\.6 5 %/);
  assert.match(text,/MTB con menos sendero Motor MTB 5 %/);
  assert.match(text,/Gravel Opus 5\.6 sin medir/);
  assert.doesNotMatch(engineGuide(),/ open>/);
  assert.match(engineGuide(true),/ open>/);
});

test('comparar GPT 6.3 Astra Mountain Bike no atribuye un margen de error sin medir',()=>{
  for(const [from,to] of [['astra','motion'],['mtb','astra'],['astra','mtb2']]){
    const v=engineVerdict({from,to,diff:8,moving:7200000,pace:mtb});
    assert.equal(v.level,'unknown');
    assert.match(v.text,/8 min después/);
    assert.doesNotMatch(v.text,/NaN|undefined|error habitual/);
  }
});

test('El historial no vuelve a ofrecer Central ni Astra de otra modalidad como recomendación',()=>{
  const own=['central','precision','road','motion','mtb'].map((key,i)=>({key,n:8,error:i*2}));
  const advice=recommendEngine({pace:mtb,known:1,trail:0,own});
  assert.equal(advice.key,'motion');
  assert.equal(advice.state,'Tus salidas');
  const html=engineAdvice(advice,{pace:mtb,own});
  assert.doesNotMatch(html,/Central|Astra|Road 2/);
  assert.match(html,/data-engine="motion"/);
  assert.equal(recommendEngine({pace:road,own:[{key:'central',n:10,error:1},{key:'road',n:10,error:5}]}).key,'road');
});

test('el tipo de recorrido distingue el ratoneo, la pista y el firme que falta',()=>{
  assert.equal(routeKind(road),'road');
  assert.equal(routeKind(gravel),'gravel');
  assert.equal(routeKind(mtb,{trail:.1,known:.8},points),'mtb-track');
  assert.equal(routeKind(mtb,{trail:.4,known:.8},points),'mtb-mixed');
  assert.equal(routeKind(mtb,{trail:.6,off:.6,known:.8},points),'mtb-unknown');
  const manual={...mtb,mtbTrail:'veryTechnical'};
  assert.equal(routeKind(manual,{trail:.4,known:.9},points),'mtb-technical');
  assert.equal(routeKind(manual,{trail:0,known:1},points),'mtb-track');
  const bends=Array.from({length:101},(_,i)=>({d:i*15,lat:41+Math.floor(i/2)*15*unit,lon:1+Math.ceil(i/2)*20*unit}));
  assert.equal(routeKind(mtb,{},bends),'mtb-technical');
  assert.equal(routeKind(mtb,{},bends.slice(0,5)),'mtb-unknown');
});

test('solo los muros cortos repetidos y repartidos activan la categoría técnica por pendiente',()=>{
  const hill=d=>Math.max(0,120-Math.abs(d-300))*.15;
  const kind=(profile,step=10)=>{
    const {points}=buildTrack(Array.from({length:6000/step+1},(_,i)=>({lat:41+i*step*unit,lon:1,ele:200+profile(i*step)})));
    return routeKind(mtb,{known:.95},points);
  };
  assert.equal(kind(d=>hill(d%1000)),'mtb-technical');
  assert.equal(kind(hill),'mtb-track');
  assert.equal(kind(d=>d*.12),'mtb-track');
  assert.equal(kind(d=>Math.sin(d/18)*3+(d%500===0?20:0)),'mtb-track');
  assert.equal(kind(d=>hill(d%1000),100),'mtb-track');
  assert.equal(kind(d=>hill(d%1000)*.4),'mtb-track');
});

test('la comparativa exige los mismos motores, disciplina y tipo, y salidas terminadas antes del plan',()=>{
  const kind='mtb-technical';
  const ride=(at,errors=[1,3,5,8])=>({at,end:at+10,profile:'mtb',contest:{kind,version:1,
    rows:errors.map((error,i)=>({key:['astra','motion','mtb','mtb2'][i],error}))}});
  const history=[ride(10),ride(10),ride(20,[3,7,5,6]),ride(30,[1,2]),ride(35,[1,2,NaN,3]),
    {...ride(40),profile:'gravel'},ride(50),ride(60),ride(95),ride(100)];
  history[6].contest.kind='mtb-mixed';
  history[7].contest.rows.push(history[7].contest.rows[0]);
  assert.deepEqual(contestErrors(mtb,kind,history,100),[
    {key:'astra',n:2,error:2},{key:'mtb',n:2,error:5},{key:'motion',n:2,error:5},{key:'mtb2',n:2,error:7}]);
  assert.deepEqual(contestErrors(road,kind,history),[]);
  assert.deepEqual(contestErrors(mtb,'mtb-unknown',history),[]);
});

test('el automático distingue las comparaciones de igual recorrido del antiguo histórico por motor',()=>{
  const kind='mtb-track',own=[{key:'motion',n:6,error:1},{key:'mtb',n:6,error:5}];
  const choose=(n,margin=1)=>recommendEngine({pace:mtb,known:1,trail:.1,own,kind,
    paired:['mtb','mtb2','motion','astra'].map((key,i)=>({key,n,error:[6,2+margin,7,2][i]}))});
  assert.equal(choose(4).key,'mtb','el histórico sin emparejar nunca cambia el motor');
  assert.equal(choose(5,.9).key,'mtb','un empate práctico conserva la referencia general');
  const winner=choose(5);
  assert.equal(winner.key,'astra');
  assert.equal(winner.legacyMtb,true);
  assert.match(winner.why,/5 salidas.*MTB con poco sendero.*2 %.*3 %.*mismos tramos/);
  assert.doesNotMatch(engineAdvice(winner,{pace:mtb,own}),/undefined|NaN|41 salidas|Opus 5.6 1/);
  const incomplete={pace:mtb,kind,known:1,paired:winner.paired.slice(0,3)};
  assert.equal(recommendEngine(incomplete).key,'mtb');
  assert.equal(recommendEngine({...incomplete,paired:winner.paired.map((r,i)=>i?{...r,n:6}:r)}).key,'mtb');
  assert.equal(recommendEngine({...incomplete,kind:'mtb-unknown',paired:winner.paired}).key,'mtb');
});

test('el resumen permite elegir y comparar, muestra las cifras existentes y escapa sus textos',()=>{
  const metrics={duration:'1:15 h',arrival:'10:42',np:'209 W',work:'840 kJ'};
  const advice=recommendEngine({pace:road});
  const html=engineAdvice(advice,{pace:road,metrics,compare:true});
  assert.match(plain(html),/Motor recomendado Motor Road 2\.0 1:15 h Llegada 10:42 840 kJ NP 209 W/);
  assert.match(html,/data-act="step-pick" data-engine="road">Usar recomendado/);
  assert.match(html,/data-act="step-list" aria-expanded="false">Comparar motores/);
  const open=engineAdvice(advice,{pace:road,selected:'road',metrics:{duration:'<img>'},compare:true,expanded:true});
  assert.match(open,/aria-expanded="true">Ocultar motores/);
  assert.doesNotMatch(open,/step-pick|undefined|<img>|NP /);
});

test('los detalles solo muestran el error personal con suficientes comparaciones emparejadas',()=>{
  const a=plan(mtb),b=plan({...mtb,intent:'custom',pFlat:110,pClimb:135});
  const html=n=>plain(engineComparison({points,grounds,pace:mtb,arrival:()=>'',from:{key:'motion',tl:a},to:{key:'astra',tl:b},
    paired:['motion','mtb','mtb2','astra'].map((key,i)=>({key,n,error:3-i}))}));
  assert.match(html(5),/Error en tus 5 salidas similares 3 % 0 %/);
  assert.doesNotMatch(html(5),/Falta un margen de error comparable/);
  assert.match(html(4),/Falta un margen de error comparable/);
  assert.doesNotMatch(html(4),/Error en tus/);
});
