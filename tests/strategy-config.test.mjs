import test from 'node:test';
import assert from 'node:assert/strict';
import {diagnostics, preferences, profileOf, scenariosHtml, statusHtml, stopSummary, surfaceInfo} from '../strategy-config.js';
import {buildTrack, goalStops, paceQuality, predictScenarios, refillDwells, samplePoints} from '../logic.js';
import {strategyFor} from '../work-settings.js';
import {surfaceModel} from '../lib/track.js';
import {strategyStepHtml} from '../strategy-step.js';

// Misma forma de datos que app.retime. Hora Unix y velocidades en km/h.
function route(){
  const start=Date.UTC(2026,1,1,9);
  const pace={profile:'mtb',terrain:'mtb',intent:'z2',ftp:250,rider:70,bike:12,ok:{rider:true,bike:true,ftp:true,profile:true}};
  const track=buildTrack(Array.from({length:61},(_,i)=>({lat:40+i*.001,lon:2,ele:130+i})));
  const raw=[{d0:0,d1:track.distance,cls:'pista'}],samples=samplePoints(track.points);
  const response=samples.map(()=>({hourly:{time:[start/1000,start/1000+3600],temperature_2m:[19,19],apparent_temperature:[18,18],
    wind_direction_10m:[90,90],wind_speed_10m:[12,12],wind_gusts_10m:[15,15],precipitation_probability:[20,20],weather_code:[2,2]}}));
  const {tl,a,sa}=predictScenarios(track.points,pace,{surfaces:raw,samples,response,start});
  return {start,pace,track,tl,raw,along:a,alongSlow:sa,name:'Salida <grupo>',wps:[],gph:80,view:'completa',
    fuel:{bottles:[{ml:600},{ml:600},{ml:500,pick:{d:4500}}]},fountains:{elements:[{tags:{amenity:'drinking_water'}}]},services:{items:[]}};
}
const inspect=(s,raw=s.raw,n=3)=>diagnostics(s,raw,n,paceQuality({pace:s.pace}).allOk);
const row=(d,name)=>d.rows.find(q=>q.name===name||q.key===name);

test('Las preferencias antiguas activan las fuentes por defecto y limitan el tipo de firme',()=>{
  assert.deepEqual(preferences(),{surface:true,weather:true,water:true,services:true,ground:'auto'});
  assert.deepEqual(preferences({weather:false,ground:'constructor',unknown:true}),{...preferences(),weather:false});
  assert.equal(preferences({ground:'sendero'}).ground,'sendero');
});

test('El firme por defecto solo cubre huecos y no aumenta el porcentaje de OSM',()=>{
  const parts=[{d0:600,d1:1200,cls:'sendero'},{d0:-100,d1:200,cls:'pista'},
    {d0:100,d1:300,cls:'carretera'},{d0:300,d1:600,cls:'',miss:1}];
  const before=structuredClone(parts),auto=surfaceInfo(parts,1000),manual=surfaceInfo(parts,1000,'pista');
  assert.deepEqual(parts,before);
  assert.deepEqual(auto.gaps,[{d0:300,d1:600}]);
  assert.equal(auto.coverage,.7);
  assert.equal(auto.coverage,surfaceModel(1000,parts).coverage);
  assert.equal(manual.missing,300);
  assert.equal(manual.coverage,auto.coverage);
  assert.deepEqual(manual.intervals.map(g=>g.cls),['pista','carretera','pista','sendero']);
  assert.equal(surfaceModel(1000,manual.intervals).coverage,1);
  assert.deepEqual(surfaceInfo(null,1000).gaps,[{d0:0,d1:1000}]);
});

