import {confirmStrategy} from './strategy-flow.mjs';
import assert from 'node:assert/strict';
import { resolve, sep } from 'node:path';
import { chromium } from 'playwright';
import { decodeRacePlan } from '../race-plan.js';

// Mismo subdirectorio que en Pages. Solo se sirven archivos del proyecto.
const root = resolve(import.meta.dirname, '..');
const base = 'http://localhost/TactikVelo/';
const browser = await chromium.launch(process.env.CHROMIUM_PATH
  ? { executablePath: process.env.CHROMIUM_PATH } : { channel: 'chrome' });
try {
  for (const width of [320, 390, 1280]) {
    const page = await browser.newPage({ viewport: { width, height: 844 }, serviceWorkers: 'block' });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/*', route => {
      const url = route.request().url();
      if (!url.startsWith(base)) return route.abort();
      const file = resolve(root, new URL(url).pathname.slice(new URL(base).pathname.length) || 'index.html');
      if (!file.startsWith(root + sep)) return route.abort();
      return route.fulfill({ path: file });
    });
    // Controlar el reloj de la demo evita depender de la carga del equipo de CI.
    const now = Date.now();
    await page.clock.install({ time: now });
    await page.clock.pauseAt(now + 60000);
    await page.goto(base);
    const hub = page.locator('#dialog');
    const sim = page.locator('#race-simulator[open]');
    const screen = sim.locator('canvas[aria-label]');
    const time = sim.locator('input[type="range"]');
    const speed = sim.locator('select[data-sim-speed]');
    const play = sim.locator('[data-sim-play]');
    const image = () => screen.evaluate(canvas => canvas.toDataURL());
    const seconds = () => time.evaluate(el => el.valueAsNumber);
    const seek = second => time.evaluate((el, t) => {
      el.valueAsNumber = t;
      el.dispatchEvent(new Event('input', { bubbles: true }));
    }, second);
    const open = async action => {
      await hub.locator('[data-act="' + action + '"]').click();
      await screen.waitFor();
      await page.waitForFunction(() => Number(document.querySelector('#race-simulator input[type=range]')?.max) > 1);
      assert.deepEqual(await screen.evaluate(c => [c.width, c.height]), [420, 600]);
      assert.ok(await sim.evaluate(el => el.scrollWidth <= el.clientWidth + 1 &&
        el.getBoundingClientRect().right <= innerWidth + 1), 'Desbordamiento a ' + width + ' px');
      assert.equal(await seconds(), 0);
    };
    const close = async () => {
      await sim.locator('[data-sim-back]').click();
      await sim.waitFor({ state: 'hidden' });
      assert.ok(await hub.isVisible());
    };

    // Sin cuenta, GPS ni ruta previa, el campo tiene su propia demostración.
    await page.locator('[data-act="hub-race"]').click();
    await hub.locator('[data-act="race-demo-guide"]').click();
    assert.equal(await hub.locator('[data-demo="0"]').isDisabled(),true);
    assert.match(await hub.locator('.rd-sim-tag').textContent(),/DEMO 60X/);
    await hub.locator('[data-act="race-guide-back"]').click();
    await open('race-demo');
    assert.equal(await speed.inputValue(), '60');
    assert.equal(await time.getAttribute('max'), '2160');
    // La demo web v62 usa el mismo TD2 que Planner. El ejemplo histórico
    // del Edge sigue disponible como comparación sin modificar el plan.
    const ready=()=>page.waitForFunction(()=>!document.querySelector('#race-simulator')?.hasAttribute('aria-busy'));
    const canvasLabel=()=>screen.getAttribute('aria-label');
    assert.match(await canvasLabel(),/GEL 30 g/);
    assert.equal(await sim.locator('[data-sim-pick]').count(),4);
    for(const [d,caption] of [[1500,'GEL 30 g'],[5200,'SOLIDO 40 g'],[11300,'BEBIDA 20 g'],[14600,'GEL 50 g']]){
      await sim.locator('[data-sim-pick="'+d+'"]').click();
      assert.ok((await canvasLabel()).includes(caption+' AQUI'));
    }
    const held=await seconds();
    await sim.locator('[data-sim-variant="current"]').click();await ready();
    assert.equal(await seconds(),held);
    assert.doesNotMatch(await canvasLabel(),/GEL 50 g/);
    await sim.locator('[data-sim-variant="v62"]').click();await ready();
    assert.equal(await seconds(),held);
    assert.match(await canvasLabel(),/GEL 50 g AQUI/);
    await sim.locator('[data-sim-descent]').click();await ready();
    assert.match(await canvasLabel(),/POTENCIA 3 s 0 W NP RUTA [1-9]\d+ W/);
    await sim.locator('[data-sim-reset]').click();await ready();
    assert.equal(await seconds(),0);
    const start = await image();
    await play.click();
    await page.clock.runFor(1000);
    await play.click();
    const pausedAt = await seconds();
    assert.ok(pausedAt > 0 && pausedAt < 2160 && await image() !== start);
    await page.clock.runFor(1000);
    assert.equal(await seconds(), pausedAt);
    for (const value of ['10', '30', '120', '60']) {
      await speed.selectOption(value);
      assert.equal(await seconds(), pausedAt);
    }
    await play.click();
    await seek(1080);
    await page.clock.runFor(1000);
    assert.equal(await seconds(), 1080, 'Mover la barra también pausa');
    const halfway = await image();
    await seek(2160);
    assert.ok(await image() !== halfway, 'La meta tiene su propia pantalla');
    await seek(1080);
    assert.ok(await image() === halfway, 'Rebobinar reconstruye las mismas cifras y avisos');
    for (const view of ['start', 'race']) {
      await sim.locator('[data-sim-view="' + view + '"]').click();
      assert.equal(await seconds(), 1080);
    }
    // La parada de un minuto conserva su duración. Solo se ajusta la marcha.
    for (const [scene, duration] of [[1, 2055], [2, 2265], [0, 2160]]) {
      await sim.locator('[data-sim-scene="' + scene + '"]').click();
      await page.waitForFunction(max => Number(document.querySelector('#race-simulator input[type=range]').max) === max, duration);
      assert.ok(Math.abs(await seconds() - duration / 2) <= 2);
    }
    await sim.locator('[data-sim-reset]').click();
    assert.equal(await seconds(), 0);
    await play.click();
    await page.keyboard.press('Escape');
    await sim.waitFor({ state: 'hidden' });
    await hub.locator('[data-act="close"]').click();
    await page.clock.resume();

    // Desde la ruta guardada, la reproducción debe usar el mismo TV1 que se copiaría.
    await page.locator('[data-act="example"]').click();
    await page.locator('[data-act="go"]').click();
    await confirmStrategy(page);
    await page.locator('#homebtn').click();
    await page.locator('[data-act="hub-race"]').click();
    await hub.locator('.rd-extra > summary').click();
    await hub.locator('[data-act="race-replay"]').click();
    await hub.locator('[data-rate="30"]').click();
    assert.match(await hub.locator('.rd-sim-tag').textContent(),/SIM 30X/);
    await hub.locator('[data-act="race-guide-type"][data-demo="1"]').click();
    assert.match(await hub.locator('.rd-sim-tag').textContent(),/DEMO 30X/);
    assert.ok((await hub.locator('.rd-guide').textContent()).includes('1 min 12 s'));
    await hub.locator('[data-act="race-guide-type"][data-demo="0"]').click();
    await hub.locator('[data-act="race-guide-codes"]').click();
    const beforeGuide=await hub.locator('#race-code-text').inputValue();
    await hub.locator('[data-act="race-back"]').click();
    assert.match(await hub.locator('.rd-sim-tag').textContent(),/SIM 30X/);
    assert.ok(await hub.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    await hub.locator('[data-act="race-guide-back"]').click();
    await hub.locator('[data-act="hub-routes"]').click();
    assert.equal(await hub.locator('[data-act="hub-open"]').first().textContent(),'Códigos Garmin');
    await hub.locator('[data-act="hub-open"]').first().click();
    await hub.locator('.race-dlg[data-origin="hub-list"]').waitFor();
    assert.ok(await hub.locator('[data-act="race-copy"]').isVisible());
    await open('race-sim');
    const summary = await sim.innerText();
    const duration = Number(await time.getAttribute('max'));
    await close();
    const code = hub.locator('#race-code-text');
    const central = decodeRacePlan(await code.inputValue());
    assert.equal(await code.inputValue(),beforeGuide);
    assert.ok(summary.includes('TV' + central.id));
    assert.equal(duration, central.total);

    // Reproducir el plan conservador y alternar Día/Noche conserva las preferencias reales.
    await hub.locator('[data-race-mode]').selectOption('slow');
    await hub.locator('.rd-step[data-step="2"]').click();
    await hub.locator('.studio-more > summary').click();
    await hub.locator('[data-act="studio-view"][data-studio-view="original"]').click();
    await hub.locator('#studio-terrain-format').check();
    await hub.locator('#studio-theme').selectOption('light');
    await hub.locator('[data-studio-field="0"]').selectOption('8');
    await hub.locator('[data-act="studio-view"][data-studio-view="map"]').click();
    await hub.locator('[data-act="studio-kj"]').click();
    await hub.locator('.rd-step[data-step="3"]').click();
    const slow = await code.inputValue(), display = await hub.locator('#studio-code').inputValue();
    const plan = decodeRacePlan(slow);
    assert.equal(plan.mode, 'slow');
    assert.ok(display.startsWith('TD2' + plan.id));
    const prefs = () => page.evaluate(() => localStorage.getItem('tv-display-studio-v1'));
    const saved = await prefs();
    await open('race-sim');
    assert.ok((await sim.innerText()).includes('TV' + plan.id));
    assert.ok((await screen.getAttribute('aria-label')).includes('TV' + plan.id));
    assert.equal(Number(await time.getAttribute('max')), plan.total);
    assert.equal(await sim.locator('[data-sim-theme="light"]').getAttribute('aria-pressed'), 'true');
    const day = await image();
    await sim.locator('[data-sim-theme="dark"]').click();
    assert.ok(await image() !== day);
    await seek(Math.floor(plan.total/4));
    assert.match(await sim.locator('[data-sim-eta]').innerText(),/Meta simulada/);
    const at=await seconds(),kmAt=await sim.locator('.sim-km').innerText();
    const select=async(view,expected)=>{
      const b=sim.locator('[data-sim-view="'+view+'"]');
      await b.click();
      assert.equal(await b.getAttribute('aria-pressed'),'true');
      assert.equal(await seconds(),at);
      assert.equal(await sim.locator('.sim-km').innerText(),kmAt);
      assert.match(await screen.getAttribute('aria-label'),expected);
    };
    await select('original',/TOTAL kJ/);
    const original=await image();
    await select('kj',/RACE kJ/);
    assert.notEqual(await image(),original);
    await select('climb',/SUBIDA AUTOMATICA/);
    await select('map',/ESQUEMA.*TRABAJO kJ/);
    await select('race',/TOTAL kJ/);
    assert.equal(await image(),original);
    assert.ok(await sim.locator('.sim-layouts').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    await play.click();
    await sim.locator('[data-sim-view="kj"]').click();
    assert.equal(await sim.locator('.sim-verb').textContent(),'Pausar');
    await play.click();
    await close();
    assert.equal(await code.inputValue(), slow);
    assert.equal(await hub.locator('#studio-code').inputValue(), display);
    assert.equal(await prefs(), saved);
    assert.deepEqual(errors, []);
    await page.close();
    console.log('Simulación web de Race Display verificada a ' + width + ' px');
  }
} finally {
  await browser.close();
}
