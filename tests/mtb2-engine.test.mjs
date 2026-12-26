import test from 'node:test';
import assert from 'node:assert/strict';
import {buildTrack,paceTimeline,timeline,STRATEGY_ENGINES} from '../logic.js';
import {mtb2Study,mtb2Ratio} from '../mtb2-engine.js';
import {MODEL} from '../mtb2-model.js';

const points=buildTrack(Array.from({length:201},(_,i)=>({lat:42,lon:1+i*.0006,ele:800+(i<100?i*4:(200-i)*4)}))).points;
const pace={profile:'mtb',terrain:'mtb',rider:70,bike:12,ftp:280,intent:'z2',drift:{on:false},refillMin:0,stopMin:0};
const run=(p,stops=[])=>{const tl=timeline(points,paceTimeline(p,stops));return mtb2Study({points,tl,pace:p,stops:tl.t.dw||[]});};

test('el modelo exportado es completo y acotado',()=>{
  assert.equal(STRATEGY_ENGINES.mtb2,'MTB 2.0 Opus');
  assert.ok(MODEL.trees.length>100);
  for(const fill of [0,1,100]){const r=mtb2Ratio(Array(30).fill(fill));assert.ok(r>.3&&r<4,String(r));}
});

test('horario coherente, con margen y con paradas en su sitio',()=>{
  const a=run(pace),t=a.timeline;
  assert.equal(t.t.length,points.length);
  assert.ok(t.t.every((v,i)=>Number.isFinite(v)&&(!i||v>=t.t[i-1])));
  assert.ok(a.margin>0&&a.margin<t.moving*.2);
  assert.ok(Math.abs(t.seg.dt.reduce((x,y)=>x+y,0)-t.moving)<1);
  const b=run(pace,[{d:points.at(-1).d/2,min:10}]);
  assert.ok(Math.abs(b.timeline.total-b.timeline.moving-600000)<1);
});

test('más vatios, menos tiempo; competir se declara; solo montaña',()=>{
  assert.ok(run({...pace,intent:'sweet'}).timeline.moving<run(pace).timeline.moving);
  assert.equal(run({...pace,intent:'race',goal:'competir'}).competing,true);
  assert.equal(run({...pace,profile:'road_endurance',terrain:'road'}),null);
});

test('MTB 2.0 separa el modelo fijo del trabajo aprendido y mantiene la referencia del propio motor',()=>{
  const base=run(pace).timeline;
  for(const timeFactor of [.6,1.8]){
    const tl=timeline(points,paceTimeline(pace,[],{timeFactor}));
    const {timeline:personal}=mtb2Study({points,tl,pace});
    assert.ok(personal.moving/base.moving>=.9&&personal.moving/base.moving<=1.1);
    const work=t=>t.seg.dt.reduce((sum,ms,i)=>sum+ms*t.seg.w[i],0);
    assert.ok(Math.abs((personal.seg.personalWorkRatio??1)-work(personal)/work(base))<1e-6);
  }
});
