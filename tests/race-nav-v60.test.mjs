import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {test} from 'node:test';
import assert from 'node:assert/strict';

// Adaptación de las funciones reales de los .mc. No modela el SDK, memoria,
// pila, redondeo de Float ni dibujo. Se ejecuta en Node sin instalar Garmin.
const sources=new URL('../garmin/race-display/source/',import.meta.url);
function adapt(name,file=name) {
  const full=readFileSync(new URL(file+'.mc',sources),'utf8').replace(/\/\/[^\n]*/g,'');
  // Extraer la clase, retirar los tipos y conservar solo las funciones de cálculo.
  const src=full.split('class '+name+' ')[1].split(/^}/m)[0].replace(/\s+as\s+[\w.<>?]+(?: or [\w.<>?]+)*/g,'');
  const fields=[...src.matchAll(/^    (?:private )?(?:var|const) (\w+)\s*(=[^;]*)?;/gm)];
  const methods=[...src.matchAll(/^    (?:private )?(static )?function (\w+)\(([^)]*)\)\s*\{/gm)];
  const members=new Set([...fields.map(f=>f[1]),...methods.map(f=>f[2])]);
  let code='class '+name+' {\n'+fields.map(([,key,init])=>key+(init??'=null')+';').join('\n')+'\n';
  for(const [i,match] of methods.entries()) {
    const [,modifier,key,args]=match;
    if(name==='RaceView' && (/\bdc\b/.test(args) || ['loadMode','initialize','onTimerReset','advanceReplay','replayTitle'].includes(key)))continue;
    if(name==='DisplaySettings' && key==='load')continue;
    const body=src.slice(match.index+match[0].length,methods[i+1]?.index).split(/\n    (?:private )?(?:var|const) /)[0].trim();
    // Nombres de miembros de instancia en Monkey C, con ámbito implícito.
    const local=new Set([...args.split(',').map(p=>p.trim()), ...[...body.matchAll(/\bvar\s+(\w+)/g)].map(m=>m[1])]);
    code+=(modifier||'')+key+'('+args+'){'+body.replace(/"[^"]*"|(?<!\.)\b\w+\b/g,
      t=>members.has(t)&&!local.has(t)?'this.'+t:t)+'\n';
  }
  return (code+'}\n')
    .replaceAll('.size()','.length').replaceAll('.length()','.length')
    .replaceAll('.add(','.push(').replaceAll('.find(','.indexOf(')
    // En Monkey C las divisiones Number / Number son enteras.
    .replace('this.remainderMj/1000000;','Math.trunc(this.remainderMj/1000000);')
    .replace('this.actual=(this.powerSamples','this.actual=Math.trunc((this.powerSamples')
    .replace('this.powerSamples[2]+1)/3;','this.powerSamples[2]+1)/3);')
    .replace('(i+hi)/4','Math.trunc((i+hi)/4)').replace('(lo+hi)/2','Math.trunc((lo+hi)/2)');
}
const Activity={TIMER_STATE_ON:1,TIMER_STATE_PAUSED:2,TIMER_STATE_STOPPED:3,TIMER_STATE_OFF:0};
const Position={QUALITY_USABLE:3,QUALITY_GOOD:4,QUALITY_POOR:2};
// Los métodos simulados de Toybox solo existen en este contexto de prueba.
const {RacePlan,RaceView,WorkPlan}=runInNewContext(`
  String.prototype.equals=function(s){return String(this)===s;};
  String.prototype.toUtf8Array=function(){return Array.from(this,c=>c.charCodeAt(0));};
  Number.prototype.toNumber=function(){return Math.trunc(this);};
  Number.prototype.toFloat=function(){return Number(this);};
  Number.prototype.format=function(fmt){return fmt==='%.0f'?this.toFixed(0):String(Math.trunc(this));};
  ${adapt('IntakeTracker')} ${adapt('RacePlan')} ${adapt('WorkPlan','DisplaySettings')}
  ${adapt('DisplaySettings')} ${adapt('RaceView')}
  ({RacePlan,RaceView,WorkPlan})
`,{Activity,Position});

