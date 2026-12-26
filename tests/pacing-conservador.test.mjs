import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../logic.js';
import {surfaceModel,windingFactors,SURFACE_PHYSICS} from '../lib/track.js';
const near=(a,b,tol=1e-6)=>assert.ok(Math.abs(a-b)<=tol, a+' != '+b);
const track=(km,ele=()=>300)=>R.buildTrack(Array.from({length:km*20+1},(_,i)=>({lat:41+i*50/111195,lon:0,ele:ele(i/20)})));
const pace={ftp:250,intent:'z2',profile:'mtb',rider:72,bike:12};
const all=(tr,cls)=>[{d0:0,d1:tr.distance,cls}];
const tl=(tr,cls)=>R.timeline(tr.points,R.paceTimeline(pace,[],{surfaces:all(tr,cls)}));
test('firme exacto, mezcla ponderada y huecos sin etiquetas',()=>{
  const model=surfaceModel(100,[{d0:0,d1:40,cls:'carretera'},{d0:40,d1:80,cls:'pista'},{d0:80,d1:100,cls:'sendero'}],'mtb');
  near(model.at(0,40).crr,.0045); near(model.at(40,80).speedMultiplier,.9); near(model.at(80,100).vmax,22);
  near(model.senderoShare,.2); near(model.at(0,100).crr,.009);
  const mix=surfaceModel(100,[],'mtb',{carretera:40,pista:40,sendero:20});
  near(mix.at(0,20).crr,.009); near(mix.at(0,20).speedMultiplier,.9); near(mix.senderoShare,.2);
  const partial=surfaceModel(100,[{d0:0,d1:20,cls:'sendero'},{d0:20,d1:40,cls:'pista'}],'mtb');
  near(partial.coverage,.4); near(partial.at(50,60).crr,.01188); near(partial.senderoShare,.392);
  near(surfaceModel(100,[],'mtb').senderoShare,.2);
});
test('a misma potencia cada superficie penaliza el tiempo y respeta su tope de descenso',()=>{
  const flat=track(5),down=track(5,k=>1500-k*200);
  assert.ok(tl(flat,'carretera').moving<tl(flat,'pista').moving);
  assert.ok(tl(flat,'pista').moving<tl(flat,'sendero').moving);
  for(const [cls,physics] of Object.entries(SURFACE_PHYSICS)){
    const t=tl(down,cls);
    for(let i=1;i<down.points.length;i++) assert.ok((down.points[i].d-down.points[i-1].d)/t.seg.dt[i-1]*3600<=physics.vmax+1e-6);
  }
});
test('ratoneo solo ante giros repetidos: 15–30 %, no penaliza rectas',()=>{
  const straight=track(1);
  assert.ok([...windingFactors(straight.points)].every(x=>x===1));
  let lat=41,lon=0; const pts=[{lat,lon,ele:300}];
  for(let i=0;i<60;i++){if(i%2)lat+=.00025;else lon+=.00033;pts.push({lat,lon,ele:300});}
  const bends=R.buildTrack(pts);
  const factors=windingFactors(bends.points);
  assert.ok([...factors].filter(v=>v<1).length>20);
  assert.ok([...factors].every(v=>v===1 || (v>=.7-1e-9 && v<=.85+1e-9)));
});
test('horquilla por disciplina y umbral estricto de meteo y sendero; paradas no se multiplican',()=>{
  const t={moving:3600000,total:4200000,surface:{senderoShare:.15}};
  for(const [discipline,fast,slow] of [['road',.96,1.06],['gravel',.94,1.12],['mtb',.94,1.15]]){
    const r=R.paceRange(t,discipline,[{gust:45,rainProb:40}]);
    near(r.fastTotalMs,t.moving*fast+600000);near(r.slowTotalMs,t.moving*slow+600000);near(r.stopMinutes,10);
  }
  t.surface.senderoShare=.151;
  near(R.paceRange(t,'mtb',[{gust:46,rainProb:41}]).slowTotalMs,3600000*1.23+600000);
  near(R.paceRange(t,'mtb',[{gust:46}]).slowFactor,1.23);
  near(R.paceRange(t,'mtb',[{rainProb:41}]).slowFactor,1.23);
});
test('timeline lenta mantiene la posición y duración de paradas incluso entre puntos',()=>{
  const tr=track(10),d=4025;
  const t=R.timeline(tr.points,R.paceTimeline(pace,[{d,min:10}],{surfaces:all(tr,'sendero')}));
  const r=R.paceRange(t,'mtb'), slow=R.conservativeTimeline(t,r);
  near(slow.total,r.slowTotalMs);near(slow.total-slow.moving,600000);
  near(R.timeAt(tr.points,slow.t,d),R.timeAt(tr.points,t.t,d)*r.slowFactor);
  near(R.distAtTime(tr.points,slow.t,R.timeAt(tr.points,slow.t,d)+300000),d);
  near(R.timeAt(tr.points,slow.t,tr.distance),slow.total);
});
test('logística conservadora: cantidades, agua hasta fuentes y ocaso',()=>{
  const total=4*3600000,model={moving:total,total:total+600000,surface:{senderoShare:.2}};
  const r=R.paceRange(model,'mtb'),slow=r.slowTotalMs;
  const bottles=[{ml0:1000,ml:1000,hc:0,na:0}];
  const d=R.drinkPlan(slow,{mlh:400,bottles,refills:[2*3600000]});
  near(d.need,slow/3600000*400);
  const legs=R.waterLegRequirements(slow,400,[{ms:7200000,d:20000,name:'Fuente'}],d,1000);
  near(legs[0].needMl,800); near(legs[0].missingMl,0); assert.ok(legs[1].missingMl>0);
  const start=Date.UTC(2026,0,1,12),sun={rise:start-3600000,set:start+model.total+10*60000};
  const v=R.rideVerdict({start,end:start+slow,sun,along:[{d:0,wind:0}]});
  assert.equal(v.level,'bad');
});
test('sin fuente real no se inventa recarga; cada parada adicional afecta al agua',()=>{
  const h=3600000,bottles=[{ml0:600,ml:600,hc:0,na:0}];
  const none=R.smartRefills(3*h,{mlh:300,bottles,allowVirtual:false});
  assert.equal(none.refills.length,0);assert.ok(none.plan.runOut!==null);
  const opts={mlh:300,bottles,allowVirtual:false,spots:[{ms:1.5*h,d:15000,name:'Fuente',kind:'fuente'}]};
  const a=R.smartRefills(3.4*h,opts),b=R.smartRefills(3.4*h,{...opts,refillDelayMs:10*60000});
  assert.equal(a.refills.length,1);assert.equal(b.refills.length,1);
  near(b.plan.need-a.plan.need,50);
  assert.equal(b.plan.runOut!==null,true);
});
test('caso sintético MTB con 20 % sendero y +1010 m: menor media y horquilla de +18 %',()=>{
  const tr=track(50,k=>300+505*(1-Math.cos(2*Math.PI*k/50)));
  const old=R.timeline(tr.points,R.paceTimeline(pace));
  const nu=R.timeline(tr.points,R.paceTimeline(pace,[],{surfaces:[{d0:0,d1:tr.distance*.8,cls:'pista'},{d0:tr.distance*.8,d1:tr.distance,cls:'sendero'}]}));
  assert.ok(nu.moving>old.moving*1.1);near(nu.surface.senderoShare,.2);
  near(R.paceRange(nu,'mtb').slowFactor,1.18);
  console.log('MTB sintético: media anterior '+(tr.distance/old.moving*3600).toFixed(1)+' km/h; nueva '+(tr.distance/nu.moving*3600).toFixed(1)+' km/h');
});

