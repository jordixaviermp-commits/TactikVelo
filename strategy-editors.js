// Campos del paso de estrategia. Solo se escribe en la copia de trabajo y
// después de validar el formulario entero. No se toca el perfil del garaje.
import { BIKE_PROFILES, INTENTS, paceWatts, workRanges, timeAt, distAtTime } from './logic.js';
import { strategyFor } from './work-settings.js';

const escape = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const km = d => (Math.round(d) / 1000).toLocaleString('es-ES', { maximumFractionDigits: 3, useGrouping: false });
const manualPace = (kind,p) => kind==='manual'||(kind==='pace'&&['custom','manual'].includes(p.intent));
const note = s => `<p class="step-note">${s}</p>`;
const group = (...fields) => `<div class="step-fields">${fields.join('')}</div>`;
const when = (key, values, fields) => `<div data-when="${key}" data-options="${values}">${fields}</div>`;
const limits = {
  ...workRanges, pFlat:[60,500], pClimb:[60,600], pDown:[20,400], ftp:[80,600],
  rider:[30,150,'any'], bike:[5,30,'any'], gph:[1,200], count:[1,6], ml:[100,3000], stop:[1,180]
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

function nutritionHtml(s) {
  const f = s.fuel || {}, cfg = strategyFor(f.strategy);
  if (f.officialOnly) return note('Solo avituallamientos oficiales. Los objetivos y la capacidad se conservan y se editan en Paradas del Planner.');
  const pinned = !!f.tomas || f.hourOn || s.feedMode==='manual';
  const mode = pinned ? 'keep' : cfg.enabled ? cfg.mode : 'off';
  const bottles = (f.bottles||[]).filter(b => !b.pick);
  const fields = (keys, labels) => group(...keys.map((k,i)=>field(k,labels[i],cfg[k])));
  const times = s.tlSlow || s.tl;
  const kms = (f.tomas||[]).map(t => km(t.stepDistance ?? distAtTime(s.track.points,times.t,t.ms)));
  const methods = {off:'Horario del plan', kj:'Por kJ', time:'Por tiempo', adaptive:'Adaptativa', manual:'Manual por kilómetro'};
  if (pinned) methods.keep='Conservar mi horario personalizado';
  return menu('mode','Avisos de comida',mode,methods) +
    when('mode','kj adaptive',fields(['firstKj','everyKj'],['Primera · kJ','Cada · kJ'])+
      field('backupMin','Intervalo máximo · min',cfg.backupMin)) +
    when('mode','adaptive',note('Se usa el menor de los dos intervalos de tiempo como límite adicional.')) +
    when('mode','kj',note('Los minutos sirven de respaldo si falta potencia.')) +
    when('mode','time kj adaptive',fields(['firstMin','everyMin'],['Primera · min','Cada · min'])) +
    (pinned ? when('mode','off kj time adaptive',
      '<label class="step-check"><input type="checkbox" name="replaceMeals"> Sustituir mis tomas personalizadas y volver al reparto automático</label>') : '') +
    when('mode','manual',`<label class="step-label">Kilómetros de las tomas<input name="meals" type="text" required value="${escape(kms.join(' '))}" placeholder="12 24,5 38"></label>`+
      note('Separa los kilómetros por espacios. Se conservan los alimentos en orden. Asigna los de las tomas nuevas en el Planner.')) +
    field('gph','Objetivo de hidratos · g/h',s.gph) +
    menu('bottleMode','Bidones de salida','keep',{keep:f.bottlesMode==='smart'?'Conservar cálculo automático':'Conservar mis bidones',fixed:'Fijar cantidad y volumen'}) +
    when('bottleMode','fixed',group(field('count','Bidones',Math.min(6,bottles.length||2)),
      field('ml','Cada uno · ml',bottles[0]?.ml||600)) +
      note('Se conserva el contenido de los bidones que mantengas. Los nuevos llevan '+(f.habits?.bottleHc!=null?f.habits.bottleHc+' g de hidratos.':'agua.')+' Las recogidas no cambian.'));
}

function logisticsHtml(s) {
  const official = s.fuel?.officialOnly;
  const stops = s.wps.flatMap((w,i) => {
    if (!w.stop || (official && (w.type!=='oficial'||w.poi))) return [];
    const label = `Km ${km(w.d)} · ${escape(w.name||'Parada')} · ${escape(w.stop)} min`;
    return w.stepStop===true&&!official
      ? `<label class="step-check"><input type="checkbox" name="remove" value="${i}"> Quitar · ${label}</label>`
      : note(label);
  }).join('');
  if (official) return note('Solo se incluyen paradas oficiales. Puedes modificarlas desde el Planner.')+stops;
  return (stops||note('Sin paradas fijadas.'))+
    menu('add','Nueva parada','no',{no:'No añadir',yes:'Añadir una parada'})+
    when('add','yes',group(
      '<label class="step-label">Kilómetro<input name="distance" type="number" step="0.001" min="0.001" inputmode="decimal" required></label>',
      field('stop','Duración · min',s.pace.stopMin||10))+
      note('Solo se suma el tiempo de parada. El agua y los servicios se revisan aparte.'));
}

export function editorHtml(kind,s) {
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
  if (kind==='nutrition') return nutritionHtml(s);
  if (kind==='logistics') return logisticsHtml(s);
  return '';
}

export function bindEditor(kind,form) {
  if (kind!=='nutrition'&&kind!=='logistics') return;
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
  const f={...s.fuel}, mode=data.get('mode'), cfg=strategyFor(f.strategy), gph=read(data,'gph');
  let feedMode=s.feedMode;
  if (!gph) return 'Revisa el objetivo de hidratos.';
  if (mode==='manual') {
    const list=String(data.get('meals')||'').trim().split(/\s+/);
    const ds=list.map(t=>/^\d+(?:[.,]\d{1,3})?$/.test(t)?Math.round(Number(t.replace(',','.'))*1000):NaN);
    if(ds.length>1500||ds.some((d,i)=>!(d>0&&d<s.track.distance)||i&&d<=ds[i-1]))
      return 'Introduce kilómetros crecientes dentro del recorrido, separados por espacios.';
    if(f.tomas?.length>ds.length) return 'Para quitar tomas con su contenido, edítalas primero en el Planner.';
    const timeline=s.tlSlow||s.tl;
    f.tomas=ds.map((d,i)=>({...f.tomas?.[i],stepDistance:d,ms:timeAt(s.track.points,timeline.t,d),items:f.tomas?.[i]?.items||[]}));
    f.strategy={...cfg,enabled:false};
  } else if(mode!=='keep') {
    if(!['kj','time','adaptive','off'].includes(mode))return 'Elige un método de aviso.';
    if(f.tomas||f.hourOn||feedMode==='manual'){
      if(!data.has('replaceMeals'))return 'Confirma si deseas sustituir el horario personalizado.';
      f.tomas=null;f.hourOn=false;feedMode='smart';
    }
    cfg.enabled=mode!=='off';
    if(cfg.enabled) {
      cfg.mode=mode;
      const keys=['firstMin','everyMin'];
      if(mode!=='time')keys.push('firstKj','everyKj','backupMin');
      for(const k of keys){
        cfg[k]=read(data,k);
        if(!cfg[k])return 'Revisa los intervalos de los avisos.';
      }
    }
    f.strategy=cfg;
  }
  if(data.get('bottleMode')==='fixed') {
    const count=read(data,'count'),ml=read(data,'ml');
    if(!count||!ml)return 'Revisa la cantidad y el volumen de los bidones.';
    const filled=(f.bottles||[]).filter(b=>!b.pick),picks=(f.bottles||[]).filter(b=>b.pick);
    if(count+picks.length>50)return 'Hay demasiados bidones entre la salida y las recogidas.';
    f.bottles=[...Array.from({length:count},(_,i)=>({...filled[i]||{hc:f.habits?.bottleHc??0,na:0},ml,auto:false})),...picks];
    f.bottlesMode='manual';
    f.holders=Math.max(f.holders||0,count);
  }
  if(gph!==s.gph)s.gphAuto=false; // objetivo propio: deja de seguir la intensidad
  Object.assign(s,{gph,feedMode,fuel:f});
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