test('Datos de los modelos reales de ritmo, perfil, previsión y confianza',()=>{
  const s=route(),d=inspect(s),profile=profileOf(s.track);
  assert.equal(d.confidence,'alta');
  assert.equal(d.ready,d.total);
  assert.equal(d.power,'113 / 185 / 25 W');
  assert.equal(d.weather,'Central · Aire 19 °C · Sensación mín. 18 °C · Viento máx. 12 km/h · Rachas máx. 15 km/h');
  assert.equal(profile.length,251);
  assert.equal(profile[0],s.track.points[0].es);
  assert.equal(profile.at(-1),s.track.points.at(-1).es);
  assert.match(d.nutrition,/2 bidones · 1,2 L/);
  assert.doesNotMatch(statusHtml(d,'data'),/Salida|FTP| W\b|bidones/,'la casilla no repite lo que se configura en la pestaña');
  assert.equal(inspect(s,s.raw,2).confidence,'media');
  s.track.hasEle=false;
  assert.deepEqual(profileOf(s.track),[]);
  assert.equal(inspect(s).confidence,'baja');
  assert.match(inspect(s).notice,/Sin altitud/);
});

test('La fila de previsión y el detalle comparten el escenario y distinguen aire, sensación, viento y rachas',()=>{
  const s=route();
  // El otro horario permanece disponible, con valores diferentes.
  s.along=s.along.map((w,i)=>({...w,temp:i?12:10,feels:i?1:6,wind:i?24:30,gust:i?56:38}));
  for(const name of ['Conservador','Motor GPT-6.3 Astra']){
    s.weatherLabel=name;
    const d=inspect(s);
    assert.equal(d.weather,name+' · Aire 10–12 °C · Sensación mín. 1 °C · Viento máx. 30 km/h · Rachas máx. 56 km/h');
    assert.equal(row(d,'weather').detail,d.weather);
    assert.ok(statusHtml(d,'weather').includes(d.weather));
    assert.ok(statusHtml(d,'data').includes(d.weather));
  }
});

test('La cobertura depende del horario elegido y las ausencias se distinguen de los ceros',()=>{
  const s=route();
  s.weatherLabel='Motor GPT-6.3 Astra';
  s.along=s.along.map(w=>({...w,temp:0,feels:null,wind:0,gust:null}));
  const d=inspect(s);
  assert.equal(d.weather,'Motor GPT-6.3 Astra · Aire 0 °C · Sensación mín. — · Viento máx. 0 km/h · Rachas máx. —');
  assert.equal(row(d,'weather').status,'partial');
  assert.match(d.notice,/Previsión parcial/);
  s.along=s.along.map(w=>({...w,feels:0,gust:0}));
  assert.equal(row(inspect(s),'weather').status,'ok');
  s.along[0]={...s.along[0],outsideForecast:true,feels:-10,gust:88};
  const partial=inspect(s);
  assert.equal(row(partial,'weather').status,'partial');
  assert.equal(partial.weather,'Motor GPT-6.3 Astra · Aire 0 °C · Sensación mín. 0 °C · Viento máx. 0 km/h · Rachas máx. 0 km/h');
});

test('Los motores de agua y servicios solo se muestran en Completa',()=>{
  const s=route();
  for(const view of ['sencilla','rapida','completa']){
    s.view=view;
    const d=inspect(s),html=statusHtml(d,'data');
    assert.ok(d.rows.every(q=>/OpenStreetMap|Open-Meteo/.test(q.name)),'solo fuentes externas');
    for(const key of ['water','services'])assert.equal(html.includes('name="'+key+'"'),view==='completa');
    assert.match(html,/name="surface"/);
    const weather=statusHtml(d,'weather');
    assert.match(weather,/name="weather"/);
    assert.doesNotMatch(weather,/name="(water|surface|services|ground)"/);
  }
  s.sources={water:false,services:false};
  const d=inspect(s);
  assert.equal(row(d,'water').status,'off');
  assert.equal(d.total,d.rows.filter(q=>q.status!=='unused').length-2);
  assert.equal(d.ready,d.total);
});

test('El aviso distingue búsquedas, errores, segmentos sin firme y datos subsanados',()=>{
  const s=route();
  s.sLoading=true;
  const waiting=inspect(s,[]);
  assert.equal(row(waiting,'surface').status,'loading');
  assert.match(waiting.notice,/Puedes crear/);
  s.sLoading=false;
  s.sErr='Sin conexión <OSM>';
  const missing=inspect(s,[]);
  assert.equal(row(missing,'surface').status,'missing');
  assert.match(missing.notice,/estimación/);
  assert.match(statusHtml(missing,'data'),/Sin conexión &lt;OSM&gt;/);
  s.sources={ground:'sendero'};
  const partial=inspect(s,[{d0:0,d1:200,cls:'carretera'}]);
  assert.equal(row(partial,'surface').status,'partial');
  assert.match(row(partial,'surface').detail,/Sendero a mano/);
  assert.equal(partial.surf.missing,s.track.distance-200);
  const gap=inspect(s,[{d0:0,d1:s.track.distance-18,cls:'carretera'}]);
  assert.match(statusHtml(gap,'data'),/18 m sin datos/);
});

