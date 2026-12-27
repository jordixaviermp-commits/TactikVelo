import test from 'node:test';
import assert from 'node:assert/strict';
import {normalGroups,groupPlan,removeGroupRoute,mergeGroups,raceEffort} from '../varios-dias.js';
import {readProjectBackup} from '../logic.js';

const H=3600000,departure=Date.UTC(2026,3,7,9);
const race={id:'g1',name:'Por etapas',ids:['r1','r2','r3'],key:'r2',kind:'race'};
const tour={id:'g2',name:'Pirineos',ids:['r2'],key:null,kind:'tour'};
const route=(id,change={})=>({id,name:'Valle',ready:true,km:50,gain:700,total:4*H,
  start:departure,work:1800,np:210,pace:'A ritmo',...change});

function distribution(changes,goal,kind='race'){
  const entries=changes.map((change,i)=>route('day'+i,{start:departure+i*24*H,
    intent:'race',ftp:300,climb:288,tempo:252,...change}));
  const group={kind,ids:entries.map(d=>d.id),key:entries[goal]?.id};
  const plan=groupPlan(group,entries),copy=structuredClone({group,plan});
  const result=raceEffort(group,plan);
  assert.deepEqual({group,plan},copy);
  return {result,days:plan.days};
}

test('Cuatro etapas. La de más trabajo se dosifica y el objetivo mantiene su ritmo',()=>{
  const {result:r,days}=distribution([{work:2400},{work:1300},{work:900},{work:3000}],2);
  assert.equal(r.focus,2);
  assert.equal(r.reserve,0);
  assert.deepEqual(r.rows.map(x=>x.role),['volume','eve','goal','keep']);
  assert.deepEqual(r.rows.map(x=>x.advice),['tempo','tempo','goal','keep']);
  assert.equal(r.rows[2].prior,3700);
  assert.equal(days[0].intensity,.7);
  assert.equal(days[0].climb,288);
  assert.equal(days[0].tempo,252);
});

test('Siete etapas. Una pausa de 24 h separa el bloque sin borrar el acumulado de la carrera',()=>{
  const changes=[{work:4400},{work:1000},...Array.from({length:5},(_,i)=>({start:departure+(52+i*24)*H}))];
  const {result:r,days}=distribution(changes,5);
  assert.equal(days[2].gap,24*H);
  assert.equal(r.rows[5].first,2);
  assert.equal(r.rows[5].prior,5400);
  assert.equal(days[5].prior,10800);
  assert.equal(r.reserve,4);
  assert.deepEqual(r.rows.slice(0,2).map(x=>x.advice),['keep','keep']);
  const almost=distribution([{}, {start:departure+28*H-1}],1);
  assert.equal(almost.result.reserve,0);
});

test('Se compara NP con el FTP confirmado de cada plan. El provisional no sugiere vatios',()=>{
  const {result:r,days}=distribution([{work:1200,np:220,ftp:250},{ftp:null},{work:2500},{np:240,ftp:300}],3);
  assert.equal(r.rows[0].role,'intense');
  assert.equal(r.rows[1].role,'keep');
  assert.equal(days[1].intensity,null);
  assert.equal(days[1].climb,null);
  assert.equal(days[1].tempo,null);
  assert.equal(distribution([{ftp:601},{}],1).days[0].intensity,null);
  assert.equal(distribution([{np:330},{}],1).days[0].intensity,1.1);
});

test('Revisar no aumenta un ritmo moderado ni sobrescribe ajustes por subida',()=>{
  for(const [attrs,expected] of [[{intent:'z2'},'steady'],[{intent:'tempo'},'steady'],
    [{intent:'sweet'},'climbs'],[{manual:true},'manual'],[{intent:'custom'},'manual']]){
    assert.equal(distribution([attrs,{}],1).result.rows[0].advice,expected);
  }
  assert.equal(distribution([{},{}],0).result.reserve,-1);
  assert.equal(distribution([{},{}],1,'tour').result,null);
  assert.equal(distribution([{}],0).result,null);
});

