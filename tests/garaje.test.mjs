import test from 'node:test';
import assert from 'node:assert/strict';
import {garageChange,typed,riderRows,bikeRows,LIMITS} from '../garaje.js';
import {normalizeGarage,snapshotBike} from '../rider-profile.js';
const G=normalizeGarage({rider:{ftp:250,mass:72},bikes:[{id:'b-1',name:'Aero <b>',profile:'road_aero',mass:8},{id:'b-2',name:'MTB',profile:'mtb'}]});
const el=(dataset,value)=>({dataset,value});
test('Los números se comprueban con los mismos límites que guarda el perfil',()=>{
  assert.equal(typed('',LIMITS.ftp),null);assert.ok(Number.isNaN(typed('700',LIMITS.ftp)));
  assert.equal(garageChange(G,el({gj:'mass'},'68.5')).rider.mass,68.5);assert.equal(garageChange(G,el({gj:'ftp'},'')).rider.ftp,null);
  assert.match(garageChange(G,el({gj:'ftp'},'20')).error,/80 a 600/);assert.match(garageChange(G,el({gjBike:'b-1',k:'mass'},'2')).error,/5 a 30/);
  for(const [k,v] of [['ftp','80'],['ftp','600'],['mass','30'],['mass','150']])assert.equal(normalizeGarage({rider:garageChange(G,el({gj:k},v)).rider}).rider[k],+v);
});
test('Todos los campos de una bici se pueden cambiar y se guardan',()=>{
  const bike=(g,k,v)=>normalizeGarage({...g,...garageChange(g,el({gjBike:'b-2',k},v))});
  const g=[['name','Nueva'],['profile','gravel'],['subtype','Aventura'],['mass','9.4'],['ftp','240'],['tyre','slow'],['position','low'],['tires','40 mm']].reduce((g,[k,v])=>bike(g,k,v),G);
  assert.deepEqual(g.bikes[1],{id:'b-2',name:'Nueva',profile:'gravel',subtype:'Aventura',mass:9.4,ftp:240,tires:'40 mm',tyre:'slow',position:'low'});
  assert.deepEqual(g.bikes[0],G.bikes[0]);assert.match(garageChange(G,el({gjBike:'b-1',k:'name'},'  ')).error,/nombre/);
  assert.deepEqual(garageChange(G,el({gjFirst:'b-2'})),{defaultId:'b-2'});assert.equal(garageChange(G,el({id:'x'},'1')),null);
  const html=bikeRows({...g,route:{bike:'b-1'}},{open:'b-2'});
  for(const k of ['name','profile','subtype','mass','ftp','tyre','position','tires'])assert.match(html,new RegExp(`data-gj-bike="b-2" data-k="${k}"`));
  assert.match(html,/data-gj-use="b-2"/);assert.doesNotMatch(html,/<b>Aero <b>/);assert.ok(snapshotBike(g.bikes[1]).tyre);
});
test('Dice los vatios por kilo y ofrece llevar los datos a la ruta abierta solo si son otros',()=>{
  assert.match(riderRows({rider:G.rider,route:null}),/3,5 W\/kg/);
  const r={stage:'plan',ftp:200,mass:72};
  assert.match(riderRows({rider:G.rider,route:{...r,same:false}}),/data-gj-mine/);assert.doesNotMatch(riderRows({rider:G.rider,route:{...r,same:true}}),/data-gj-mine/);
  assert.match(riderRows({rider:G.rider,route:{stage:'setup',apply:true}}),/data-gj="apply"/);
});