test('Previsión guardada, incompleta o fuera de fecha y servicios parciales',()=>{
  const s=route();
  s.wxStale=1;
  s.svErr='Sin conexión';
  s.fErr='Sin conexión';
  let d=inspect(s);
  for(const key of ['water','services','weather'])assert.equal(row(d,key).status,'partial');
  assert.equal(d.confidence,'baja');
  s.wxStale=null;
  s.along=s.along.map(q=>({...q,outsideForecast:true}));
  s.alongSlow=s.along;
  s.fountains=null;
  s.services={items:[{}],partial:true};s.svErr='';
  d=inspect(s);
  assert.equal(row(d,'weather').status,'missing');
  assert.equal(row(d,'water').status,'missing');
  assert.equal(row(d,'services').status,'partial');
  assert.doesNotMatch(d.weather,/km\/h/);
});

test('Nutrición distingue los avisos por trabajo de las tomas manuales sin contenido',()=>{
  const s=route();
  s.fuel.strategy={...strategyFor(),enabled:true,mode:'kj'};
  assert.match(inspect(s).nutrition,/240 kJ/);
  s.fuel.tomas=[{items:[{id:'gel',n:1}]},{items:[]}];
  const d=inspect(s);
  assert.match(d.notice,/tomas sin alimentos/);
  assert.match(d.nutrition,/Falta asignar alimentos/);
  s.fuel.tomas[1].items.push({id:'gel',n:1});
  assert.doesNotMatch(inspect(s).notice,/tomas sin alimentos/);
  assert.doesNotMatch(inspect(s).nutrition,/240 kJ/);
});

test('El avituallamiento oficial usa objetivos propios y descarta paradas fuera de la ruta',()=>{
  const s=route();
  Object.assign(s.fuel,{officialOnly:true,officialGph:65,officialCapacity:750,tomas:[]});
  s.wps=[{d:1000,stop:3,type:'otro'},{d:2000,stop:7,type:'oficial'},{d:0,stop:9,type:'oficial'},{d:4000,stop:5,type:'oficial',poi:{}}];
  const d=inspect(s);
  assert.equal(d.logistics,'1 parada · 7 min');
  assert.match(d.nutrition,/Capacidad · 0,75 L/);
  assert.doesNotMatch(d.notice,/tomas sin alimentos/);
});

test('La duración de cada modo explica solo los minutos incluidos en su horario',()=>{
  const s=route(), moving=233*60000;
  s.stopsKey=JSON.stringify(refillDwells([800,3500],[],5));
  for(const view of ['sencilla','rapida','completa']){
    s.view=view;
    s.feeding=view!=='sencilla';
    s.tl={moving,total:moving+(s.feeding?10:0)*60000};
    const d=inspect(s),html=strategyStepHtml({view,...d,duration:s.feeding?'04:03 h':'03:53 h'});
    if(s.feeding){
      assert.equal(d.logistics,'2 recargas · 10 min');
      assert.equal(d.breakdown,'3\u00a0h\u00a053 en marcha + 10\u00a0min de recargas');
      assert.match(html,/ss-breakdown.+3\sh\s53 en marcha \+ 10\smin de recargas[\s\S]+04:03 h/);
    }else{
      assert.equal(d.breakdown,'');
      assert.doesNotMatch(html,/ss-breakdown|recarga/);
    }
    assert.equal(html.includes('data-act="step-logistics"'),view==='completa');
    assert.ok(html.includes(d.notice));
  }
});

