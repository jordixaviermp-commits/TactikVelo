import test from 'node:test';
import assert from 'node:assert/strict';
import { applyGoal, migratePace, resolveClimbs, buildTrack, paceTimeline, timeline, rideLoad, timeAt, distAtTime } from '../logic.js';
import { astraStudy } from '../astra-engine.js';

// Trazados sintéticos. Ningún tiempo grabado interviene en las previsiones.
const start = Date.UTC(2025, 6, 8, 8);
const degree = 180 / (Math.PI * 6371008.8);
const rider = {profile:'mtb', terrain:'mtb', intent:'z2', ftp:265, rider:68, bike:12};
const close = (x,y,tol=.001) => assert.ok(Math.abs(x-y)<tol, x+' frente a '+y);
function route({length=2400, step=5, grade=()=>0, heading=()=>0, cls='pista', pace={}, dwells=[]}={}) {
  let x=0, y=0, ele=600;
  const raw=Array.from({length:1+length/step},(_,i)=>{
    if(i){
      const d=(i-.5)*step, angle=heading(d)*Math.PI/180;
      x+=step*Math.sin(angle);
      y+=step*Math.cos(angle);
      ele+=step*grade(d);
    }
    return {lat:y*degree, lon:x*degree, ele};
  });
  const {points,distance,quality}=buildTrack(raw);
  const surfaces=cls?[{d0:0,d1:distance,cls}]:[];
  const p={...rider,...pace};
  const tl=timeline(points,paceTimeline(p,dwells,{surfaces}));
  return {points,tl,pace:p,stops:tl.t.dw||[],surfaces,ground:null,quality:[],hasEle:true,noise:quality.noise,start};
}
function study(input,pace={},options={}) {
  return astraStudy({...input,...options,pace:{...input.pace,...pace}});
}
const segmentMs=(input,tl,a,b)=>timeAt(input.points,tl.t,b)-timeAt(input.points,tl.t,a);
const maxW=tl=>Math.max(...tl.seg.w);

test('Astra requiere una MTB y un trazado válido',()=>{
  const input=route();
  for(const profile of ['gravel','road_endurance','road_aero']){
    assert.equal(study(input,{profile}),null);
  }
  assert.equal(study(input,{terrain:'road'}),null);
  assert.equal(astraStudy(),null);
  assert.equal(astraStudy({...input,tl:null}),null);
  assert.equal(astraStudy({...input,points:[]}),null);
  const points=input.points.map((q,i)=>i===8?{...q,d:NaN}:q);
  assert.equal(astraStudy({...input,points}),null);
  const race=study(input,{goal:'competir',intent:'race'});
  assert.equal(race.competing,true);
  assert.equal(study(input).competing,false);
  assert.ok(race.timeline.moving<study(input).timeline.moving);
});

test('El horario conserva las pausas entre puntos, incluidas dos en el mismo intervalo, con y sin índice',()=>{
  const dwells=[{d:326,min:2},{d:328,min:3},{d:1120,min:1}];
  const input=route({step:10,dwells});
  const anonymous=input.stops.map(({d,ms})=>({d,ms}));
  const known=study(input).timeline;
  const auto=study(input,{},{stops:anonymous}).timeline;
  for(const t of [known,auto]){
    const {seg}=t;
    assert.equal(t.t.length,input.points.length);
    assert.equal(t.t[0],0);
    assert.equal(t.t.at(-1),t.total);
    assert.ok(t.t.every((v,i)=>Number.isFinite(v)&&(!i||v>t.t[i-1])));
    assert.equal(t.t.dw.length,dwells.length);
    assert.ok(t.t.dw.every(s=>Number.isInteger(s.j)));
    close(t.total-t.moving,360000);
    close(seg.dt.reduce((a,b)=>a+b,0),t.moving);
    for(const a of [seg.dt,seg.w,seg.tired])assert.equal(a.length,t.t.length-1);
    assert.ok(seg.dt.every(v=>Number.isFinite(v)&&v>0));
    assert.ok(seg.w.every(v=>Number.isFinite(v)&&v>=0));
    close(rideLoad(seg).movingMs,t.moving);
    for(const {d,min} of dwells){
      const arrival=timeAt(input.points,t.t,d);
      close(distAtTime(input.points,t.t,arrival+min*30000),d);
    }
  }
  close(known.total,auto.total);
  close(rideLoad(known.seg).kJ,rideLoad(auto.seg).kJ);
});

