import { workRanges as ranges } from './logic.js';
// Preferencias del ciclista. El objetivo total y la reserva pertenecen a la ruta.
export const defaults = Object.freeze({enabled:false,mode:'kj',firstKj:240,everyKj:300,
  firstMin:25,everyMin:30,backupMin:35,budget:0,reserve:0,live:false});
export const mealModes = Object.freeze({kj:'Por kilojulios',adaptive:'Adaptativa',time:'Por tiempo',off:'Según el terreno'});
// Una ruta nueva reparte la comida según el gasto: con el desnivel al principio, las tomas también se adelantan.
export const firstChoice = () => ({...defaults,enabled:true,mode:'kj',auto:true});
// `auto`: solo se ha elegido la modalidad y el motor calcula los intervalos.
export function strategyFor(value) {
  const result = {...defaults};
  // Evitar que una preferencia incompleta recibida por copia active avisos nuevos.
  if (!value || !['kj','time','adaptive'].includes(value.mode)) return result;
  result.mode=value.mode;
  result.enabled=value.enabled===true;
  result.live=value.live===true;
  if (value.auto===true) result.auto=true;
  if ([1,2].includes(value.drinkPortion)) { result.drinkPortion=value.drinkPortion; result.drinkDisplay=value.drinkDisplay===true; }
  for (const [k,[min,max]] of Object.entries(ranges)) {
    const n=value[k];
    if (Number.isInteger(n) && n>=min && n<=max) result[k]=n;
    else {result.live=result.enabled=false;delete result.drinkPortion;delete result.drinkDisplay;}
  }
  return result;
}

export function workPreference(value) {
  return {...strategyFor(value),budget:0,reserve:0};
}

export function cadenceText(c) {
  if(!c.enabled) return 'Horario del plan';
  const byTime=c.mode==='time';
  const [first,every,unit]=byTime?[c.firstMin,c.everyMin,' min']:[c.firstKj,c.everyKj,' kJ'];
  if(first===every)return (c.mode==='adaptive'?'Adaptativa · cada ':'Cada ')+every+unit;
  return (c.mode==='adaptive'?'Adaptativa · ':'')+'Primera a '+(byTime?c.firstMin+' min':c.firstKj+' kJ')+' · cada '+(byTime?c.everyMin+' min':c.everyKj+' kJ');
}