test('Se descuenta la parada fijada al recargar y solo se explican las pausas adicionales del objetivo',()=>{
  const s=route(),moving=180*60000;
  s.feeding=true;
  s.wps=[{d:450,stop:6},{d:0,stop:3},{d:s.track.distance,stop:8}];
  const fills=refillDwells([500,1200,1400],[{d:450,min:6}],5);
  s.stopsKey=JSON.stringify(fills);
  s.goalStops=goalStops({...s.pace,goal:'rodar',estimatedPauses:true},{movingMs:moving,plannedMin:11,distance:s.track.distance});
  s.tl={moving,total:moving+(11+s.goalStops.reduce((sum,w)=>sum+w.min,0))*60000};
  const summary=stopSummary(s);
  assert.equal(summary.breakdown.replaceAll('\u00a0',' '),'3 h en marcha + 6 min en paradas fijadas + 5 min de recarga + 10 min de pausas estimadas');
  assert.equal(summary.supply,'1 parada · 1 recarga · 11 min');
  assert.match(summary.logistics,/pausas estimadas · 21 min$/);
  assert.match(stopSummary(s,{moving:moving+60000,total:s.tl.total+60000}).breakdown,/^3\sh\s01 en marcha/);
});

test('En Sencilla se explican las pausas del objetivo sin inventar avituallamientos',()=>{
  const s=route(),moving=45*60000;
  s.feeding=false;
  s.goalStops=goalStops({...s.pace,goal:'rodar',estimatedPauses:true},{movingMs:moving,distance:s.track.distance});
  s.tl={moving,total:moving+5*60000};
  const summary=stopSummary(s);
  assert.equal(summary.breakdown.replaceAll('\u00a0',' '),'45 min en marcha + 5 min de pausas estimadas');
  assert.equal(summary.supply,'');
  assert.equal(summary.logistics,'Pausas estimadas · 5 min');
});

test('Los tres escenarios distinguen selección y disponibilidad en el selector',()=>{
  const models=['central','slow','precision'].map(key=>({key,name:key,ready:key!=='precision',duration:'1 h',work:'320 kJ',arrival:'10:00'}));
  const html=scenariosHtml(models,'slow');
  assert.match(html,/value="slow" checked/);
  assert.match(html,/value="precision" disabled/);
  assert.equal(html.match(/320 kJ/g).length,2);
  assert.match(html,/Horario no disponible/);
});

test('Elegir motor queda junto al ritmo en las tres vistas, con la elección actual de la ruta',()=>{
  for(const view of ['sencilla','rapida','completa']){
    const html=strategyStepHtml({view,scenario:'Conservador',engines:{detail:'Recomendado: Motor MTB'}});
    const motor=html.indexOf('data-sec="step-scenarios"');
    const pace=html.indexOf('data-act="step-pace"');
    assert.ok(motor>0 && motor<pace);
    assert.match(html.slice(motor,pace),/Elegir motor[\s\S]+Conservador[\s\S]+Recomendado: Motor MTB/);
  }
});

test('Motores y confianza son ventanas de la propia pantalla: cerradas son una fila y abiertas enseñan su detalle',()=>{
  const html=strategyStepHtml({view:'sencilla',scenario:'Automático',confidence:'media',engines:{detail:'Recomendado: Motor MTB'},
    trust:{detail:'Para subir a alta: <incluye>',open:true,body:'<p>detalle</p>'}});
  const [motors,trust]=[...html.matchAll(/<details class="ss-fold" data-sec="step-(\w+)"( open)?>([\s\S]*?)<\/details>/g)];
  assert.deepEqual([motors[1],motors[2]],['scenarios',undefined]);
  assert.match(motors[3],/<div class="precision-body"><\/div>/);
  assert.deepEqual([trust[1],trust[2]],['confidence',' open']);
  assert.match(trust[3],/Confianza[\s\S]+Media[\s\S]+Para subir a alta: &lt;incluye&gt;[\s\S]+<p>detalle<\/p>/);
  assert.doesNotMatch(html,/undefined|data-act="step-(?:scenarios|confidence)"/);
});