function ride(mode=1) {
  const v=new RaceView(),plan=new RacePlan(),work=new WorkPlan();
  // Ruta de 100 km a 18 km/h. Un control de 1 min en el km 50.
  Object.assign(plan,{id:'X77',lat:41,lon:0,distance:100000,total:20060,rows:[
    [0,0,0,205],[25000,5000,0,150],[50000,10000,60,225],[100000,20060,0,-1]]});
  Object.assign(work,{mode,count:45,firstMin:10,everyMin:10,backupMin:40,firstKj:150,everyKj:150,points:[0,0,25000,1250,50000,2500,100000,5000]});
  v.initialLoadPending=false; v.resetMeasures(); v.plan=plan; v.studio.work=work;
  v.studio.cues=[[32,6400],[32,13500],[32,85900]];
  v.studio.stops=[[27,6400],[27,13500],[27,85900]];
  function tick(t,metres=t*5,opts={}) {
    v.compute({timerState:Activity.TIMER_STATE_ON,elapsedTime:t*1000,timerTime:t*1000,elapsedDistance:metres,
      nameOfDestination:'TVX77 Ruta', currentSpeed:5,currentPower:250,currentHeartRate:140,currentCadence:86,altitude:400,
      distanceToDestination:plan.distance-metres,offCourseDistance:0,nameOfNextPoint:'TVX77-IZQ',distanceToNextPoint:100,
      currentLocationAccuracy: Position.QUALITY_GOOD, currentLocation:{toDegrees:()=>[41+metres/111195,0]},...opts});
    return v;
  }
  return {v,tick,plan};
}
const outside={offCourseDistance:125};
const noGPS={currentLocation:null,currentLocationAccuracy:Position.QUALITY_POOR};
function provisional(v,status,last) {
  assert.equal(v.status,status);assert.equal(v.estimated,true);
  assert.equal(v.lastProgress,last);assert.equal(v.finishTime,null);assert.equal(v.turnKind(),0);
  assert.ok(v.reference && Number.isFinite(v.delta));
  assert.equal(v.reference[1],v.plan.reference(v.progress,-1,0)[1]);
}
function confirmed(v,d) {
  assert.equal(v.verified,true);assert.equal(v.estimated,false);assert.equal(v.lastProgress,d);
  assert.equal(v.progress,d);assert.equal(v.turnKind(),1);assert.equal(v.finishTime,null);
  assert.deepEqual([...v.reference],[...v.plan.reference(d,-1,0)]);
}

test('Control del adaptador · TV1, referencia con y sin parada, 250 W constantes',()=>{
  const plan=new RacePlan();assert.ok(plan.load('TV1C0S2SW12KW00000000000000007PS01UO01O000FFK02TO00000X77'));
  assert.equal(plan.reference(10000,-1,0)[0],2400);assert.equal(plan.reference(10000,1,90)[0],2460);
  const {v,tick}=ride();for(let t=0;t<=840;t++)tick(t);
  assert.equal(v.workKj,210);assert.equal(v.intake.ageMs,240000);assert.equal(v.intake.count,1);
  assert.equal(v.actual,250);assert.equal(v.normalizedPower(),'250');assert.equal(v.delta,0);assert.equal(v.turnKind(),1);
  assert.equal(v.profileFood(v.plan,v.progress),6000);
});

test('Desvío en salida 2 min y reincorporación 12 min con 300 m extra',()=>{
  const {v,tick}=ride();for(let t=0;t<=840;t++)tick(t,t*5,t<120?outside:{distanceToDestination:100000-(t*5-300)});
  confirmed(v,3900);assert.equal(v.delta,60);assert.equal(v.workKj,210);
  assert.equal(v.intake.ageMs,240000);assert.equal(v.intake.count,1);
});

test('14 min fuera de ruta desde la salida, avisos por tiempo y por trabajo',()=>{
  for(const mode of [1,2]){
    const {v,tick}=ride(mode);
    for(let t=0;t<=840;t++){
      tick(t,t*5,outside);provisional(v,'FUERA DE RUTA',null);assert.equal(v.verified,false);
      if(t===600){assert.equal(v.intake.showMs,15000);assert.equal(v.intake.count,1);}
    }
    assert.equal(v.progress,4200);assert.equal(v.workKj,210);assert.equal(v.normalizedPower(),'250');
    assert.equal(v.intake.ageMs,240000);assert.equal(v.intake.count,1);
    assert.ok(v.pendingKinds().includes(15));assert.equal(v.profileFood(v.plan,v.progress),6000);
    for(let t=841;t<=843;t++)tick(t);confirmed(v,4215);
  }
});