test('Sin objetivo solo se comparan dos jornadas seguidas. Desempata el menor intervalo',()=>{
  const {result:r}=distribution([{work:1300},{work:1700},{work:1300,start:departure+47*H},{work:4800,start:departure+80*H}]);
  assert.equal(r.focus,-1);
  assert.equal(r.reserve,1);
  assert.deepEqual(r.pair,{work:3000,gap:19*H});
  assert.equal(r.rows[1].role,'pair');
  const separated=distribution([{},{start:departure+48*H}]).result;
  assert.equal(separated.reserve,-1);
  assert.equal(separated.pair,null);
});

test('Un borrador posterior al objetivo no impide preparar las primeras etapas',()=>{
  const r=distribution([{}, {}, {ready:false}],1).result;
  assert.equal(r.reserve,0);
  assert.equal(r.rows[2].problem,'prepare');
  for(const [change,problem] of [[{ready:false},'prepare'],[{start:null},'date'],[{start:departure+H},'date'],
    [{work:null},'plan'],[{total:0},'plan'],[{review:'conflict'},'plan']]){
    assert.deepEqual(distribution([{},change,{}],2).result,{focus:2,problem,index:1});
  }
  assert.equal(raceEffort(race,groupPlan(race,[route('r1')])).problem,'missing');
});

test('La primera ruta basta para empezar. Los identificadores y el orden se conservan una sola vez',()=>{
  assert.deepEqual(normalGroups(null),[]);
  assert.deepEqual(normalGroups([null,{}, {id:'x',ids:[]},{id:'<>',ids:['r2']},
    {...race,name:'   Por etapas ',kind:'otro',ids:['r1',5,'r2',null,'r1','r3','']},
    {...race,ids:['r3']}, {...tour,key:'r4'}]),[race,tour]);
  const [clean]=normalGroups([{id:'a-b',name:'Valle <Este> & "Sur"',ids:['a.b','c_d']}]);
  assert.equal(clean.name,'Valle <Este> & "Sur"');
  assert.deepEqual(clean.ids,['a.b','c_d']);
  assert.equal(clean.kind,'race');
  assert.equal(clean.key,null);
});

test('Rutas con el mismo nombre conservan su propio ritmo, orden, trabajo previo y objetivo',()=>{
  const rows=[route('r2',{start:departure+24*H,pace:'A competir',np:275}),
    route('r3',{start:departure+49*H,km:61.5,total:5*H,work:2400}),
    route('r1',{gain:0,pace:'Z2',work:900})];
  const before=structuredClone(rows);
  const {days,km,gain,total,work,hardest,missing,ready}=groupPlan(race,rows);
  assert.deepEqual(days.map(d=>d.id),race.ids);
  assert.deepEqual(days.map(d=>d.pace),['Z2','A competir','A ritmo']);
  assert.deepEqual(days.map(d=>d.prior),[0,900,2700]);
  assert.deepEqual(days.map(d=>d.gap),[null,20*H,21*H]);
  assert.deepEqual(days.map(d=>d.priority),[false,true,false]);
  assert.ok(days.every(d=>!d.issue&&!d.missing));
  assert.deepEqual([km,gain,total,work,hardest,missing,ready],[161.5,1400,13*H,5100,'r3',0,3]);
  assert.deepEqual(rows,before);
});

test('Una estrategia pendiente no aporta tiempo, trabajo ni NP aunque tenga cifras antiguas',()=>{
  const p=groupPlan(race,[route('r1'),route('r2',{ready:false,start:departure+24*H}),route('r3')]);
  assert.deepEqual([p.km,p.gain,p.total,p.work,p.hardest,p.ready,p.missing],[150,2100,null,null,null,2,0]);
  const second=p.days[1];
  assert.deepEqual([second.total,second.work,second.np,second.prior,second.gap],[null,null,null,1800,20*H]);
  assert.equal(p.days[2].prior,null);
  assert.equal(p.days[2].gap,null);
  assert.match(p.days[2].issue,/anterior/);
});

