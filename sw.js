// Service worker de TactikVelo: guarda la propia app para poder abrirla sin cobertura.
// Solo guarda la aplicación. Los caminos locales se gestionan en IndexedDB, sin precargar teselas.
// Sube el número de CACHE junto a APP_VERSION en app.js en cada nueva versión.
const CACHE = 'tv-v204';
const PRECACHE = [
  'garmin-welcome.js', 'usage.js', 'usage-dashboard.js', 'css/garmin-welcome.css', 'css/usage.css', 'css/usage-dashboard.css',
  'varios-dias.js', 'varios-dias-view.js', 'etapas-archivos.js', 'css/varios-dias.css',
  'edge63.js', 'edge-sync.js', 'xcm-stage.js', 'gravel-ultra.js',
  'drink-effort.js', 'engine-fold.js', 'engine-reasons.js', 'engine-compare.js', 'engine-comparison.js', 'confidence-panel.js', 'motion-planner.js', 'motion-engine.js', 'motion-learning.js', 'terrain-ign.js', 'surface-tiles.js', 'forest-cover.js', 'wind-ensemble.js', 'wind-arome.js',
  'astra-engine.js', 'mtb2-engine.js', 'mtb2-model.js', 'mtb-planner.js', 'mtb-engine.js', 'mtb-history.js', 'mtb-route.js', 'mtb-navigation.js',
  'strategy-engine.js', 'salida.js', 'mejor-hora.js', 'css/salida.css',
  'strategy-step.js', 'strategy-editors.js', 'strategy-config.js', 'css/strategy-step.css',
  'app-update.js', 'css/app-update.css', 'water-comparison.js', 'css/water-status.css', 'css/notice-center.css',
  'rider-profile.js', 'user-settings.js', 'bike-setup.js', 'nutrition-habits.js', 'css/setup.css',
  'precision-engine.js', 'work-settings.js', 'work-plan.js', 'work-fuel.js', 'route-reminders.js', 'hydration-reminders.js', 'css/work-settings.css',
  './', 'index.html', 'privacy.html', 'app.js', 'logic.js', 'fit.js', 'race-plan.js', 'race-simulator.js', 'race-event.js', 'race-mobile.js', 'en-ruta-nav.js', 'en-ruta-plan.js', 'en-ruta-paths.js', 'en-ruta-view.js', 'book.js', 'book-edit.js', 'book-layers.js', 'book-map.js', 'book-view.js', 'nutri.js', 'agua.js', 'ritmo.js', 'ruta.js', 'mapa.js', 'analisis.js', 'cambios.js', 'css/mapa.css', 'css/analisis.css', 'css/cambios.css', 'css/portada.css', 'css/menu.css', 'css/comida.css', 'css/garaje.css', 'css/estrategias.css', 'css/historial.css', 'comida.js', 'garaje.js', 'estrategias.js', 'historial.js', 'wx-charts.js', 'tiempo.js', 'avisos.js', 'glance.js', 'planner-profile.js', 'menu.js', 'briefing.js', 'home.js', 'wind-flow.js', 'sheet-view.js', 'sheet-rows.js', 'strip.js', 'sheet-flow.js', 'scroll-rail.js', 'en-ruta-map.js', 'lib/edge850-v50.js', 'lib/mtb-map.js', 'lib/edge850-fonts.js', 'display-studio.js', 'garmin-transfer.js', 'analytics.js', 'analytics-ui.js', 'analytics-duplicates.js', 'analytics-learning.js', 'analytics-panel.js', 'analytics-menu.js', 'analytics-chart.js', 'analytics-map.js', 'analytics-report.js', 'analytics-store.js', 'cloud-sync.js', 'lib/track.js', 'card.js', 'share-card.js', 'brand.js', 'chuleta.js', 'tubo.js', 'tubo-tiras.js', 'pdf.js', 'config.js',
  'css/tokens.css', 'css/identidad.css', 'css/base.css', 'css/app.css', 'css/estilo.css', 'css/analytics.css', 'css/race-event.css', 'css/race-prepare.css', 'css/race-sim.css', 'css/race-mobile.css', 'css/book.css', 'css/sheet.css', 'css/ritmo.css', 'css/ruta.css', 'css/tiempo.css', 'css/avisos.css', 'css/briefing.css',
  'fonts/inter-latin-wght-normal.woff2', 'fonts/saira-latin-wdth-normal.woff2', 'fonts/jetbrains-mono-latin-wght-normal.woff2',
  'vendor/leaflet-1.9.4/leaflet.js', 'vendor/leaflet-1.9.4/leaflet.css',
  'vendor/leaflet-1.9.4/images/layers.png', 'vendor/leaflet-1.9.4/images/layers-2x.png',
  'vendor/leaflet-1.9.4/images/marker-icon.png', 'vendor/leaflet-1.9.4/images/marker-icon-2x.png', 'vendor/leaflet-1.9.4/images/marker-shadow.png',
  'icons/favicon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'icons/apple-touch.png', 'icons/mark.svg', 'icons/mark-mono.svg', 'icons/home-relief.webp', 'icons/race-display-v53.png',
  'manifest.webmanifest', 'ejemplo.gpx',
];

