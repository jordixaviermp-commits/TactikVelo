// Campos del paso de estrategia. Solo se escribe en la copia de trabajo y
// después de validar el formulario entero. No se toca el perfil del garaje.
import { BIKE_PROFILES, INTENTS, paceWatts } from './logic.js';
import { strategyFor, cadenceText, mealModes } from './work-settings.js';
import { stopSummary } from './strategy-config.js';

const escape = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const km = d => (Math.round(d) / 1000).toLocaleString('es-ES', { maximumFractionDigits: 3, useGrouping: false });
const manualPace = (kind,p) => kind==='manual'||(kind==='pace'&&['custom','manual'].includes(p.intent));
const note = s => `<p class="step-note">${s}</p>`;
const group = (...fields) => `<div class="step-fields">${fields.join('')}</div>`;
const when = (key, values, fields) => `<div data-when="${key}" data-options="${values}">${fields}</div>`;
const limits = {
  pFlat:[60,500], pClimb:[60,600], pDown:[20,400], ftp:[80,600],
  rider:[30,150,'any'], bike:[5,30,'any'], stop:[1,180]
};

function field(key, label, value) {
  const [min,max,step=1] = limits[key];
  return `<label class="step-label">${label}<input type="number" inputmode="${step===1?'numeric':'decimal'}" name="${key}" min="${min}" max="${max}" step="${step}" required value="${escape(value)}"></label>`;
}
function menu(key, label, selected, choices) {
  return `<label class="step-label">${label}<select name="${key}">${Object.entries(choices).map(([v,t]) =>
    `<option value="${v}"${selected===v?' selected':''}>${escape(t)}</option>`).join('')}</select></label>`;
}
function read(data,key) {
  const v = Number(data.get(key)), [min,max,step=1] = limits[key];
  return Number.isFinite(v) && v>=min && v<=max && (step==='any'||Number.isInteger(v)) ? v : null;
}

const mealNotes = {
  off:'Repartidas por horas, buscando los tramos cómodos para comer.',
  time:'A intervalos regulares, contando solo el tiempo en marcha.',
  kj:'Recomendado. Comes según lo que gastas: si subes al principio, las tomas se adelantan.',
  adaptive:'Por kilojulios, con un límite de tiempo entre tomas.'
};
/** Tomas u horario que ha decidido el ciclista. No se tocan sin elegir otra modalidad. */
const ownMeals = s => !!s.fuel?.tomas || !!s.fuel?.hourOn || s.feedMode==='manual';

// Solo se elige la modalidad: los intervalos los calcula el motor (autoCadence).
// `previews`: tomas e intervalo que saldrían con cada una en esta ruta.
function nutritionHtml(s, previews = {}) {
  const f = s.fuel || {}, cfg = strategyFor(f.strategy);
  if (f.officialOnly) return note('Solo avituallamientos oficiales. Los objetivos y la capacidad se conservan y se editan en Paradas del Planner.');
  const own = ownMeals(s), keep = own || cfg.enabled && !cfg.auto;
  const selected = keep ? 'keep' : cfg.enabled ? cfg.mode : 'off';
  const options = Object.entries(mealModes).map(([key,name]) => [key,name,mealNotes[key],previews[key]]);
  if (keep) options.unshift(['keep','Como la tengo ahora',own?'Conserva las tomas que has puesto tú.':'Conserva tus intervalos. '+cadenceText(cfg)+'.']);
  return note('Elige cuándo quieres comer. El motor calcula el resto.')+
    `<div class="step-scenarios" role="radiogroup" aria-label="Avisos de comida">${options.map(([key,name,text,preview]) =>
      `<label class="step-scenario"><input type="radio" name="mode" value="${key}"${key===selected?' checked':''}>
        <b>${name}</b><span class="step-duration">${escape(preview?.count||'')}</span>
        <small>${escape(text)}${preview?.detail?`<span class="step-why">${escape(preview.detail)}</span>`:''}</small></label>`).join('')}</div>`+
    (own ? note('Si eliges otra opción, se sustituyen las tomas que has puesto tú.') : '')+
    note('Cantidades, bidones e intervalos se ajustan después en el Planner.');
}

function logisticsHtml(s) {
  const official = s.fuel?.officialOnly;
  const {automatic} = stopSummary(s);
  const included = automatic ? note('El horario ya incluye '+escape(automatic)+'.') : '';
  const stops = s.wps.flatMap((w,i) => {
    if (!(w.stop>0 && w.d>0 && w.d<s.track.distance) || (official && (w.type!=='oficial'||w.poi))) return [];
    const label = `Km ${km(w.d)} · ${escape(w.name||'Parada')} · ${escape(w.stop)} min`;
    return w.stepStop===true&&!official
      ? `<label class="step-check"><input type="checkbox" name="remove" value="${i}"> Quitar · ${label}</label>`
      : note(label);
  }).join('');
  if (official) return note('Solo puedes fijar paradas en los puestos oficiales. Puedes modificarlas desde el Planner.')+stops+included;
  return (stops||(!included?note('Sin paradas fijadas.'):''))+included+
    menu('add','Nueva parada','no',{no:'No añadir',yes:'Añadir una parada'})+
    when('add','yes',group(
      '<label class="step-label">Kilómetro<input name="distance" type="number" step="0.001" min="0.001" inputmode="decimal" required></label>',
      field('stop','Duración · min',s.pace.stopMin||''))+
      note('Solo se suma el tiempo de parada. El agua y los servicios se revisan aparte.'));
}

