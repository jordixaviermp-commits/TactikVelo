import test from 'node:test';
import assert from 'node:assert/strict';
import {decideGarageSync,normalizeGarage,normalizeHabits} from '../rider-profile.js';

const empty={ml:600,bottleHc:null,gels:[]};
const habits={ml:750,bottleHc:60,gels:[
  {name:'Limón',hc:30,na:70,caf:0,on:true},
  {name:'Limón',hc:45,na:0,caf:0,on:false},
  {name:'Café',hc:25,na:0,caf:50,on:true}
]};
const profile={rider:{ftp:245,mass:68.5},bikes:[],defaultId:''};

test('Habits leave older profiles unchanged and distinguish water from automatic bottles',()=>{
  assert.deepEqual(normalizeGarage(profile),profile);
  for(const value of [undefined,null,{},empty,{...empty,ml:650},{...empty,bottleHc:'60'}]){
    assert.equal(normalizeHabits(value),undefined);
    assert.deepEqual(normalizeGarage({...profile,habits:value}),profile);
  }
  for(const ml of [500,600,750,950]){
    for(const bottleHc of [0,60,250]){
      const preset={...empty,ml,bottleHc};
      assert.deepEqual(normalizeHabits(preset),preset);
    }
  }
  assert.deepEqual(normalizeHabits({...empty,ml:500}),{...empty,ml:500});
});

test('Habits copy product values, retain disabled gels and fill optional fields',()=>{
  const saved=normalizeGarage({...profile,habits});
  assert.deepEqual(saved,{...profile,habits});
  assert.deepEqual(normalizeGarage(JSON.parse(JSON.stringify(saved))),saved);
  saved.habits.gels[0].hc=20;
  assert.equal(habits.gels[0].hc,30);
  const short={...empty,gels:[{name:"  L'orange  ",hc:1,extra:1},{name:'B',hc:150,na:2000,caf:400}]};
  assert.deepEqual(normalizeHabits(short).gels,[
    {name:"L'orange",hc:1,na:0,caf:0,on:true},
    {name:'B',hc:150,na:2000,caf:400,on:true}
  ]);
});

test('Inconsistent habits do not change the rest of the profile',()=>{
  const invalid=[
    {ml:600,gels:[]},{ml:600,bottleHc:60},{...habits,ml:'750'},
    ...[-1,251,45.5,false].map(bottleHc=>({...habits,bottleHc})),
    {...habits,gels:{}},{...habits,gels:[null]},
    {...habits,gels:Array.from({length:11},(_,i)=>({name:'P'+i,hc:25}))},
    {...habits,count:0},{...habits,count:7},
    {...habits,gels:[habits.gels[0],{name:' LIMÓN ',hc:30,on:false}]}
  ];
  for(const edit of [
    {name:''},{name:' '},{name:'x'.repeat(31)},{name:'A\nB'},{name:'<gel>'},
    {hc:0},{hc:151},{hc:1.5},{na:-1},{na:2001},{caf:-1},{caf:401},{on:'false'}
  ])invalid.push({...habits,gels:[habits.gels[0],{...habits.gels[1],...edit}]});
  for(const value of invalid)assert.deepEqual(normalizeGarage({...profile,habits:value}),profile);
});

test('Garage sync detects local changes, remote changes and conflicting habits',()=>{
  const base={revision:'a',garage:profile},local={...profile,habits};
  const remote={revision:'b',garage:{...profile,habits:{...habits,bottleHc:0}}};
  assert.equal(decideGarageSync(local,base,base).action,'upload');
  assert.equal(decideGarageSync(null,remote,null).action,'download');
  assert.equal(decideGarageSync(profile,remote,base).action,'download');
  assert.equal(decideGarageSync(local,remote,base).action,'conflict');
  assert.equal(decideGarageSync(profile,remote,remote).action,'upload');
});