self.addEventListener('install', (e) => {
  // `cache: 'reload'`: GitHub Pages sirve con max-age=600 y sin esto podría guardarse una mezcla de versión vieja y nueva
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(PRECACHE.map((u) => new Request(u, { cache: 'reload' })));
    const app = await cache.match(new URL('app.js', self.registration.scope).href);
    if (!app || !(await app.text()).includes("const APP_VERSION = '" + CACHE.slice(3) + "';")) {
      throw new Error('Publicación en curso: versión incoherente');
    }
    // Si hay una versión activa, esperamos la confirmación del usuario o el cierre de sus pestañas.
  })());
});
self.addEventListener('activate', (e) => {
  // solo se borran las cachés de TactikVelo (empiezan por «tv-»): el origen lo comparten otras apps del mismo usuario
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('tv-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('message', (e) => {
  if (e.data?.type === 'TV_UPDATE_VERSION') e.ports[0]?.postMessage({ version: CACHE.slice(3) });
  if (e.data?.type === 'TV_UPDATE_ACTIVATE') e.waitUntil(self.skipWaiting());
});

/** Archivos de la misma entrega, disponibles también sin conexión. */
const INDEX = new URL('index.html', self.registration.scope).href;
/** Solo la portada y sus parámetros comparten index.html. Cada documento independiente tiene su propia entrada. */
const HOME = new URL('./', self.registration.scope).href;
const isAppEntry = (req) => { const url = new URL(req.url); url.search = ''; url.hash = ''; return req.mode === 'navigate' && (url.href === HOME || url.href === INDEX); };
const keyOf = (req) => isAppEntry(req) ? INDEX : req;
const SHELL = new Set(PRECACHE.map((p) => new URL(p, self.registration.scope).href));
self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  const key = keyOf(req);
  const target = new URL(typeof key === 'string' ? key : key.url);
  target.search = ''; target.hash = '';
  // Algunos alojamientos normalizan /privacy.html a /privacy.
  if (req.mode === 'navigate' && target.href === new URL('privacy', HOME).href) target.pathname += '.html';
  if (!SHELL.has(target.href)) return; // datos y otros proyectos: no se almacenan
  e.respondWith(caches.open(CACHE).then((c) => c.match(target.href)).then((r) => {
    if (!r) return fetch(req, { cache: 'no-cache' });
    // Una navegación no puede reutilizar la redirección que siguió el precache.
    if (req.mode === 'navigate' && r.redirected) {
      return new Response(r.body, { status: r.status, statusText: r.statusText, headers: r.headers });
    }
    return r;
  }));
});