test('El modo automático mantiene las opciones sin marcar y MTB se ofrece solo cuando corresponde',()=>{
  const models=['central','slow','precision'].map(key=>({key,name:key,ready:true,duration:'3:45 h',arrival:'11:45'}));
  const auto=scenariosHtml(models,'');
  assert.match(auto,/En automático/);
  assert.match(auto,/role="radiogroup"/);
  assert.doesNotMatch(auto,/ checked|MTB|undefined|NaN/);
  const mtb=scenariosHtml([...models,{key:'mtb',name:'Motor MTB',ready:true,duration:'4:15 h',arrival:'12:15',work:'2.420 kJ',np:'168 W'}],'mtb');
  assert.equal(mtb.match(/name="scenario"/g).length,4);
  assert.equal(mtb.match(/ checked/g).length,1);
  assert.match(mtb,/value="mtb" checked[\s\S]+MTB/);
  assert.doesNotMatch(mtb,/en prueba/i);
  assert.match(mtb,/Llegada 12:15[\s\S]+2\.420 kJ[\s\S]+NP 168 W/);
  assert.match(mtb,/Garmin[\s\S]+tomas[\s\S]+bidones[\s\S]+ajustes manuales/);
});

test('Las consultas desactivadas ocultan tanto la caché como los errores anteriores',()=>{
  const s=route();
  s.sources={water:false,services:false,surface:false,weather:false};
  s.wxStale=1;
  s.sErr=s.wxErr=s.fErr=s.svErr='Error anterior';
  const d=inspect(s);
  assert.equal(d.confidence,'baja');
  assert.equal(d.surf.coverage,0);
  assert.equal(d.weather,'Desactivado');
  assert.doesNotMatch(statusHtml(d,'data'),/Error anterior|Previsión guardada|Puntos localizados|12 km\/h/);
  assert.equal(d.total,d.rows.filter(q=>q.status!=='unused').length-5);
});

test('Las fuentes nuevas dicen si se han descargado y si las usa el motor elegido',()=>{
  const s=route(),terrain='Altitud del terreno · IGN y Open-Meteo',detail='Detalle del firme · OpenStreetMap',gusts='Duda del viento · Open-Meteo';
  const status=()=>{const d=inspect(s);return [terrain,detail,gusts].map(name=>row(d,name).status);};
  s.eleSrc='file';
  assert.deepEqual(status(),['unused','unused','unused']);
  assert.equal(inspect(s).ready,inspect(s).total,'lo que no se usa no cuenta');
  assert.match(statusHtml(inspect(s),'data'),/No se usa/);

  Object.assign(s,{exp:{engine:'motion'},eleSrc:'dem',dem:[1],demFrom:'ign',
    surf:{segs:s.raw,detail:[],quality:[]},gusts:{state:'ok',members:Array(40).fill([])}});
  assert.deepEqual(status(),['ok','ok','ok']);
  const d=inspect(s);
  assert.match(row(d,terrain).detail,/IGN/);
  s.demFrom='ign5';
  assert.match(row(inspect(s),terrain).detail,/IGN LiDAR, malla de 5 m/);
  assert.match(row(d,gusts).detail,/40 previsiones/);

  Object.assign(s,{dem:null,demErr:'Sin conexión.',gusts:{state:'error'},surf:{segs:s.raw}});
  assert.deepEqual(status(),['missing','missing','missing']);
  Object.assign(s,{demLoading:true,sLoading:true,gusts:{state:'loading'}});
  assert.deepEqual(status(),['loading','loading','loading']);
  Object.assign(s,{sLoading:false,surf:{segs:s.raw,detail:[],lite:[[0,1000]]}});
  assert.equal(row(inspect(s),detail).status,'partial');
  assert.match(row(inspect(s),'surface').detail,/mapa de respaldo/);
  s.sources={surface:false,weather:false};
  assert.deepEqual(status().slice(1),['off','off']);

  Object.assign(s,{sources:undefined,exp:{engine:'mtb'},surf:{segs:s.raw,quality:[]}});
  assert.deepEqual(status().slice(1),['ok','unused']);
  s.pace.mtbTrail='flow';
  assert.equal(row(inspect(s),detail).status,'unused','la dificultad elegida a mano sustituye a la del mapa');
});