test('Una ruta ausente mantiene su hueco sin inventar una fecha ni comparar con la jornada equivocada',()=>{
  const p=groupPlan(race,[route('r1'),route('r3')]);
  assert.deepEqual([p.missing,p.ready,p.gain,p.km,p.work,p.total,p.hardest],[1,2,null,null,null,null,null]);
  assert.equal(p.days[1].missing,true);
  assert.equal(p.days[1].name,'Ruta no disponible');
  assert.equal(p.days[1].priority,true);
  assert.equal(p.days[1].prior,1800);
  assert.deepEqual([p.days[2].gap,p.days[2].issue,p.days[2].prior],[null,'',null]);
});

test('Cada total requiere solo sus propias cifras. Un empate en kJ deja la comparación sin líder',()=>{
  const tied=groupPlan(race,[route('r1',{gain:null}),route('r2',{np:null}),route('r3')]);
  assert.deepEqual([tied.gain,tied.total,tied.work,tied.hardest],[null,12*H,5400,null]);
  const unknown=groupPlan(race,[route('r1',{work:0}),route('r2',{work:null}),route('r3')]);
  assert.deepEqual(unknown.days.map(d=>d.prior),[0,0,null]);
  assert.deepEqual([unknown.work,unknown.hardest,unknown.km],[null,null,150]);
  const empty=groupPlan({ids:[]},[]);
  assert.deepEqual([empty.km,empty.gain,empty.total,empty.work,empty.hardest],[null,null,null,null,null]);
});

test('Entre días se descuenta la duración prevista y se distingue solape de cambio de orden',()=>{
  const compare=(start,total=4*H)=>groupPlan({ids:['a','b']},
    [route('a',{start:departure,total}),route('b',{start})]).days[1];
  const overlap=compare(departure+H);
  assert.equal(overlap.gap,-3*H);
  assert.match(overlap.issue,/solapa/);
  assert.match(compare(departure-H).issue,/anterior/);
  assert.equal(compare(departure+4*H).gap,0);
  assert.equal(compare(departure+4*H).issue,'');
  assert.equal(compare(null).gap,null);
  assert.equal(compare(departure+24*H,null).gap,null);
  assert.equal(compare(departure+23*H).gap,19*H);
});

test('Eliminar una ruta retira su marca y conserva los grupos aún con una sola etapa',()=>{
  const before=structuredClone([race,tour]);
  const groups=removeGroupRoute([race,tour],'r2');
  assert.deepEqual(groups,[{...race,ids:['r1','r3'],key:null}]);
  assert.deepEqual(removeGroupRoute(groups,'r1'),[{...race,ids:['r3'],key:null}]);
  assert.deepEqual([race,tour],before);
});

test('La copia de seguridad suma grupos nuevos disponibles sin sustituir ni recortar los locales',()=>{
  const backup={format:'tactikvelo-backup',version:1,routes:[],plans:[],reports:[],strategies:[],calibration:[],
    multiDay:[{...race,name:'Otro nombre'}, {...tour,ids:['r2','r4'],key:'r4'}, {id:'g3',ids:['r9']}]};
  const from=readProjectBackup(JSON.stringify(backup)).multiDay;
  const available=new Set(['r1','r2']);
  const merged=mergeGroups([race],from,available);
  assert.deepEqual(merged,[race,tour]);
  assert.deepEqual(mergeGroups(merged,from,available),merged);
  assert.deepEqual(mergeGroups(merged,undefined,available),merged);
  assert.deepEqual(from,backup.multiDay);
});

test('Siete etapas comparan la etapa objetivo con la de mayor trabajo sin sumar las noches',()=>{
  const ids=Array.from({length:7},(_,i)=>'e'+i);
  const routes=ids.map((id,i)=>route(id,{start:departure+i*24*H,work:1200+i*100}));
  const p=groupPlan({...race,ids,key:ids[5]},routes);
  assert.equal(p.hardest,ids[6]);
  assert.equal(p.days[5].priority,true);
  assert.equal(p.days[5].prior,7000);
  assert.equal(p.days[6].gap,20*H);
  assert.equal(p.total,28*H);
  assert.equal(p.km,350);
  assert.equal(p.work,10500);
});
