import test from 'node:test';
import assert from 'node:assert/strict';
import { mobilePlan, gainProfile } from '../en-ruta-plan.js';
import { buildTrack } from '../lib/track.js';

test('La chuleta conserva lo ya pasado, productos de distinto tamaño y sólidos',()=>{
  const plan={distance:63000,
    mobileMeals:[
      {d:32000,ms:1000,kj:600,items:[{kind:'gel',name:'Gel',n:1,hc:30}]},
      {d:41000,items:[{kind:'solido',name:'Barrita energética',n:2,hc:25}]},
      {d:42000,items:[{kind:'gel',name:'Gel',n:1,hc:50}]},
    ],
    meals:[{d:32000,label:'Gel 30g'}],
    drinkReminders:[{d:34500,portion:1,label:'Beber 1/4 bidón'}]};
  const copy=structuredClone(plan);
  const rows=mobilePlan(plan);
  assert.deepEqual(rows.map(p=>p.label),['Salida','Gel · 30 g','Bebida · ¼ bidón','2 × Barrita · 25 g','Gel · 50 g','Meta']);
  assert.equal(rows[1].kj,600);
  assert.equal(rows[1].ms,1000);
  assert.equal(rows[2].drink,true);
  assert.equal(rows[3].detail,'50 g de hidratos');
  assert.deepEqual(plan,copy);
  assert.deepEqual(rows,mobilePlan(copy));
});

test('El mismo km puede incluir puesto con recarga, dos comidas y bebida',()=>{
  const d=2000;
  const rows=mobilePlan({distance:5000,
    mobileMeals:[
      {d,items:[{kind:'solido',name:'Plátano',n:1,hc:25},{kind:'bebida',name:'Isotónica',n:1,ml:250,hc:15}]},
      {d,items:[{kind:'gel',name:'Gel',n:1,hc:50}]}],
    mobileWaypoints:[{d,name:'Puesto A',type:'oficial',water:true,stop:5}],
    mobileWater:[{d,name:'Puesto A',confirmed:true,src:'parada'}],
    timeline:{dw:[{d,ms:300000}]}
  });
  assert.deepEqual(rows.map(e=>e.kind),['start','stop','food','drink','food','finish']);
  assert.equal(rows[1].refill,true);
  assert.equal(rows[1].confirmed,true);
  assert.match(rows[1].detail,/5 min/);
  assert.equal(rows[2].label,'Plátano · 25 g');
  assert.equal(rows[3].label,'Isotónica · 15 g');
  assert.match(rows[3].detail,/250 ml/);
  assert.equal(rows[4].label,'Gel · 50 g');
  assert.equal(new Set(rows.map(p=>p.id)).size,rows.length);
});

test('El plan omite fuentes secas, fuentes no elegidas, cruces, cimas y avisos sin parada',()=>{
  const rows=mobilePlan({distance:4000,
    mobileWaypoints:[
      {d:100,type:'oficial',waterPoi:true,water:false,name:'Fuente descartada'},
      {d:200,type:'oficial',waterPoi:true,water:true,unavailable:true,stop:8,name:'Fuente sin agua'},
      {d:400,type:'oficial',waterPoi:true,water:true,name:'Font del Pi'},
      {d:500,type:'cruce',name:'Izquierda'},
      {d:600,type:'oficial',water:true,unavailable:true,name:'Puesto seco'},
      {d:700,type:'oficial',water:false,poiCategory:'service',name:'Tienda sin parada'},
      {d:800,type:'oficial',water:false,poiCategory:'service',stop:4,name:'Compra'},
      {d:1600,type:'agua',name:'Font del Pi'},
    ],
    mobileWater:[
      {d:200,name:'Fuente sin agua',unavailable:true},
      {d:400,name:'Font del Pi',confirmed:false},
      {d:550,name:'Agua sin elegir',src:'osm'},
      {d:1300,name:'Sin recarga',planned:false},
      {d:2100,name:'Relleno',confirmed:true},
      {d:3000,k:0,ml:700}
    ],
    stops:[{d:500,name:'Giro',kind:'stop'},{d:845,name:'Collado',kind:'climb'}],
    timeline:{dw:[{d:200,ms:480000},{d:2500,ms:180000}]}
  });
  assert.deepEqual(rows.map(e=>e.label),['Salida','Font del Pi','Puesto seco','Compra','Font del Pi','Relleno','Parada','Recogida de bidón','Meta']);
  assert.match(rows[1].detail,/sin verificar/);
  assert.equal(rows[2].refill,false);
  assert.equal(rows[5].confirmed,true);
  assert.equal(rows[6].detail,'3 min');
});

test('Recupera preparaciones antiguas sin inventar dosis ni recuperar avisos de agua',()=>{
  const rows=mobilePlan({points:[{d:0},{d:5000}],meals:[{d:2050,label:'Gel 30g'},{d:3400,label:'Casero'}],
    stops:[{d:900,kind:'climb',name:'Coll'},{d:1200,kind:'stop',name:'Agua por verificar'},
      {d:1500,kind:'stop',name:'Agua no disponible'},{d:2000,kind:'stop',name:'Puesto'},
      {d:2000,kind:'water',name:'Fuente'},{d:3200,kind:'water',name:'Font'}]});
  assert.deepEqual(rows.map(p=>p.label),['Salida','Puesto','Gel · 30 g','Font','Casero','Meta']);
  assert.equal(rows[1].refill,true);
  assert.match(rows[1].detail,/Fuente/);
});

test('Soporta planes sin nutrición y rechaza posiciones inválidas',()=>{
  assert.deepEqual(mobilePlan({distance:0}),[]);
  const rows=mobilePlan({distance:2500,meals:[null,{d:-1},{d:9000},{d:NaN}],drinkReminders:[{d:2500},{d:0}],stops:[{kind:'water',d:Infinity}]});
  assert.deepEqual(rows.map(p=>p.kind),['start','finish']);
});

test('El D+ pendiente interpola la subida y conserva el umbral de ruido del Planner',()=>{
  const gains=gainProfile([100,110,111,109,90,120].map((es,i)=>({es,d:i*100})));
  assert.deepEqual([-1,0,50,100,310,400,450,500,700].map(gains),[40,40,35,30,30,30,15,0,0]);
  assert.equal(gains(NaN),null);
  assert.equal(gainProfile([])(0),null);
  assert.equal(gainProfile([{d:0,ele:null},{d:10,ele:null}])(3),null);
  const track=buildTrack([100,102,105,109,112,113,105,110].map((ele,i)=>({lat:41,lon:1+i*.01,ele})));
  assert.equal(gainProfile(track.points)(0),Math.round(track.gain));
});

test('No duplica una fuente vista en dos listas ni inventa una parada en una recarga desactivada',()=>{
  const plan=mobilePlan({distance:4000,
    mobileWaypoints:[{d:1000,type:'avit',name:'Puesto'},{d:1000,type:'agua',name:'Fuente'}],
    mobileWater:[{d:1000,name:'Fuente',confirmed:true},{d:2500,disabled:true,name:'Seca'}],
    timeline:{dw:[{d:2500,ms:60000}]}});
  assert.deepEqual(plan.map(p=>p.label),['Salida','Puesto','Meta']);
  assert.equal(plan[1].confirmed,true);
  assert.match(plan[1].detail,/Fuente/);
});