test('El resultado es repetible e independiente de los vatios y del gasto de otros motores',()=>{
  const input=route({grade:d=>d<800 ? .07 : d>1500 ? -.06 : 0});
  const copy=structuredClone(input);
  const first=study(input);
  assert.deepEqual(input,copy);
  const again=study(input);
  assert.deepEqual(again.timeline,first.timeline);
  const seg={...input.tl.seg,energy:1.28,w:input.tl.seg.w.map(()=>500)};
  const other=study(input,{},{tl:{...input.tl,seg}});
  assert.equal(other.timeline.seg.energy??1,1);
  assert.notEqual(other.timeline.seg.w,seg.w);
  close(first.timeline.moving,other.timeline.moving);
  close(rideLoad(first.timeline.seg).kJ,rideLoad(other.timeline.seg).kJ);
  assert.ok(first.margin>0 && first.margin<first.timeline.moving);
});

test('Una curva obliga a frenar antes del vértice y a recuperar velocidad al salir',()=>{
  const straight=route();
  const turn=route({heading:d=>d<1200?0:105});
  const a=study(straight).timeline,b=study(turn).timeline;
  assert.ok(b.moving>a.moving);
  for(const [from,to] of [[1150,1200],[1200,1250]]){
    assert.ok(segmentMs(turn,b,from,to)>segmentMs(straight,a,from,to));
  }
  const sparse=study(route({step:20,heading:d=>d<1200?0:105})).timeline;
  assert.ok(Math.abs(sparse.moving/b.moving-1)<.025);
  const twist=study(route({heading:d=>Math.floor(d/60)%2?90:0})).timeline;
  assert.ok(twist.moving>b.moving);
});

test('El esfuerzo automático en un muro se modera cuando la subida se prolonga',()=>{
  const short=study(route({grade:d=>d>=500&&d<620 ? .14 : 0}));
  const long=study(route({grade:d=>d>=500&&d<2100 ? .14 : 0}));
  assert.ok(short.climbM>0 && short.climbM<long.climbM);
  assert.ok(maxW(short.timeline)>rider.ftp*.74);
  const sustained=long.timeline.seg.w.slice(300,360);
  assert.ok(maxW(short.timeline)>sustained.reduce((a,b)=>a+b,0)/sustained.length);
});

test('El umbral de muro incluye el 10 % y solo cuenta si hay altimetría',()=>{
  const hill=route({length:800,step:10,grade:()=>.1});
  close(study(hill).climbM,hill.points.at(-1).d);
  assert.equal(study(route({length:800,step:10,grade:()=>.09})).climbM,0);
  assert.equal(study(hill,{},{hasEle:false}).climbM,0);
});

test('Dos muros iguales y próximos agotan parte de la reserva y una pausa permite recuperarla',()=>{
  const hill=route({length:1600,step:10,grade:d=>(d>200&&d<460||d>650&&d<910) ? .15 : 0});
  const ride=study(hill).timeline;
  const rested=study(hill,{},{stops:[{d:550,ms:150000}]}).timeline;
  const peak=(tl,a,b)=>Math.max(...tl.seg.w.slice(a,b));
  assert.ok(peak(ride,24,44)>peak(ride,69,89));
  assert.ok(peak(rested,69,89)>peak(ride,69,89));
  close(peak(rested,24,44),peak(ride,24,44));
});

test('Se respetan potencia manual, tramos fijados y fatiga progresiva',()=>{
  const manual={intent:'custom',pFlat:140,pClimb:192,pDown:30};
  const ramp=route({grade:()=>.12,pace:manual});
  const base=study(ramp).timeline;
  assert.ok(maxW(base)<=manual.pClimb+.01);
  const long=route({length:42000,step:25,grade:()=>.025});
  const fresh=study(long).timeline;
  const drift={on:true,afterH:10,afterKm:10,pct:15};
  const tired=study(long,{drift}).timeline;
  assert.ok(tired.moving>fresh.moving);
  assert.ok(tired.seg.tired.some(Boolean));
  assert.ok(tired.seg.w.at(-10)<fresh.seg.w.at(-10));
  const efforts=[{d0:34000,d1:36000,w:215}];
  const fixed=study(long,{drift,efforts}).timeline;
  close(fixed.seg.w[1400],215,.1);
});

