import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodeRacePlan, raceChecksum } from '../race-plan.js';
import { displayCues, displayStops, encodeDisplay, encodeTerrainDisplay, decodeDisplay } from '../display-studio.js';

const tv='TV1C0S2SW12KW00000000000000007PS01UO01O000FFK02TO00000X77';
const plan=decodeRacePlan(tv), prefs={fields:[0,0]};
const cues=[{type:'Q',d:1000},{type:'W',d:3000},{type:'F',d:4100},{type:'H',d:8000}];
const stops=[{type:'R',d:3000},{type:'S',d:3000},{type:'P',d:6000},{type:'X',d:18000}];
const terrain={summits:[5000],gain:300,samples:[{d:0,gain:0},{d:5000,gain:300},{d:20000,gain:300}]};
const td1='TD1X7700D0Q00RSR02BCS02BCW02BCF035WP04MOH0668X0DW082Y';
const td2='TD2X7700D0Q00RSR02BCS02BCW02BCF035WP04MOH0668X0DW0B030000000003UW008C0FFK008CC0103UWO8N';
const checked=body=>body+raceChecksum(body);

test('El perfil redondea al metro y deduplica solo las marcas del mismo tipo y posición',()=>{
  const mixed=[...stops,...cues,{type:'R',d:3000.4},{type:'P',d:5999.7},{type:'Z',d:500},
    {type:'S',d:-1},{type:'X',d:NaN},{type:'R',d:Infinity},{type:'P',d:plan.distance}].reverse();
  assert.deepEqual(displayStops(mixed,plan.distance),stops);
  assert.deepEqual(displayCues(mixed,plan.distance),cues);
  assert.deepEqual(displayStops([{type:'S',d:0},{type:'S',d:plan.distance-1}],plan.distance),
    [{type:'S',d:0},{type:'S',d:plan.distance-1}]);
});

test('TD1 y TD2 v59 mantienen los avisos independientes de las marcas de perfil',()=>{
  const vectors=readFileSync(new URL('../garmin/race-display/source/RaceTests.mc',import.meta.url),'utf8');
  assert.equal(encodeDisplay(plan,prefs,[],cues,null,[],stops),td1);
  assert.equal(encodeTerrainDisplay(plan,prefs,[],cues,terrain,null,[],stops),td2);
  for(const code of [td1,td2]){
    assert.ok(vectors.includes('"'+code+'"'),'Código de referencia compartido con Connect IQ');
    const data=decodeDisplay(code,plan);
    assert.equal(data.requiredVersion,59);
    assert.deepEqual(data.cues,cues);
    assert.deepEqual(data.stops,stops);
    assert.deepEqual(data.terrain,code===td2?terrain:undefined);
  }
  const onlyStops=decodeDisplay(encodeDisplay(plan,prefs,[],[],null,[],stops),plan);
  assert.deepEqual(onlyStops.cues,[]);
  assert.deepEqual(onlyStops.stops,stops);
  assert.equal(onlyStops.requiredVersion,59);
});

test('Sin marcas se conservan los códigos y requisitos de versión anteriores',()=>{
  const old='TD1X7700D0M013W02BC0S2';
  const encoded=encodeDisplay(plan,{...prefs,mapFields:[0,1,3]},[],[cues[1]],null,[],[]);
  assert.equal(encoded,old);
  const legacy=decodeDisplay(old,plan);
  assert.ok(!('stops' in legacy)&&!('requiredVersion' in legacy));
  const portions=decodeDisplay(encodeDisplay(plan,prefs,[],cues),plan);
  assert.equal(portions.requiredVersion,56);
  assert.ok(!('stops' in portions));
});

test('TD2 conserva las curvas, la resolución de subidas compactas y los avisos por trabajo',()=>{
  const ranges=Array.from({length:45},(_,i)=>({start:i*400,end:i*400+300}));
  const work={mode:'kj',firstKj:240,everyKj:300,firstMin:15,everyMin:20,backupMin:40,count:4,budget:1500,
    samples:[{d:0,kj:0},{d:plan.distance,kj:1300}]};
  const profile=Array.from({length:24},(_,i)=>i);
  const code=encodeTerrainDisplay(plan,{...prefs,autoClimb:true},profile,[cues[1]],
    {...terrain,summits:ranges.map(c=>c.end)},work,ranges,stops);
  const data=decodeDisplay(code,plan);
  assert.equal(data.requiredVersion,59);
  assert.equal(data.positionResolution,1);
  assert.deepEqual(data.view.climbs,ranges);
  assert.deepEqual(data.profile,profile);
  assert.deepEqual(data.work,work);
  assert.deepEqual(data.cues,[cues[1]]);
  assert.deepEqual(data.stops,stops);
});

const invalid=['R0002W0001','S0001W0001S0001','Q0001P0001Q0001','X0FFK','P000','Z0000',
  'P0001R0001','R0001S0001X0001','X0001P0001']
  .map(s=>checked('TD1X7700D0'+s));
