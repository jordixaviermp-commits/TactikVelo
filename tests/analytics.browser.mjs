// CHROMIUM_PATH=/ruta/a/chromium node tests/analytics.browser.mjs
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { chromium } from 'playwright';
import { freezePlan, analyzeRide } from '../analytics.js';
import { buildTrack, timeline } from '../logic.js';
import { confirmStrategy } from './strategy-flow.mjs';

function fixtures() {
  const start = Date.UTC(2026, 1, 1, 9);
  const { points, distance } = buildTrack(Array.from({ length: 801 }, (_, i) => ({
    lat: 41 + i * .00018, lon: 1 + .018 * Math.sin(i / 90), ele: 250 + 110 * Math.sin(i / 75)
  })));
  const mid = points[400].d;
  const speed = { mode: 'speed', flatKmh: 20 };
  const baseline = timeline(points, speed);
  const plan = freezePlan({
    routeId: 'test-analytics', name: 'Circuito <XCM>', start, mode: 'central', points, baseline,
    timeline: timeline(points, { ...speed, dwells: [{ d: mid, min: 2 }] }),
    pace: { profile: 'mtb', intent: 'z2', ftp: 300, rider: 70, bike: 11 },
    stops: [{ d: mid, name: 'Fuente' }],
    climbs: [{ name: 'Coll del Vent', start: points[10].d, end: points[140].d }]
  });
  const rows = [];
  for (const [i, p] of points.entries()) {
    const first = Math.min(baseline.t[i], baseline.t[400]);
    const second = baseline.t[i] - first;
    const t = start + Math.round(first * 1.2 + second * .8) + (i > 400 ? 180000 : 0);
    rows.push({ ...p, t, w: 180 });
    if (i === 400) for (let k = 1; k <= 36; k++) rows.push({ ...p, t: t + k * 5000, w: 0 });
  }
  Object.defineProperty(rows, 'session', {value: { np: 210, hr: 155, cadence: 83 }});
  const full = analyzeRide(plan, rows);
  const long = analyzeRide(plan, points.map((p, i) => ({...p, t:start-2*86400000+i*54000})));
  const partial = analyzeRide(plan, rows.filter(p => p.d < distance * .3 || (p.d > distance * .65 && p.d < distance * .8)));
  // Los informes previos solo guardaban los desfases en la curva.
  const olderRows = rows.map(p => ({ ...p, t: p.t - 86400000 }));
  const legacy = analyzeRide(plan, olderRows);
  const gpx = pts => '<gpx creator="Garmin"><trk><trkseg>' + pts.map(p =>
    `<trkpt lat="${p.lat}" lon="${p.lon}"><time>${new Date(p.t).toISOString()}</time><power>${p.w}</power></trkpt>`
  ).join('') + '</trkseg></trk></gpx>';
  delete legacy.splits;
  for (const q of legacy.graph) { delete q.plan; delete q.real; }
  legacy.notes = { 0: 'Recarga <confirmada>' };
  return { plan, full, partial, long, legacy, original: gpx(olderRows), other: gpx(rows) };
}

