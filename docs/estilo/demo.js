
'use strict';
const app=document.querySelector('#app'), topbar=document.querySelector('#top');
const sheet=document.querySelector('#sheet'), toast=document.querySelector('#toast');
const mark='../../icons/mark.svg';
const screens={home:'Inicio',planner:'Planner',water:'Bidones y fuentes',race:'Race Display',live:'En ruta',analytics:'Analytics',guide:'Guía visual'};
const initial=()=>({pacing:false,stop:false,selected:'A',km:23.6,tab:'Resumen',raceTab:'Garmin',focus:26,paused:true,start:'08:00',guide:'Identidad',format:'TD2'});
let state=initial(),page='home',previous='home',playing,toastTimer;
const icon=(key,name,id,extra='')=>`<button class="icon" data-go="${id}" aria-label="${name}" title="${name}">${I(key,21)}${extra}</button>`;
const btn=(label,action,ico,kind='')=>`<button class="tv-action ${kind}" data-go="${action}">${ico?I(ico):''}${label}</button>`;
const badge=(label,k='')=>`<span class="tv-state ${k}">${label}</span>`;
const row=(ico,label,details,go,aux='')=>`<button class="tv-row" data-go="${go}">${I(ico,22)}<span class="desc">${label}<span class="tv-meta">${details}</span></span>${aux}${I('more',18)}</button>`;
const panel=(html,cl='')=>`<section class="tv-panel ${cl}">${html}</section>`;
const heading=(name,meta='',act='')=>`<div class="heading"><div><h1 class="tv-title">${name}</h1>${meta?`<p>${meta}</p>`:''}</div>${act}</div>`;
const title=(t,add='')=>`<div class="line"><h2 class="tv-section">${t}</h2>${add}</div>`;
const columns=(one,two,cl='')=>`<div class="split ${cl}"><div class="stack">${one}</div><div class="stack">${two}</div></div>`;
const tabs=(group,keys,current)=>`<div role="group" class="tabs" aria-label="${group==='g'?'Guía visual':screens[page]}">${keys.map((t,i)=>`<button data-go="${group}-${i}" aria-pressed="${t===current}">${t}</button>`).join('')}</div>`;
const stats=items=>`<div class="stats">${items.map(([t,v,u])=>`<div><div class="tv-meta">${t}</div><div class="tv-value">${v}${u?`<span class="unit">${u}</span>`:''}</div></div>`).join('')}</div>`;
const routeStats=stats([['Distancia','54,0','km'],['Desnivel','1.120','m+'],['Tiempo est.','3:30','h']]);
const label=()=>`Sábado · ${state.start} · MTB`;
const back=(where,what=screens[where])=>`<button class="text-btn" data-go="${where}">${I('back',17)}${what}</button>`;
const routeName='Serra del Vent';
const sections=[['home','start'],['planner','map'],['race','edge'],['analytics','chart']];
const raceTabs=['Garmin','Simulador','Móvil'], analysisTabs=['Resumen','Tramos','Paradas'], guideTabs=['Identidad','Tipografía','Componentes'];
const notice=(t,d,kind='is-warn',go='')=>{
 const type=go?'button':'div';
 return `<${type} class="tv-notice ${kind}" ${go?`data-go="${go}"`:''}>${I(kind==='is-warn'?'alert':kind==='is-ok'?'verified':'tool',20)}<span class="desc"><b>${t}</b>${d?`<span>${d}</span>`:''}</span>${go?I('more',18):''}</${type}>`;
};
const waterNotice=(link=true)=>state.stop?
 notice('Parada prevista en el km 26','Este relleno cubre el tramo final.','is-ok',link?'water':''):
 notice('Agua hasta el km 32','Elige dónde rellenar los bidones.','is-warn',link?'water':'');