test('La dificultad declarada y el selector afectan al sendero y no a la pista',()=>{
  const down=route({grade:()=>-.10,cls:'sendero'});
  const length=down.points.at(-1).d;
  const q={quality:[{d0:0,d1:length,q:'veryTechnical'}]};
  const rough=study(down,{},q);
  const easy=study(down,{mtbTrail:'flow'},q);
  const manual=study(down,{mtbTrail:'veryTechnical'});
  close(rough.trailM,length,.1);
  close(rough.roughM,length,.1);
  assert.ok(rough.technicalMs>0 && rough.technicalMs<=rough.timeline.moving+.01);
  assert.ok(easy.timeline.moving<rough.timeline.moving);
  assert.ok(easy.timeline.moving<manual.timeline.moving);
  const partial=study(down,{},{quality:[{d0:length/2,d1:length,q:'veryTechnical'}]});
  assert.ok(partial.technicalMs>0 && partial.technicalMs<rough.technicalMs);
  const track=route({grade:()=>-.10});
  const normal=study(track);
  const selected=study(track,{mtbTrail:'veryTechnical'});
  close(normal.timeline.moving,selected.timeline.moving);
  assert.equal(selected.trailM,0);
  assert.equal(selected.technicalMs,0);
});

test('Los minutos detenidos en sendero no suman marcha técnica ni trabajo al cambiar la densidad de puntos',()=>{
  const compare=step=>{
    const trail=route({length:800,step,grade:()=>.06,cls:'sendero'});
    const result=study(trail,{mtbTrail:'veryTechnical'},{stops:[{d:512,ms:40000}]});
    close(result.technicalMs,result.timeline.moving);
    close(result.timeline.total-result.technicalMs,40000);
    return rideLoad(result.timeline.seg);
  };
  const fine=compare(5),coarse=compare(25);
  assert.ok(Math.abs(coarse.movingMs/fine.movingMs-1)<.01);
  assert.ok(Math.abs(coarse.kJ/fine.kJ-1)<.01);
});

test('El firme detallado separa pista compacta, pista rota y huecos sin carretera confirmada',()=>{
  const input=route({cls:''}),length=input.points.at(-1).d;
  const ground=k=>study(input,{},{ground:[{d0:0,d1:length,k}]});
  const compact=ground('1'),broken=ground('5'),missing=study(input);
  assert.ok(broken.timeline.moving>compact.timeline.moving);
  assert.equal(broken.technicalMs,0);
  assert.ok(missing.uncertainM>compact.uncertainM);
  assert.equal(missing.trailM,0);
  assert.equal(missing.technicalMs,0);
  assert.equal(ground('x').trailM,0);
});

test('El viento, los neumáticos, la postura y el estilo de descenso cambian la simulación',()=>{
  const flat=route({cls:'carretera'});
  const wind=from=>({samples:[{d:0}],response:[{hourly:{
    time:[start/1000,(start+3600000)/1000],wind_speed_10m:[18,18],
    wind_direction_10m:[from,from],temperature_2m:[18,18]
  }}]});
  const calm=study(flat).timeline.moving;
  assert.ok(study(flat,{},wind(0)).timeline.moving>calm);
  assert.ok(study(flat,{},wind(180)).timeline.moving<calm);
  assert.ok(study(flat,{tyre:'fast'}).timeline.moving<study(flat,{tyre:'slow'}).timeline.moving);
  assert.ok(study(flat,{position:'low'}).timeline.moving<study(flat,{position:'upright'}).timeline.moving);
  const dirt=route({grade:()=>-.13});
  assert.ok(study(dirt,{descent:{dirt:'careful'}}).timeline.moving>study(dirt).timeline.moving);
});

