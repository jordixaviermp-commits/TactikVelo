// La vista de Tiempo con un recorrido ficticio y sin peticiones al proveedor de mapas o de previsión.
import test from 'node:test';
import assert from 'node:assert/strict';
import {tiempoFace} from '../tiempo.js';

const point={d:1200,ground:'sendero',soil:.34,rain6h:1.6,possibleMud:true,wooded:true,riderWind:8};
const env={woodedM:750,mappedM:1700,totalM:2500,wettest:point,at:d=>d===1200?point:null};
function view(environment,changes={}){
  const rows=[0,1200,2500].map((d,i)=>({d,eta:i*300000,t:'00:0'+i,wind:18,gust:47,temp:20,pop:5,kind:'cara',icon:'',out:i===2}));
  const wx={rows,table:()=>rows,kinds:{},modes:[],key:'plan',mode:'plan',environment,
    verdict:{level:'warn',reasons:[{text:'Rachas fuertes',level:'warn'}]},...changes};
  const visits=[];
  const api={tab:'horas',D:{wx,line:{},clock:()=>''},total:2500,opened:new Set(['environment']),
    body:new EventTarget(),signal:new AbortController().signal,tryout:()=>({}),
    explore:d=>visits.push(d),strip:{show:d=>visits.push(d)}};
  return {...tiempoFace.make(api),visits};
}

test('Horas y perfil distinguen suelo y viento en bici del viento previsto y sus avisos',()=>{
  const face=view(env),before=view(null),html=face.sheet();
  assert.match(html,/data-wx-environment data-nt-open="environment" open/);
  assert.match(html,/750 m de arbolado cartografiado · mapa parcial en 1,7 km de 2,5 km/);
  assert.match(html,/Humedad máxima del suelo ≈ 34 % en el km 1,2/);
  assert.match(html,/estimación por zona/);
  assert.match(html,/data-wx-terrain>Sendero · humedad del suelo ≈ 34 % · 1,6 mm en las 6 h previas · posible barro · Arbolado · Viento en bici ≈ 8 km\/h/);
  assert.equal(html.match(/data-wx-terrain/g).length,1);
  assert.match(face.read(1200),/18 km\/h de cara · rachas 47 .*humedad del suelo ≈ 34 %.*Viento en bici ≈ 8 km\/h/);
  assert.equal(face.read(0),before.read(0));
  assert.deepEqual(face.notices(),before.notices());
  assert.deepEqual(face.verdict(),before.verdict());
  const [,wxAt]=html.match(/data-wx-environment[^]*?data-wx-at="(\d+)"/);
  face.click({wxAt});
  assert.deepEqual(face.visits,[1200,1200]);
});

test('El mapa se consulta con cualquier motor y solo los dos Astra aplican el abrigo al viento en bici',()=>{
  const normal={...point,riderWind:9};
  const astra=view({...env,usesShelter:true,windUsedM:750});
  const other=view({...env,usesShelter:false,windUsedM:0,wettest:normal,at:d=>d===1200?normal:null});
  const sheltered=astra.sheet(),plain=other.sheet();
  for(const html of [sheltered,plain]){
    assert.match(html,/750 m de arbolado cartografiado/);
    assert.match(html,/Astra y Astra Mountain Bike/);
    assert.match(html,/humedad del suelo ≈ 34 %/);
  }
  assert.match(sheltered,/arbolado cartografiado \(abrigo Astra\)/);
  assert.match(plain,/arbolado cartografiado \(solo informativo\)/);
  assert.match(plain,/Este motor conserva su estimación habitual/);
  for(const html of [sheltered,astra.read(1200)])assert.match(html,/Arbolado \(abrigo Astra\) · Viento en bici ≈ 8 km\/h/);
  for(const html of [plain,other.read(1200)])assert.match(html,/Arbolado \(solo informativo\) · Viento en bici ≈ 9 km\/h/);
  assert.deepEqual(astra.notices(),other.notices());
  const calm={...point,riderWind:0};
  const still=view({...env,usesShelter:true,windUsedM:0,wettest:calm,at:()=>calm});
  assert.doesNotMatch(still.sheet()+still.read(1200),/abrigo Astra/);
});

test('La humedad y la lluvia cero se distinguen de los datos ausentes y del firme desconocido',()=>{
  const zero={ground:'pista',soil:0,rain6h:0,riderWind:0};
  const face=view({at:d=>d===0?zero:d===1200?{...zero,soil:.24,rain6h:null,wooded:false,riderWind:null}:point});
  const html=face.sheet();
  assert.match(html,/data-wx-terrain>Pista · humedad del suelo ≈ 0 % · 0,0 mm en las 6 h previas · Viento en bici ≈ 0 km\/h/);
  assert.match(html,/data-wx-terrain>Pista · humedad del suelo ≈ 24 %<\/small>/);
  assert.doesNotMatch(html,/posible barro|sin árboles|expuesto|Arbolado|Sendero/);
  for(const p of [{...point,ground:'carretera'},{...point,ground:''},{...point,soil:null},{...point,soil:NaN}]){
    const invalid=view({wettest:p,at:()=>p});
    assert.doesNotMatch(invalid.sheet()+invalid.read(0),/humedad del suelo|posible barro|data-wx-environment/);
  }
});

test('La cobertura de humedad y la del mapa se explican por separado',()=>{
  const html=view({...env,soilM:900,offroadM:1500,mappedM:2499.999999999}).sheet();
  assert.match(html,/Cobertura parcial en 900 m de 1,5 km/);
  assert.doesNotMatch(html,/mapa parcial/);
  const road=view({...env,usesShelter:true,wettest:null,at:()=>({wooded:true,riderWind:7})}).sheet();
  assert.match(road,/Arbolado y viento en ruta/);
  assert.match(road,/protección moderada/);
  assert.doesNotMatch(road,/Humedad máxima del suelo|posible barro/);
});

test('Un horario distinto no hereda las estimaciones del plan en la lista y los planes antiguos siguen funcionando',()=>{
  for(const face of [view(),view(null),view(env,{mode:'slow'}),view(env,{off:true})]){
    assert.doesNotMatch(face.sheet(),/data-wx-environment|data-wx-terrain|posible barro/);
  }
  assert.equal(view(env,{off:true}).read(1200),'');
  assert.equal(view().read(1200),view(null).read(1200));
});
