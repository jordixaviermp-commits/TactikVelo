import test from 'node:test';
import assert from 'node:assert/strict';
import {waterMapCoverage,waterMapSource,waterMapSegment} from '../water-map.js';
import {waterCoverage} from '../logic.js';
import {weatherDemandProfile,weatherWaterScenario,mergeClimateCoverage} from '../water-comparison.js';
const H=3600000,points=[{lat:41,lon:1,d:0,es:200},{lat:41,lon:1.1,d:20000,es:400},{lat:41,lon:1.2,d:40000,es:300},{lat:41,lon:1.3,d:60000,es:250}];
const times=[0,H,2*H,3*H],options={mlh:600,bottles:[{ml0:600,hc:0,na:0},{ml0:600,hc:0,na:0}],holders:2};
const base={points,times,total:3*H,options};
test('sin recargas: el corte y tramo rojo coinciden con la cobertura',()=>{
 const w=waterMapCoverage(base);assert.equal(w.state,'deficit');assert.equal(w.cut,40000);assert.deepEqual(w.gaps,[[40000,60000]]);
});
test('recarga pendiente: se muestra el tramo sin agua confirmada aunque el plan cuadre',()=>{
 const w=waterMapCoverage({...base,refills:[{ms:1.5*H,d:30000,confirmed:false}]});assert.equal(w.state,'pending');assert.equal(w.cut,40000);assert.deepEqual(w.gaps,[[40000,60000]]);
});
test('recarga verificada: cubre el ejemplo',()=>{
 const w=waterMapCoverage({...base,refills:[{ms:1.5*H,d:30000,confirmed:true}]});assert.equal(w.state,'covered');assert.equal(w.cut,null);assert.deepEqual(w.gaps,[]);
});
test('fuente seca y recogida no disponible no cuentan',()=>{
 const w=waterMapCoverage({...base,options:{...options,bottles:[...options.bottles,{ml0:600,hc:0,na:0,pickMs:1.5*H}]},
   refills:[{ms:H,d:20000,confirmed:true,unavailable:true}],picks:[{ms:1.5*H,d:30000,confirmed:true,unavailable:true}]});
 assert.equal(w.cut,40000);assert.equal(w.state,'deficit');
});
test('sin bidones el mapa muestra todo el tramo sin agua',()=>{
 const w=waterMapCoverage({...base,options:{...options,bottles:[]}});assert.equal(w.cut,0);assert.deepEqual(w.gaps,[[0,60000]]);
});
test('una recarga tardía no tapa el déficit anterior',()=>{
 const w=waterMapCoverage({...base,refills:[{ms:2.5*H,d:50000,confirmed:true}]});assert.equal(w.cut,40000);assert.deepEqual(w.gaps,[[40000,50000]]);
});
test('la línea recta usa las coordenadas reales de la fuente y el punto del track',()=>{
 const s=waterMapSource(points,{d:20000,lat:41.001,lon:1.1});assert.equal(s.trackLat,41);assert.equal(s.trackLon,1.1);assert.ok(s.off>100&&s.off<120);
 assert.equal(waterMapSource(points,{d:20000}).off,0);
 assert.deepEqual(waterMapSegment(points,10000,30000),[[41,1.05],[41,1.1],[41,1.15]]);
});
test('clima integrado: el mapa refleja el mismo corte y los intervalos de déficit de la estrategia',()=>{
 const along=[0,1,2,3].map(h=>({eta:h*H,temp:35}));
 const refills=[{ms:1.5*H,d:30000,confirmed:true}];
 const input={...base,refills,along,start:0};
 const climate=weatherWaterScenario(input),climateProfile=weatherDemandProfile(input);
 const reference=waterCoverage(base.total,options,refills,[]);
 assert.equal(reference.state,'covered');
 const assessment={...mergeClimateCoverage(reference,climate),integrated:true};
 const map=waterMapCoverage({...input,assessment,climateProfile});
 assert.equal(map.state,'deficit');assert.ok(map.cut<30000);
 assert.equal(map.ms,assessment.runOut);
 assert.ok(Math.abs(map.gaps[0][0]-map.cut)<0.001);
 assert.ok(Math.abs(map.gaps[0][1]-30000)<0.001);
 assert.equal(waterMapCoverage(input).state,'covered');
});
