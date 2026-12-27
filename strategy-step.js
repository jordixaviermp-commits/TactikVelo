// Vista intermedia de Nueva ruta. Los valores proceden del mismo cálculo que Planner.
// El modelo contiene texto ya localizado, no HTML, salvo el cuerpo de las dos ventanas (`engines` y `trust`).
// El perfil se muestrea por distancia.
const escapeText = value => String(value ?? '').replace(/[&<>"']/g, c =>
  ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));

const icons = {
  back: 'm15 6-6 6 6 6', next: 'm9 6 6 6-6 6', check: 'm4 12 5 5L20 6',
  start: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
  rider: 'M9 16a4 4 0 1 1-8 0 4 4 0 1 1 8 0M23 16a4 4 0 1 1-8 0 4 4 0 1 1 8 0M5 16l4-8 4 8H5M13 16l4-8H9L8 5m-2 0h4m9 11L16 4h3',
  weather: 'M6 18a4.5 4.5 0 1 1 1-9 6 6 0 0 1 12 1 4 4 0 0 1-1 8z',
  auto: 'm14 2-11 12h8l-1 8 11-13h-8z',
  manual: 'm15 5 4 4M4 20l5-1L21 7a2 2 0 0 0 0-3l-1-1a2 2 0 0 0-3 0L5 15z',
  save: 'M4 3h13l4 4v14H3V3zM7 3v6h9V3M7 21v-8h10v8',
  pace: 'M3 17h3l4-12 4 14 3-9 2 4h3',
  nutrition: 'M3 3v5a4 4 0 0 0 8 0V3M7 3v18M20 21V3c-4 1-5 7-5 11h5',
  logistics: 'M12 2C10 6 4 11 4 15a8 7 0 0 0 16 0c0-4-6-9-8-13zM8 15q0 3 3 3',
  data: 'm2 7 10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
  scenarios: 'M3 6h7m4 0h7M3 18h3m4 0h11M3 12h12m4 0h2M14 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0M10 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0M19 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  confidence: 'M3 20v-3m6 3v-8m6 8V8m6 12V3',
  warn: 'm10 4-8 14a1.6 1.6 0 0 0 1.5 2h17a1.6 1.6 0 0 0 1.5-2L14 4q-2-3-4 0M12 9v4m0 3v.2',
  info: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v5m0-9v.3'
};

function icon(name, size = 20) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[name]}"/></svg>`;
}

function profileChart(profile, km) {
  if (!profile || profile.length < 2 || !profile.every(Number.isFinite)) {
    return '<p class="ss-no-profile">Perfil de altitud no disponible</p>';
  }
  let low = Infinity, high = -Infinity;
  for (const value of profile) { low = Math.min(low, value); high = Math.max(high, value); }
  const span = Math.max(1, high - low);
  const points = Array.from(profile, (v, i) =>
    (500 * i / (profile.length - 1)).toFixed(1) + ',' + (95 - 84 * (v - low) / span).toFixed(1)).join(' ');
  const end = escapeText(km);
  const distance = Number(String(km).replace(/\.(?=\d{3}(?:[.,]|$))/g, '').replace(',', '.'));
  const axis = distance > 0 && Number.isFinite(distance) ? [.25, .5, .75].map(f =>
    `<span>${(distance * f).toLocaleString('es-ES', { maximumFractionDigits: distance < 10 ? 1 : 0 })}</span>`).join('') : '';
  return `<figure class="ss-profile">
    <svg viewBox="0 0 500 105" preserveAspectRatio="none" role="img"
      aria-label="Perfil de altitud de ${Math.round(low)} a ${Math.round(high)} metros">
      <path d="M0 3V104M125 3V104M250 3V104M375 3V104M500 3V104M0 33H500M0 67H500M0 102H500"
        stroke="var(--muted)" stroke-dasharray="3 4" fill="none" vector-effect="non-scaling-stroke"/>
      <polygon points="0,104 ${points} 500,104" fill="currentColor" fill-opacity=".12"/>
      <polyline points="${points}" fill="none" stroke="currentColor" stroke-width="2"
        stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
    </svg>
    <figcaption><span>0</span>${axis}<span>${end} km</span></figcaption>
  </figure>`;
}

