import assert from 'node:assert/strict';
import { resolve, sep } from 'node:path';
import { chromium } from 'playwright';
import { buildRacePlan, decodeRacePlan } from '../race-plan.js';
import { DISPLAY_PRESETS, encodeDisplay } from '../display-studio.js';

// Dos tramos a 5 m/s. La geometría forma una esquina aunque el FIT no incluya giro.
const points = [
  { lat: 41, lon: 2, d: 0 },
  { lat: 41.009, lon: 2, d: 1000 },
  { lat: 41.009, lon: 1.988, d: 2000 }
];
const turns = [{ dir: 'IZQ', d: 1000 }];
const profile = Array.from({ length: 24 }, (_, i) => i);
function routePlan(cues = [], stop = false) {
  const t = Float64Array.from(stop ? [0, 260000, 460000] : [0, 200000, 400000]);
  if (stop) t.dw = [{ d: 900, ms: 60000, j: 0 }];
  const { code: planCode } = buildRacePlan(points, { t, total: t.at(-1) });
  const displayCode = encodeDisplay(decodeRacePlan(planCode), DISPLAY_PRESETS.race, profile, cues);
  return { demo: false, planCode, displayCode, navigation: { points, turns } };
}

const root = resolve(import.meta.dirname, '..');
const base = 'http://localhost/TactikVelo/';
const browser = await chromium.launch(process.env.CHROMIUM_PATH
  ? { executablePath: process.env.CHROMIUM_PATH } : { channel: 'chrome' });
