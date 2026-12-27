// Panel privado. Las acciones de la web y los registros del servicio son series independientes.
const channels = new Map([
  ['todos', 'Todos los orígenes'],
  ['garmin', 'Enlace de Connect IQ'],
  ['anterior', 'Enlace anterior'],
  ['directo', 'Otras entradas']
]);
const periods = [1, 7, 30];
const dayMs = 86400000;
const number = new Intl.NumberFormat('es-ES', {useGrouping: 'always'});
const shortDate = new Intl.DateTimeFormat('es-ES', {timeZone:'UTC', day:'numeric', month:'short'});
const fullDate = new Intl.DateTimeFormat('es-ES', {timeZone:'UTC', day:'numeric', month:'short', year:'numeric'});

function count(value) {
  if (!Number.isSafeInteger(value) || value < 0) throw new Error('Conteo no válido');
  return value;
}

// El servidor ya ha aplicado la hora de Madrid. Operar sobre fechas civiles
// evita sumar o perder un día al cambiar de hora o abrir el panel en otro país.
function dateMs(day) {
  const ms = Date.parse(day + 'T00:00:00Z');
  if (typeof day !== 'string' || !Number.isFinite(ms) || new Date(ms).toISOString().slice(0,10) !== day)
    throw new Error('Fecha no válida');
  return ms;
}

export function usageSummary(data, period = 7, origin = 'todos') {
  if (!periods.includes(period) || !channels.has(origin)) throw new Error('Filtro no válido');
  const end = dateMs(data.today);
  const since = dateMs(data.since);
  if (since > end || !Array.isArray(data.rows)) throw new Error('Periodo no válido');
  const first = Math.max(since, end - (period - 1) * dayMs);
  const days = Array.from({length: 1 + (end - first) / dayMs}, (_,i) => ({
    day: new Date(first + i * dayMs).toISOString().slice(0,10), visita: 0, vuelta: 0
  }));
  const web = {visita:0, vuelta:0, demo:0, ruta:0, estrategia:0, error_envio:0};
  const service = {alta:0, vinculo:0, envio:0, recibido:0};
  const current = {
    accounts: count(data.accounts), linked: count(data.linked),
    pending: count(data.pending), saved: count(data.saved)
  };
  for (const {day, channel, metric, total} of data.rows) {
    const bucket = days[(dateMs(day) - first) / dayMs];
    if (!bucket) continue;
    if (channel === 'servicio') {
      if (Object.hasOwn(service, metric)) service[metric] = count(service[metric] + count(total));
      continue;
    }
    if (!channels.has(channel) || channel === 'todos' || (origin !== 'todos' && channel !== origin)) continue;
    if (!Object.hasOwn(web, metric)) continue;
    web[metric] = count(web[metric] + count(total));
    if (metric === 'visita' || metric === 'vuelta') bucket[metric] += total;
  }
  return {days, web, service, current};
}

function figures(items) {
  return `<dl class="usage-figures">${items.map(([label, total]) =>
    `<div><dt class="tv-label">${label}</dt><dd class="tv-value">${number.format(total)}</dd></div>`).join('')}</dl>`;
}

function chart(days) {
  const max = Math.max(...days.map(d => d.visita));
  if (!max) return '<p class="usage-empty tv-meta">Sin visitas registradas para estos filtros.</p>';
  const bars = days.map(({day,visita}) =>
    `<span title="${shortDate.format(dateMs(day))} · ${number.format(visita)}"><i style="height:${visita * 100 / max}%"></i></span>`
  ).join('');
  const first = shortDate.format(dateMs(days[0].day));
  const last = shortDate.format(dateMs(days.at(-1).day));
  return `<details class="usage-chart">
    <summary>
      <span class="tv-label">Visitas por día</span>
      <span class="tv-meta">Máx. ${number.format(max)}</span>
      <span class="usage-bars" aria-hidden="true">${bars}</span>
      <span class="tv-meta" aria-hidden="true">${first}</span>
      <span class="tv-meta" aria-hidden="true">${days.length > 1 ? last : ''}</span>
    </summary>
    <table aria-label="Detalle diario de la web">
      <thead><tr><th scope="col">Día</th><th scope="col">Visitas</th><th scope="col">Regresos</th></tr></thead>
      <tbody>${days.map(({day,visita,vuelta}) => `<tr><th scope="row">${shortDate.format(dateMs(day))}</th>
        <td>${number.format(visita)}</td><td>${number.format(vuelta)}</td></tr>`).join('')}</tbody>
    </table>
  </details>`;
}

function webReport({days, web}) {
  return `${figures([['Visitas',web.visita], ['Regresos',web.vuelta]])}
    ${chart(days)}
    ${figures([['Demos abiertas',web.demo], ['Rutas cargadas',web.ruta],
      ['Estrategias creadas',web.estrategia], ['Errores de envío',web.error_envio]])}
    <p class="tv-meta">Solo se cuentan acciones con permiso. Una persona puede generar varias visitas.
      Un regreso es una apertura desde un navegador que aceptó la medición en un día anterior.</p>`;
}