const planBell=()=>`<button id="bell" class="icon" data-go="alerts" aria-label="${state.stop?'Sin avisos pendientes':'Avisos, uno pendiente'}">${I('bell',16)}${state.stop?'':'<span data-count>1</span>'}</button>`;
function header(){
 if(page==='live')return `<div class="ridebar"><button data-go="exit-live" class="text-btn">${I('back',18)} Race Display</button><span>Simulación</span><strong id="clock"></strong></div>`;
 const tab=page==='water'?'planner':page;
 return `<div class="bar"><button data-go="home" class="brand" aria-label="TactikVelo, inicio"><img alt="" src="${mark}"><span>TACTIK<b>VELO</b></span></button><span class="demo">Demo</span>
 <nav id="navigation" aria-label="Principal">${sections.map(([key,k])=>`<button data-go="${key}" ${tab===key?'aria-current="page"':''}>${I(k,21)}${screens[key]}</button>`).join('')}</nav>
 <div class="actions">${page==='planner'?'':planBell()}<button class="text-btn guide-link" data-go="guide" ${page==='guide'?'aria-current="page"':''}>${I('book',19)}<span>Guía<span class="wide"> visual</span></span></button></div></div>`;
}
function mapBox(close=false){
 return `<div class="carto">${terrain(close,state.stop,state.selected)}
 ${close?['A','B'].map(k=>`<button data-go="select-${k}" class="pin pin${k}" aria-label="Seleccionar ${k==='A'?'avituallamiento':'Font del Molí'}" aria-pressed="${state.selected===k}"></button>`).join(''):''}
 ${icon('expand','Ampliar mapa',close?'zoom-water':'zoom')}</div>`;
}
function home(){
 return `<div class="tv-action-pair" role="group" aria-label="Rutas"><button class="tv-action is-primary" data-go="sample">${I('file',20)}<span class="tv-action-copy"><b>Nueva ruta</b><small>GPX / FIT</small></span></button><button class="tv-action" data-go="library">${I('folder',20)}<span>Mis rutas</span></button></div>`+
 columns(panel(`<div class="pad">${heading(routeName,label())}</div>${mapBox()}${routeStats}<div class="inset duo">${btn('Continuar estrategia','planner','map','is-navy')}${btn('Compartir','share','share','is-primary')}</div>`),
 `${panel(row('edge','Race Display','Preparar Garmin o simular','race'))}
 <div class="desktop">${title('Preparación')}${panel(row('water','Bidones',state.stop?'Relleno en el km 26':'Agua prevista hasta el km 32','water',state.stop?badge('Resuelto','is-ok'):badge('Revisar','is-warn'))+row('list','Rutómetro','Paradas, avisos y horarios','book'))}</div>
 ${title('Última salida')}${panel(row('chart','Serra del Vent','Domingo pasado · 54,0 km · 3 h 34 min','analytics'))}`,'front');
}
function planner(){
 const rows=row('route','Ruta','3 subidas · 1 avituallamiento','route')+
 row('weather','Tiempo','18–24 °C · Viento de cara al volver','weather')+
 row('water','Bidones',state.stop?'Relleno en el km 26':'2 opciones antes del km 32','water',state.stop?badge('Previsto','is-ok'):badge('Revisar','is-warn'))+
 row('food','Comida','Tomas distribuidas en el recorrido','food')+
 row('list','Rutómetro','Paradas, avisos y horarios','book');
 return heading(routeName,label(),`<div class="actions">${icon('edit','Cambiar hora de salida','edit')}${planBell()}</div>`)+

 `<div><div class="tv-ui tv-strategy-bar"><button class="tv-action is-navy" data-go="strategy">${I('bolt')}<span>${state.pacing?'Actualizar estrategia':'Crear estrategia'}</span></button><button class="tv-action is-navy tv-strategy-info" data-go="strategy-info" aria-label="Información de la estrategia">i</button></div>${state.pacing?'':`<p class="tv-strategy-status" role="status">${I('reset',16)}<span>Actualizando datos de la ruta…</span></p>`}</div>`+
 columns(panel(`<div class="desktop">${mapBox()}</div>${routeStats}${profile(state.stop?'analysis':'alert',70,26,true)}${waterNotice()}`),
 panel(rows)+ (state.stop?btn('Preparar Race Display','race','edge','is-primary'):btn('Revisar bidones','water','water','is-primary')));
}
// Referencia de 54 km en 210 min, con paso por el km 32 a las dos horas.
function waterProfiles(){
 const profiles=[['Baja',500],['Media-baja',550],['Media',600],['Media-alta',700],['Alta',750]];
 const refill=26*120/32;
 const rows=profiles.map(([label,rate])=>{
   const range=1200*60/rate;
   const until=range+(state.stop&&range>=refill?refill:0);
   const km=until<=120?until*32/120:32+(until-120)*22/90;
   const end=until>=210?'Meta':'Km '+km.toLocaleString('es-ES',{maximumFractionDigits:1});
   return `<li><b>${end}</b><span>${label} · ${rate} ml/h${rate===600?' · Tu plan':''}</span></li>`;
 }).join('');
 modal('Comparar autonomía',
   `<p>Sudoración a 20 °C de media con dos bidones de 600 ml. ${state.stop?'Se cuenta el relleno del km 26 solo si llegas con agua.':'Sin rellenos previstos.'}</p>
   <ol class="timeline" aria-label="Agua disponible según la sudoración">${rows}</ol>
   <p class="tv-meta">La comparación mantiene el plan de ejemplo. Con sudoración alta faltaría agua 400 m antes del avituallamiento.</p>`+
   btn('Volver a Bidones','close','back','is-navy'));
}
function water(){
 const sel=state.selected;
 const metrics=[['Salgo con','2 × 600 ml'],['Sin rellenar','2:00 h'],['Rellenos previstos',state.stop?1:0],['Total previsto','2,1 L']];
 const plan=panel(`<div class="pv-priority-line"><strong class="inline">${I('verified')} Plan de agua calculado</strong>${btn('Ver plan','water-plan')}</div>
   <div class="pv-priority-metrics">${metrics.map(([label,value])=>`<div><small>${label}</small><b>${value}</b></div>`).join('')}</div>`,'pv-priority');
 const compare=panel(`<div class="small-stack pad"><div class="line"><h2 class="tv-section">Autonomía</h2><span class="tv-meta">20 °C de media</span></div>
   <div class="tv-label">Sudoración media · 600 ml/h</div>${btn('Comparar autonomía','water-profiles','chart','is-navy')}</div>${waterNotice(false)}`);
 return heading('Bidones y fuentes','Serra del Vent · 54,0 km',back('planner'))+
 '<div class="stack">'+plan+compare+
 columns(panel(`${mapBox(true)}<div class="legend"><span>Ruta</span>${state.stop?'<span class="ok">Parada en el km 26</span>':'<span class="gap">Sin agua prevista</span>'}</div>`),
 `<div class="desktop">${title('Puntos de agua')}</div>`+
 panel([['A','Avituallamiento','Km 26 · En el recorrido',badge(state.stop?'Añadido':'Confirmado','is-ok')],['B','Font del Molí','Km 29 · A 180 m en línea recta',badge('Sin verificar')]].map(([k,t,d,status])=>`<button class="tv-row source" data-go="select-${k}" aria-pressed="${sel===k}"><span class="dot dot${k}">${k}</span><span class="desc">${t}<span class="tv-meta">${d}</span></span>${status}</button>`).join(''))+
 `<p class="note">${sel==='B'?'Falta comprobar el acceso a la fuente. El desvío por camino podría ser mayor. El plan no cuenta con esta fuente.':state.stop?'El relleno ya aparece en tu rutómetro y en la simulación.':'El punto A cubre los 22 km restantes.'}</p>`+
 (sel==='B'?btn('Ver punto confirmado','select-A','pin','is-navy'):state.stop?btn('Volver al Planner','planner','check','is-primary')+btn('Quitar parada','remove-stop','reset'):btn('Añadir parada en el km 26','add-stop','pin','is-primary')))+'</div>';
}
function race(){
 const fmt=state.format;
 const left=panel(title('Estrategia',state.stop?badge('Preparada','is-ok'):badge('En revisión','is-warn'))+(state.stop?`<div class="inline">${I('water')} Relleno en el <b>km 26</b></div>`:`<button data-go="water" class="text-btn">${I('water')} Revisar bidones ${I('more',16)}</button>`),'pad small-stack')+
 `<div class="desktop">${panel(routeStats+profile(state.stop?'analysis':'alert',88,26))}</div>`;
 const garmin=panel(`${title('Preparar para Garmin',I('edge',23))}
 ${btn('Enviar a Garmin','edge-send','edge','is-primary')}
 <p class="tv-meta">Demostración sin conexión al dispositivo. El trayecto FIT se gestiona aparte.</p>
 <details><summary>Códigos manuales</summary><p>En Connect IQ, el plan va en «Código del plan TV1» y ${fmt} en «Configuración TD1 / TD2 / TD3».</p>
 ${[['TV1','Código del plan'],[fmt,'Configuración de pantalla']].map(([key,t])=>`<div class="code"><div class="desc"><b class="tv-value">${key}</b><span class="tv-meta">${t}</span></div>${btn('Copiar '+key,'copy-'+key,'copy')}</div>`).join('')}
 <p class="tv-meta">Los códigos de la demo son ficticios y no funcionan en Garmin.</p></details>`,'pad small-stack')+
 panel(row('list','Configurar pantalla',fmt==='TD2'?'TD2 · Con desnivel y subidas':'TD1 · Compatible','fields'))+
 btn('Simular en la web','live','play','is-navy');
 const other=panel(title(state.raceTab==='Móvil'?'En ruta con el móvil':'Simulador de recorrido')+profile('live',85,state.km)+`<p>${state.raceTab==='Móvil'?'Prueba la vista de marcha con una ruta de ejemplo. La demo no usa el GPS.':'Avanza por la ruta para ver cómo cambian la siguiente parada y el perfil.'}</p>`,'pad small-stack')+btn('Abrir simulación','live','play','is-primary');
 return heading('Race Display','Serra del Vent · 54,0 km',icon('share','Compartir ejemplo','share'))+
 tabs('r',raceTabs,state.raceTab)+(state.raceTab==='Garmin'?columns(garmin,panel('<details><summary>Avisos y detalles del plan</summary>'+left+'</details>','pad'),'balanced'):columns(left,other,'balanced'));
}
function live(){
 return columns(`<div id="next"></div><div id="performance"></div>`,
 panel(title('Perfil de ruta',icon('expand','Ver perfil ampliado','zoom-profile'))+`<div id="liveProfile"></div><label class="scrub tv-label">Simular posición <output id="position"></output><input id="scrub" type="range" min="0" max="54" step=".1" value="${state.km}"></label>`,'pad')+
 `<div class="duo">${btn('Mapa','zoom','map')}${btn('Reproducir','toggle','play','is-navy')}</div>`,'balanced');
}
function clock(minutes){
 const [h,m]=state.start.split(':').map(Number), t=(h*60+m+Math.round(minutes))%1440;
 return String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0');
}
function updateRide(){
 const d=state.km, stop=state.stop&&d<=26, target=stop?26:54;
 const val=n=>n.toFixed(1).replace('.',',');
 const elapsed=Math.round(d<23.6?d*93/23.6:93+(d-23.6)*121/30.4);
 const delay=d<23.6?Math.round(d/11.8):d<26?2:d<41?5:4;
 const done=d>=54;
 document.querySelector('#clock').textContent=clock(elapsed);
 document.querySelector('#next').innerHTML=`<div class="next"><h1 class="tv-section">${I(stop?'water':'flag',25)}${done?'Fin de la simulación':stop?'Próxima parada':'Meta'}</h1>
 <div class="tv-value">${val(target-d)}<span>km</span></div><b>${done?'Ruta completada':stop?'Rellenar bidones':'Serra del Vent'}</b><p>${done?'54 km recorridos':stop?'Avituallamiento del km 26':'Final del recorrido'}</p></div>`;
 document.querySelector('#performance').innerHTML=panel(stats([['Recorridos',val(d),'km'],['Restantes',val(54-d),'km']])+stats([['En marcha',Math.floor(elapsed/60)+':'+String(elapsed%60).padStart(2,'0'),'h'],['Retraso',delay,'min']]),'performance')+
 (!state.stop?notice('Parada sin planificar','Revisa los bidones en el Planner.','is-warn','water'):'');
 document.querySelector('#liveProfile').innerHTML=profile('live',98,d);
 document.querySelector('#position').textContent=val(d)+' km';
 document.querySelector('#scrub').value=d;
 document.querySelector('[data-go="toggle"]').innerHTML=I(state.paused?'play':'pause')+(state.paused?(done?'Repetir':'Reproducir'):'Pausar');
}
function pause(){state.paused=true;clearInterval(playing)}
function toggle(){
 if(!state.paused){pause();updateRide();return}
 if(state.km>=54)state.km=0;
 state.paused=false;
 updateRide();
 playing=setInterval(()=>{state.km=Math.min(54,Math.round((state.km+.1)*10)/10);if(state.km>=54||state.stop&&state.km===26)pause();updateRide()},180);
}

