import test from 'node:test';
import assert from 'node:assert/strict';
import { buildTrack,timeline,timeCalibrationKey,terrainCalibrationKey } from '../logic.js';
import { freezePlan,analyzeRide,calibrationReview } from '../analytics.js';
import { approvedContests,contestIssue,learningHistory,learningProgress } from '../analytics-learning.js';
import { contestErrors,recommendEngine } from '../engine-compare.js';
import { activityReasons,contributionPanel,progressPanel } from '../analytics-panel.js';
import { compactLearning } from '../analytics-menu.js';
import { routeBalance } from '../analytics-report.js';
const start=Date.UTC(2026,1,1,9);
const pace={profile:'mtb',ftp:300,intent:'z2',rider:70,bike:11};
function fixture(compare=false){
  const {points,distance}=buildTrack(Array.from({length:501},(_,i)=>({lat:41+i*.00018,lon:1,ele:200+Math.sin(i/40)*30})));
  const base=timeline(points,{mode:'speed',flatKmh:18});
  if(compare)base.seg={w:Array(points.length-1).fill(170)};
  const contest=compare?{kind:'mtb-track',timelines:{motion:base,mtb:base,mtb2:base,astra:base}}:null;
  const plan=freezePlan({routeId:'fixture',name:'Circuito',mode:'central',start,points,timeline:base,baseline:base,pace,calibrationModel:4,contest,surfaces:[{d0:0,d1:distance,cls:'pista'}]});
  plan.createdAt=start-3600000;
  const data=points.map((q,i)=>({...q,t:start+Math.round(base.t[i]*1.05),w:170}));
  return {plan,full:analyzeRide(plan,data),copy:analyzeRide(plan,data.filter((_,i)=>!(i%2)).map(q=>({...q,w:null}))),partial:analyzeRide(plan,data.slice(0,301).map(q=>({...q,t:q.t+600000})))};
}
test('incluir solo una copia, distinguir las muestras parciales y mantener el factor general',()=>{
  const {plan,full,copy,partial}=fixture();
  const a=calibrationReview(full,plan,{comparable:true}).sample;
  const b=calibrationReview(partial,plan,{comparable:true}).sample;
  assert.equal(a.key,timeCalibrationKey(pace));
  assert.equal(b.key,terrainCalibrationKey(pace));
  const pending=learningHistory([plan],[full,copy,partial],[]);
  assert.equal(pending.unique.length,2);
  assert.equal(pending.pending.length,2);
  const history=learningHistory([plan],[full,copy,partial],[a,b]);
  assert.equal(history.entries.get(full.id).saved,true);
  assert.equal(history.entries.get(copy.id).canSave,false);
  assert.equal(history.entries.get(copy.id).linked,false);
  assert.equal(history.entries.get(partial.id).saved,true);
  assert.equal(history.pending.length,0);
  const p=learningProgress(history,history.profiles.keys().next().value);
  assert.equal(p.current.n,1);
  assert.equal(p.validation.global.n,1);
  assert.equal(p.current.factor,1);
  assert.equal(p.terrain.pista,2);
});
test('el desglose del informe identifica los firmes y no inventa pendientes en el histórico',()=>{
  const {full}=fixture();
  const html=routeBalance(full);
  assert.match(html,/Balance de rendimiento/);
  assert.match(html,/Llano|Subidas|Bajadas/);
  assert.match(html,/Pista/);
  assert.match(routeBalance({...full,splits:undefined}),/Sin datos reconocidos suficientes/);
});

