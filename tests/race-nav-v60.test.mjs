import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {encodeDisplay} from '../display-studio.js';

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
const {RacePlan,RaceView,WorkPlan,DisplayDecoder}=runInNewContext(`
  String.prototype.equals=function(s){return String(this)===s;};
  String.prototype.toUtf8Array=function(){return Array.from(this,c=>c.charCodeAt(0));};
  Number.prototype.toNumber=function(){return Math.trunc(this);};
  Number.prototype.toFloat=function(){return Number(this);};
  Number.prototype.format=function(fmt){return fmt==='%.0f'?this.toFixed(0):fmt==='%.1f'?this.toFixed(1):String(Math.trunc(this));};
  ${adapt('IntakeTracker')} ${adapt('RacePlan')} ${adapt('WorkPlan','DisplaySettings')}
  ${adapt('DisplaySettings')} ${adapt('DisplayDecoder','DisplaySettings')} ${adapt('RaceView')}
  ({RacePlan,RaceView,WorkPlan,DisplayDecoder})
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

// Referencia independiente. Recalcular cada ventana íntegra permite detectar
// pérdidas de historial, errores del anillo y ceros introducidos en huecos.
function referenceNP(samples) {
  let fourth=0, windows=0;
  for(let i=29;i<samples.length;i++){
    const window=samples.slice(i-29,i+1);
    if(window.includes(null))continue;
    fourth+=(window.reduce((a,b)=>a+b,0)/30)**4;
    windows++;
  }
  return {windows,np:windows<571?'--':String(Math.round((fourth/windows)**.25))};
}

test('NP de 15 h · ventanas de toda la ruta, bajada a 0 W, pausa y reinicio',()=>{
  const {v}=ride(),samples=[];
  v.onTimerStart();
  for(let t=1;t<=54000;t++){
    const power=t<=7200?240:t<=7800?0:180;
    samples.push(power);
    if(t===7801){
      v.onTimerPause();
      v.sampleTimedPower(null,7860000,7800000);
      assert.equal(v.normalizedPower(),'235');
      v.onTimerResume();
    }
    v.sampleTimedPower(power,(t+(t>7800?60:0))*1000,t*1000);
    if([599,600,7200,7800,7801,54000].includes(t)){
      const {np,windows}=referenceNP(samples);
      assert.equal(v.normalizedPower(),np);assert.equal(v.npWindows,windows);
      assert.equal(v.npIncomplete,false);
    }
    if(t===7800)assert.equal(v.actual,0);
  }
  assert.equal(v.normalizedPower(),'191');assert.equal(v.npSamples.length,30);
  v.resetMeasures();assert.equal(v.normalizedPower(),'--');assert.equal(v.npWindows,0);
  v.onTimerStart();for(let t=1;t<=600;t++)v.samplePower(0,t*1000);
  assert.equal(v.normalizedPower(),'0');assert.equal(v.npIncomplete,false);
});

test('NP parcial · un corte real conserva la cifra y se descartan ventanas que crucen el hueco',()=>{
  const {v}=ride(),samples=[];
  v.onTimerStart();
  for(let t=1;t<=1800;t++){
    const power=t<=900?320:t<=940?null:100;
    samples.push(power);v.sampleTimedPower(power,t*1000,t*1000);
    if(t===900){
      v.sampleTimedPower(null,t*1000+15,t*1000);
      assert.equal(v.npIncomplete,false,'El duplicado no es una pérdida de señal');
    }
    if([900,901,940,969,970,1800].includes(t)){
      const {np,windows}=referenceNP(samples);
      assert.equal(v.normalizedPower(),np);assert.equal(v.npWindows,windows);
      assert.equal(v.npIncomplete,t>900);
    }
    if(t>900 && t<970)assert.equal(v.normalizedPower(),'320');
  }
  assert.equal(v.npWindows,1702);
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

test('Perfil v61 del campo · ventana por distancia y extremos de una ultra de 230 km',()=>{
  const {v,plan}=ride();
  plan.distance=230000;
  v.studio.profile=[0,20,30,10,35];
  v.setProfileWindow(plan,0,true);
  assert.deepEqual([v.profileLeft,v.profileRight],[0,230000]);
  for(const d of [0,4000,4000.5,118000,214000,229999.5]){
    v.setProfileWindow(plan,d,false);
    assert.equal(v.profileRight-v.profileLeft,20000);
    assert.equal(v.profileX(v.profileLeft,400),0);
    assert.equal(v.profileX(v.profileRight,400),400);
    if(d>=4000&&d<=214000)assert.equal(v.profileX(d,400),80);
    assert.ok(v.profileLeft<=d&&d<=v.profileRight);
  }
  assert.equal(v.profileHeight(plan,0),0);
  assert.equal(v.profileHeight(plan,86250),25);
  assert.equal(v.profileHeight(plan,230000),35);
  v.setProfileWindow(plan,230000,false);
  assert.deepEqual([v.profileLeft,v.profileRight],[0,230000]);
});

test('Perfil v61 del campo · fusiona TV1 y TD, agrupa cercanas y excluye las fuentes P y X',()=>{
  const {v,plan}=ride();
  v.studio.stops=[[28,31000],[25,45500],[33,47000],[27,48000],[28,48050],[28,50000],
    [27,50000],[28,52700],[28,56000],[28,58200],[28,62500],[28,81500]];
  v.studio.cues=[[32,45500],[32,47000],[32,48000],[32,50000],[17,52500]];
  assert.equal(v.studio.profileDrink(45000,plan.rows),52500);
  function visible(d,pre=false){
    v.setProfileWindow(plan,d,pre);
    v.collectFlags(plan,d,pre,400);
    return Array.from(v.profileFlags.slice(0,v.flagCount));
  }
  assert.deepEqual(visible(45000),[48000,50000,52700,56000]);
  assert.deepEqual(visible(50001),[52700,56000,58200,62500]);
  assert.deepEqual(visible(90000),[]);
  assert.deepEqual(visible(0,true),[31000,48000,56000,81500]);
  v.studio.stops=[];
  assert.deepEqual(visible(45000),[50000]);
  assert.equal(v.studio.profileDrink(49000,plan.rows),52500);
  v.studio.splitWater=true;
  v.studio.cues=[[13,46000],[27,49900],[15,54000],[27,64000]];
  assert.deepEqual(visible(45000),[49900]);
  assert.equal(v.studio.profileDrink(45000,plan.rows),46000);
});

test('Lector del campo · TD1 ampliado, longitud declarada y compatibilidad TD3',()=>{
  const route=new RacePlan();
  assert.ok(route.load('TV1C0S2SW12KW00000000000000007PS01UO01O000FFK02TO00000X77'));
  const dec=new DisplayDecoder();
  assert.ok(dec.header('TD1X7700D20P0123456789ABCDEFGHIJKLMNOQ04MOS07PSQ1W',route));
  assert.ok(dec.climbs()&&dec.strategy()&&dec.reminders()&&dec.terrain()&&dec.peaks());
  assert.equal(dec.data.profile.length,25);
  assert.equal(dec.data.profile[24],24);
  assert.equal(dec.data.stops[0][1],10000);
  assert.equal(dec.data.profileDrink(0,route.rows),6000);
  for(const bad of ['TD1X7700D20O000000000000000000000000B8K','TD1X7700D25DVCK',
    'TD1X7700D25C00002R7','TD3X7700D20P11111111111111111111111119WU']){
    assert.equal(new DisplayDecoder().header(bad,route),false);
  }
});

test('Tomas v62 · los puntos F determinan producto y gramos en salida, ruta y reproducción',()=>{
  const {v,plan}=ride(0);
  assert.ok(v.studio.load('TD1X7700D0N04010U21E30U11EF00RSF01JKF02BCF0334XWG',plan));
  const pin=()=>v.foodPin(v.foodPortion(v.progress));
  assert.equal(v.cueTitle(15),'GEL 30 g');assert.equal(v.cueDistance(15),'1.0 km');assert.equal(pin(),15);
  v.progress=1000;assert.equal(v.cueTitle(15),'GEL 30 g');assert.equal(v.cueDistance(15),'AQUI');
  v.progress=1001;assert.equal(v.cueTitle(15),'SOLIDO 50 g');assert.equal(pin(),16);
  v.progress=2050;assert.equal(v.cueTitle(15),'BEBIDA 30 g');assert.equal(pin(),26);
  v.replay={cueNow:kind=>kind===15};
  assert.equal(v.cueTitle(15),'SOLIDO 50 g');assert.equal(v.cueDistance(15),'AQUI');
  assert.equal(v.profileFood(plan,v.progress),2050);assert.equal(pin(),16);
  v.replay=null;v.progress=3900;assert.equal(v.cueTitle(15),'GEL 50 g');
  v.progress=4001;assert.equal(v.foodPortion(v.progress),-1);assert.equal(v.pendingKinds().length,0);
  v.progress=200;assert.equal(v.cueTitle(15),'GEL 30 g');
  assert.ok(v.studio.load('TD1X7700D0N08210U11E01010101F00RSF01JKF02BCF0334F03UWF04MOF05EGF0668KDY',plan));
  for(let i=0;i<8;i++){v.progress=1000*i+50;assert.equal(v.cueTitle(15),i%2?'GEL 50 g':'GEL 30 g');}
});

test('Tomas v62 · K1 por tiempo y por trabajo conserva el producto de AHORA hasta el último aviso',()=>{
  for(const mode of ['kj','time']){
    const {v,tick,plan}=ride();
    const work={mode,firstKj:150,everyKj:150,firstMin:10,everyMin:10,backupMin:40,count:2,budget:5000,
      samples:[{d:0,kj:0},{d:plan.distance,kj:5000}]};
    const code=encodeDisplay(plan,{},[],[{type:'Q',d:3000}],work,[],[],[{kind:'mixed',grams:60},{kind:'food',grams:null}]);
    assert.ok(v.studio.load(code,plan));
    assert.equal(v.cueTitle(15),'MIX 60 g');assert.equal(v.foodPin(v.foodPortion(0)),18);
    assert.equal(v.cueDistance(15),mode==='kj'?'150 kJ':'10 MIN');
    for(let t=0;t<=614;t++)tick(t,t*5,noGPS);
    assert.equal(v.cueTitle(15),'MIX 60 g');assert.equal(v.cueDistance(15),'AHORA');
    assert.equal(v.profileFood(plan,v.progress),v.progress);
    tick(615);assert.equal(v.cueTitle(15),'COMIDA');assert.equal(v.foodPin(v.foodPortion(v.progress)),19);
    for(let t=616;t<=1200;t++)tick(t);
    assert.equal(v.cueTitle(15),'COMIDA');assert.equal(v.cueDistance(15),'AHORA');
    for(let t=1201;t<=1215;t++)tick(t);
    assert.equal(v.foodPortion(v.progress),-1);assert.equal(v.profileFood(plan,v.progress),null);
    assert.equal(v.pendingKinds().includes(15),false);
  }
});

test('Tomas v62 · agua y bidón no gastan productos, una sola gota a 50 m y compatibilidad sin N',()=>{
  const {v,plan}=ride(0);
  const cues=[{type:'W',d:250},{type:'H',d:450},{type:'F',d:500},{type:'F',d:850}];
  const code=encodeDisplay(plan,{},[],cues,null,[],[],[{kind:'drink',grams:20},{kind:'solid',grams:40}]);
  assert.ok(v.studio.load(code,plan));
  v.setProfileWindow(plan,300,false);v.progress=300;
  assert.equal(v.cueTitle(15),'BEBIDA 20 g');
  const pin=v.foodPin(v.foodPortion(300));
  assert.equal(v.profileBeverage(plan,300,500,pin),null);
  assert.equal(v.profileBeverage(plan,300,501,pin),450);
  assert.equal(v.profileBeverage(plan,300,500,15),450);
  assert.equal(v.pendingKinds().includes(17),true);
  v.progress=510;assert.equal(v.cueTitle(15),'SOLIDO 40 g');
  assert.equal(v.portionLabel(v.foodPortion(510),1),'SOL 40g');
  assert.equal(v.portionLabel(1296,0),'GEL 0 g');assert.equal(v.portionLabel(5*1296+1294,2),'C 1294g');
  assert.ok(v.studio.load(encodeDisplay(plan,{},[],cues),plan));
  assert.equal(v.cueTitle(15),'COMIDA');assert.equal(v.foodPin(v.foodPortion(510)),15);
});

test('Toma fija v62 · el aviso sobrevive al salto del GPS por el metro programado',()=>{
  const {v,plan}=ride(0);
  assert.ok(v.studio.load('TD1X7700D0N04010U21E30U11EF00RSF01JKF02BCF0334XWG',plan));
  v.started=true;v.reference=[0,0];
  for (const at of [1004,1020,1050]){
    v.progress=at;
    assert.equal(v.cueDistance(15),'AQUI');
    assert.equal(v.cueTitle(15),'GEL 30 g');
    assert.equal(v.profileFood(plan,at),at);
  }
  v.progress=1051;assert.equal(v.cueTitle(15),'SOLIDO 50 g');
  v.progress=4004;assert.ok(v.pendingKinds().includes(15));assert.equal(v.cueTitle(15),'GEL 50 g');
  v.progress=4051;assert.equal(v.pendingKinds().length,0);
  const items=[{kind:'gel',grams:30},{kind:'solid',grams:45}];
  assert.ok(v.studio.load(encodeDisplay(plan,{},[],[{type:'F',d:2000},{type:'F',d:2025}],null,[],[],items),plan));
  v.progress=2029;assert.equal(v.cueTitle(15),'SOLIDO 45 g');
});
