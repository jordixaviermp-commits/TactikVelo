import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import * as R from '../logic.js';

// Probar el diálogo real con respuestas locales y sin arrancar mapa ni red.
const app=readFileSync(new URL('../app.js',import.meta.url),'utf8');
const block=(a,b)=>app.slice(app.indexOf(a),app.indexOf(b,app.indexOf(a)));
function fixture(){
  const start=new Date().setHours(8,0,0,0), dialog={open:false,showModal(){this.open=true}};
  const track=R.buildTrack([{lat:41,lon:2,ele:40},{lat:41.01,lon:2,ele:40}]);
  const S={start,track,samples:R.samplePoints(track.points),sources:{weather:true},pace:{terrain:'mtb'}};
  const signals=[];
  const env={R,S,dialog,ROUTE_CTL:new AbortController(),AbortController,AbortSignal,Date,
    startOfDay:ms=>new Date(ms).setHours(0,0,0,0),surfKey:()=>1,sunTimes:()=>null,
    int:Math.round,nf1:new Intl.NumberFormat('es-ES',{maximumFractionDigits:1}),hm:t=>new Date(t).toISOString().slice(11,16),esc:String,bookRefresh(){},
    fetch:(url,{signal})=>new Promise((_,reject)=>{
      signals.push(signal);signal.addEventListener('abort',()=>reject(Error('Cancelada')),{once:true});
    })};
  const fragment=block('function childCtl(','let SURF_CTL')+block('const BEST =','// ---------- Inicio ----------')+
    block('const ymd =','function compactVerdictHtml(')+block('async function loadMud(','function ensureMud(');
  const api=vm.runInNewContext(fragment+';({openBest,bestReadout,bestHourState,gustBadge,fetchWeek,weekDays,weekHtml,loadMud,mudChip,cancelWeatherTools,dayChart,WEEK})',env);
  return {api,S,start,dialog,signals};
}

test('Mejor hora usa la racha de la hora que termina y los umbrales de alertas locales',()=>{
  const {api,start}=fixture();
  const h={time:[start/1000,start/1000+3600],wind_gusts_10m:[50,76],wind_speed_10m:[10,14]};
  assert.match(api.bestReadout(h,start+1800000),/Viento 12 km\/h · Rachas 76 km\/h · Lluvia —/);
  assert.doesNotMatch(api.bestReadout(h,start),/rbadge/);
  assert.match(api.gustBadge(51),/rbadge warn/);
  assert.match(api.gustBadge(75),/rbadge warn/);
  assert.match(api.gustBadge(76),/rbadge bad/);
  assert.equal(api.gustBadge(null),'');
});

test('Las horas sin datos no se interpolan como ceros',()=>{
  const {api,start}=fixture();
  const h={time:[0,1,2].map(n=>start/1000+3600*n),temperature_2m:[19,null,18],wind_gusts_10m:[33,null,44]};
  assert.match(api.bestReadout(h,start+3600000),/· — · Viento — · Rachas — · Lluvia —/);
  const chart=api.dayChart(start,h,null);
  assert.doesNotMatch(chart,/NaN|Infinity|undefined/);
  assert.match(chart,/<path d="M[^L"]+M/);
});

test('El aviso de barro enseña la lluvia del día y la recalcula al cambiar la hora',()=>{
  const {api,S,start}=fixture(),day=new Date(start),ymd=`${day.getFullYear()}-${String(day.getMonth()+1).padStart(2,'0')}-${String(day.getDate()).padStart(2,'0')}`;
  S.mud={key:S.id+'|'+ymd,at:start+864e5,mm:3,forecast:false,hours:[[start-3600000,4],[start+3600000,20]]};
  assert.match(api.mudChip(),/BARRO MEDIO<\/b> 7 mm en 3 días y hasta la salida · 4 mm el mismo día</);
  S.start=start+7200000;
  assert.match(api.mudChip(),/BARRO ALTO<\/b> 27 mm.*24 mm el mismo día/);
  S.mud.hours=null;
  assert.match(api.mudChip(),/BARRO BAJO<\/b> 3 mm en 3 días</);
});

test('La desactivación anula las consultas de semana y barro y no ofrece datos guardados',async()=>{
  const {api,S,start,signals,dialog}=fixture();
  const requests=[api.fetchWeek(),api.loadMud('k',0)];
  assert.equal(signals.length,2);
  S.sources.weather=false;
  api.cancelWeatherTools();
  assert.ok(signals.every(s=>s.aborted));
  await Promise.all(requests);
  assert.equal(api.WEEK.loading,false);
  assert.equal(S.mudLoading,false);
  assert.equal(api.mudChip(),'');
  api.WEEK.json=[{hourly:{time:[start]}}];
  api.openBest();
  assert.equal(api.weekDays(),null);
  assert.equal(api.weekHtml(),'');
  assert.equal(api.bestHourState().s,'error');
  assert.match(dialog.innerHTML,/Previsión desactivada/);
  assert.doesNotMatch(dialog.innerHTML,/Cargando|best-apply/);
  assert.equal(signals.length,2);
});