test('Un relleno solo puede tener un estado de agua en cada metro',()=>{
  for(const [a,b] of [['R','X'],['P','R'],['X','P']]){
    const clash=[{type:a,d:2999.9},{type:'S',d:3000},{type:b,d:3000.1}];
    assert.throws(()=>encodeDisplay(plan,prefs,[],cues,null,[],clash),/Estados de agua/);
  }
});
test('El orden y los duplicados se validan en la secuencia completa',()=>{
  for(const code of invalid)assert.throws(()=>decodeDisplay(code,plan));
  assert.throws(()=>decodeDisplay(td2.replace('P04MO','R04MO'),plan));
  assert.throws(()=>decodeDisplay(td1,{...plan,id:'ABC'}));
});

test('El límite de 160 puntos y los 837 caracteres son compartidos por avisos y marcas',()=>{
  const points=Array.from({length:156},(_,i)=>({type:'S',d:i}));
  const profile=Array(24).fill(1);
  const code=encodeDisplay(plan,prefs,profile,cues,null,[],points);
  assert.equal(code.length,837);
  assert.deepEqual(decodeDisplay(code,plan).stops,points);
  assert.throws(()=>encodeDisplay(plan,prefs,[],cues,null,[],[...points,{type:'R',d:0}]),/160/);
  assert.throws(()=>encodeTerrainDisplay(plan,prefs,profile,cues,terrain,null,[],points),/longitud/);
  const short=encodeDisplay(plan,prefs,[],cues,null,[],points);
  assert.throws(()=>decodeDisplay(checked(short.slice(0,-3)+'P0DW0'),plan));
});

test('El validador Python admite las marcas TD1/TD2 y mantiene el significado de R en TD3',
  {skip:spawnSync('python3',['--version']).status!==0},t=>{
    const dir=mkdtempSync(join(tmpdir(),'tv-profile-'));
    t.after(()=>rmSync(dir,{recursive:true,force:true}));
    const cli=fileURLToPath(new URL('../garmin/race-display/build-plan.py',import.meta.url));
    const route=join(dir,'tv.txt'), screen=join(dir,'td.txt');
    writeFileSync(route,tv);
    function check(code,status){
      writeFileSync(screen,code);
      const result=spawnSync('python3',[cli,'--code',route,'--display',screen,'--check-only'],{encoding:'utf8'});
      assert.equal(result.status,status,code+' '+result.stderr);
    }
    for(const code of [td1,td2,encodeTerrainDisplay(plan,prefs,Array(192).fill(25),cues,terrain,null,[],stops),checked('TD1X7700D0Q0001H0002'),checked('TD3X7700D0D0001R0002')])check(code,0);
    for(const code of [...invalid,checked('TD1X7700D25C1234'),checked('TD1X7700D20O'+'0'.repeat(24)),checked('TD3X7700D20P'+'1'.repeat(25)),checked('TD3X7700D0S0001')])check(code,2);
  });

test('Perfil v61 · TD1 y TD2 entre 25 y 192 alturas, con banda, curvas y paradas',()=>{
  const vector=encodeDisplay(plan,prefs,Array.from({length:25},(_,i)=>i),[{type:'Q',d:6000}],null,[],[{type:'S',d:10000}]);
  assert.equal(vector,'TD1X7700D20P0123456789ABCDEFGHIJKLMNOQ04MOS07PSQ1W');
  for(const length of [25,31,96,191,192]){
    const profile=Array.from({length},(_,i)=>i%36);
    for(const relief of [null,terrain]){
      const config={...prefs,mapFields:[2,4,0],autoClimb:true};
      const code=encodeTerrainDisplay(plan,config,profile,cues,relief,null,[{start:3000,end:5000}],stops);
      const data=decodeDisplay(code,plan);
      assert.equal(data.requiredVersion,61);
      assert.deepEqual(data.profile,profile);
      assert.deepEqual(data.mapFields,config.mapFields);
      assert.deepEqual(data.view.climbs,[{start:3000,end:5000}]);
      assert.deepEqual(data.cues,cues);
      assert.deepEqual(data.stops,stops);
      assert.deepEqual(data.terrain,relief??undefined);
    }
  }
  for(const bad of ['0O'+'0'.repeat(24),'5D'+'0'.repeat(193),'5C1234','']){
    assert.throws(()=>decodeDisplay(checked('TD1X7700D2'+bad),plan));
  }
});

test('Perfil v61 · 837 caracteres, las paradas y los avisos se conservan antes de ampliar',()=>{
  const profile=Array.from({length:192},(_,i)=>i%36);
  for(const length of [120,140,155,156]){
    const flags=Array.from({length},(_,i)=>({type:'S',d:100*i}));
    const code=encodeDisplay(plan,prefs,profile,cues,null,[],flags);
    const data=decodeDisplay(code,plan);
    assert.ok(code.length<=837);
    assert.equal(data.profile.length,length===156?24:Math.min(192,802-5*length));
    assert.equal(data.profile.at(-1),profile.at(-1));
    assert.deepEqual(data.cues,cues);
    assert.deepEqual(data.stops,flags);
  }
});