test('sin red: el ocaso de la salida de tarde sigue siendo el de hoy',()=>{
  const p={lat:41.6,lon:.6}, day=Date.UTC(2026,11,19), h=3600000;
  const sun=R.routeSun([p,p],null,day+15*h);
  near(sun.set,R.solarTimes(p.lat,p.lon,day+9*h).set);
  assert.ok(sun.set>day+16*h && sun.set<day+17*h);
  assert.equal(R.planVerdict({start:day+15*h,end:day+18*h,sun}).level,'bad');
});
test('el amanecer corresponde al origen y el ocaso al destino, con respaldo local',()=>{
  const a={lat:41,lon:-4}, b={lat:41,lon:2}, h=3600000;
  const wx=[{daily:{sunrise:[7*3600],sunset:[18*3600]}},{daily:{sunset:[17*3600]}}];
  assert.deepEqual(R.routeSun([a,b],wx,14*h),{rise:7*h,set:17*h});
  wx[1].daily.sunset=[null];
  near(R.routeSun([a,b],wx,14*h).set,R.solarTimes(41,2,14*h).set);
});
test('el veredicto no oculta agua ni ocaso con muestras vacías o parciales',()=>{
  const opts={start:1e6,end:5e6,sun:{rise:0,set:4e6},central:[{d:0}],slow:[{d:0}],dry:true};
  const v=R.planVerdict(opts);
  assert.equal(v.level,'bad');assert.match(v.line,/agua/);assert.match(v.line,/noche/);
  const calm={wind:5,windFrom:90,d:0,rainProb:0,code:0,gust:10,temp:18,feels:17};
  const ok={...opts,end:2e6,sun:{rise:0,set:8e6},dry:false,central:[calm],slow:[calm]};
  assert.equal(R.planVerdict(ok).level,'go');
  assert.equal(R.planVerdict({...ok,slow:[{...calm,outsideForecast:true}]}).level,'warn');
  assert.equal(R.planVerdict({...ok,central:[{...calm,code:96}]}).level,'bad');
  const storm={...calm,code:95};
  assert.equal(R.planVerdict({...ok,central:[storm],slow:[storm]}).level,'warn');
});
test('porcentajes globales y etiquetas parciales no duplican el asfalto conocido',()=>{
  const m=surfaceModel(100,[{d0:0,d1:40,cls:'carretera'}],'mtb',{carretera:40,pista:40,sendero:20});
  near(m.senderoShare,.2); near(m.at(40,100).crr,.012);near(m.at(0,40).crr,.0045);
});
test('el reloj conservador respeta paradas repartidas, por hora y puntuales combinadas',()=>{
  const tr=track(10), opts={...R.paceTimeline(pace,[{d:3400,min:4}],{surfaces:[]}),stopsMin:8,stopsPerHour:3};
  const t=R.timeline(tr.points,opts),r=R.paceRange(t,'mtb'),slow=R.conservativeTimeline(t,r);
  near(slow.t.at(-1),slow.total);
  const moving=R.timeline(tr.points,{...opts,dwells:[],stopsMin:0,stopsPerHour:0});
  for(let i=0;i<t.t.length;i++) near(slow.t[i]-t.t[i],moving.t[i]*(r.slowFactor-1));
});
test('no recomendar puntos privados, dudosos, descartados o posteriores al déficit',()=>{
  const tr=track(10), tags=[{man_made:'water_tap'},{amenity:'water_point',access:'private'},
    {amenity:'drinking_water',drinking_water:'no'},{amenity:'drinking_water',seasonal:'summer'},
    {amenity:'drinking_water'},{amenity:'drinking_water'},{amenity:'drinking_water'},{amenity:'drinking_water'}];
  const elements=tags.map((t,i)=>({type:'node',id:i+1,tags:t,...R.pointAt(tr.points,(i+1)*1000)}));
  const sources=R.parseFountains({elements},tr.points);
  assert.deepEqual(sources.map(f=>f.id),[1,4,5,6,7,8]);
  assert.deepEqual(R.refillCandidates(sources,d=>Math.abs(d-6000)<100,7500,[5000]).map(f=>f.id),[7]);
});

