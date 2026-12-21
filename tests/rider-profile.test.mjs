import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { normalizeGarage, snapshotBike, routeProfile, outingConfig, OUTINGS } from '../rider-profile.js';
import { migratePace } from '../logic.js';

const garage={rider:{ftp:245,mass:68.5},defaultId:'b-road',bikes:[
  {id:'b-road',name:'Carretera',profile:'road_aero',subtype:'Aero',mass:8.1,ftp:null},
  {id:'b-mtb',name:'Montaña',profile:'mtb',subtype:'XCM / Maratón',mass:11.2,ftp:230,tires:'29 x 2.4'}
]};
test('Garage: multiple modalities and a default bike survive normalization',()=>{
  const g=normalizeGarage(garage);
  assert.equal(g.bikes.length,2);
  assert.equal(g.defaultId,'b-road');
  assert.equal(g.bikes[1].profile,'mtb');
  assert.equal(g.bikes[1].mass,11.2);
});
test('Selecting a bike applies only its model and optional FTP to the new route',()=>{
  const g=normalizeGarage(garage),base=migratePace({});
  const road=routeProfile(base,g,g.bikes[0]),mtb=routeProfile(base,g,g.bikes[1]);
  assert.equal(road.terrain,'road');
  assert.equal(road.ftp,245);
  assert.equal(mtb.terrain,'mtb');
  assert.equal(mtb.ftp,230);
  assert.equal(mtb.bike,11.2);
  assert.equal(mtb.rider,68.5);
  assert.equal(mtb.intent,base.intent);
  assert.notEqual(base,mtb);
  assert.equal(base.ok.ftp,false);
});
test('A saved route snapshot survives changes and deletion in the garage',()=>{
  const g=normalizeGarage(garage),b=g.bikes[1],snapshot=snapshotBike(b),original=routeProfile(migratePace({}),g,b);
  const updated=normalizeGarage({...g,bikes:g.bikes.filter(x=>x.id!==b.id)});
  assert.equal(updated.bikes.length,1);
  assert.equal(snapshot.name,'Montaña');
  assert.equal(snapshot.mass,11.2);
  assert.equal(snapshot.desc,'29 x 2.4');
  assert.equal(original.ftp,230);
});
test('Invalid records, ranges, and duplicate IDs cannot become defaults',()=>{
  const g=normalizeGarage({rider:{ftp:'foo',mass:''},defaultId:'unknown',bikes:[...garage.bikes,garage.bikes[0],{id:'bad id',name:'Invalid',profile:'mtb'}]});
  assert.equal(g.rider.ftp,null);assert.equal(g.rider.mass,null);assert.equal(g.bikes.length,2);assert.equal(g.defaultId,'b-road');
});
test('Outing and priority are separate and do not silently modify pacing',()=>{
  assert.ok(Object.keys(OUTINGS).length>=8);
  assert.deepEqual(outingConfig('social','finish','race'),{type:'social',priority:'finish'});
  assert.deepEqual(outingConfig('invalid','invalid','z2'),{type:'endurance',priority:'steady'});
});
test('Setup uses real route handlers, saves the route snapshot, and has no ±15 minute controls',()=>{
  const src=readFileSync(new URL('../app.js',import.meta.url),'utf8'),setup=src.match(/function renderSetup\(\)[\s\S]*?\n\}/)[0],salida=src.match(/function salidaHtml\(\)[\s\S]*?\n\}/)[0];
  assert.match(setup,/data-act="go"/);assert.match(setup,/setupRiderHtml\(\)/);assert.match(setup,/setupIntentHtml\(\)/);
  assert.doesNotMatch(salida,/data-act="shift"/);
  assert.match(src,/outing:S\.outing, priority:S\.priority, bikeChoice:S\.bikeChoice/);
  assert.match(src,/if \(S\.newWorkRoute\) \{[\s\S]*?routeProfile\(R\.migratePace/);
});