test('en MTB la validación del ajuste general y por firme se distingue del motor Astra',()=>{
  const {plan,full,partial}=fixture();
  for(const mode of ['precision','astra']){
    const ref={...plan,mode};
    const rides=[full,partial];
    const samples=rides.map(r=>calibrationReview(r,ref,{comparable:true}).sample);
    for(const rows of [[],samples]){
      const history=learningHistory([ref],rides,rows);
      const profile=history.entries.get(full.id).profile;
      const progress=learningProgress(history,profile);
      const html=progressPanel(history,profile,{overview:true});
      assert.match(html,/Validación del ajuste de tiempo/);
      assert.doesNotMatch(html,/Astra/);
      assert.equal(progress.validation.global.n,rows.length?1:0);
      for(const r of rides){
        const entry=history.entries.get(r.id);
        const text=activityReasons(entry)+contributionPanel(entry,progress);
        assert.match(text,/Tiempo de Planner/);
        assert.doesNotMatch(text,/Astra|ambos motores/);
        if(rows.length)assert.match(text,r===partial?/sin muestra general/:/ventana de validación/);
      }
    }
    assert.equal(ref.mode,mode);
  }
});

test('el panel de carretera y gravel mantiene el nombre del motor de precisión',()=>{
  const {plan,full}=fixture();
  for(const profile of ['road_endurance','gravel']){
    const ref={...plan,mode:'precision',pace:{...plan.pace,profile}};
    const history=learningHistory([ref],[full],[]);
    const entry=history.entries.get(full.id);
    for(const html of [progressPanel(history,entry.profile),activityReasons(entry),contributionPanel(entry)]){
      assert.match(html,/Motor GPT-6\.3 Astra/);
      assert.doesNotMatch(html,/Factor general de kJ/);
    }
  }
});

test('el panel distingue el cociente real de los factores de tiempo y kJ antes de combinarlos por motor',()=>{
  const {plan,full}=fixture();
  for(const [ratio,limit] of [[1.35,1.1],[.75,.9]]){
    const ms=1000000,row={kind:'up',distance:5000,realMs:ms,rawMs:ms,predictedMs:ms,baseMs:ms,rawW:200,realW:200*ratio,elasticity:-.8};
    const motion={version:1,profile:pace.profile,intent:pace.intent,ftp:pace.ftp,kg:81,routeMs:ms,rows:[row]};
    const reports=Array.from({length:3},(_,i)=>{
      const at=start+i*86400000;
      return {...full,id:'ride'+i,at,motion,c:{...full.c,t0:at,realMoving:full.c.planMoving*ratio}};
    });
    const rows=reports.map(r=>({key:timeCalibrationKey(pace),id:String(r.at),reportId:r.id,ratio,terrain:{pista:ratio}}));
    const history=learningHistory([plan],reports,rows),entry=history.entries.get('ride2');
    const p=learningProgress(history,entry.profile);
    assert.equal(p.energy,limit);
    assert.equal(p.current.factor,limit);
    assert.equal(learningProgress(history,entry.profile,null,entry.r.at).energy,1);
    const html=progressPanel(history,entry.profile);
    assert.ok(html.includes('Factor general de kJ · '+limit.toFixed(3).replace('.',',')));
    assert.match(html,/tiempo de marcha y de los kJ a ±10 % de su valor base/);
    assert.ok(html.includes('Con el general · '+limit.toFixed(3).replace('.',',')));
    assert.match(compactLearning(history,entry.profile,()=>''),/límite ±10 % por motor/);
    assert.ok(contributionPanel(entry,p).includes('tiempo real / base '+ratio.toFixed(3).replace('.',',')));
    assert.equal(entry.sample.ratio,ratio);
  }
});

test('revisa el histórico con una salida fuera de hora, sin previsión y marcada en grupo',()=>{
  const {plan,partial}=fixture();
  const oldPlan={...plan,calibrationModel:0,start:plan.start-7200000};
  const history=learningHistory([oldPlan],[partial],[]);
  const entry=history.entries.get(partial.id);
  assert.equal(entry.canSave,true);
  assert.equal(entry.candidate.key,terrainCalibrationKey(pace));
  const registered=learningHistory([oldPlan],[partial],[entry.candidate]);
  const progress=learningProgress(registered,entry.profile);
  assert.equal(progress.current.n,0);
  assert.equal(progress.terrain.pista,1);
  const group={...partial,notes:{activityGroup:'yes'}};
  const excluded=learningHistory([oldPlan],[group],[]);
  assert.equal(excluded.entries.get(group.id).canSave,false);
  assert.match(excluded.entries.get(group.id).issues[0],/grupo/);
});