test('Km 30 · más distancia o atajo, comprobación con muestras distintas y corrección de odómetro',()=>{
  for(const offset of [-500,500]){
    const {v,tick}=ride();tick(0);tick(6000);confirmed(v,30000);
    for(let t=6001;t<=6120;t++)tick(t,t*5,outside);
    provisional(v,'FUERA DE RUTA',30000);assert.equal(v.progress,30600);
    const rejoin=t=>tick(t,t*5,{distanceToDestination:100000-t*5-offset});
    for(let i=0;i<5;i++)rejoin(6121);
    assert.equal(v.estimated,true);assert.equal(v.turnKind(),0);
    rejoin(6122);rejoin(6123);confirmed(v,30615+offset);
    rejoin(6124);confirmed(v,30620+offset);
    tick(6125,30625,noGPS);provisional(v,'SIN GPS',30620+offset);assert.equal(v.progress,30625+offset);
  }
});

test('Caída de GPS con pausa, reanudación, navegación incompleta y plan ajeno',()=>{
  const {v,tick}=ride();for(let t=0;t<=120;t++)tick(t);
  for(let t=121;t<=300;t++)tick(t,t*5,noGPS);provisional(v,'SIN GPS',600);
  assert.equal(v.intake.ageMs,300000);assert.equal(v.workKj,75);
  v.onTimerPause();
  for(let t=301;t<=400;t++)tick(t,1500,{...noGPS,timerTime:300000,timerState:Activity.TIMER_STATE_PAUSED,currentSpeed:0});
  assert.equal(v.intake.ageMs,300000);assert.equal(v.workKj,75);assert.equal(v.progress,1500);
  v.onTimerResume();
  for(let t=400;t<=500;t++)tick(t,(t-100)*5,{distanceToDestination:null,timerTime:(t-100)*1000});
  provisional(v,'SIN REFERENCIA',600);assert.equal(v.workKj,100);assert.equal(v.intake.ageMs,400000);
  for(let t=501;t<=505;t++)tick(t,(t-100)*5,{timerTime:(t-100)*1000,nameOfDestination:'TVBAD Ruta'});
  provisional(v,'TRAYECTO DISTINTO',600);assert.equal(v.intake.ageMs,405000);
  for(let t=506;t<=508;t++)tick(t,(t-100)*5,{timerTime:(t-100)*1000});confirmed(v,2040);
});

test('Cuatro horas sin GPS con 14 401 muestras, consumo de 3 600 kJ, NP y 24 tomas',()=>{
  const {v,tick}=ride();for(let t=0;t<=14400;t++)tick(t,t*5,noGPS);
  provisional(v,'SIN GPS',null);assert.equal(v.progress,72000);assert.equal(v.intake.count,24);
  assert.equal(v.intake.ageMs,0);assert.equal(v.workKj,3600);assert.equal(v.normalizedPower(),'250');
  assert.equal(v.npSamples.length,30);assert.equal(v.powerSamples.length,3);
  assert.equal(v.reference[1],225);assert.equal(v.delta,-60);
  for(let t=14401;t<=14403;t++)tick(t);confirmed(v,72015);
});

test('El odómetro por sí solo ni valida una vuelta circular ni registra una meta',()=>{
  const {v,tick}=ride();for(let t=0;t<=15;t++)tick(t,0,{distanceToDestination:0});assert.equal(v.finishTime,null);
  for(let t=16;t<=20010;t++)tick(t,t*5,noGPS);provisional(v,'SIN GPS',null);
  assert.ok(v.progress<=v.plan.distance);assert.equal(v.finishDelta,null);
});

test('Sin navegación antes de START no se inventa una salida. Una muestra aislada no restablece los giros',()=>{
  const {v,tick}=ride();
  tick(0,0,{timerState:Activity.TIMER_STATE_OFF,nameOfDestination:null,distanceToDestination:null,offCourseDistance:null});
  assert.equal(v.started,false);assert.equal(v.reference,null);assert.equal(v.status,'ACTIVA EL TRAYECTO');
  tick(0,0,{timerState:Activity.TIMER_STATE_OFF});assert.equal(v.status,'PLAN LISTO');assert.equal(v.verified,false);
  tick(0);confirmed(v,0);tick(1,5,outside);provisional(v,'FUERA DE RUTA',0);
  tick(2);provisional(v,'ENLAZANDO',0);tick(3);provisional(v,'ENLAZANDO',0);
  tick(4,20,{nameOfDestination:'TVAAA Wrong'});provisional(v,'TRAYECTO DISTINTO',0);
  tick(5);tick(6);provisional(v,'ENLAZANDO',0);
  tick(13);tick(14);provisional(v,'ENLAZANDO',0);tick(15);confirmed(v,75);
  v.resetMeasures();assert.equal(v.lastProgress,null);assert.equal(v.workKj,0);assert.equal(v.estimated,false);
  assert.equal(v.verified,false);assert.equal(v.intake.ageMs,0);assert.equal(v.reference,null);
});