test('calibración del tiempo: mínimo tres actividades, deduplicación, perfil y vatios separados',()=>{
  const p={...pace,intent:'z2'}, c={coverage:1,offFrac:.02,planMoving:3600000,realMoving:3960000,warn:[],t0:1};
  assert.equal(R.timeCalibrationSample(c,p),null);
  assert.equal(R.timeCalibrationSample({...c,coverage:.85},p,{comparable:true}),null);
  const rows=[1,2,3].map(t0=>R.timeCalibrationSample({...c,t0},p,{comparable:true}));
  near(R.timeCalibration(rows.slice(0,2),p).factor,1);
  near(R.timeCalibration([...rows,rows[0]],p).factor,1.1);
  assert.equal(R.timeCalibration([...rows,rows[0]],p).n,3);
  near(R.timeCalibration(rows,{...p,ftp:p.ftp+20}).factor,1);
});
test('factor de calibración modifica marcha, conserva parada y limita velocidades',()=>{
  const tr=track(5); const a=R.timeline(tr.points,R.paceTimeline(pace,[{d:1000,min:5}],{surfaces:all(tr,'pista')}));
  const b=R.timeline(tr.points,R.paceTimeline(pace,[{d:1000,min:5}],{surfaces:all(tr,'pista'),timeFactor:1.15}));
  near(b.moving,a.moving*1.1);near(b.total-b.moving,300000);
  const down=track(2,k=>1000-k*200);
  const t=R.timeline(down.points,R.paceTimeline(pace,[],{surfaces:all(down,'sendero'),timeFactor:.85}));
  for(let i=1;i<down.points.length;i++) assert.ok((down.points[i].d-down.points[i-1].d)*3600/t.seg.dt[i-1]<=22+1e-6);
});
test('confianza depende de cobertura, altitud, previsión y calibración',()=>{
  const good={coverage:1,hasEle:true,noise:1,meteo:[{wind:5,gust:10,rainProb:0,code:0}],confirmed:true,calibrated:3};
  assert.equal(R.estimationConfidence(good).level,'alta');
  assert.equal(R.estimationConfidence({...good,coverage:.8}).level,'media');
  assert.equal(R.estimationConfidence({...good,meteo:[]}).level,'baja');
  assert.equal(R.estimationConfidence({...good,stale:true}).level,'baja');
  assert.equal(R.estimationConfidence({...good,calibrated:2}).level,'media');
});
test('registro de fuente vence a los 30 días; estado seco persiste hasta nueva comprobación',()=>{
  const d=86400000,now=40*d;
  assert.equal(R.waterVerification(null,now).status,'unknown');
  assert.equal(R.waterVerification({status:'working',at:39*d},now).status,'working');
  assert.equal(R.waterVerification({status:'working',at:1*d},now).status,'expired');
  assert.equal(R.waterVerification({status:'dry',at:1*d},now).status,'dry');
  assert.equal(R.waterVerification({status:'working',at:41*d},now).status,'unknown');
});
test('simulación de pérdida de recarga evalúa alternativas antes del déficit y no modifica plan',()=>{
  const h=3600000,opts={mlh:400,bottles:[{ml0:800,ml:800,hc:0,na:0}]};
  const planned=[{ms:1.5*h,d:15000,name:'A'}], candidates=[{ms:1.9*h,d:19000,name:'B'},{ms:2.1*h,d:21000,name:'C'}];
  const r=R.sourceFailureScenarios(3.5*h,opts,planned,candidates);
  assert.equal(r.baseRunOut,null);near(r.rows[0].runOut,2*h);
  assert.equal(r.rows[0].alternative.name,'B');assert.equal(r.rows[0].alternative.runOut,null);
  assert.equal(planned.length,1);assert.equal(R.sourceFailureScenarios(3.5*h,opts,planned,[candidates[1]]).rows[0].alternative,null);
});
test('fallo de una fuente visitada dos veces elimina ambas recargas',()=>{
  const h=3600000,opts={mlh:400,bottles:[{ml0:800,ml:800,hc:0,na:0}]};
  const planned=[{ms:h,d:10000,sourceId:7},{ms:2*h,d:20000,sourceId:7}];
  const r=R.sourceFailureScenarios(3.5*h,opts,planned);
  assert.equal(r.rows.length,1);near(r.rows[0].runOut,2*h);
});


