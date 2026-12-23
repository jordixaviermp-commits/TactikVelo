// Motor Opus 5.6 en el Planner. La vista previa, el plan activo y la referencia guardada
// comparten el mismo estudio. Elegir el motor es responsabilidad del Planner.
import { rideLoad } from './logic.js';
import { motionStudy, motionShare, motionGround, motionKinds, COMPANY, isRoad } from './motion-engine.js';
import { motionLearning, motionTotals } from './motion-learning.js';
import { clock, delta } from './analytics.js';

const NAMES={motion:'Motor Opus 5.6',road:'Motor Carretera'};
const studies={motion:new WeakMap(),road:new WeakMap()}, NONE=[]; // la misma lista vacía, para que la caché la reconozca
const km=d=>(d/1000).toLocaleString('es-ES',{maximumFractionDigits:1});
const n=x=>Math.round(x).toLocaleString('es-ES');
const percent=x=>(x>0?'+':x<0?'−':'')+Math.abs(x*100).toLocaleString('es-ES',{minimumFractionDigits:1,maximumFractionDigits:1})+' %';
const minutes=ms=>{const m=Math.round(ms/60000);return m?(m>0?'+':'−')+Math.abs(m)+' min':Math.abs(ms)<1000?'sin efecto':'menos de 1 min';};

/** Con quién se rueda, para el Motor Carretera. Pertenece a la ruta, como la dificultad de los senderos en MTB. */
export function companySelector(pace,active) {
  if(!isRoad(pace))return '';
  const selected=COMPANY[pace.company]?pace.company:'solo';
  return `<div data-road-company ${active?'':'hidden'}>
    <label class="step-label">Vas a rodar
      <select name="company" aria-describedby="road-company-hint">${Object.entries(COMPANY).map(([key,{label}])=>
        `<option value="${key}"${key===selected?' selected':''}>${label}</option>`).join('')}</select>
    </label>
    <p class="step-note" id="road-company-hint">A rueda se va más rápido con los mismos vatios. Es una estimación media: el margen de llegada se amplía.</p>
  </div>`;
}
export function withCompany(pace,choice) {
  const next=isRoad(pace)&&choice!=='solo'&&Object.hasOwn(COMPANY,choice)?choice:undefined;
  if(next===pace.company)return pace;
  const {company,...rest}=pace;
  return next?{...rest,company:next}:rest;
}

/**
 * Estudio del Motor Opus 5.6 para la ruta abierta, o del Motor Carretera con `engine:'road'`. `tl` es siempre el horario central: aporta las paradas y hace
 * de clave de la caché. `deps`: valores que obligan a recalcular (firme consultado y preferencias).
 */
export function parallelMotion({track,tl,pace,start,surfaces,ground,samples,response,rides=NONE,deps=NONE,engine='motion'}) {
  if(!track||!tl||!pace||engine==='road'&&!isRoad(pace))return null;
  const key=[pace,start,samples,response,rides,...deps],cached=studies[engine].get(tl);
  if(cached&&cached.key.length===key.length&&cached.key.every((v,i)=>v===key[i]))return cached.study;
  const learning=motionLearning(rides,pace,{before:Math.min(start,Date.now()),ms:tl.moving});
  const study=motionStudy({points:track.points,pace,stops:tl.t.dw||[],surfaces:surfaces(),ground:ground(),samples,response,start,
    hasEle:track.hasEle,noise:track.quality?.noise,learning,road:engine==='road'});
  if(study){
    study.engine=engine;
    study.learning=learning;
    study.base=tl;
    study.load=rideLoad(study.timeline.seg,pace.ftp);
    study.baseLoad=rideLoad(tl.seg,pace.ftp);
    study.manual=pace.intent==='custom';
  }
  studies[engine].set(tl,{key,study});
  return study;
}