test('Los límites entre muestras respetan las distancias de cada firme',()=>{
  const input=route({step:25,cls:''});
  const ground=[
    {d0:815,d1:1133,k:'d'}, {d0:326,d1:815,k:'f'}, {d0:0,d1:326,k:'2'},
    {d0:1475,d1:2400,k:'a'}, {d0:1133,d1:1250,k:'e'}
  ];
  const result=study(input,{},{ground});
  close(result.trailM,1250-326);
  close(result.roughM,1250-815);
  close(result.uncertainM,1475-1250);
  assert.ok(result.technicalMs>0);
  const unknown=study(input);
  close(unknown.uncertainM,input.points.at(-1).d);
  assert.ok(unknown.margin>0);
});

test('El instante de llegada a una parada coincide con el vértice, antes del tiempo detenido',()=>{
  const input=route({step:10});
  const i=75,d=input.points[i].d,ms=90000;
  const {timeline:tl}=study(input,{},{stops:[{d,ms}]});
  assert.equal(tl.t.dw[0].j,i);
  close(tl.t[i],tl.seg.dt.slice(0,i).reduce((a,b)=>a+b,0));
  close(timeAt(input.points,tl.t,d),tl.t[i]);
  close(distAtTime(input.points,tl.t,tl.t[i]+ms/2),d);
  close(tl.total-tl.moving,ms);
});

test('Los senderos técnicos son un subconjunto del tiempo total en sendero',()=>{
  const trail=route({step:10,cls:'sendero'});
  const q=[{d0:400,d1:1200,q:'technical'}];
  const result=study(trail,{},{quality:q});
  close(result.trailMs,result.timeline.moving);
  close(result.technicalMs,segmentMs(trail,result.timeline,400,1200),.1);
  assert.ok(result.trailMs>result.technicalMs);
  const automatic=study(trail,{},{quality:q,ground:[{d0:0,d1:2400,k:'f'}]});
  close(automatic.roughM,800);
});

test('Sin mapa, varias curvas en bajada moderan la marcha y conservan la incertidumbre',()=>{
  const grade=()=>-.085;
  const straight=study(route({cls:'',grade}));
  const bends=study(route({cls:'',grade,heading:d=>Math.floor(d/45)%2 ? 85 : 0}));
  assert.ok(bends.timeline.moving>straight.timeline.moving);
  assert.equal(bends.trailM,0);
  assert.equal(bends.timeline.surface.coverage,0);
  close(bends.uncertainM,2400,.01);
});

test('Una entrada nula se descarta y las paradas del Planner también admiten minutos',()=>{
  assert.equal(astraStudy(null),null);
  const input=route();
  const result=study(input,{},{stops:[{d:250,min:1.5}]}).timeline;
  close(result.total-result.moving,90000);
});

// En terreno desconocido la selección explícita de sendero desactiva la
// inferencia sin atribuir un tipo de firme a la pista. Sirve de control.
test('Astra MTB solo suaviza el límite de marcha libre en descensos abiertos sin mapa',()=>{
  const input=route({step:10,cls:'',grade:()=>-.08,dwells:[{d:1100,min:2}]});
  const old=study(input,{mtbTrail:'technical'}).timeline;
  const t=study(input).timeline;
  assert.ok(t.moving<old.moving*.98 && t.moving>=old.moving*.90);
  assert.ok(t.seg.dt.every((dt,i)=>dt>0&&Number.isFinite(t.seg.w[i])&&
    (input.points[i+1].d-input.points[i].d)*3600/dt<=34.001));
  assert.equal(t.t.dw.length,1);
  close(t.total-t.moving,120000);
  close(t.seg.dt.reduce((a,b)=>a+b,0),t.moving);
  assert.ok(t.t.every((v,i)=>!i||v>t.t[i-1]));
  close(study(input,{mtbTrail:'auto'}).timeline.moving,t.moving);
});

test('El ajuste de bajadas no se deduce de cotas ruidosas, huecos, tramos breves ni curvas en ese',()=>{
  for(const params of [
    {step:40},{length:160},{grade:()=>-.02},{grade:()=>.08},
    {heading:d=>35*Math.sin(2*Math.PI*d/110)}
  ]){
    const input=route({step:5,cls:'',grade:()=>-.08,...params});
    close(study(input).timeline.moving,study(input,{mtbTrail:'technical'}).timeline.moving);
  }
  const input=route({step:10,cls:'',grade:()=>-.08});
  for(const opts of [{noise:4},{hasEle:false},{surfaces:[{d0:0,d1:80,cls:'pista'}]},
      {ground:[{d0:0,d1:80,k:'2'}]},{quality:[{d0:0,d1:80,q:'rough'}]}]){
    close(study(input,{},opts).timeline.moving,study(input,{mtbTrail:'technical'},opts).timeline.moving);
  }
});