function metric(title, value, unit = '') {
  const unknown = value == null || value === '' || value === '—';
  return `<div><dt>${title}</dt><dd class="tv-value">${unknown ? '—' : escapeText(value)}${unit && !unknown ? ' <small>' + unit + '</small>' : ''}</dd></div>`;
}

function routeCard(m) {
  return `<section class="ss-route">
    <div class="ss-route-title"><h3 class="tv-title">${escapeText(m.name)}</h3>
      ${m.format ? `<span>${icon('check', 15)}${escapeText(m.format)}</span>` : ''}
    </div>
    <dl class="ss-metrics">${metric('Distancia', m.km, 'km')}${metric('Desnivel', m.ascent, 'm+')}${metric('Puertos', m.climbs, Number(m.climbs) === 1 ? 'puerto' : 'puertos')}</dl>
    ${profileChart(m.profile, m.km)}
  </section>`;
}

const modeQuestion = '¿Qué quieres planificar?';
const modes = [
  ['sencilla', 'Sencilla', 'Tiempo, ritmo y potencia'],
  ['rapida', 'Rápida', 'Añade nutrición y bidones'],
  ['completa', 'Completa', 'Añade fuentes y paradas']
];

function choices(label, options, selected, withIcon = false) {
  return `<div class="ss-choices" role="group" aria-label="${label}">${options.map(([key, title, adds]) =>
    `<button type="button" class="tv-action ${key === selected ? 'is-navy' : ''}" data-act="step-${key}"
      aria-pressed="${key === selected}">${withIcon ? icon(key, 17) : ''}${adds ? `<span>${options === modes && key === selected ? icon('check', 14) : ''}${title}<small>${adds}</small></span>` : title}</button>`).join('')}</div>`;
}

function rowText(key, label, detail, side, tone) {
  return `${icon(key)}
    <span class="ss-row-text"><span class="tv-label">${label}</span>
      ${side ? `<span class="ss-side ${tone}">${key === 'data' && tone === 'ss-ok' ? icon('check', 16) : ''}${escapeText(side)}</span>` : ''}
      ${detail ? `<span class="tv-meta">${escapeText(detail)}</span>` : ''}
    </span>${icon('next', 16)}`;
}
function row(key, label, detail = '', side = '', tone = '') {
  return `<button type="button" class="tv-row" data-act="step-${key}">
    ${rowText(key, label, detail, side, tone)}
  </button>`;
}
/** Ventana que se abre en la propia página. Cerrada es una fila más. `body` ya viene compuesto. */
function fold(key, label, { detail = '', side = '', tone = '', open = false, body = '' } = {}) {
  return `<details class="ss-fold" data-sec="step-${key}"${open ? ' open' : ''}>
    <summary class="tv-row">${rowText(key, label, detail, side, tone)}</summary>
    <div class="precision-body">${body}</div>
  </details>`;
}

function watts(power) {
  const values = /^(\d+)\s*\/\s*(\d+)\s*\/\s*(\d+)\s*W$/.exec(power);
  return values ? `Llano ${values[1]} W · Subida ${values[2]} W · Bajada ${values[3]} W` : power;
}