test('Astra MTB distingue el firme descargado, el elegido a mano y la estimación sin mapa',()=>{
  const s=route();
  Object.assign(s,{exp:{engine:'astra'},surf:{segs:s.raw,detail:[],quality:[]}});
  assert.equal(row(inspect(s),'Detalle del firme · OpenStreetMap').status,'ok');
  assert.match(row(inspect(s,[]),'surface').detail,/tierra, según la pendiente y las curvas/);
  s.exp={engine:'slow',marginBase:'astra'};
  assert.equal(row(inspect(s),'Detalle del firme · OpenStreetMap').status,'ok');
  assert.match(row(inspect(s,[]),'surface').detail,/tierra, según la pendiente y las curvas/);
  s.sources={ground:'sendero'};
  assert.match(row(inspect(s,[]),'surface').detail,/Sendero a mano/);
});

test('Datos y buscadores muestra las dos aportaciones opcionales sin cambiar fuentes, avisos ni controles',()=>{
  const s=route(),base=inspect(s);
  s.environment={usesShelter:true,totalM:10000,woodedM:1850,mappedM:6000,windUsedM:1500,offroadM:5000,soilM:4000,wettest:{soil:.31}};
  const d=inspect(s),html=statusHtml(d,'data');
  assert.match(html,/Bosque y viento · OpenStreetMap \/ VersaTiles/);
  assert.match(html,/60 % de la ruta con mapa/);
  assert.match(html,/10 % menor en 1,5 km/);
  assert.match(html,/Humedad del suelo · Open-Meteo/);
  assert.match(html,/80 % de pistas y senderos con datos/);
  assert.match(html,/Máxima estimada 31 % · Solo informativa/);
  assert.deepEqual(d.extraSources.map(x=>x.status),['partial','partial']);
  assert.equal(d.ready,base.ready);
  assert.equal(d.total,base.total);
  assert.equal(d.notice,base.notice);
  assert.equal(html.match(/type="checkbox"/g).length,4);
  assert.doesNotMatch(statusHtml(d,'weather'),/VersaTiles|Humedad del suelo/);
  s.sources={weather:false};
  assert.deepEqual(inspect(s).extraSources.map(x=>x.status),['off','off']);
  s.sources={};s.environment={...s.environment,offroadM:0,soilM:0,wettest:null,mappedM:0,woodedM:0,windUsedM:0};
  assert.deepEqual(inspect(s).extraSources.map(x=>x.status),['missing','unused']);
});

test('Astra MTB distingue la dificultad aplicada en cada sentido, el material y la estimación',()=>{
  const s=route();
  s.exp={engine:'astra'};
  s.environment={usesShelter:true,totalM:10000,woodedM:0,mappedM:0,windUsedM:0,offroadM:10000,soilM:0};
  const base=inspect(s);
  s.astraTerrain={trailM:5000,gradedTrailM:2000,uphillGradeM:600,materialTrailM:1200};
  const entry=()=>inspect(s).extraSources.find(x=>x.name.startsWith('Senderos'));
  assert.equal(entry().status,'partial');
  assert.match(entry().detail,/5 km de sendero · 40 % con dificultad del mapa \(600 m en subida\)/);
  assert.match(entry().detail,/Rodadura por material en 1,2 km · Dificultad estimada en 3 km/);
  assert.equal(inspect(s).total,base.total);
  assert.equal(inspect(s).notice,base.notice);
  s.astraTerrain={trailM:5000,materialTrailM:2000};
  assert.equal(entry().status,'partial');
  assert.match(entry().detail,/Sin dificultad indicada/);
  s.astraTerrain={trailM:5000};
  assert.equal(entry().status,'missing');
  s.astraTerrain={trailM:5000,gradedTrailM:5000};
  assert.equal(entry().status,'ok');
  assert.doesNotMatch(entry().detail,/estimada/);
  s.pace.mtbTrail='veryTechnical';
  assert.equal(entry().status,'unused');
  assert.match(entry().detail,/elegida a mano/);
  delete s.pace.mtbTrail;
  s.sources={surface:false};
  assert.equal(entry().status,'off');
  s.astraTerrain={trailM:0};
  assert.equal(entry(),undefined);
});