test('Un corte de potencia durante un desvío conserva el trabajo real y activa la toma de respaldo',()=>{
  const {v,tick}=ride();for(let t=0;t<=600;t++)tick(t,t*5,{...noGPS,currentPower:t>=100&&t<300?null:250});
  provisional(v,'SIN GPS',null);assert.equal(v.actual,250);assert.equal(v.workKj,99.75);
  assert.equal(v.npIncomplete,true);assert.equal(v.intake.count,1);assert.equal(v.intake.ageMs,0);
  assert.equal(v.intake.showMs,15000);assert.equal(v.intake.missing,false);
});

test('No dar por pasada una parada durante una estimación ni adelantar la meta en un cruce',()=>{
  const {v,tick}=ride();tick(0);tick(9998);confirmed(v,49990);
  tick(9999,49995,{...outside,currentSpeed:0});assert.equal(v.stopIndex,-1);
  tick(10000,50000,{...outside,currentSpeed:0});assert.equal(v.stopIndex,-1);assert.equal(v.lastStop,-1);
  tick(10001,50005,{distanceToDestination:0});assert.equal(v.finishTime,null);assert.equal(v.lastProgress,49990);
  for(let t=10002;t<=10004;t++)tick(t);confirmed(v,50020);
  tick(19999);confirmed(v,99995);tick(20000);assert.equal(v.finishTime,20000);assert.equal(v.finishDelta,-60);
  tick(20001,100005,noGPS);assert.equal(v.finishTime,20000);assert.equal(v.finishDelta,-60);assert.equal(v.turnKind(),0);
});

test('Sin reloj se conserva la referencia previa sin calcular desfase ni duplicar tomas',()=>{
  const {v,tick}=ride();for(let t=0;t<=600;t++)tick(t);
  for(let t=601;t<=604;t++)tick(t,t*5,{elapsedTime:null});
  assert.equal(v.status,'SIN RELOJ');assert.equal(v.delta,null);assert.ok(v.reference);assert.equal(v.turnKind(),0);
  assert.equal(v.intake.ageMs,0);assert.equal(v.intake.count,1);
  for(let t=605;t<=607;t++)tick(t);confirmed(v,3035);assert.equal(v.intake.ageMs,2000);assert.equal(v.intake.count,1);
});

test('El aviso por kJ no depende del marcador proyectado y el odómetro con saltos no crea una meta',()=>{
  const {v,tick}=ride();v.studio.work.firstKj=190;v.studio.layout=3;v.studio.climbRanges=[50,7100];
  for(let t=0;t<=758;t++)tick(t,t*5,noGPS);assert.equal(v.strategyMode(),1);
  assert.equal(v.intake.count,0);assert.equal(v.workKj,189.5);assert.equal(v.profileFood(v.plan,v.progress),3800);
  tick(759,100000,noGPS);assert.equal(v.progress,3790);assert.equal(v.finishTime,null);assert.equal(v.intake.count,0);
  tick(760,3800,noGPS);assert.equal(v.workKj,190);assert.equal(v.intake.count,1);assert.equal(v.cueDistance(15),'AHORA');
  for(let t=761;t<=763;t++)tick(t);confirmed(v,3815);assert.equal(v.strategyMode(),2);assert.equal(v.intake.count,1);
});

test('Al salir de una parada y perder GPS se conserva el tiempo de parada acreditado',()=>{
  const {v,tick}=ride();tick(0);
  tick(10000,50000,{currentSpeed:0});assert.equal(v.stopIndex,2);assert.equal(v.reference[0],10000);
  tick(10060,50000,{currentSpeed:0});assert.equal(v.reference[0],10060);assert.equal(v.delta,0);
  tick(10061,50000,noGPS);provisional(v,'SIN GPS',50000);
  assert.equal(v.stopIndex,-1);assert.equal(v.lastStop,2);assert.equal(v.reference[0],10060);assert.equal(v.delta,1);
  for(let t=10062;t<=10064;t++)tick(t,(t-61)*5);confirmed(v,50015);assert.equal(v.delta,1);
});