const root = resolve(import.meta.dirname, '..');
const mime = { '.js':'text/javascript', '.css':'text/css', '.html':'text/html', '.woff2':'font/woff2', '.svg':'image/svg+xml', '.png':'image/png', '.webp':'image/webp' };
const server = createServer(async (req, res) => {
  try {
    const path = resolve(root, '.' + new URL(req.url, 'http://localhost').pathname.replace(/\/$/, '/index.html'));
    if (!path.startsWith(root + sep)) return res.writeHead(403).end();
    const data = await readFile(path);
    res.writeHead(200, { 'Content-Type': mime[extname(path)] || 'application/octet-stream' }).end(data);
  } catch { res.writeHead(404).end(); }
});
const { plan, full, partial, long, legacy, original, other } = fixtures();
await new Promise(done => server.listen(0, '127.0.0.1', done));
const origin = 'http://127.0.0.1:' + server.address().port;
let browser;
try {
  browser = await chromium.launch(process.env.CHROMIUM_PATH
    ? { executablePath: process.env.CHROMIUM_PATH } : { channel: 'chrome' });
  for (const width of [320, 390, 1366]) {
    const page = await browser.newPage({ viewport: { width, height: 844 }, hasTouch: width < 600, serviceWorkers: 'block' });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    // Las teselas deben poder fallar sin perder la ruta ni el cursor.
    await page.route('**/*', route => route.request().url().startsWith(origin + '/') ? route.continue() : route.abort());
    await page.goto(origin);
    await page.locator('[data-act="hub-analytics"]').waitFor();
    // El plan se confirma antes de cargar una referencia más reciente de otra
    // ruta. Analytics debe seleccionar el primero incluso después de recargar.
    const gpx='<gpx><trk><name>Coll de prova</name><trkseg>'+plan.points.map(p=>
      `<trkpt lat="${p.lat}" lon="${p.lon}"><ele>${p.es}</ele></trkpt>`).join('')+'</trkseg></trk></gpx>';
    await page.locator('#file').setInputFiles({name:'Coll.gpx',mimeType:'application/gpx+xml',buffer:Buffer.from(gpx)});
    await page.locator('[data-act="go"]').click();
    const {strategyRevision:revision}=await confirmStrategy(page);
    const archived=await page.evaluate(async id=>{
      const db=await import('./analytics-store.js');
      await db.waitForPlan(id);
      return db.get('plans',id);
    },revision.analyticsId);
    assert.equal(archived.mode,revision.analyticsMode);
    assert.equal(archived.start,revision.analyticsStart);
    assert.equal(archived.total,revision.analyticsTotal);
    await page.locator('#homebtn').click();
    await page.evaluate(async ({ plan, reports }) => {
      const db = await import('./analytics-store.js');
      await db.put('plans', {...plan,createdAt:Date.now()+1000});
      for (const r of reports) await db.put('reports', r);
    }, { plan, reports: [full, partial, long, legacy] });
    await page.reload();
    await page.locator('[data-act="hub-analytics"]').click();
    const ui = page.locator('#dialog .analytics-dlg');
    await ui.locator('[data-an="open-import"]').click();
    const refs=ui.locator('#an-reference'),upload=ui.locator('[data-an="import"]');
    assert.equal(await refs.inputValue(),archived.id);
    assert.match(await upload.innerText(),/Comparar con Coll de prova/i);
    await refs.selectOption(plan.id);
    assert.match(await upload.innerText(),/Comparar con Circuito <XCM>/i);
    assert.equal(await ui.locator('#an-history-menu .an-kicker').count(),1);
    assert.ok(await ui.evaluate(el=>el.scrollWidth<=el.clientWidth+1),'Selector de estrategia a '+width);
    await ui.locator('#an-import-menu > summary').click();
    const chart = ui.locator('#an-chart [role="slider"], #an-chart[role="slider"]');
    const map = ui.locator('#an-map');
    const focus = ui.locator('.an-focus');
    const position = async () => Number(await chart.getAttribute('aria-valuenow'));
    const open = async r => {
      await ui.locator("#an-history-menu").evaluate(d=>d.open=true);
      await ui.locator('[data-an="report"][data-id="' + r.id + '"]').click();
      await chart.locator('[data-chart-cursor]').waitFor();
      assert.ok(Math.abs(await position() - r.ranges.at(-1).b) < 1, 'Abre en el último metro comparable');
      assert.ok(await ui.evaluate(el => el.scrollWidth <= el.clientWidth + 1), 'Desbordamiento a ' + width + ' px');
    };
    const refresh = async () => {
      await ui.locator('[data-an="refresh"]').click();
      await ui.getByText('Informe actualizado.', { exact: true }).waitFor();
    };
    await open(full);
    assert.equal(await ui.locator('xcm').count(), 0, 'El nombre de la ruta se trata como texto');
    assert.match(await ui.textContent(), /Circuito <XCM>/);
    assert.match(await ui.locator('.an-sensors').textContent(), /NP · FIT\s*210 W/);
    assert.match(await ui.locator('.an-sensors').textContent(), /83 rpm/);
    const motion = ui.locator('[data-an="motion"]');
    await motion.click();
    assert.equal(await chart.locator('[data-chart-moving]').isVisible(), false);
    await motion.click();
    assert.equal(await chart.locator('[data-chart-moving]').isVisible(), true);
    await map.locator('.an-map-status').waitFor();
    const zoom = await map.locator('img.leaflet-tile').first().evaluate(img => Number(new URL(img.src).pathname.split('/')[1]));
    const moreDetail = page.waitForRequest(req => {
      const url = new URL(req.url());
      return url.hostname === 'tile.openstreetmap.org' && Number(url.pathname.split('/')[1]) > zoom;
    });
    await map.locator('.leaflet-control-zoom-in').click();
    await moreDetail;
    await map.getByRole('button', { name: 'Ver todo el recorrido' }).click();
    // Se dibuja un trazado incluso si no se ha descargado ningún mapa base.
    await page.waitForFunction(() => {
      const c = document.querySelector('#an-map canvas');
      return c?.width && c.height && c.getContext('2d').getImageData(0, 0, c.width, c.height).data.some(v => v);
    });
    const pick = ui.locator('[data-an="split"]').first();
    await pick.click();
    const selected = await focus.textContent();
    assert.match(selected, /Coll del Vent/);
    assert.ok(await focus.getByText('Marcha', {exact:true}).isVisible());
    assert.ok(await focus.getByText('Paradas', {exact:true}).isVisible());
    const end = await position();
    assert.ok(full.splits.some(s => Math.abs(s.end - end) < 1));
    await chart.locator('[data-chart-selection] rect').waitFor();
    await refresh();
    assert.equal(await position(), end);
    assert.equal(await focus.textContent(), selected, 'Refrescar conserva el parcial seleccionado');
    await chart.locator('[data-chart-selection] rect').waitFor();
    await ui.locator('[data-an="finish"]').click();
    assert.ok(Math.abs(await position() - plan.points.at(-1).d) < 1);
    await chart.press('Home');
    assert.equal(await position(), 0);
    await chart.press('ArrowRight');
    assert.ok(await position() > 0);
    await ui.locator('[data-an="tab"][data-i="1"]').click();
    await ui.locator('[data-an="sort"]').click();
    const order = await ui.locator('.an-table [data-an="split"]').evaluateAll(els=>els.map(el=>Number(el.dataset.i)));
    const losses = order.map(i=>full.splits[i].real-full.splits[i].plan);
    assert.deepEqual(losses, [...losses].sort((a,b)=>b-a));
    await ui.locator('[data-an="split"]').first().click();
    await chart.locator('[data-chart-selection] rect').waitFor();
    await ui.locator('[data-an="back"]').click();

    await open(partial);
    assert.match(await ui.locator('.an-caution').first().textContent(), /sin clasificar/i);
    if (width < 600) await chart.tap();
    else await chart.click();
    assert.ok(await position() > partial.ranges[0].b && await position() < partial.ranges[1].a);
    assert.match(await chart.getAttribute('aria-valuetext'), /sin datos/i, 'El cursor no interpola un hueco GPS');
    assert.equal(await focus.locator('.num').count(), 0, 'No se muestran tiempos inventados en un hueco');
    await ui.locator('[data-an="back"]').click();

    await open(long);
    assert.match(await ui.locator('.an-summary').textContent(), /12:00:00/);
    assert.match(await ui.locator('.an-sensors').textContent(), /Sin sensor/);
    assert.doesNotMatch(await ui.locator('.an-sensors').textContent(), /NP · FIT/);
    assert.ok(await ui.locator('.an-summary').evaluate(el=>[...el.children].every(c=>c.scrollWidth<=c.clientWidth+1)), 'Los desfases de varias horas caben en sus celdas');
    await ui.locator('[data-an="back"]').click();

    await open(legacy);
    assert.equal(await ui.locator('[data-an="split"]').count(), 0, 'El histórico no inventa parciales');
    await refresh();
    await chart.press('ArrowLeft');
    assert.match(await chart.getAttribute('aria-valuetext'), /desfase acumulado/i);
    await ui.locator('[data-an="tab"][data-i="2"]').click();
    await ui.locator('.an-stop summary').first().click();
    assert.equal(await ui.locator('.an-note').first().inputValue(), legacy.notes[0]);
    await ui.locator('[data-act="close"]').click();
    const stored = await page.evaluate(async id => (await import('./analytics-store.js')).get('reports', id), legacy.id);
    assert.deepEqual(stored, legacy, 'Abrir y refrescar no migran el histórico');
    await page.locator('[data-act="hub-analytics"]').click();
    await open(legacy);
    const complete = data => ui.locator('#an-complete-file').setInputFiles({
      name: 'actividad.gpx', mimeType: 'application/gpx+xml', buffer: Buffer.from(data)
    });
    const saved = () => page.evaluate(async id => (await import('./analytics-store.js')).get('reports', id), legacy.id);
    await complete(other);
    await ui.getByText(/Selecciona el archivo original de este informe/).waitFor();
    assert.deepEqual(await saved(), legacy, 'No se sustituye el histórico por otra actividad');
    await complete(original);
    await ui.getByText(/Informe completado/).waitFor({ timeout: 5000 });
    const upgraded = await saved();
    assert.deepEqual(upgraded.notes, legacy.notes);
    assert.equal(upgraded.planId, legacy.planId);
    assert.equal(upgraded.moving, legacy.moving);
    assert.deepEqual(upgraded.splits, full.splits);
    assert.equal(await ui.locator('#an-complete-file').count(), 0);
    assert.deepEqual(errors, []);
    await page.close();
    console.log('Analytics verificado a ' + width + ' px');
  }
} finally {
  await browser?.close();
  await new Promise(done => server.close(done));
}
