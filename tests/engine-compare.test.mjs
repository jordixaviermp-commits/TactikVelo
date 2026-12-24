import test from 'node:test';
import assert from 'node:assert/strict';
import {MEASURED,TRAIL_SHARE,bikeKind,engineAdvice,engineComparison,engineGuide,engineTraits,engineVerdict,groundParts,ownErrors,recommendEngine,splitDifference,trailTime} from '../engine-compare.js';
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
