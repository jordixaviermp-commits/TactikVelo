import assert from 'node:assert/strict';
import test from 'node:test';
import {planVerdict,weatherStats,weatherDigest,noticeRows} from '../logic.js';

const hour=3600000;
const point={d:2000,eta:9*hour,wind:15,windFrom:90,gust:22,temp:12,feels:10,code:1,rainProb:0};
const plan=(central,slow=[point],other={})=>planVerdict({start:8*hour,end:11*hour,sun:{rise:6*hour,set:20*hour},central,slow,...other});

test('Una alerta por fenómeno y se conserva la gravedad mayor aunque cambie el horario',()=>{
  const mild={...point,code:95,rainProb:45,gust:54,feels:1};
  const hard={...point,code:96,rainProb:70,gust:78,feels:-2,d:9000,eta:10*hour};
  for(const [a,b,name] of [[mild,hard,'Conservador'],[hard,mild,'Central']]){
    const v=plan([a],[b],{off:4000,climbs:[{name:'Puerto',start:7000,end:9500}]});
    assert.equal(v.level,'bad');
    assert.deepEqual(v.reasons.map(r=>r.weatherEvent).sort(),['cold','gust','rain','storm']);
    for(const r of v.reasons){
      assert.equal(r.level,r.weatherEvent==='rain'?'warn':'bad');
      assert.ok(r.text.endsWith(name));
      assert.match(r.hint,/km 13 · 10:00/);
      assert.match(r.hint,/km 6 · 09:00/);
    }
  }
});
test('Un fenómeno limitado al Motor GPT-6.3 Astra se identifica sin duplicar la previsión central',()=>{
  const v=plan([point],[point],{precision:[{...point,gust:56}]});
  assert.equal(v.reasons.length,1);
  assert.match(v.line,/56 km\/h.*Motor GPT-6\.3 Astra/);
  assert.doesNotMatch(v.reasons[0].hint,/Central|Conservador/);
});
test('Los valores sin cobertura no generan alertas ni extremos, el aire no se etiqueta como sensación',()=>{
  const rows=[{...point,feels:null,temp:2,wind:undefined,gust:52},{...point,outsideForecast:true,temp:-12,feels:-20,gust:96,code:99}];
  const v=plan(rows);
  assert.equal(v.level,'warn');
  assert.match(v.line,/Previsión incompleta/);
  assert.match(v.line,/Aire 2 °C/);
  assert.match(v.line,/52 km\/h/);
  assert.doesNotMatch(v.line,/Sensación|Tormenta|96/);
  assert.deepEqual(weatherStats(rows),{air:'2',feels:'—',wind:'—',gust:'52'});
  assert.equal(plan([{...point,feels:undefined}]).level,'warn');
  const empty=plan([rows[1]],[rows[1]]);
  assert.equal(empty.level,'warn');
  assert.match(empty.line,/Sin previsión/);
});
test('Límites exactos y redondeo en los cambios de nivel',()=>{
  assert.equal(plan([{...point,gust:50,feels:5,rainProb:40}]).level,'go');
  const at=plan([{...point,gust:50.1,feels:4.9,rainProb:40.1}]);
  assert.equal(at.level,'warn');
  for(const value of ['50,1 km/h','4,9 °C','40,1 %'])assert.ok(at.line.includes(value));
  assert.equal(plan([{...point,gust:75}]).level,'warn');
  assert.equal(plan([{...point,gust:75.1}]).level,'bad');
  const cold={...point,feels:-.2};
  assert.equal(plan([cold]).level,'warn');
  assert.equal(plan([cold],[point],{climbs:[{start:0,end:2000}]}).level,'bad');
});

test('60 km · un solo aviso moderado, una lectura y los riesgos críticos siempre aparte',()=>{
  const rows=Array.from({length:61},(_,i)=>({...point,d:i*1000,eta:point.eta+i*180000,feels:1,gust:56,temp:i<30?12:10}));
  const verdict=plan(rows,rows.map(w=>({...w,eta:w.eta+300000})));
  const notices=(v,read={},prefs={})=>noticeRows(weatherDigest(v.reasons),read,prefs);
  const items=notices(verdict);
  assert.equal(items.length,1);
  assert.equal(items[0].weatherDetails.length,2);
  assert.match(items[0].text,/Rachas 56 km\/h/);
  assert.match(items[0].text,/Sensación 1 °C/);
  const read={[items[0].key]:true};
  assert.equal(notices(verdict,read)[0].badge,false);
  const harder=plan(rows,[{...point,gust:80,code:96}]);
  const next=notices(harder,read,{clima:false});
  assert.deepEqual(next.map(r=>r.level),['bad','bad','warn']);
  assert.deepEqual(next.map(r=>r.badge),[true,true,false]);
  assert.equal(notices(plan(rows,[{...point,rainProb:60}]),read)[0].badge,true);
});
