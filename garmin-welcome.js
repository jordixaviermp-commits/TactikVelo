// La entrada de Connect IQ comparte la simulación de 18 km con Race Display.
async function preview(box) {
  try {
    const {createEdge850} = await import('./lib/edge850-v50.js');
    if (!box.isConnected) return;
    const canvas = document.createElement('canvas');
    const edge = await createEdge850(canvas, {demo: true});
    if (!box.isConnected) return;
    edge.render(Math.max(1, Math.floor(edge.duration / 4)));
    box.replaceChildren(canvas);
  } catch {
    // Si faltan recursos en la caché, se mantiene la marca y el resto de acciones.
  }
}

/** app.js decide el origen. Solo se presenta una vez por carga de la página. */
let shown = false;
export function garminWelcome({demo, create, setup, usageChoice = '', ic = key => key === 'close' ? '×' : ''}) {
  if (shown) return false;
  const modal = document.createElement('dialog');
  if (typeof modal.showModal !== 'function') return false;
  modal.className = 'tv-ui gw-welcome';
  modal.setAttribute('aria-labelledby', 'gw-title');
  modal.setAttribute('aria-describedby', 'gw-intro');
  modal.innerHTML = `
    <div class="gw-head">
      <img src="icons/mark.svg" alt="" width="40" height="40">
      <div><h2 class="tv-title" id="gw-title">TactikVelo</h2><span class="tv-meta">Garmin · Connect IQ</span></div>
      <button type="button" class="tv-action" data-gw="home" aria-label="Cerrar">${ic('close')}</button>
    </div>
    <div class="gw-preview">
      <div><h3 class="tv-section">Race Display</h3>
        <p id="gw-intro">Consulta en tu Edge si vas a tiempo y cuándo toca comer o beber.</p>
      </div>
      <div aria-hidden="true" class="gw-sample"><img src="icons/mark.svg" alt=""></div>
    </div>
    <div class="gw-choices">
      <button type="button" class="tv-action is-primary" data-gw="demo" autofocus>
        ${ic('play')}<span>Probar el Display<small>Ejemplo de 18 km sin registrarte</small></span>
      </button>
      <button type="button" class="tv-action" data-gw="create">
        ${ic('up')}<span>Crear mi estrategia<small>Importar un GPX o FIT</small></span>
      </button>
      <details class="tv-panel">
        <summary class="tv-row">${ic('link')}<span>Configurar mi Garmin</span>${ic('chevronright')}</summary>
        <ol>
          <li>Instala <b>TactikVelo</b> desde Connect IQ. En tu Edge añade Race Display como pantalla de un solo campo.</li>
          <li>Guarda tu estrategia en el Planner. En <b>Race Display</b>, abre <b>Preparar el Garmin</b>, inicia sesión y pulsa <b>Vincular mi Garmin</b>.</li>
          <li>Copia la clave privada en <b>Clave de vínculo</b> dentro de los ajustes del campo en Connect IQ. Guarda y sincroniza una vez.</li>
          <li>Pulsa <b>Enviar a Garmin</b>. Con Garmin Connect e Internet, abre la pantalla en modo Real antes de iniciar la salida y comprueba el código del plan.</li>
        </ol>
        <p class="tv-meta">Para navegar, importa también el trayecto FIT.</p>
        <button type="button" class="tv-action is-navy" data-gw="setup">Abrir Race Display ${ic('chevronright')}</button>
      </details>
      ${usageChoice}
      <button type="button" class="linkbtn" data-gw="home">Ir al inicio</button>
    </div>`;
  modal.addEventListener('close', () => modal.remove(), {once: true});
  modal.addEventListener('toggle', event => {
    if (!modal.open || event.target.tagName !== 'DETAILS') return;
    // Deja el título y las instrucciones a la vista incluso en pantallas bajas.
    modal.scrollTop = event.target.open ? event.target.offsetTop : 0;
  }, true);
  modal.addEventListener('click', event => {
    const button = event.target.closest('button[data-gw]');
    if (!modal.open || !button) return;
    const action = button.dataset.gw;
    // El selector GPX/FIT necesita la activación del toque original, incluso en iOS.
    modal.close();
    if (action === 'demo') demo();
    if (action === 'create') create();
    if (action === 'setup') setup();
  });
  document.body.append(modal);
  modal.showModal();
  shown = true;
  void preview(modal.querySelector('.gw-sample'));
  return true;
}