/** Lo que han enseñado tus salidas, en una frase por tipo de pendiente. */
export function learningText(learning) {
  const lines=new Map();
  for(const {kind,what,factor} of learning?.changes||[]){
    const change=(factor>1?'+':'−')+n(Math.abs(factor-1)*100)+' % de ';
    const text=change+(what==='watts'?'vatios':'tiempo'+(learning.power?' a igual esfuerzo':''));
    lines.set(kind,[...(lines.get(kind)||[]),text]);
  }
  return [...lines].map(([kind,parts])=>motionKinds[kind]+': '+parts.join(' y '));
}

/** Aviso cuando el ajuste llega al tope: lo normal es que un dato del perfil no sea correcto. */
export function learningNotice(learning) {
  return learning?.capped?'El ajuste ha llegado a su tope del 10 %. Revisa tu FTP y el peso de ciclista y bici.':'';
}

/** Margen de llegada con la duda del viento. Los dos errores son independientes: no se suman enteros. */
export function arrivalMargin(study,doubt) {
  return doubt?Math.hypot(study.margin,doubt.ms):study.margin;
}
function doubtText(doubt) {
  if(!doubt)return '';
  const size=doubt.ms<60000?'menos de 1 min':'±'+n(doubt.ms/60000)+' min';
  return `<small>Duda del viento: ${size}, según ${doubt.count?doubt.count+' previsiones':'los días que faltan'}.</small>`;
}

export function motionPanel(study,{active=false,arrival,open,detailed=true,searching=false,doubt=null}={}) {
  if(!study)return '';
  const name=NAMES[study.engine]||NAMES.motion;
  const {base,timeline,baseLoad,load,learning}=study,margin=arrivalMargin(study,doubt);
  const diff=timeline.total-base.total,cost=study.cost??=study.effects();
  const stat=(label,a,b)=>`<tr><th scope="row">${label}</th><td class="num">${a}</td><td class="num">${b}</td></tr>`;
  const effects=['Viento: '+(cost.wind===null?'sin previsión':minutes(cost.wind)),
    'Firme: '+(study.coverage>0?minutes(cost.ground):'sin datos'),'Curvas y frenadas: '+minutes(cost.bends),
    ...(cost.company===null?[]:[study.company.label+': '+minutes(cost.company)])];
  const ground=motionGround(study),known=ground.filter(g=>g.metres>=100).slice(0,6);
  const changes=learningText(learning),notice=learningNotice(learning);
  return `<details class="planner-detail" data-sec="motion-study" ${open?'open':''}>
    <summary><b>${name} · en prueba</b><small class="planner-note">${arrival(timeline.total)} · margen ±${n(margin/60000)} min</small><span>Detalles</span></summary>
    <div class="precision-body">
      <table class="precision-table"><thead><tr><th>Estimación</th><th>Central</th><th>${name.replace('Opus ','Opus&nbsp;')}</th></tr></thead><tbody>
      ${stat('Duración',clock(base.total),clock(timeline.total))}
      ${stat('Llegada',arrival(base.total),arrival(timeline.total))}
      ${stat('Trabajo',n(baseLoad.kJ)+' kJ',n(load.kJ)+' kJ')}
      ${stat('Potencia NP',n(baseLoad.np)+' W',n(load.np)+' W')}
      </tbody></table>
      <p class="hint">${Math.round(diff/1000)===0?'Misma duración que el central':delta(diff)+' frente al central'}. ${active?'Motor activo para esta estrategia.':'Puedes elegirlo como motor de la estrategia.'}</p>
      <button type="button" class="btn block" data-act="step-engine">${active?'Cambiar motor':'Elegir motor de estrategia'}</button>
      <div class="precision-choice" data-motion-effects><b>Qué suma o resta tiempo</b>
        ${effects.map(x=>`<small>${x}</small>`).join('')}
        <b>Llegada entre ${arrival(timeline.total-margin)} y ${arrival(timeline.total+margin)}</b>
        ${doubtText(doubt)}
        <small>Margen orientativo según las salidas de validación. Las paradas imprevistas van aparte.</small></div>
      <details class="planner-detail"><summary><b>Ritmo por pendiente</b><small class="planner-note">Subidas, llano y bajadas</small><span>Detalles</span></summary>
      <table class="precision-table"><thead><tr><th>Terreno</th><th>Marcha</th><th>Media</th></tr></thead><tbody>
      ${motionShare(study).map(r=>stat(r.label+' · '+km(r.metres)+' km',clock(r.ms),n(r.watts)+' W<br>'+r.kmh.toLocaleString('es-ES',{maximumFractionDigits:1})+' km/h')).join('')}</tbody></table>
      <p class="hint">${study.manual?'Se respetan tus vatios. Solo se superan en rampas donde no bastan para mantener el equilibrio (5 km/h).':'Los vatios del plan se reparten como se pedalea de verdad: más en las rampas y menos en los falsos llanos.'}</p></details>
      <details class="planner-detail"><summary><b>Firme utilizado</b><small class="planner-note">${n(study.coverage*100)} % identificado</small><span>Detalles</span></summary>
      <ul class="precision-sectors">${known.map(g=>`<li>${g.label} · ${km(g.metres)} km</li>`).join('')}</ul>
      ${searching?'<p class="hint">Buscando el firme en OpenStreetMap.</p>':detailed?'':`<p class="hint">El firme guardado de esta ruta solo distingue carretera, pista y sendero. Actualízalo para usar el estado de cada pista.</p>
      <button type="button" class="btn small" data-act="surf-reload">Actualizar firme</button>`}</details>
      <details class="planner-detail"><summary><b>Tu ajuste personal</b><small class="planner-note">${learning?learning.n+(learning.n===1?' salida incluida':' salidas incluidas'):'Sin salidas incluidas'}</small><span>Detalles</span></summary>
      ${changes.length?`<ul class="precision-sectors">${changes.map(c=>`<li>${c}</li>`).join('')}</ul>`:`<p class="hint">${learning?'Tus salidas coinciden con la previsión. No hace falta ajustar nada.':'Guarda la referencia antes de salir e incluye la salida en Analytics para que el motor aprenda de ti.'}</p>`}
      ${notice?`<p class="warn">${notice}</p>`:''}
      <p class="hint">Con potenciómetro separa los vatios que das del tiempo que tardas con ellos. Sin él solo ajusta el tiempo.</p></details>
    </div></details>`;
}

