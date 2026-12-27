import test from 'node:test';
import assert from 'node:assert/strict';
import {predictScenarios,samplePoints,windRelative,routeEnvironment} from '../logic.js';
import {precisionStudy,precisionTimeline} from '../precision-engine.js';

const start=Date.UTC(2026,1,1,8);
const pace={profile:'road_endurance',terrain:'road',intent:'z2',ftp:260,rider:70,bike:8};
const road=[{d0:0,d1:2000,cls:'carretera'}];
const woods=(d0=0,d1=2000)=>({d0,d1,wooded:true});
const close=(a,b,tol=1e-6)=>assert.ok(Math.abs(a-b)<tol,a+' frente a '+b);
const forecast=from=>({hourly:{time:[start/1000,start/1000+3600],temperature_2m:[15,15],
  wind_direction_10m:[from,from],wind_speed_10m:[24,24],wind_gusts_10m:[30,30],precipitation_probability:[0,0]}});
function route({turn='straight',from=0,step=20,hole=-1,surfaces=road}={}){
  const points=Array.from({length:2000/step+1},(_,i)=>{
    const d=i*step,north=turn==='back'?Math.min(d,2000-d):turn==='east'?Math.min(d,1000):d;
    return {d,lat:north/111195,lon:(turn==='east'?Math.max(0,d-1000):0)/111195,ele:200,es:200};
  });
  const samples=samplePoints(points),response=samples.map((_,i)=>i===hole?{}:forecast(from));
  const {tl,a}=predictScenarios(points,pace,{samples,response,surfaces,start});
  return {points,tl,surfaces,forest:[woods()],weather:a,hasEle:true};
}
function run(input){
  const study=precisionStudy(input),clock=precisionTimeline(input.points,input.tl,study);
  return {study,clock,changes:Array.from(clock.seg.dt,(v,i)=>v-input.tl.seg.dt[i])};
}

test('Astra cambia el signo del abrigo al volver por la misma carretera dentro de un solo sector',()=>{
  const input=route({turn:'back'}),before=structuredClone(input);
  const {study,changes}=run(input);
  assert.equal(study.sectors.length,1);
  assert.equal(study.crossM,0);
  assert.ok(changes.slice(0,50).every(x=>x<0));
  assert.ok(changes.slice(50).every(x=>x>0));
  assert.deepEqual(input,before);
});

test('El viento lateral sigue a la bici al girar y responde al rotar el viento 90 grados',()=>{
  const north=run(route({turn:'east'})),east=run(route({turn:'east',from:90}));
  const sum=rows=>rows.reduce((a,b)=>a+b,0);
  for(const {study} of [north,east])assert.ok(study.crossM>=900&&study.crossM<=1100);
  assert.ok(sum(north.changes.slice(0,50))<0);
  assert.ok(sum(north.changes.slice(50))>0);
  close(sum(north.changes.slice(0,50)),sum(east.changes.slice(50)));
  close(sum(north.changes.slice(50)),sum(east.changes.slice(0,50)));
});

test('Una muestra sin previsión solo deja sin abrigo su parte y baja la confianza del sector',()=>{
  for(const hole of [0,1]){
    const input=route({hole,step:400});
    const {study,changes}=run(input);
    const valid=hole===0?woods(1000,2000):woods(0,1000);
    assert.deepEqual(study.sheltered,[valid]);
    assert.equal(study.sectors[0].level,'baja');
    assert.ok(study.sectors[0].reasons.includes('Meteo sin confirmar'));
    // La frontera en el km 1 divide por la mitad el segmento que va de 800 a 1200 m.
    assert.equal(changes[hole?4:0],0);
    assert.ok(changes[2]<0);
    const env=routeEnvironment(input.weather,input.surfaces,input.forest,2000,true,study.sheltered);
    assert.equal(env.windUsedM,1000);
    assert.equal(env.at(hole*2000).riderWind,null);
  }
});

test('Una pista dominante no presta su firme a un hueco dentro del mismo segmento GPX',()=>{
  const input=route({step:400,surfaces:[{d0:0,d1:1800,cls:'pista'}]});
  const gap=run({...input,forest:[woods(1800,2000)]});
  assert.equal(gap.study.windMs,0);
  assert.deepEqual(gap.study.sheltered,[]);
  assert.deepEqual(gap.clock.seg.dt,input.tl.seg.dt);
  const both=run({...input,forest:[woods(1600,2000)]});
  assert.deepEqual(both.study.sheltered,[woods(1600,1800)]);
  assert.ok(both.changes[4]<0);
  const side=run(route({from:90,surfaces:input.surfaces}));
  assert.equal(side.study.windMs,0);
  assert.deepEqual(side.study.sheltered,[]);
});

test('El bosque que cabe entre dos puntos solo cuenta sus metros, también con aprendizaje al límite',()=>{
  const input=route({step:200}),all=run(input);
  for(const part of [woods(0,50),woods(50,150)]){
    const sheltered={...input,forest:[part]},clean=run(sheltered);
    assert.deepEqual(clean.study.sheltered,[part]);
    close(clean.changes[0],all.changes[0]*(part.d1-part.d0)/200);
    assert.ok(clean.changes.slice(1).every(x=>x===0));
    for(const factor of [.75,1.25]){
      const {clock}=run({...sheltered,calibration:{global:{validated:true,factor}}});
      const limit=factor<1?.9:1.1;
      for(let j=0;j<clock.seg.dt.length;j++){
        close(clock.seg.unlearnedDt[j],clean.clock.seg.dt[j]);
        close(clock.seg.dt[j]/clean.clock.seg.dt[j],limit);
      }
      close(clock.seg.personalWorkRatio,limit);
    }
  }
});

test('Se conserva el vector interpolado aunque la velocidad escalar sea mayor, y el relativo si falta geometría',()=>{
  const input=route({from:90});
  const weather=[{d:0,wind:24,windFrom:90,gust:30,rainProb:0,rel:windRelative(0,90,12)}];
  const base=run({...input,weather});
  const scalar=run({...input,weather:[{...weather[0],wind:12}]});
  close(base.study.windMs,scalar.study.windMs);
  assert.ok(base.study.windMs>0&&base.study.windMs<run(input).study.windMs);
  const points=input.points.map(({d,es})=>({d,es}));
  const fallback=run({...input,points,weather});
  close(fallback.study.windMs,base.study.windMs);
  const cancelled=run({...input,weather:[{...weather[0],rel:{head:0,cross:0}}]});
  assert.equal(cancelled.study.windMs,0);
  assert.deepEqual(cancelled.study.sheltered,[]);
});