function serviceReport({service, current}) {
  return `<section class="tv-panel">
      <h3 class="tv-section">Cuentas y Garmin</h3>
      <p class="tv-meta">Datos del periodo para todos los orígenes.</p>
      ${figures([['Altas verificadas',service.alta], ['Vínculos creados',service.vinculo],
        ['Planes enviados',service.envio], ['Confirmaciones del Edge',service.recibido]])}
      <p class="tv-meta">Crear un vínculo genera la clave. Solo el Edge confirma la recepción del plan.</p>
    </section>
    <section class="tv-panel">
      <h3 class="tv-section">Estado actual</h3>
      <p class="tv-meta">Todas las cuentas, independientemente de los filtros.</p>
      ${figures([['Cuentas verificadas',current.accounts], ['Vínculos activos',current.linked]])}
      <h4 class="tv-label">Último envío de cada cuenta</h4>
      ${figures([['Pendientes',current.pending], ['Guardados en el Edge',current.saved]])}
    </section>`;
}

// Los dos trazos de cabecera son los de app.js. El panel no importa el arranque de la web.
const icon = path => `<svg class="ic" aria-hidden="true" viewBox="0 0 24 24"><path d="${path}"/></svg>`;
export function openUsageDashboard({load, onClose}) {
  const existing = document.querySelector('dialog.usage-dashboard[open]');
  if (existing) return existing;
  const dialog = document.createElement('dialog');
  dialog.id = 'usage-dashboard';
  dialog.className = 'tv-ui usage-dashboard';
  dialog.setAttribute('aria-labelledby', 'usage-title');
  dialog.innerHTML = `<header>
      <div><span class="tv-meta">Panel privado</span><h2 class="tv-title" id="usage-title">Uso de TactikVelo</h2></div>
      <button type="button" class="tv-action" data-refresh aria-label="Actualizar" title="Actualizar">${icon('M20 12a8 8 0 1 0-3 6.2M20 5v5h-5')}</button>
      <button type="button" class="tv-action" data-close aria-label="Cerrar" title="Cerrar" autofocus>${icon('M6 6l12 12M18 6 6 18')}</button>
    </header>
    <div class="usage-body">
      <div class="usage-period" role="group" aria-label="Periodo">
        ${periods.map(p => `<button type="button" class="tv-action" data-period="${p}">${p === 1 ? 'Hoy' : p + ' días'}</button>`).join('')}
      </div>
      <p class="tv-meta usage-range" role="status"></p>
      <div class="usage-content" hidden>
        <section class="tv-panel">
          <div class="usage-source">
            <h3 class="tv-section">Web</h3>
            <select class="tv-label" aria-label="Origen de las visitas y acciones web">
              ${[...channels].map(([value,label]) => `<option value="${value}">${label}</option>`).join('')}
            </select>
          </div>
          <div class="usage-web"></div>
        </section>
        <div class="usage-service"></div>
      </div>
    </div>`;
  const find = selector => dialog.querySelector(selector);
  const refresh = find('[data-refresh]');
  const filters = [...dialog.querySelectorAll('[data-period]')];
  const origin = find('select');
  const status = find('.usage-range');
  const content = find('.usage-content');
  const web = find('.usage-web');
  const service = find('.usage-service');
  let period = 7, data;

  function draw() {
    const summary = usageSummary(data, period, origin.value);
    const {days} = summary;
    const first = shortDate.format(dateMs(days[0].day));
    const last = fullDate.format(dateMs(data.today));
    const range = days.length === 1 ? last : first + ' – ' + last;
    status.textContent = range + ' · Madrid' + (days.length < period ? ' · Desde la activación' : '');
    const expanded = !!web.querySelector('details[open]');
    web.innerHTML = webReport(summary);
    if (expanded && web.querySelector('details')) web.querySelector('details').open = true;
    service.innerHTML = serviceReport(summary);
    for (const button of filters) {
      const active = Number(button.dataset.period) === period;
      button.setAttribute('aria-pressed', String(active));
      button.classList.toggle('is-navy', active);
    }
    content.hidden = false;
  }

  async function update() {
    refresh.disabled = true;
    for (const button of filters) button.disabled = true;
    status.classList.remove('tv-notice','is-error');
    status.textContent = 'Consultando el uso…';
    content.hidden = true;
    try {
      const result = await load();
      if (!dialog.open) return;
      data = result;
      draw();
      for (const button of filters) button.disabled = false;
    } catch {
      if (!dialog.open) return;
      data = null;
      web.replaceChildren();
      service.replaceChildren();
      status.classList.add('tv-notice','is-error');
      status.textContent = 'No se pudo consultar el uso. Comprueba tu sesión y pulsa Actualizar.';
    } finally {
      refresh.disabled = false;
    }
  }

  for (const button of filters) button.addEventListener('click', () => {
    period = Number(button.dataset.period);
    draw();
  });
  origin.addEventListener('change', draw);
  refresh.addEventListener('click', update);
  find('[data-close]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    data = null;
    dialog.remove();
    dialog.replaceChildren();
    onClose?.();
  }, {once:true});
  document.body.append(dialog);
  dialog.showModal();
  void update();
  return dialog;
}
