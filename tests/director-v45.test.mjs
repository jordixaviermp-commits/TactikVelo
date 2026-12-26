import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../logic.js';
import {encodeDisplay,decodeDisplay} from '../display-studio.js';

const points=R.buildTrack(Array.from({length:801},(_,i)=>({lat:41,lon:1+i*.001,ele:100}))).points;
const total=points.at(-1).d;
const pace={profile:'mtb_xc',terrain:'mtb',rider:72,bike:12,ftp:250,intent:'z2'};
test('Controles absolutos: la última salida válida respeta todos los cortes y el escenario lento',()=>{
 const t=points.map(p=>p.d/total*7200000), start=Date.UTC(2026,11,20,8);
 const controls=[{d:total/2,at:start+3600000,name:'Control'},{d:total,at:start+10800000,name:'Meta'}];
 const rows=R.cutoffRows(points,t,start,controls);
 assert.ok(Math.abs(rows[0].margin)<1);
 const result=R.latestDeparture({points,earliest:start-3600000,latest:start+3600000,controls,evaluate:st=>({valid:true,verdict:{level:'go'},schedule:{t,total:7200000}})});
 assert.equal(result.st,start);
 assert.equal(R.latestDeparture({points,earliest:start,latest:start,controls,evaluate:()=>({valid:false,verdict:{level:'go'},schedule:{t}})}),null);
});
test('Proyección por posición: desfase y próximo corte; no usa una señal GPS caducada',()=>{
 const start=Date.UTC(2026,11,20,8),t=points.map(p=>p.d/total*7200000);
 const now=start+4200000, d=total/2;
 const p=R.progressForecast(points,t,start,d,now,{controls:[{d:total,at:start+9000000,name:'Meta'}]});
 assert.ok(Math.abs(p.delta-600000)<1);
 assert.ok(Math.abs(p.eta-(start+7800000))<1);
 assert.ok(p.next.margin>0);
 assert.equal(R.progressForecast(points,t,start,d,now,{fixAt:now-60000}),null);
});
test('Deriva gradual sin cambio brusco de potencia a partir del umbral',()=>{
 const opts=R.paceTimeline({...pace,drift:{on:true,pct:10,afterH:.5,afterKm:1000}},[],{surfaces:[]});
 const t=R.timeline(points,opts);
 const watts=Array.from(t.seg.w);
 assert.ok(watts.at(-1)<watts[0]);
 assert.ok(watts.every((w,i)=>!i||Math.abs(w-watts[i-1])<3));
});
test('Aprendizaje por firme con tres actividades distintas y límite combinado con el ajuste global',()=>{
 const key=R.timeCalibrationKey(pace);
 const rows=[1,2,3].map(i=>({key,id:String(i),ratio:1.04,terrain:{pista:1.5,sendero:.7}}));
 const a=R.timeCalibration(rows,pace);
 assert.equal(a.factor,1.04);
 assert.equal(a.terrain.pista,1.1/1.04);
 assert.equal(a.terrain.sendero,.9);
 assert.ok(Math.abs(a.terrain.pista*a.factor-1.1)<1e-10);
 assert.ok(Math.abs(a.accuracy.medianAbs-.04)<1e-8);
 assert.deepEqual(R.timeCalibration([rows[0],rows[0],rows[1]],pace).terrain,{});
 const known=R.timeline(points,R.paceTimeline(pace,[],{surfaces:[{d0:0,d1:total,cls:'pista'}],timeFactor:a.factor,terrainFactors:a.terrain}));
 const base=R.timeline(points,R.paceTimeline(pace,[],{surfaces:[{d0:0,d1:total,cls:'pista'}]}));
 assert.ok(Math.abs(known.moving/base.moving-1.1)<1e-6);
 const unknown=R.timeline(points,R.paceTimeline(pace,[],{surfaces:[],terrainFactors:{pista:1.1}}));
 const unknownBase=R.timeline(points,R.paceTimeline(pace,[],{surfaces:[]}));
 assert.equal(unknown.moving,unknownBase.moving);
});
test('La geometría distingue giros y no inventa pendientes sin altitud',()=>{
 assert.equal(R.technicalGeometry(points,false).steepShare,null);
 assert.equal(R.technicalGeometry(points).turns,0);
});
test('Copia portable validada, sin referencias huérfanas ni claves peligrosas',()=>{
 const x={format:'tactikvelo-backup',version:1,routes:[{id:'r1',name:'Ruta',at:1,pts:[[41,1,100],[41.01,1,100]]}],strategies:[{id:'r1',stage:'plan',start:1,pace,wps:[]}],plans:[],reports:[],calibration:[]};
 assert.deepEqual(R.readProjectBackup(JSON.stringify(x)),x);
 assert.throws(()=>R.readProjectBackup(JSON.stringify({...x,routes:[]})));
 assert.throws(()=>R.readProjectBackup(JSON.stringify({...x,reports:[{id:'a',planId:'missing'}]})));
 assert.throws(()=>R.readProjectBackup('{ "__proto__":{} }'));
});
test('Campo de Garmin restante estimado opcional compatible con TD1',()=>{
 const plan={id:'X77',distance:10000};
 const code=encodeDisplay(plan,{fields:[7,5],profile:false,theme:'dark'},[],[]);
 assert.deepEqual(decodeDisplay(code,plan).fields,[7,5]);
});