const events=[
 [13,'Primera subida','El primer ascenso termina con 2 minutos de retraso.'],
 [26,'Avituallamiento','Llegaste con 2 min de retraso y saliste con 5. Recuperaste 1 hasta meta.'],
 [41,'Último tramo','Has recuperado un minuto desde el avituallamiento.'],
 [54,'Meta','Llegaste 4 minutos después de lo previsto.']
];
function analytics(){
 const [km,name,desc]=events.find(item=>item[0]===state.focus);
 const list=state.tab==='Resumen'?`<div class="select-km" role="group" aria-label="Punto del recorrido">${events.map(([k])=>`<button data-go="km-${k}" aria-pressed="${k===km}">${k} km</button>`).join('')}</div>`:
 panel((state.tab==='Paradas'?[events[1]]:events).map(([k,t],i)=>row(t==='Avituallamiento'?'water':'flag',t,`Km ${k} · ${k===13?2:k===26?5:4} min de retraso`,'detail-'+k)).join(''));
 return heading('Analytics','Serra del Vent · Salida del domingo',icon('share','Compartir ejemplo','share'))+
 tabs('a',analysisTabs,state.tab)+columns(panel(stats([['Plan','3:30','h'],['Real','3:34','h'],['Retraso','4','min']]))+
 panel(`${title('Desfase acumulado')}${deviation(km)}${title('Perfil de ruta')}${profile('analysis',72,km)}`,'compare'),
 list+notice(`Km ${km} · ${name}`,desc,'')+(state.tab==='Resumen'?btn('Ver desglose por tramos','a-1','chart','is-navy'):btn('Ver resumen','a-0','chart','is-navy')),'balanced');
}
const swatches=[['navy','Tinta y selección'],['volt','Acción principal'],['bg','Fondo'],['surface','Paneles'],['line','Bordes'],['muted','Texto secundario'],['cyan','Meteorología'],['meteo','Datos sobre blanco'],['tv-ok','Confirmación'],['tv-warn','Revisión'],['bad','Error'],['slate','Marino secundario']];
function color(key){return getComputedStyle(document.body).getPropertyValue('--'+key).trim().toUpperCase()}
function guide(){
 let content;
 const intro=panel(title('Reglas de lectura')+`<ul><li>La ruta y el dato decisivo van primero.</li><li>Una acción en lima por pantalla. En Inicio se destacan Nueva ruta y Compartir cuando hay un plan preparado.</li><li>Los avisos indican qué revisar y dónde.</li><li>Un estado siempre lleva texto o icono.</li></ul>`,'pad small-stack');
 if(state.guide==='Identidad'){
  content=columns(panel(title('Paleta',`<span class="tv-meta">Pulsa para copiar</span>`)+`<div class="swatches">${swatches.map(([k,l])=>`<button data-go="color-${k}" aria-label="Copiar ${l} ${color(k)}"><i style="background:var(--${k})"></i><span>${l}<small>${color(k)}</small></span></button>`).join('')}</div>`,'pad small-stack'),
  intro+panel(title('Estilo de TactikVelo')+`<p>Fondo claro, paneles blancos y líneas de 1 px. El verde lima señala la acción principal. En marcha destaca la distancia a la siguiente parada.</p><p>El cian se usa sobre marino. En fondos claros se utiliza su variante oscura para conservar el contraste.</p>`,'pad small-stack'));
 }else if(state.guide==='Tipografía'){
  const sample=(role,word,usage)=>`<div class="spec"><div class="tv-${role}">${word}</div><div class="tv-meta">${usage}</div></div>`;
  content=columns(panel(title('Títulos y texto')+sample('title','Serra del Vent','Saira · 26 px · Título o nombre de ruta')+sample('section','Bidones y fuentes','Saira · 19 px · Sección en mayúsculas')+sample('body','Revisa dónde rellenar antes de salir.','Inter · 16 px · Texto y acción')+sample('label','Hora de salida','Inter · 14 px · Etiqueta')+sample('meta','Sábado · 08:00 · MTB','Inter · 13 px · Información secundaria'),'pad small-stack'),
  panel(title('Cifras y unidades')+sample('value','54,0 km   ·   1.120 m+','JetBrains Mono · 22 px · Dato de resumen')+`<div class="next"><div class="tv-value">2,4<span>km</span></div></div><p class="tv-meta">JetBrains Mono · 64 a 84 px · Dato en marcha</p><p>Las cifras se alinean entre filas. Los nombres de ruta y las unidades conservan su escritura.</p>`,'pad small-stack'));
 }else{
  content=columns(panel(title('Medidas y controles')+
  `<div class="rulers">${[[4,'Base de espaciado'],[12,'Entre bloques'],[16,'Margen interior'],[44,'Área táctil mínima']].map(([n,l])=>`<div><span>${l}</span><b>${n} px</b><i style="width:${n}px"></i></div>`).join('')}</div><p class="tv-meta">Bordes de 1 px · Radio de 2 px · Iconos de línea</p>`,'pad small-stack')+
  panel(row('route','Ruta','54,0 km · 3 subidas','route')+row('water','Bidones','Abrir el mapa de puntos de agua','water')),
  panel(title('Gravel',badge('1 h 34 min'))+`<div class="tv-value">Km 28,5–62,3</div><p class="tv-meta">32,2 km de pista · 1,6 km de sendero</p>
    <details><summary class="tv-row">3 tramos · Todo el recorrido de día</summary><p class="tv-meta">Km 34,0 · Avit. Pinar · Por confirmar</p></details>`,'pad stack'),
  panel(title('Ultradistancia',badge('4 h sin luz solar'))+`<div class="tv-value">Km 78,0–125,0</div><p class="tv-meta">47,0 km · 22:37–00:54 +1</p>
    <details><summary class="tv-row">5 tramos · Llegada 02:24 +1</summary><p class="tv-meta">Última recarga prevista antes del ocaso en el km 78,0</p></details>`,'pad stack'),
  panel(title('Táctica XCM',badge('GPX'))+`<div class="tv-value">Km 18,2–24,0</div><p class="tv-meta">Subida clave · +464 m · 33 min en marcha</p>
   <details><summary class="tv-row">1 punto · Corte · 21 min de margen</summary><p class="tv-meta">Km 16,0 · Avituallamiento del Mirador</p></details>`,'pad stack'),
  panel(title('Consultas activas')+`<fieldset class="tv-check-group" aria-label="Consultas activas"><label><input type="checkbox" checked> Firme · OpenStreetMap</label><label><input type="checkbox" checked> Previsión · Open-Meteo</label><label><input type="checkbox"> Servicios · OpenStreetMap</label></fieldset>`,'pad')+
  panel(title('Estados y avisos')+`<div class="wrap">${badge('Confirmado','is-ok')}${badge('Revisar','is-warn')}${badge('Error','is-error')}${badge('Sin verificar')}</div>`+notice('Agua hasta el km 32','Abrir el ejemplo de Bidones.','is-warn','water')+
  btn('Continuar estrategia','planner','map','is-primary')+btn('Ver análisis','analytics','chart','is-navy')+btn('Reiniciar la demo','reset','reset'),'pad stack')+
  panel(title('Ventana de detalle',`<span class="tv-meta">Nutrición, Avituallamiento y Ritmo</span>`)+`<div class="sheet-tiles"><div><small>Hidratos</small><b>62 <i>g/h</i></b></div><div><small>Agua</small><b>2,1 <i>l</i></b></div><div><small>Llegada</small><b>11:28</b></div></div>
  <div class="sheet-rows"><div><span>Hidratos por hora <em>Tú</em></span><b>62 g</b></div><div class="is-offer"><span>El motor propone 55 g para Z2</span><b>Usar</b></div><div><span>Bebida por hora <em class="is-engine">Motor</em></span><b>600 ml</b></div></div>
  <p class="tv-meta">Se toca el propio dato. Lo que decides tú se distingue de lo que propone el motor, y siempre se puede volver.</p>`,'pad small-stack'));
 }
 return heading('Guía visual','TactikVelo · Identidad 1.0',back(previous,'Volver'))+tabs('g',guideTabs,state.guide)+content;
}
function draw(next,keep=false){
 const el=document.activeElement, key=el?.dataset.go, scroll=window.scrollY;
 pause();
 clearTimeout(toastTimer);toast.classList.remove('visible');
 if(sheet.open)sheet.close();
 if(next==='guide'&&page!=='guide')previous=page;
 document.body.dataset.page=page=next;
 document.title=screens[page]+' · TactikVelo · Demo';
 topbar.innerHTML=header();
 app.innerHTML=({home,planner,water,race,live,analytics,guide})[page]()+
 (page==='live'?'':`<footer><span>Demo · Datos ficticios</span><button data-go="reset">${I('reset',16)} Reiniciar</button></footer>`);
 if(page==='live')updateRide();
 if(keep){
   const matches=Array.from(document.querySelectorAll('button[data-go]')).filter(e=>e.dataset.go===key&&e.getClientRects().length);
   const target=matches.find(e=>e.className===el.className)||matches[0]||
    (page==='water'?app.querySelector('.tv-action'):page==='race'?app.querySelector('[data-go="fields"]'):null);
   (target||app).focus({preventScroll:true});
 }else app.focus({preventScroll:true});
 window.scrollTo(0,keep?scroll:0);
}
function flash(msg){
 clearTimeout(toastTimer);
 toast.textContent=msg;toast.classList.add('visible');
 toastTimer=setTimeout(()=>toast.classList.remove('visible'),2600);
}
function modal(name,body){
 
 if(page==='live'){pause();updateRide()}
 sheet.innerHTML=`<div class="line"><h2 class="tv-title" id="modal-title">${name}</h2>${icon('close','Cerrar','close')}</div><div class="stack">${body}</div>`;
 if(!sheet.open)sheet.showModal();
 sheet.querySelector('[data-go="close"]').focus();
}
function shareText(){
 return page==='analytics'?'Serra del Vent · Ejemplo · 54 km · 3 h 34 min · 4 min de retraso':
 `Serra del Vent · Ejemplo · Sábado ${state.start} · 54 km · 1.120 m+ · ${state.stop?'Relleno en el km 26':'Revisar bidones'}`;
}
async function copyText(t){
 try{await navigator.clipboard.writeText(t);if(sheet.open)sheet.close();flash('Copiado · '+t)}
 catch{modal('Copiar texto',`<p>Selecciona y copia este ejemplo.</p><textarea aria-label="Texto para copiar" readonly rows="4"></textarea>`);const e=sheet.querySelector('textarea');e.value=t;e.focus();e.select()}
}
function showDetail(key){
 const details={
  'strategy-details':()=>modal('Detalles de estrategia',routeStats+`<p>Datos de ejemplo. Los avisos se consultan por separado.</p>`),
  'strategy-info':()=>modal('Crear estrategia',`<p>Calcula y guarda el pacing en un toque. La campana muestra los avisos pendientes; guardar no resuelve los riesgos.</p>${btn('Detalles de estrategia','strategy-details','list')}`),
  alerts:()=>modal('Avisos',state.stop?notice('Sin avisos pendientes','El plan incluye la parada del km 26.','is-ok'):waterNotice()),
  share:()=>modal('Compartir ejemplo',`<p>${shareText()}</p>${btn('Copiar resumen','copy-summary','copy','is-navy')}`),
  'edge-send':()=>modal('Simulación de envío',badge('Pendiente de descarga','is-warn')+'<p>Abre Race Display antes de iniciar la actividad, con el móvil conectado.</p>'+btn('Simular confirmación','edge-saved','edge','is-navy')),
  'edge-saved':()=>modal('Simulación de envío',badge('Guardado en el Edge','is-ok')+'<p>En una salida real, este aviso aparece cuando el Edge confirma que ha guardado el plan y la pantalla.</p>'),
  library:()=>modal('Mis rutas',panel(row('map','Serra del Vent',label(),'planner')+row('chart','Serra del Vent','Actividad del domingo pasado','analytics'))),
  sample:()=>modal('Nueva ruta',`<p>La demo usa un recorrido de ejemplo. Prueba el inicio de una estrategia sin subir archivos personales.</p>${terrain()}${routeStats}${btn('Usar la ruta de ejemplo','use-sample','file','is-primary')}`),
  zoom:()=>modal('Serra del Vent',terrain()+routeStats+`<div class="tv-meta">Mapa ilustrativo · 54 km</div>`),
  'zoom-profile':()=>modal('Perfil de ruta',profile('live',138,state.km)+`<p>Posición simulada en el km ${state.km.toFixed(1).replace('.',',')}.</p>`),
  'water-plan':()=>modal('Plan de agua',`<p>Serra del Vent · 54,0 km · 3:30 h</p><p>Dos bidones de 600 ml de salida. Consumo previsto de 2,1 L en toda la ruta.</p>`+waterNotice(false)+btn('Comparar autonomía','water-profiles','chart','is-navy')),
  'water-profiles':waterProfiles,
  'zoom-water':()=>modal('Detalle del recorrido',terrain(true,state.stop,state.selected)+`<p>A · Avituallamiento en el km 26.</p><p>B · Fuente sin verificar cerca del km 29. Los 180 m son en línea recta.</p>${state.stop?'':'<p>El tramo discontinuo empieza en el km 32.</p>'}`),
  edit:()=>modal('Hora de salida',`<label class="stack">Sábado<input id="departure" type="time" value="${state.start}" required></label>${btn('Aplicar a la demo','apply','check','is-primary')}`),
  route:()=>modal('Ruta',terrain()+routeStats+profile('plain',90)+`<p>Tres subidas y un avituallamiento en el km 26.</p>${btn('Ver puntos de agua','water','water','is-navy')}`),
  weather:()=>modal('Tiempo',stats([['Salida','18','°C'],['Máxima','24','°C'],['Llegada','22','°C']])+notice('Viento de cara al volver','Desde el km 39 hasta la meta.','')+`<p class="tv-meta">Condiciones de ejemplo. No es una previsión real.</p>`),
  food:()=>modal('Comida',`<p>Los avisos de ejemplo están junto a los tramos del perfil en el rutómetro.</p>${profile('plain',90)}${btn('Ver mi roadbook','book','list','is-navy')}`),
  book:()=>modal('Rutómetro',`<ol class="timeline">${[['0','Salida · '+state.start],['13','Fin de la primera subida'],['18','Aviso de comida'],[26,state.stop?'Rellenar bidones':'Avituallamiento sin añadir'],[41,'Aviso de comida'],[54,'Meta · '+clock(210)]].map(([k,t])=>`<li><b>${k} km</b>${t}</li>`).join('')}</ol>${state.stop?btn('Preparar Race Display','race','edge','is-navy'):waterNotice()}`),
  fields:()=>modal('Configuración de pantalla',`<p>Selecciona un formato de ejemplo para la segunda casilla. El código de plan TV1 se mantiene.</p>`+panel(row('mountain','TD2 · Con altimetría','Perfil, desnivel y subidas','format-TD2',state.format==='TD2'?badge('Activo','is-ok'):'')+row('edge','TD1 · Compatible','Campos y avisos','format-TD1',state.format==='TD1'?badge('Activo','is-ok'):''))),
  reset:()=>modal('Reiniciar la demo',`<p>Se restaurará el aviso del km 32 y se borrarán los cambios de esta simulación.</p>${btn('Reiniciar','confirm-reset','reset','is-navy')}${btn('Cancelar','close')}`)
 };
 if(details[key])details[key]();
}
function act(key){
 if(Object.hasOwn(screens,key)){draw(key);return}
 if(key==='close'){sheet.close();return}
 if(key==='strategy'){state.pacing=true;draw('planner',true);flash('Pacing guardado en la demo');return;}
 if(key==='exit-live'){draw('race');return}
 if(key==='toggle'){toggle();return}
 if(key==='apply'){
   const input=sheet.querySelector('#departure');
   if(input.reportValidity()){state.start=input.value;draw('planner',true)}
   return;
 }
 if(key==='add-stop'||key==='remove-stop'){
   state.stop=key==='add-stop';
   state.selected='A';
   draw('water',true);
   toast.textContent=state.stop?'Parada añadida al rutómetro':'Parada eliminada';
   return;
 }
 if(key==='confirm-reset'||key==='use-sample'){
   state=initial();draw(key==='use-sample'?'planner':'home');return;
 }
 const [prefix,...parts]=key.split('-'),val=parts.join('-');
 switch(prefix){
  case 'select':state.selected=val;draw('water',true);break;
  case 'format':state.format=val;draw('race',true);break;
  case 'r':state.raceTab=raceTabs[val];draw('race',true);break;
  case 'a':state.tab=analysisTabs[val];if(state.tab==='Paradas')state.focus=26;draw('analytics',true);break;
  case 'g':state.guide=guideTabs[val];draw('guide',true);break;
  case 'km':case 'detail':state.focus=Number(val);if(prefix==='detail')state.tab='Resumen';draw('analytics',prefix==='km');break;
  case 'color':copyText(color(val));break;
  case 'copy':copyText(val==='summary'?shareText():'DEMO · '+val+' · Sin validez en Garmin');break;
  default:showDetail(key);
 }
}
document.addEventListener('click',ev=>{
 const btn=ev.target.closest('button[data-go]');
 if(btn)act(btn.dataset.go);
 if(ev.target===sheet){const r=sheet.getBoundingClientRect();if(ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom)sheet.close()}
});

document.addEventListener('input',ev=>{if(ev.target.id==='scrub'){pause();state.km=Number(ev.target.value);updateRide()}});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&page==='live'){pause();updateRide()}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!sheet.open&&page==='live')draw('race')});
draw('home');