try {
  for (const width of [320, 1280]) {
    const page = await browser.newPage({ viewport: { width, height: 844 }, serviceWorkers: 'block' });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/*', route => {
      const url = route.request().url();
      if (!url.startsWith(base)) {
        errors.push('Solicitud externa: ' + url);
        return route.abort();
      }
      if (url === base) return route.fulfill({
        contentType: 'text/html',
        body: '<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="css/tokens.css">' +
          '<link rel="stylesheet" href="css/base.css"><link rel="stylesheet" href="css/app.css">' +
          '<link rel="stylesheet" href="css/estilo.css"><dialog id="owner"></dialog>'
      });
      const file = resolve(root, new URL(url).pathname.slice(new URL(base).pathname.length));
      return file.startsWith(root + sep) ? route.fulfill({ path: file }) : route.abort();
    });
    const now = Date.now();
    await page.clock.install({ time: now });
    await page.clock.pauseAt(now + 60000);
    await page.goto(base);
    const sim = page.locator('#race-simulator');
    const screen = sim.locator('canvas[aria-label]');
    const label = () => screen.getAttribute('aria-label');
    const pixels = () => screen.evaluate(canvas => canvas.toDataURL());
    const time = sim.locator('input[type="range"]');
    const seek = second => time.evaluate((el, t) => {
      el.valueAsNumber = t;
      el.dispatchEvent(new Event('input', { bubbles: true }));
    }, second);
    const map = sim.locator('[data-sim-view="map"]');
    const race = sim.locator('[data-sim-view="race"]');
    const signal = sim.locator('[data-sim-signal]');
    const play = sim.locator('[data-sim-play]');
    const directions = /IZQUIERDA|DERECHA|RECTO/;
    const empty = /SIN (?:MAS )?PUNTOS|COMIDA|AGUA|BEBIDA/;
    async function open(options) {
      await page.evaluate(async opts => {
        const { showRaceSimulator } = await import('./race-simulator.js');
        const owner = document.getElementById('owner');
        if (!owner.open) owner.showModal();
        showRaceSimulator({ owner, name: 'Senda MTB', ...opts });
      }, options);
      await screen.waitFor();
      assert.ok(await sim.evaluate(el => el.scrollWidth <= el.clientWidth + 1), 'Desbordamiento a ' + width + ' px');
    }
    async function close() {
      await sim.locator('[data-sim-back]').click();
      await sim.waitFor({ state: 'detached' });
    }
    async function checkMap() {
      assert.equal(await map.getAttribute('aria-pressed'), 'true');
      assert.match(await label(), /ESQUEMA/);
    }

    await open({ demo: true });
    await map.click();
    await checkMap();
    const initial = await pixels();
    await play.click();
    await page.clock.runFor(1000);
    await checkMap();
    assert.ok(Number(await time.inputValue()) > 0 && await pixels() !== initial);
    await seek(0);
    await page.clock.runFor(1000);
    assert.equal(await time.inputValue(), '0');
    await checkMap();
    await sim.locator('[data-sim-turn]').click();
    const crossing = await time.inputValue();
    assert.ok(Number(crossing) > 0);
    await checkMap();
    assert.match(await label(), /DERECHA.*80\s*m.*DESFASE.*POT. 3 s W.*REST. km/);
    await race.click();
    assert.match(await label(), /COMIDA.*BEBIDA.*RECARGA.*DERECHA/);
    if (!await signal.isVisible()) await sim.locator('.sim-help summary').click();
    for (const view of [map, race]) {
      await view.click();
      assert.equal(await time.inputValue(), crossing);
      assert.match(await label(), /DERECHA/);
      for (const [value, warning] of [['lost', /SIN GPS - PLAN ESTIMADO/], ['off', /DESVIO - PLAN ESTIMADO/]]) {
        await signal.selectOption(value);
        const text=await label();
        assert.match(text, warning);
        assert.doesNotMatch(text, /IZQUIERDA|DERECHA|RECTO|DESFASE|AQUI|ADELANTADO|RETRASADO|EN TIEMPO/);
        assert.match(text, view===map ? /EST\. .*POT\. 3 s W.*km EST\./ :
          /VS\. PLAN ESTIMADO.*POTENCIA 3 s.*COMIDA.*BEBIDA.*RECARGA.*Recarga km/);
        assert.ok(await sim.locator('[data-sim-turn]').isHidden());
      }
      await signal.selectOption('ok');
      assert.match(await label(), /DERECHA/);
    }
    await close();

    // Giro confirmado desde los 200 m y hasta el propio cruce, sin casillas vacías.
    await open(routePlan());
    assert.doesNotMatch(await label(), empty);
    for (const second of [159, 160, 184, 200, 201]) {
      await seek(second);
      const text = await label();
      assert.doesNotMatch(text, empty);
      assert.equal(text.includes('IZQUIERDA'), second >= 160 && second <= 200, text);
    }
    await seek(184);
    const full = await pixels();
    await map.click();
    await checkMap();
    assert.match(await label(), /IZQUIERDA/);
    assert.match(await label(), /\b80\s*m\b/i);
    assert.ok(await pixels() !== full);
    await race.click();
    assert.ok(await pixels() === full, 'Al volver se conserva el instante y la pantalla completa');
    await close();

    // Misma hora, mismo TV1 y ningún giro. Solo cambia el lado por el que sale la senda.
    const shapes = [];
    for (const lon of [1.988, 2.012]) {
      const track = [points[0], points[1], { ...points[2], lon }];
      await open({ ...routePlan(), navigation: { points: track, turns: [] } });
      await seek(184);
      assert.doesNotMatch(await label(), directions);
      await map.click();
      await checkMap();
      assert.ok(await sim.locator('[data-sim-turn]').isHidden());
      assert.doesNotMatch(await label(), directions);
      shapes.push(await pixels());
      await close();
    }
    assert.ok(shapes[0] !== shapes[1], 'El mapa debe dibujar la geometría cargada');

    await open(routePlan([{ type: 'W', d: 1200 }]));
    await seek(184);
    assert.match(await label(), /AGUA/);
    assert.match(await label(), /IZQUIERDA/);
    assert.doesNotMatch(await label(), /COMIDA|SIN PUNTOS/);
    await close();

    await open(routePlan([], true));
    await seek(190);
    assert.match(await label(), /PARADA PLANIFICADA/);
    assert.doesNotMatch(await label(), directions);
    await seek(244);
    assert.match(await label(), /IZQUIERDA/);
    await signal.selectOption('off');
    await seek(460);
    assert.match(await label(),/DESVIO - PLAN ESTIMADO/);
    assert.doesNotMatch(await label(),/TRAYECTO COMPLETADO|EN META|TIEMPO FINAL/);
    assert.match(await play.textContent(),/Repetir/);
    await signal.selectOption('ok');
    assert.match(await label(), /TRAYECTO COMPLETADO/);
    assert.doesNotMatch(await label(), directions);
    await close();

    await open({ ...routePlan(), displayCode: '' });
    assert.match(await label(), /PERFIL NO DISPONIBLE.*META.*PLAN/);
    await seek(30);
    assert.match(await label(), /T. REST. EST./);
    assert.doesNotMatch(await label(), empty);
    await close();

    await open({ ...routePlan(), navigation: undefined });
    assert.ok(await map.isHidden());
    await seek(184);
    assert.doesNotMatch(await label(), directions);
    assert.doesNotMatch(await label(), empty);
    await close();
    assert.deepEqual(errors, []);
    await page.close();
    console.log('Mapa MTB, giros y avisos de Race Display verificados a ' + width + ' px');
  }
} finally {
  await browser.close();
}
