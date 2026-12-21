// Actualización PWA: no toca localStorage, IndexedDB ni la sesión.
const versionNumber = (v) => /^v\d+$/.test(v || '') ? Number(v.slice(1)) : -1;
export const newerVersion = (candidate, current) => versionNumber(candidate) > versionNumber(current) && versionNumber(current) >= 0;

export function readWorkerVersion(worker, timeout = 2000) {
  if (!worker || typeof MessageChannel === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    const channel = new MessageChannel();
    const finish = (version) => { clearTimeout(timer); channel.port1.close(); resolve(version || null); };
    const timer = setTimeout(() => finish(null), timeout);
    channel.port1.onmessage = (e) => finish(e.data?.version);
    try { worker.postMessage({ type: 'TV_UPDATE_VERSION' }, [channel.port2]); }
    catch { finish(null); }
  });
}

export async function setupAppUpdates({ version, beforeReload = async () => null }) {
  const sw = navigator.serviceWorker;
  const panel = document.getElementById('app-update'), status = document.getElementById('app-update-status');
  const now = document.getElementById('app-update-now'), later = document.getElementById('app-update-later');
  if (!sw || !panel || !status || !now || !later) return;
  let registration, candidate = null, dismissedUntil = 0, checking = null, lastCheck = 0, activating = false;
  const label = () => candidate?.version ? 'Nueva versión ' + candidate.version + ' de TactikVelo disponible.' : 'Hay una actualización de TactikVelo lista.';
  const show = () => {
    if (!candidate || activating || Date.now() < dismissedUntil) return;
    status.textContent = label(); panel.hidden = false;
  };
  async function inspect() {
    if (!registration) return;
    const waiting = registration.waiting;
    if (waiting && (sw.controller || registration.active)) {
      const v = await readWorkerVersion(waiting);
      if (registration.waiting === waiting) {
        candidate = { worker: waiting, version: v, waiting: true }; show(); return;
      }
    }
    const controller = sw.controller;
    const v = await readWorkerVersion(controller);
    if (sw.controller === controller && newerVersion(v, version)) {
      candidate = { worker: controller, version: v, waiting: false }; show();
    }
  }
  function watch(worker) {
    if (!worker) return;
    worker.addEventListener('statechange', () => { if (worker.state === 'installed' || worker.state === 'activated') void inspect(); });
  }
  async function check(force = false) {
    if (!registration || checking) return;
    await inspect();
    if (checking) return;
    if (navigator.onLine === false || (!force && Date.now() - lastCheck < 30000)) return;
    lastCheck = Date.now();
    checking = registration.update().catch(() => {}).finally(() => { checking = null; void inspect(); });
    await checking;
  }
  later.addEventListener('click', () => { dismissedUntil = Date.now() + 30 * 60 * 1000; panel.hidden = true; });
  now.addEventListener('click', async () => {
    if (activating || !candidate) return;
    activating = true; now.disabled = later.disabled = true;
    const reset = (message) => { activating = false; now.disabled = later.disabled = false; status.textContent = message; };
    try {
      const blocker = await beforeReload();
      if (blocker) { reset(blocker); return; }
      // Puede haber cambiado el controlador mientras guardábamos los datos.
      const waiting = registration.waiting;
      const activeVersion = await readWorkerVersion(sw.controller);
      if (!waiting && newerVersion(activeVersion, version)) { location.reload(); return; }
      if (!waiting) { reset('La actualización todavía no está lista. Vuelve a intentarlo.'); void check(true); return; }
      const changed = new Promise((resolve) => {
        let timer;
        const finish = (ok) => { clearTimeout(timer); sw.removeEventListener('controllerchange', onChange); resolve(ok); };
        const onChange = () => { if (sw.controller === waiting) finish(true); };
        sw.addEventListener('controllerchange', onChange);
        timer = setTimeout(() => finish(false), 12000);
      });
      waiting.postMessage({ type: 'TV_UPDATE_ACTIVATE' });
      if (await changed) { location.reload(); return; }
      reset('La actualización sigue preparándose. Vuelve a intentarlo.');
      void inspect();
    } catch { reset('No se pudo actualizar. Tus datos no se han borrado. Vuelve a intentarlo.'); }
  });
  sw.addEventListener('controllerchange', () => { if (!activating) void inspect(); });
  try {
    registration = await sw.register('sw.js', { updateViaCache: 'none' });
    registration.addEventListener('updatefound', () => watch(registration.installing));
    watch(registration.installing);
    await check(true);
  } catch { return; } // sin service worker la aplicación sigue disponible con conexión
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') void check(); });
  window.addEventListener('online', () => void check(true));
  window.addEventListener('pageshow', () => void check());
  window.setInterval(() => { if (document.visibilityState === 'visible') void check(); }, 5 * 60 * 1000);
}