function preference(key,label,detail,checked,available=true){
  return `<label><input type="checkbox" data-step-preference="${key}"${checked?' checked':''}${available?'':' disabled'}><span>${label}${detail?`<small class="tv-meta">${escapeText(detail)}</small>`:''}</span></label>`;
}
function settings(m, mode) {
  const confidence = String(m.confidence || '—').toLowerCase();
  const trust = { side: confidence[0].toUpperCase() + confidence.slice(1), tone: confidence === 'alta' ? 'ss-ok' : 'ss-warn' };
  return `<div class="tv-panel ss-mode">
    ${m.editing?`<div class="ss-which"><h3 class="tv-label">Qué quieres hacer</h3>
      ${choices('Qué quieres hacer', [['keep','Actualizar esta','Conserva tus cambios'], ['fresh','Crear otra de cero','La de ahora se guarda']], m.fresh ? 'fresh' : 'keep')}
      ${m.fresh?`<p class="tv-meta" role="status">Se quitan tus paradas, tomas, bidones, vatios y horarios. Siguen la ruta, la bici, la intensidad y la salida. «${escapeText(m.currentName)}» queda en Mis estrategias.</p>`:''}
    </div>`:''}
    <h3 class="tv-label">${modeQuestion} <button type="button" class="info-trigger" data-act="view-info" aria-haspopup="dialog" aria-label="Explicación de los tres modos">i</button></h3>
    ${choices(modeQuestion, modes, mode[0])}
    <div class="ss-method"><h3 class="tv-label">Planificación</h3>
      ${choices('Planificación', [['auto','Automática'], ['manual','Personalizada']], m.manual ? 'manual' : 'auto', true)}
    </div>
    ${m.manual?`<div class="tv-check-group ss-preferences" role="group" aria-label="Preferencias que se aplican">
      ${preference('pace','Fijar FTP y ritmo',m.fixedPace?watts(m.power):'',m.fixedPace)}
      ${mode[0]!=='sencilla'&&!m.official?preference('bottle','Usar mis bidones',m.bottleLabel||'Configura en Mi perfil → Mi comida y bebida',m.fixedBottle,m.bottleAvailable)+
        preference('food','Usar mis alimentos',m.foodLabel||'Configura en Mi perfil → Mi comida y bebida',m.fixedFood,m.foodAvailable):''}
    </div>`:''}
  </div>
  <div class="tv-panel">
    ${fold('scenarios', 'Elegir motor', { side: m.scenario, ...m.engines })}
    ${row('pace', 'Ritmo y potencia', watts(m.power), m.pace)}
    ${mode[0] !== 'sencilla' ? row('nutrition', 'Avisos de comida', m.nutrition, m.meals) : ''}
    ${mode[0] === 'completa' ? row('logistics', 'Paradas y servicios', m.logistics) : ''}
    ${row('data', 'Datos y buscadores', 'OpenStreetMap · Open-Meteo · IGN', m.total ? m.ready + '/' + m.total : '', m.ready === m.total ? 'ss-ok' : '')}
    ${fold('confidence', 'Confianza', { ...trust, ...m.trust })}
  </div>`;
}

function actions(m) {
  const label = m.editing && !m.fresh ? 'Actualizar estrategia' : 'Crear estrategia';
  const tone = ['ok','info','warn','error'].includes(m.noticeTone) ? m.noticeTone : 'info';
  const noticeIcon = tone === 'ok' ? 'check' : tone === 'info' ? 'info' : 'warn';
  return `<div class="tv-panel ss-dock">
    ${m.notice ? `<button type="button" data-act="step-notice" class="tv-notice is-${tone}">
       ${icon(noticeIcon, 18)}<span aria-live="polite">${escapeText(m.notice)}</span><b>Revisar</b>${icon('next', 16)}
    </button>` : ''}
    ${m.delta ? `<p class="tv-meta" role="status">${escapeText(m.delta)}</p>` : ''}
    ${m.breakdown ? `<p class="tv-meta ss-breakdown">${escapeText(m.breakdown)}</p>` : ''}
    <div class="ss-footer">
      <dl aria-live="polite" aria-atomic="true">${metric('Duración', m.duration)}${metric('Llegada', m.arrival)}${m.work ? metric('Trabajo previsto', m.work) : ''}</dl>
      <button type="button" data-act="step-create" class="tv-action${m.disabled ? '' : ' is-primary'}"${m.disabled ? ' disabled' : ''}>
        ${icon('auto', 18)}${label}
      </button>
    </div>
  </div>`;
}

export function strategyStepHtml(model) {
  const mode = modes.find(([key]) => key === model.view) || modes[0];
  const back = model.editing ? 'Cancelar edición' : 'Volver a Nueva ruta';
  return `<div class="tv-ui strategy-step">
    <div class="ss-head">
      <button type="button" class="tv-action" data-act="step-back" aria-label="${back}" title="${back}">${icon('back')}</button>
      <h2 class="tv-title" id="strategy-step-title" tabindex="-1">${model.fresh ? 'Crea otra estrategia' : model.editing ? 'Actualiza tu estrategia' : 'Vamos a crear tu TactikVelo'}</h2>
    </div>
    <div class="ss-layout">
      <div class="ss-overview">
        ${routeCard(model)}
        <div class="tv-panel ss-facts">
          ${row('start', 'Salida', model.start)}
          ${row('rider', 'Ciclista y bici', model.rider)}
          ${row('weather', 'Previsión', model.weatherBrief ?? model.weather)}
        </div>
      </div>
      <div class="ss-config">${settings(model, mode)}</div>
    </div>
    ${actions(model)}
  </div>`;
}