export function workForm(c,terrain,total,hasClimb,hasFood) {
  const sport=terrain==='mtb'?'MTB':terrain==='gravel'?'gravel':'carretera';
  const field=(k,title,placeholder='')=> {
    const [min,max]=ranges[k];
    return `<label>${title}<input type="number" inputmode="numeric" name="${k}" value="${c[k]||''}" min="${min}" max="${max}" step="1" placeholder="${placeholder}" ${min?'required':''}></label>`;
  };
  return `<form id="wk-form" class="dlg wk-form">
    <h3>Estrategia nutricional <button type="button" class="linkbtn" data-act="close" aria-label="Cerrar">✕</button></h3>
    <p class="wk-total">${total==null?'Sin potencia prevista':Math.round(total)+' kJ previstos'} · ${sport}</p>
    <fieldset><legend>Avisos de comida</legend>
      <div class="wk-choice">${[['time','Por tiempo'],['kj','Por kJ'],['adaptive','Adaptativa'],['off','Del plan']].map(([value,label])=>
        `<label><input type="radio" name="mode" value="${value}" ${(c.enabled?c.mode:'off')===value?'checked':''}><span>${label}</span></label>`
      ).join('')}</div>
      <div data-wk="kj adaptive"><p>Con más potencia alcanzarás antes el aviso. Se dejan al menos 10 minutos entre avisos por kJ y se pueden aplazar en tramos complicados.</p>
        <div class="wk-fields">${field('firstKj','Primera · kJ')}${field('everyKj','Cada · kJ')}</div>
        ${field('backupMin','Tiempo máximo entre avisos · min')}
      </div>
      <div data-wk="off"><p>Conserva las horas y los puntos de comida de tu planificación.</p></div>
      <div data-wk="time kj adaptive">
        <p data-wk="time">Cuenta los minutos en marcha. El trabajo en kJ sigue visible.</p>
        <p data-wk="adaptive">Combina el intervalo de trabajo con el intervalo normal por tiempo como límite adicional y coordina los avisos previstos de bebida con los de comida. Conserva el inventario configurado.</p>
        <p data-wk="kj adaptive">Si falla el potenciómetro, el reloj usa estos intervalos sin superar el límite anterior.</p>
        <div class="wk-fields">${field('firstMin','Primera · min')}${field('everyMin','Cada · min')}</div>
      </div>
      <output class="wk-preview" aria-live="polite"></output>
      <p>En carrera, los avisos avanzan automáticamente. No requieren confirmación ni acreditan lo que hayas comido o bebido.</p>
      <p>${hasFood?'Se mantienen las cantidades, las tomas manuales y las paradas fijas.':'Sin tomas previstas. Puedes guardar tu preferencia para cuando prepares la comida.'}</p>
    </fieldset>
    <fieldset><legend>Recordatorios de bebida</legend>
      <label>Fracción del bidón de tu plan<select name="drinkPortion"><option value="0" ${!c.drinkPortion?'selected':''}>Sin recordatorios adicionales</option><option value="1" ${c.drinkPortion===1?'selected':''}>¼ de bidón</option><option value="2" ${c.drinkPortion===2?'selected':''}>½ bidón</option></select></label>
      <p>Se reparten según tus bidones y ritmo de bebida ya configurados. Son recordatorios orientativos; no miden cuánto has bebido ni cambian el volumen previsto.</p>
      <label class="wk-check"><input name="drinkDisplay" type="checkbox" ${c.drinkDisplay?'checked':''}> Separar la bebida de las recargas en Race Display (requiere v56 compatible)</label>
      <p>El FIT y la pantalla llevan los mismos puntos de bebida. Sin la casilla, la pantalla los muestra como «Agua», junto con las recargas.</p>
    </fieldset>
    <fieldset><legend>Objetivo de trabajo</legend>
      <div class="wk-fields">${field('budget','Total · kJ','Automático')}${hasClimb?field('reserve','Última subida · kJ','Automático'):''}</div>
      <p>La reserva forma parte del total. Deja los campos vacíos para usar la estimación de la ruta.</p>
    </fieldset>
    <label class="wk-check"><input name="live" type="checkbox" ${c.live?'checked':''}>Incluir los kJ previstos en Race Display</label>
    <p>Requiere Race Display v53 o posterior. El FIT lleva siempre todos los avisos; la pantalla muestra la distancia a esos mismos puntos. Los avisos del Garmin siguen el km previsto y no cambian con tu esfuerzo real.</p>
    <label class="wk-check"><input type="checkbox" name="remember">Recordar avisos y versión del Garmin para nuevas rutas de ${sport} en este dispositivo</label>
    <button class="btn primary block" type="submit">Aplicar a esta ruta</button>
  </form>`;
}

export function bindWorkForm(form,original,apply,preview) {
  const update=()=>{
    const mode=form.elements.mode.value;
    form.elements.drinkDisplay.disabled=!Number(form.elements.drinkPortion.value);
    for(const panel of form.querySelectorAll('[data-wk]')) {
      panel.hidden=!panel.dataset.wk.split(' ').includes(mode);
      for(const field of panel.querySelectorAll('input')) field.disabled=panel.hidden;
    }
  };
  const read=()=>{
    const mode=form.elements.mode.value;
    const c={...original,enabled:mode!=='off',mode:mode==='off'?original.mode:mode,live:form.elements.live.checked};
    delete c.drinkPortion;delete c.drinkDisplay;
    const portion=Number(form.elements.drinkPortion.value);
    if(portion){c.drinkPortion=portion;c.drinkDisplay=form.elements.drinkDisplay.checked;}
    for (const k of Object.keys(ranges)) {
      const field=form.elements[k];
      if(field && !field.disabled) c[k]=Number(field.value);
    }
    // Tocar un intervalo o la modalidad en el Planner deja los avisos en manos del ciclista.
    if(c.mode!==original.mode||c.enabled!==original.enabled||['firstKj','everyKj','firstMin','everyMin','backupMin'].some(k=>c[k]!==original[k]))delete c.auto;
    return strategyFor(c);
  };
  const refresh=()=>{
    update();
    form.querySelector('output').textContent=form.checkValidity()?preview(read()):'Revisa los intervalos.';
  };
  form.addEventListener('input',refresh);
  refresh();
  form.onsubmit=e=>{
    e.preventDefault();
    apply(read(),form.elements.remember.checked);
  };
}