test('la recomendación utiliza referencias previas incluidas una vez, también en calibración parcial',()=>{
  const {plan,full,copy,partial}=fixture(true);
  const a=calibrationReview(full,plan,{comparable:true}).sample;
  const b=calibrationReview(partial,plan,{comparable:true}).sample;
  const rides=rows=>learningHistory([plan],[copy,partial,full],rows);
  assert.equal(approvedContests(rides([])).length,0);
  const state=rides([a,b]);
  assert.equal(contestIssue(state.entries.get(full.id)),'');
  assert.match(contestIssue(state.entries.get(copy.id)),/copia/);
  assert.equal(approvedContests(state).length,2);
  assert.equal(approvedContests(rides([b]))[0].at,partial.at);
  assert.equal(approvedContests(rides([a]))[0].end,full.at+full.elapsed);
  assert.ok(partial.contest.distance/plan.points.at(-1).d<.61);
  const noPower=calibrationReview(copy,plan,{comparable:true}).sample;
  assert.equal(approvedContests(learningHistory([plan],[copy],[noPower])).length,1,'sin potenciómetro vale la confirmación de esfuerzo');
  const grouped=learningHistory([plan],[full,{...copy,notes:{activityGroup:'yes'}}],[a]);
  assert.equal(approvedContests(grouped).length,0,'una copia en grupo excluye la salida completa');
});

test('un esfuerzo muy distinto, referencias posteriores o tramos escasos solo sirven de consulta',()=>{
  const {plan,full}=fixture(true);
  const sample=calibrationReview(full,plan,{comparable:true}).sample;
  const check=(patch,p={},r={})=>{
    const report={...full,contest:{...full.contest,...patch},...r};
    const state=learningHistory([{...plan,...p}],[report],[sample]);
    assert.deepEqual(approvedContests(state),[]);
    return contestIssue(state.entries.get(report.id));
  };
  assert.match(check({powerMs:full.contest.realMs,watts:270}),/potencia/);
  assert.match(check({distance:4000}),/mitad/);
  assert.match(check({}, {createdAt:full.at+1}),/después del inicio/);
  assert.match(check({}, {source:'reconstruido'}),/referencia previa/);
  assert.match(check({}, {pace:{...pace,company:'pack'}}),/grupo/);
  assert.match(check({rows:full.contest.rows.slice(1)}),/previsión válida/);
  assert.match(check({}, {}, {contest:null}),/Falta la comparación/);
});

test('el ciclo completo cambia de motor con cinco salidas concordantes y vuelve al criterio general al retirar una',()=>{
  const {points,distance}=buildTrack(Array.from({length:501},(_,i)=>({lat:41+i*.00018,lon:1,ele:200})));
  const prediction=flatKmh=>timeline(points,{mode:'speed',flatKmh});
  const kind='mtb-track',timelines={motion:prediction(19),mtb:prediction(20),mtb2:prediction(21),astra:prediction(18)};
  const plan=freezePlan({name:'Pista',mode:'mtb2',start,points,timeline:timelines.mtb2,baseline:timelines.mtb,pace,
    surfaces:[{d0:0,d1:distance,cls:'pista'}],contest:{kind,timelines}});
  plan.createdAt=start-3600000;
  const rides=Array.from({length:5},(_,day)=>analyzeRide(plan,points.slice(0,301)
    .map((q,i)=>({...q,t:start+day*86400000+Math.round(timelines.astra.t[i])}))));
  const samples=rides.map(r=>calibrationReview(r,plan,{comparable:true}).sample);
  const select=(rows,before)=>{
    const history=approvedContests(learningHistory([plan],rides,rows));
    const paired=contestErrors(pace,kind,history,before);
    return recommendEngine({pace,kind,known:1,trail:0,paired}).key;
  };
  assert.equal(select(samples,rides[4].at),'mtb','una actividad futura no aconseja su propio motor');
  assert.equal(select(samples,rides[4].at+rides[4].elapsed),'astra');
  assert.equal(select(samples.slice(1)),'mtb');
});