test('MTB: el 1 % asfaltado no convierte todo el track en carretera',()=>{
  const tr=track(50,k=>300+505*(1-Math.cos(2*Math.PI*k/50)));
  const initial={d0:0,d1:500,cls:'carretera'};
  const predict=surfaces=>R.timeline(tr.points,R.paceTimeline(pace,[],{surfaces}));
  const none=predict([]),partial=predict([initial]);
  const full=predict([initial,{d0:500,d1:40000,cls:'pista'},{d0:40000,d1:tr.distance,cls:'sendero'}]);
  assert.ok(partial.moving>none.moving*.96);
  assert.ok(R.paceRange(partial,'mtb').slowTotalMs>=full.total);
  assert.ok(R.paceRange(partial,'mtb').unknownExtra>.04);
  assert.equal(R.paceRange(full,'mtb').unknownExtra,0);
});
test('el vector de viento relativo coincide con el motor y no inventa dirección',()=>{
  const p=[{lat:41,lon:0,d:0},{lat:41+500/111195,lon:0,d:500}],samples=[{d:0,heading:0}];
  const w={hourly:{time:[0,3600],wind_speed_10m:[30,30],wind_direction_10m:[0,180],wind_gusts_10m:[35,35],precipitation_probability:[0,0],weather_code:[0,0]}};
  const v=R.finalWind(p,[0,600000],samples,[w],1200000);
  near(R.airEnv(samples,[w],0)(250,1500000,0,0).wind*3.6,v.head*R.WIND_AT_RIDER);
  w.hourly.wind_direction_10m=[null,null];
  assert.equal(R.finalWind(p,[0,600000],samples,[w],1200000),null);
  assert.equal(R.airEnv(samples,[w],0)(250,1500000,0,0).wind,0);
  const wx=R.weatherAlong(samples,[1500000],[w]);
  assert.equal(wx[0].windFrom,null);
  assert.equal(R.planVerdict({start:0,end:1600000,sun:{rise:0,set:36000000},central:wx,slow:wx}).level,'warn');
});

