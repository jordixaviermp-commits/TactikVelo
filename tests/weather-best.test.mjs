import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import * as R from '../logic.js';
import {dayPlot,checkHtml} from '../mejor-hora.js';
import {bestHtml} from '../salida.js';

// Probar el código real con respuestas locales y sin arrancar mapa ni red.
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
  const fragment=block('function childCtl(','let SURF_CTL')+'let BOOK=null;'+block('const BEST=','// ---------- Inicio ----------')+
    block('const ymd =','async function loadMud(')+block('async function loadMud(','function ensureMud(');
  const api=vm.runInNewContext(fragment+';({bestHourState,fetchWeek,weekDays,loadMud,mudChip,cancelWeatherTools,WEEK})',env);
  return {api,S,start,dialog,signals};
}

test('Mejor hora usa la racha de la hora que termina',()=>{
  const {start,S}=fixture();
  S.wx={hourly:{time:[start/1000,start/1000+3600],wind_gusts_10m:[50,76],wind_speed_10m:[10,14]}};
  const departCheck=vm.runInNewContext(block('function departCheck(','function departWeek(')+';departCheck',{R,S,WEEK:{},startOfDay:ms=>new Date(ms).setHours(0,0,0,0),departureCandidate:()=>({valid:true})});
  const c=departCheck(start+1800000);
  assert.deepEqual([c.wind,c.gust],[12,76]);assert.equal(departCheck(start).gust,50);
});

test('Las horas sin datos no se interpolan como ceros',()=>{
  const {start}=fixture(),day=new Date(start).setHours(0,0,0,0);
  const hours=[0,1,2].map(n=>({ms:start+3600000*n,temp:[19,null,18][n],gust:[33,null,44][n],wind:null,pop:null}));
  const plot=dayPlot({day,hours,sun:null},start,7200000,360,'08:00');
  assert.doesNotMatch(plot,/NaN|Infinity|undefined/);
  assert.match(plot,/hasta 44 km\/h/);assert.match(plot,/18–19°/);assert.match(plot,/Lluvia<\/text><text[^>]*>—/);
  const w={hm:()=>'09:00',check:()=>({temp:undefined,wind:undefined,gust:null,pop:undefined,text:''})};
  assert.match(checkHtml(w,start),/· — · viento — · rachas — · lluvia —/);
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
  const {api,S,start,signals}=fixture();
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
  assert.equal(api.weekDays(),null);
  assert.equal(api.bestHourState().s,'error');
  const html=bestHtml({off:true},0,null,360);assert.match(html,/desactivada/);assert.match(html,/data-act="best-enable"/);assert.doesNotMatch(html,/Cargando|data-wx-try/);
  assert.equal(signals.length,2);
});