test('Astra MTB conserva los ritmos explícitos y no acumula el ajuste sobre el estilo elegido',()=>{
  const input=route({step:10,cls:'',grade:()=>-.08});
  for(const pace of [{intent:'race',goal:'ritmo'},{intent:'tempo'},{intent:'sweet'},{goal:'competir'},
      {intent:'custom',pFlat:160,pClimb:210,pDown:30},{descent:{dirt:'fast'}},
      {descent:{dirt:'careful'}},{efforts:[{d0:0,d1:100,w:160}]}]){
    const a=study(input,pace).timeline;
    const b=study(input,{...pace,mtbTrail:'technical'}).timeline;
    close(a.moving,b.moving);
    assert.ok(a.seg.w.every((w,i)=>w===b.seg.w[i]));
  }
});

test('Astra MTB aplica una sola vez la corrección a la intensidad de competición y al objetivo automático',()=>{
  const input=route({step:10,cls:'',grade:()=>-.08,dwells:[{d:840,min:1.5}]});
  const direct={...input.pace,intent:'race'};
  const goal=applyGoal(applyGoal(input.pace,'rodar'),'competir');
  const expected=study(input,direct).timeline;
  for(const p of [direct,goal,applyGoal(goal,''),migratePace(goal)]){
    const baseline=study(input,{...p,mtbTrail:'technical'}).timeline;
    const {timeline:t,competing}=study(input,p);
    assert.equal(competing,true);
    assert.ok(t.moving<baseline.moving*.98 && t.moving>=baseline.moving*.90);
    close(t.moving,expected.moving);
    close(t.total-t.moving,90000);
    close(t.seg.dt.reduce((a,b)=>a+b,0),t.moving);
    assert.ok(t.seg.dt.every((dt,i)=>dt>0&&Number.isFinite(t.seg.w[i])&&
      (input.points[i+1].d-input.points[i].d)*3600/dt<=34.001));
  }
});

test('El objetivo de competir no sobrescribe la intensidad, los vatios o las bajadas elegidas en Astra MTB',()=>{
  const input=route({step:10,cls:'',grade:()=>-.08});
  const race=applyGoal(input.pace,'competir');
  const manual=applyGoal({...input.pace,intent:'custom',pFlat:180,pClimb:240,pDown:45},'competir');
  assert.equal(manual.intent,'custom');
  const fixed=resolveClimbs({...race,climbs:[{d0:40,d1:160,w:110}]});
  assert.equal(fixed.efforts[0].w,110);
  for(const p of [manual,fixed,{...race,intent:'z2'},{...race,intent:'tempo'},
      {...race,intent:'sweet'},{...race,goal:'ritmo'},{...race,goal:'rodar'},
      {...race,descent:{dirt:'fast'}},{...race,descent:{dirt:'careful'}}]){
    const a=study(input,p).timeline;
    const b=study(input,{...p,mtbTrail:'technical'}).timeline;
    close(a.moving,b.moving);
    assert.deepEqual(a.seg.w,b.seg.w);
  }
});

test('La competición de Astra MTB respeta el mapa, la calidad de la señal y las curvas',()=>{
  const input=route({step:10,cls:'',grade:()=>-.08});
  const race=applyGoal(input.pace,'competir');
  const control={...race,mtbTrail:'technical'};
  for(const options of [{noise:4},{hasEle:false},{surfaces:[{d0:0,d1:90,cls:'pista'}]},
      {ground:[{d0:0,d1:90,k:'2'}]},{quality:[{d0:0,d1:90,q:'rough'}]}]){
    close(study(input,race,options).timeline.moving,study(input,control,options).timeline.moving);
  }
  for(const params of [{step:40},{length:160},{grade:()=>-.02},{grade:()=>.08},
      {heading:d=>35*Math.sin(2*Math.PI*d/110)}]){
    const track=route({step:5,cls:'',grade:()=>-.08,...params});
    close(study(track,race).timeline.moving,study(track,control).timeline.moving);
  }
});