test('Ruido del GPS con velocidad cero y odómetro fijo no restablece los giros',()=>{
  const {v,tick}=ride();tick(0);tick(6000);tick(6001,30005,noGPS);
  for(let t=6002;t<=6006;t++){
    tick(t,30005,{currentSpeed:0,distanceToDestination:70000-2*(t-6002)});
    provisional(v,'SIN REFERENCIA',30000);assert.equal(v.progress,30005);
  }
  for(let t=6007;t<=6009;t++)tick(t,(t-5)*5);
  confirmed(v,30020);
});

test('Dentro de los primeros 150 m, el reenganche en marcha también necesita tres muestras',()=>{
  const {v,tick}=ride();tick(0,0,outside);provisional(v,'FUERA DE RUTA',null);
  tick(1);provisional(v,'ENLAZANDO',null);tick(2);provisional(v,'ENLAZANDO',null);tick(3);confirmed(v,15);
  v.resetMeasures();tick(0,0,noGPS);
  tick(1,0,{currentSpeed:0});assert.equal(v.estimated,false);assert.equal(v.verified,true);assert.equal(v.lastProgress,0);
});
test('Destino sin prefijo TV · el rodeo inicial no obliga a alcanzar de nuevo los km de la actividad',()=>{
  const {v,tick}=ride();
  const cfg={nameOfDestination:null};
  for(let t=0;t<=360;t++)tick(t,t*5,{...cfg,...outside});
  for(let t=361;t<=363;t++)tick(t,t*5,{...cfg,distanceToDestination:100000-(t*5-1500)});
  confirmed(v,315);assert.equal(v.measuredMeters,1815);
  for(let t=364;t<=380;t++)tick(t,t*5,{...cfg,distanceToDestination:100});
  assert.equal(v.lastProgress,315);assert.equal(v.turnKind(),0);assert.ok(v.estimated);
});
test('Una recarga rebasada solo en la estimación vuelve a aparecer en su km correcto',()=>{
  const {v,tick}=ride();tick(0);tick(1200);
  for(let t=1201;t<=1290;t++)tick(t,t*5,outside);
  assert.equal(v.progress,6450);assert.equal(v.studio.nextCue(32,v.progress),13500);
  const oldIntake=v.intake,oldCount=v.intake.count;
  for(let t=1291;t<=1293;t++)tick(t,t*5,{distanceToDestination:100000-(t*5-300)});
  confirmed(v,6165);
  assert.equal(v.studio.nextCue(32,v.progress),6400);assert.equal(v.studio.stops.length,3);
  assert.equal(v.intake,oldIntake);assert.equal(v.intake.count,oldCount);
});
test('La pausa y un salto a la meta a 70 m del final no cierran la sesión',()=>{
  for(const timerState of [Activity.TIMER_STATE_PAUSED,Activity.TIMER_STATE_ON]){
    const {v,tick}=ride();tick(0);tick(19986);
    tick(19987,99930,{distanceToDestination:0,currentSpeed:0,timerState});
    assert.equal(v.finishTime,null);assert.equal(v.lastProgress,99930);assert.ok(v.estimated);
    for(let t=19988;t<=19990;t++)tick(t);confirmed(v,99950);
    tick(20000);assert.equal(v.finishTime,20000);
  }
});
test('Sin lectura de velocidad, tres posiciones GPS con el odómetro fijo no confirman movimiento',()=>{
  const {v,tick}=ride();tick(0);tick(6000);tick(6001,30005,noGPS);
  for(let i=0;i<6;i++)tick(6002+i,30005,{currentSpeed:null,distanceToDestination:70000-2*i});
  assert.equal(v.lastProgress,30000);assert.ok(v.estimated);assert.equal(v.turnKind(),0);
});
test('Al dar media vuelta se anulan los giros hasta retomar el sentido correcto',()=>{
  const {v,tick}=ride();tick(0);tick(6000);
  for(let t=6001;t<=6100;t++)tick(t,t*5,{distanceToDestination:70000+5*(t-6000)});
  assert.equal(v.lastProgress,29950);assert.ok(v.estimated);assert.equal(v.turnKind(),0);
  for(let t=6101;t<=6104;t++)tick(t,t*5,{distanceToDestination:70500-5*(t-6100)});
  confirmed(v,29520);
});