test('TD v62 · tipo y gramos de HC por toma, con tabla de productos y sin tabla',()=>{
  const direct='TD1X7700D0N04010U21E30U11EF00RSF01JKF02BCF0334XWG';
  const compact='TD1X7700D0N08210U11E01010101F00RSF01JKF02BCF0334F03UWF04MOF05EGF0668KDY';
  for(const [code,list] of [[direct,['gel','solid','drink','gel']],[compact,Array(8).fill('gel')]]){
    const portions=list.map((kind,i)=>({kind,grams:i%2?50:30}));
    const fixed=portions.map((_,i)=>({type:'F',d:1000*(i+1)}));
    assert.equal(encodeDisplay(plan,prefs,[],fixed,null,[],[],portions),code);
    const decoded=decodeDisplay(code,plan);
    assert.deepEqual(decoded.portions,portions);
    assert.equal(decoded.requiredVersion,62);
    assert.deepEqual(decoded.cues,fixed);
  }
  const unequal=[{kind:'mixed',grams:0},{kind:'food',grams:null},{kind:'drink',grams:1294}];
  const fixed=unequal.map((_,i)=>({type:'F',d:i+1}));
  assert.deepEqual(decodeDisplay(encodeDisplay(plan,prefs,[],fixed,null,[],[],unequal),plan).portions,unequal);
  for(const bad of [{kind:'gel',grams:1295},{kind:'gel',grams:-1},{kind:'other',grams:10},{kind:'solid',grams:1.2}])
    assert.throws(()=>encodeDisplay(plan,prefs,[],[fixed[0]],null,[],[],[bad]));
  assert.throws(()=>encodeDisplay(plan,prefs,[],cues,null,[],[],unequal));
});

test('TD2 v62 · conserva 160 productos, avisos de agua, trabajo, desnivel y puntos',()=>{
  for(const mode of ['kj','time']){
    const items=Array.from({length:160},(_,i)=>({kind:['gel','solid','mixed'][i%3],grams:i%2?30:50}));
    const work={mode,firstKj:200,everyKj:250,firstMin:20,everyMin:25,backupMin:40,count:160,budget:1500,
      samples:[{d:0,kj:0},{d:plan.distance,kj:1300}]};
    const prompts=cues.filter(q=>q.type!=='F');
    const code=encodeTerrainDisplay(plan,prefs,Array(192).fill(10),prompts,terrain,work,[],stops,items);
    const config=decodeDisplay(code,plan);
    assert.ok(code.length<=837);
    assert.deepEqual(config.portions,items);
    assert.deepEqual(config.cues,prompts);assert.deepEqual(config.stops,stops);
    assert.deepEqual(config.work,work);assert.deepEqual(config.terrain,terrain);
    assert.throws(()=>encodeDisplay(plan,prefs,[],cues,work,[],[],items));
    assert.throws(()=>encodeDisplay(plan,prefs,[],prompts,work,[],[],items.slice(1)));
  }
});

test('TD v62 · JS y Python rechazan índices, cantidades y tablas incompletas sin desplazar el orden',t=>{
  const dir=mkdtempSync(join(tmpdir(),'tv-portions-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const cli=fileURLToPath(new URL('../garmin/race-display/build-plan.py',import.meta.url));
  const route=join(dir,'tv.txt'), screen=join(dir,'td.txt');
  writeFileSync(route,tv);
  const check=(code,ok)=>{
    if(ok)assert.equal(decodeDisplay(code,plan).requiredVersion,62);
    else assert.throws(()=>decodeDisplay(code,plan));
    if(spawnSync('python3',['--version']).status!==0)return;
    writeFileSync(screen,code);
    const result=spawnSync('python3',[cli,'--code',route,'--display',screen,'--check-only'],{encoding:'utf8'});
    assert.equal(result.status,ok?0:2,code+' '+result.stderr);
  };
  check('TD1X7700D0N08210U11E01010101F00RSF01JKF02BCF0334F03UWF04MOF05EGF0668KDY',true);
  const work={mode:'time',firstKj:150,everyKj:200,firstMin:15,everyMin:25,backupMin:45,count:3,budget:0,samples:[{d:0,kj:0},{d:plan.distance,kj:1200}]};
  const dyn=encodeTerrainDisplay(plan,prefs,Array(192).fill(7),[],terrain,work,[],stops,Array(3).fill({kind:'solid',grams:32}));
  check(dyn,true);check(checked(dyn.slice(0,-3).replace('N03120W000','N03120W001')),false);
  for(const tail of ['N','N010','N000','N01060UF0001','N02110U01F0001F0002','N02010U11EF0001','N01010UW0001','N01010U','N01210U11E0F0001']){
    check(checked('TD1X7700D0'+tail),false);
  }
});