export function editorHtml(kind,s,previews) {
  const p=s.pace;
  if (manualPace(kind,p)) {
    const w=paceWatts(p);
    return note('Fija los vatios para esta ruta. Los cambios de horario y firme respetarán estos valores.')+
      field('ftp','FTP · W',p.ftp)+group(field('pFlat','Llano · W',Math.max(60,w.flat)),field('pClimb','Subida · W',Math.max(60,w.climb)),field('pDown','Bajada · W',Math.max(20,w.down)));
  }
  if (kind==='pace'||kind==='auto') {
    const options={};
    for (const [intent,o] of Object.entries(INTENTS)) if (intent!=='custom') {
      const w=paceWatts({...p,intent});
      options[intent]=`${o.label} · ${w.flat} / ${w.climb} / ${w.down} W`;
    }
    return menu('intent','Objetivo de ritmo',p.intent,options)+note(`FTP de ${escape(p.ftp)} W. Potencias en llano, subida y bajada.`);
  }
  if (kind==='rider') return menu('profile','Bicicleta',p.profile,Object.fromEntries(Object.entries(BIKE_PROFILES).map(([k,v])=>[k,v.terrain==='road'?'Carretera · '+v.label:v.label])))+
    field('ftp','FTP · W',p.ftp)+group(field('rider','Ciclista · kg',p.rider),field('bike','Bici y equipo · kg',p.bike))+
    note('Se aplica a esta ruta. El garaje y tu perfil habitual se conservan.');
  if (kind==='nutrition') return nutritionHtml(s,previews);
  if (kind==='logistics') return logisticsHtml(s);
  return '';
}

export function bindEditor(kind,form) {
  if (kind!=='logistics') return;
  const refresh=()=>{
    for (const panel of form.querySelectorAll('[data-when]')) {
      panel.hidden=!panel.dataset.options.split(' ').includes(form.elements.namedItem(panel.dataset.when).value);
      for (const input of panel.querySelectorAll('input,select')) input.disabled=panel.hidden;
    }
  };
  form.addEventListener('change',refresh);
  refresh();
}

function applyNutrition(s,data) {
  if (s.fuel?.officialOnly) return null;
  if (!s.fuel) return 'Falta la configuración de nutrición.';
  const mode=data.get('mode');
  if (mode==='keep') return null;
  if (!Object.hasOwn(mealModes,mode)) return 'Elige una opción.';
  const {auto,...cfg}=strategyFor(s.fuel.strategy);
  const strategy=mode==='off'?{...cfg,enabled:false}:{...cfg,enabled:true,mode,auto:true};
  const own=ownMeals(s);
  s.fuel={...s.fuel,strategy,...(own?{tomas:null,hourOn:false}:{})};
  if(own)s.feedMode='smart';
  return null;
}

function applyLogistics(s,data) {
  if(s.fuel?.officialOnly)return null;
  const remove=new Set(data.getAll('remove'));
  const stops=s.wps.filter((w,i)=>w.stepStop!==true||!remove.has(String(i)));
  if(data.get('add')==='yes'){
    const d=Math.round(Number(data.get('distance'))*1000), stop=read(data,'stop');
    if(!(d>0&&d<s.track.distance&&stop))return 'Indica un kilómetro dentro de la ruta y la duración de la parada.';
    if(stops.some(w=>w.stop&&Math.abs(w.d-d)<1))return 'Ya tienes otra parada en este kilómetro.';
    if(stops.length>=1500)return 'La ruta ya tiene 1.500 puntos marcados.';
    stops.push({d,type:'otro',name:'Parada',stop,water:false,stepStop:true});
    stops.sort((a,b)=>a.d-b.d);
  }
  s.wps=stops;
  return null;
}

export function applyEditor(kind,s,data) {
  if(kind==='nutrition')return applyNutrition(s,data);
  if(kind==='logistics')return applyLogistics(s,data);
  const p={...s.pace,ok:{...s.pace.ok}};
  if(manualPace(kind,p)){
    p.intent='custom';
    if(data.has('ftp')){p.ftp=read(data,'ftp');if(!p.ftp)return 'Revisa el FTP.';p.ok.ftp=true;}
    for(const k of ['pFlat','pClimb','pDown']){
      p[k]=read(data,k);
      if(!p[k])return 'Revisa los vatios en llano, subida y bajada.';
      p.ok[k]=true;
    }
  } else if(kind==='rider'){
    p.profile=data.get('profile');
    if(!Object.hasOwn(BIKE_PROFILES,p.profile))return 'Elige un perfil de bicicleta.';
    // Los neumáticos y la postura eran de la otra bici.
    if(p.profile!==s.pace.profile){delete p.tyre;delete p.position;}
    p.terrain=BIKE_PROFILES[p.profile].terrain;
    for(const k of ['ftp','bike','rider']){
      p[k]=read(data,k);
      if(!p[k])return 'Revisa el FTP y los pesos.';
      p.ok[k]=true;
    }
    p.ok.profile=true;
    if(s.bikeChoice?.profile!==p.profile)s.bikeChoice=null;
  } else if(kind==='auto'||kind==='pace'){
    p.intent=data.get('intent');
    if(!Object.hasOwn(INTENTS,p.intent)||p.intent==='custom')return 'Elige un ritmo automático.';
  } else return 'Editor desconocido.';
  delete p.migrated;
  s.pace=p;
  return null;
}