/** Comparación de una salida ya hecha: tiempo real frente a los dos motores en los mismos metros. */
export function motionReport(m) {
  if(!m)return '';
  const name=NAMES[m.engine]||NAMES.motion,t=motionTotals(m),row=(label,a,b)=>`<tr><th scope="row">${label}</th><td class="num">${a}</td><td class="num">${b}</td></tr>`;
  const error=ms=>percent(ms/t.real-1);
  return `<details class="planner-detail" data-motion-report>
    <summary><b>${name} · en prueba</b><small class="planner-note">${km(t.distance)} km comparables · error ${error(t.motion)}</small><span>Detalles</span></summary>
    <div class="precision-body">
      <table class="precision-table"><thead><tr><th>Estimación</th><th>Marcha</th><th>Error</th></tr></thead><tbody>
      ${row('Real',clock(t.real),'—')}${row(name,clock(t.motion),error(t.motion))}${row('Central sin ajustes',clock(t.central),error(t.central))}</tbody></table>
      <table class="precision-table"><thead><tr><th>Terreno</th><th>Previsto</th><th>Real</th></tr></thead><tbody>
      ${m.rows.map(r=>row(motionKinds[r.kind]+' · '+km(r.distance)+' km',clock(r.predictedMs),clock(r.realMs))).join('')}</tbody></table>
      <p class="hint">Mismos metros y sin paradas. Si incluyes la salida en Calibrar, el motor aprende de ella.</p>
    </div></details>`;
}
