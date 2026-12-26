import test from 'node:test';
import assert from 'node:assert/strict';
import {confidenceBody,confidenceFold,confidencePath,confidenceView} from '../confidence-panel.js';
import {estimationConfidence} from '../logic.js';

const wind=(n,out=0)=>Array.from({length:n},(_,i)=>i<out?{outsideForecast:true}:{wind:5,gust:8,rainProb:0,code:0,windFrom:90});
// Mismos datos para el nivel y para la explicación, como en la app.
function view({coverage=1,hasEle=true,noise=0,meteo=wind(4),stale=false,n=3,pace=[],...rest}={}) {
  const c=estimationConfidence({coverage,hasEle,noise,meteo,stale,calibrated:n,confirmed:!pace.length});
  return confidenceView({level:c.level,surface:{coverage},elevation:{hasEle,noise},weather:{weather:c.weatherCoverage,stale},pace,rides:{n},engine:'central',...rest});
}
const item=(v,key)=>v.items.find(i=>i.key===key);
const ftp={id:'ftp',value:'250 W',text:''},kg={id:'kg',value:'72 kg y 8 kg de bici',text:''};

test('lo que falta explica siempre el nivel que da el cálculo',()=>{
  for(const coverage of [0,.4,.7,.95,1])for(const hasEle of [true,false])for(const noise of [0,6])for(const out of [0,1,3,4])
    for(const stale of [true,false])for(const n of [0,2,3,9])for(const pace of [[],[ftp]]){
      const v=view({coverage,hasEle,noise,meteo:wind(4,out),stale,n,pace}),at=JSON.stringify({coverage,hasEle,noise,out,stale,n,pace:pace.length});
      assert.equal(v.items.every(i=>i.ok),v.level==='alta',at);
      assert.equal(v.items.some(i=>i.low),v.level==='baja',at);
      assert.equal(v.path==='',v.level==='alta',at);
    }
});

test('dice qué hacer para subir de nivel, primero lo que impide salir de baja',()=>{
  assert.equal(view({n:0,pace:[ftp,kg]}).path,'Para subir a alta: confirma el FTP y los pesos; incluye 3 actividades comparables.');
  assert.equal(view({n:2}).path,'Para subir a alta: incluye 1 actividad comparable.');
  const low=view({coverage:0,meteo:[],n:0,pace:[ftp]});
  assert.equal(low.level,'baja');
  assert.equal(low.path,'Para subir a media: completa la previsión y el firme.');
  assert.equal(low.note,'Sin previsión completa');
  assert.equal(view({hasEle:false}).note,'Sin altitud');
  assert.equal(view({stale:true}).note,'Previsión guardada');
  assert.equal(view().note,'Datos completos');
  assert.equal(confidencePath(view()),'Están todos los datos que mejoran el cálculo.');
});

test('las actividades incluidas cambian la confianza y se explica qué aportan',()=>{
  const none=item(view({n:0}),'rides'),some=item(view({rides:{n:3,all:5,factor:1.042,typical:.031}}),'rides');
  assert.equal(none.state,'0 de 3');
  assert.match(none.have,/^Ninguna actividad comparable/);
  assert.match(none.gives,/^Con 3, el horario se corrige con tus tiempos reales/);
  assert.equal(some.state,'Listo');
  assert.equal(some.have,'5 actividades comparables incluidas. Cuentan las 3 últimas.');
  assert.match(some.gives,/alargan el horario un 4,2 %\. Su diferencia típica con el plan era del 3 %\./);
  assert.match(item(view({rides:{n:3,factor:.95}}),'rides').gives,/acortan el horario un 5 %/);
  assert.match(item(view({rides:{n:3,factor:1.001}}),'rides').gives,/no hace falta corregir/);
  assert.match(item(view({rides:{n:0,other:2}}),'rides').gives,/Tienes 2 más con otra bici, ritmo, FTP o peso: aquí no cuentan\./);
});

test('cada motor aprende a su manera',()=>{
  const gives=(engine,learned,n=0)=>item(view({engine,learned,n,rides:{n}}),'rides').gives;
  assert.match(gives('motion',0),/^El Motor Opus 5\.6 se ajusta a ti desde la primera que incluyas\./);
  assert.match(gives('road',1),/^El Motor Road 2\.0 ya se ajusta con 1 salida\./);
  assert.doesNotMatch(gives('motion',4,3),/alargan|acortan|coinciden/,'el factor general no se aplica a su horario');
  assert.match(gives('mtb',0),/corrige además cada terreno por separado/);
});

test('el detalle es seguro, se entiende sin color y no promete la hora',()=>{
  const v=view({n:0,pace:[{id:'profile',value:'',text:'<b>Bici</b> de carretera'}]}),html=confidenceFold(v,'<button>Ver</button>');
  assert.match(html,/^<details class="confidence">/);
  assert.match(html,/<summary><b>Confianza MEDIA<\/b><small class="planner-note">Ritmo sin confirmar<\/small><span>Detalles<\/span><\/summary>/);
  assert.match(html,/&lt;b&gt;Bici&lt;\/b&gt; de carretera/);
  assert.match(html,/No garantiza la hora de llegada/);
  assert.match(html,/aria-label="3 de 5 datos listos"/);
  assert.equal(html.match(/✓ Listo/g).length,3);
  assert.ok(html.endsWith('<button>Ver</button></details>'));
  assert.doesNotMatch(confidenceBody(v),/undefined|NaN|<details/);
});

test('Astra MTB distingue la calibración del gasto de la validación del tiempo',()=>{
  const rides=item(view({engine:'astra',rides:{n:6,factor:1.12}}),'rides');
  assert.match(rides.gives,/gasto en kJ/);
  assert.doesNotMatch(rides.gives,/12 %|alargan|acortan/);
});
