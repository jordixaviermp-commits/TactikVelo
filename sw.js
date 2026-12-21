// Service worker de TactikVelo: guarda la propia app para poder abrirla sin cobertura.
// Solo toca archivos de este mismo origen; no guarda mapas, previsión ni datos de OpenStreetMap.
// Sube el número de CACHE junto a APP_VERSION en app.js en cada nueva versión.
const CACHE = 'tv-v87';
const PRECACHE = [
  'water-map.js', 'css/water-map.css', 'water-comparison.js', 'css/water-status.css', 'css/notice-center.css',
  'rider-profile.js', 'css/setup.css',
  'precision-engine.js', 'work-settings.js', 'work-plan.js', 'work-fuel.js', 'route-reminders.js', 'hydration-reminders.js', 'css/work-settings.css', 'css/work-plan.css',
  './', 'index.html', 'privacy.html', 'app.js', 'logic.js', 'fit.js', 'race-plan.js', 'race-simulator.js', 'race-event.js', 'race-mobile.js', 'lib/edge850-v50.js', 'lib/mtb-map.js', 'lib/edge850-fonts.js', 'display-studio.js', 'garmin-transfer.js', 'analytics.js', 'analytics-ui.js', 'analytics-chart.js', 'analytics-map.js', 'analytics-report.js', 'analytics-store.js', 'cloud-sync.js', 'lib/track.js', 'card.js', 'share-card.js', 'brand.js', 'chuleta.js', 'tubo.js', 'tubo-tiras.js', 'pdf.js', 'config.js',
  'css/tokens.css', 'css/base.css', 'css/app.css', 'css/estilo.css', 'css/analytics.css', 'css/race-event.css', 'css/race-prepare.css', 'css/race-sim.css', 'css/race-mobile.css',
  'fonts/inter-latin-wght-normal.woff2', 'fonts/saira-latin-wdth-normal.woff2', 'fonts/jetbrains-mono-latin-wght-normal.woff2',
  'vendor/leaflet-1.9.4/leaflet.js', 'vendor/leaflet-1.9.4/leaflet.css',
  'vendor/leaflet-1.9.4/images/layers.png', 'vendor/leaflet-1.9.4/images/layers-2x.png',
  'vendor/leaflet-1.9.4/images/marker-icon.png', 'vendor/leaflet-1.9.4/images/marker-icon-2x.png', 'vendor/leaflet-1.9.4/images/marker-shadow.png',
  'icons/favicon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'icons/apple-touch.png', 'icons/mark.svg', 'icons/mark-mono.svg', 'icons/home-relief.webp', 'icons/race-display-v53.png',
  'manifest.webmanifest', 'ejemplo.gpx',
];

self.addEventListener('install', (e) => {
  // `cache: 'reload'`: GitHub Pages sirve con max-age=600 y sin esto podría guardarse una mezcla de versión vieja y nueva
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  // solo se borran las cachés de TactikVelo (empiezan por «tv-»): el origen lo comparten otras apps del mismo usuario
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('tv-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

/** Primero la red (así siempre es la versión última); si tarda más de `ms` o falla, lo guardado. */
const INDEX = new URL('index.html', self.registration.scope).href;
/** Solo la portada y sus parámetros comparten index.html. Cada documento independiente tiene su propia entrada. */
const HOME = new URL('./', self.registration.scope).href;
const isAppEntry = (req) => { const url = new URL(req.url); url.search = ''; url.hash = ''; return req.mode === 'navigate' && (url.href === HOME || url.href === INDEX); };
const keyOf = (req) => isAppEntry(req) ? INDEX : req;
function networkFirst(req, ms) {
  return new Promise((resolve) => {
    let done = false;
    const give = (r) => { if (!done && r) { done = true; resolve(r); return true; } return false; };
    const fromCache = () => caches.open(CACHE).then((c) => c.match(keyOf(req), { ignoreSearch: true })).then((r) => r || (isAppEntry(req) ? caches.open(CACHE).then((c) => c.match(INDEX)) : undefined));
    const timer = setTimeout(() => { if (!done) fromCache().then(give); }, ms);
    fetch(req, { cache: 'no-cache' }).then(async (res) => { // revalida con el servidor: GitHub Pages deja guardar 10 min y no se veían los cambios
      clearTimeout(timer);
      if (res && res.ok && res.type === 'basic') { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(keyOf(req), copy)).catch(() => {}); give(res); return; }
      // un 404 o 503 pasajero (p. ej. mientras GitHub publica) no debe estropear una copia buena
      if (!res || !res.ok) { const r = await fromCache(); if (give(r)) return; }
      give(res);
    }).catch(() => { clearTimeout(timer); fromCache().then((r) => { if (!give(r)) give(Response.error()); }); });
  });
}
self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return; // lo de otros orígenes (previsión, mapas…) pasa tal cual
  e.respondWith(networkFirst(req, req.mode === 'navigate' ? 3000 : 12000));
});