test('la suma del ajuste global y el firme respeta el 10 % por tramo con viento, deriva y paradas',()=>{
  const tr=track(6),surfaces=all(tr,'pista'),dwells=[{d:3025,min:7}];
  const options={...R.paceTimeline(pace,dwells,{surfaces}),scenarioFactor:1.16,
    drift:{afterMs:220000,f:.75},envAt:(d,t)=>({wind:t<220000?0:8,rho:1.225})};
  const base=R.timeline(tr.points,options);
  const energy=tl=>tl.seg.dt.reduce((n,dt,i)=>n+dt*tl.seg.w[i],0);
  for(const f of [.9,1.1]){
    const chosen=R.timeline(tr.points,{...options,timeFactor:f,routeSurface:{...options.routeSurface,factors:{pista:f}}});
    assert.deepEqual(chosen.seg.unlearnedDt,base.seg.dt);
    assert.deepEqual(chosen.seg.unlearnedW,base.seg.w);
    near(chosen.seg.personalWorkRatio,energy(chosen)/energy(base));
    near(chosen.total-chosen.moving,420000);
    near(chosen.seg.dt[0]/base.seg.dt[0],f);
    assert.ok(chosen.seg.dt.every((dt,i)=>dt>=base.seg.dt[i]*.9-1e-6&&dt<=base.seg.dt[i]*1.1+1e-6));
  }
});

test('en velocidad también se respeta el reloj sin ajuste aunque cambie el viento',()=>{
  const {points}=track(3);
  const options={mode:'speed',flatKmh:25,envAt:(d,t)=>({wind:t<160000?0:10,rho:1.225})};
  const base=R.timeline(points,options),learned=R.timeline(points,{...options,timeFactor:1.1});
  assert.equal(learned.seg,undefined);
  for(let i=1;i<points.length;i++){
    const ratio=(learned.t[i]-learned.t[i-1])/(base.t[i]-base.t[i-1]);
    assert.ok(ratio>=.9-1e-8&&ratio<=1.1+1e-8);
  }
});
