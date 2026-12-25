import {confirmStrategy} from './strategy-flow.mjs';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve, sep } from 'node:path';
import { chromium } from 'playwright';
import {openOldRoute} from './nutri-anterior.mjs';
import { decodeRacePlan } from '../race-plan.js';
import { parseFIT } from '../lib/track.js';

// Recorrido real de Planner, con el GPX de ejemplo y sin consultas externas.
const root = resolve(import.meta.dirname, '..');
const base = 'http://localhost/TactikVelo/';
const browser = await chromium.launch(process.env.CHROMIUM_PATH
  ? { executablePath: process.env.CHROMIUM_PATH } : { channel: 'chrome' });
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/*', route => {
    const url = route.request().url();
    if (!url.startsWith(base)) return route.abort();
    const file = resolve(root, new URL(url).pathname.slice(new URL(base).pathname.length) || 'index.html');
    return file.startsWith(root + sep) ? route.fulfill({ path: file }) : route.abort();
  });
  await page.route('**/config.js', route => route.fulfill({
    contentType: 'text/javascript', body: 'export const PACING_URL=null, GARMIN_STORE_ID=null;'
  }));
  await page.goto(base);
  const dialog = page.locator('#dialog');
  const form = dialog.locator('#wpform');
  const turn = form.locator('#wpturn');
  const km = form.locator('#wpkm');
  const submit = form.locator('[type="submit"]');
  const full = page.locator('#top [data-view="completa"]');
  const section = page.locator('#sec-export');
  const edit = section.locator('[data-act="edit-turn"]');
  const preview = dialog.locator('#race-preview .studio-turn');
  const seek = meters => dialog.locator('#race-pos').evaluate((el, d) => {
    el.valueAsNumber = d;
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }, meters);
  async function openPreview() {
    await page.locator('#change').click();
    await dialog.locator('[data-act="race-open"]').click();
    await dialog.locator('.race-preview-panel > summary').click();
    const code = await dialog.locator('#race-code-text').inputValue();
    return { code, id: decodeRacePlan(code).id };
  }
  async function openFit() {
    await dialog.locator('[data-act="race-back"]').click();
    await dialog.locator('[data-act="fit-menu"]').click();
  }
  async function checkSimulator(id, direction) {
    if(await dialog.locator('.rd-step[data-step="1"][aria-current]').count())await dialog.locator('.rd-step[data-step="2"]').click();
    await dialog.locator('.rd-step[data-step="3"]').click();
    await dialog.locator('[data-act="race-sim"]').click();
    const sim = page.locator('#race-simulator[open]');
    const canvas = sim.locator('canvas[aria-label]');
    await canvas.waitFor();
    assert.equal(await sim.locator('.sim-id').textContent(), 'TV' + id);
    await sim.locator('[data-sim-turn]').click();
    assert.match(await canvas.getAttribute('aria-label'), direction);
    // La vista de mapa del Edge y el mapa web son controles distintos.
    const map = sim.locator('[data-sim-view="map"]');
    await map.click();
    assert.equal(await map.getAttribute('aria-pressed'), 'true');
    const description = await canvas.getAttribute('aria-label');
    assert.match(description, /ESQUEMA/);
    assert.match(description, direction);
    await sim.locator('[data-sim-back]').click();
    await sim.waitFor({ state: 'detached' });
  }
  async function linkedFit(id, direction) {
    const [download] = await Promise.all([
      page.waitForEvent('download'), dialog.locator('[data-act="race-fit"]').click()
    ]);
    assert.ok(download.suggestedFilename().endsWith('-TV' + id + '.fit'));
    const bytes = await readFile(await download.path());
    assert.ok(parseFIT(bytes).name.startsWith('TV' + id + ' '));
    const names = bytes.toString('latin1').match(/TV[0-9A-Z]{3}-(?:IZQ|RECTO|DER)(?=\x00)/g);
    assert.deepEqual(names, ['TV' + id + '-' + direction]);
    return bytes;
  }

  await page.locator('[data-act="example"]').click();
  await page.locator('[data-act="go"]').click();
  await confirmStrategy(page);
  await full.click();
  await page.locator('.pv-tools [data-pv="mapcard"]').click();
  await openOldRoute(page, 'mapcard');
  await page.locator('#mapcard [data-act="add-turn"]').click();
  await page.locator('#maphint').waitFor();
  await page.locator('#map').click({ position: { x: 120, y: 133 } });
  await turn.waitFor();
  assert.equal(await turn.inputValue(), '');
  assert.deepEqual(await turn.locator('option').evaluateAll(nodes => nodes.map(n => n.value).sort()),
    ['', 'DER', 'IZQ', 'RECTO']);
  assert.equal(await km.getAttribute('step'), '0.001');
  await turn.selectOption('IZQ');
  await form.locator('#wpname').fill('Pino');
  await km.fill('0');
  await submit.click();
  assert.ok(await form.locator('#wp-error').isVisible(), 'La salida no puede usarse como cruce');
  await km.fill('1.237');
  assert.ok(await form.locator('#wp-error').isHidden(), 'Corregir el km retira el aviso anterior');
  await submit.click();
  await dialog.waitFor({ state: 'hidden' });

  // Al recargar se conservan tanto los metros como la dirección elegida.
  await page.reload();
  await page.locator('.welcome [data-act="resume"]').click();
  await full.click();
  await page.locator('#menubtn').click();
  await page.locator('#menu [data-pv="guide"]').click();
  await dialog.locator('[data-pv="sec-export"]').click();
  await section.waitFor({state:'visible'});
  assert.equal(await section.locator('.mini-list > li').count(),1);
  assert.equal(await section.locator('[data-sec="pv-waypoints"]').count(),0,'Un giro suelto se edita sin desplegar la lista');
  assert.ok(await section.evaluate(el=>{
    const button=el.querySelector('[data-act="fit"]'),list=el.querySelector('.mini-list');
    return button.getBoundingClientRect().top < list.getBoundingClientRect().top;
  }),'La descarga precede a la lista de puntos');
  await edit.click();
  assert.equal(await km.inputValue(), '1.237');
  assert.equal(await turn.inputValue(), 'IZQ');
  assert.equal(await form.locator('#wpname').inputValue(), 'Pino');
  await form.locator('[data-act="close"]').click();

  const plan = await openPreview();
  await seek(1036);
  assert.ok(await preview.isHidden());
  await seek(1157);
  assert.match(await preview.textContent(), /izq/i);
  assert.match(await preview.textContent(), /80\s*m/i);
  await seek(1238);
  assert.ok(await preview.isHidden());
  await checkSimulator(plan.id, /IZQUIERDA/);
  await openFit();
  const first = await linkedFit(plan.id, 'IZQ');
  await dialog.locator('[data-act="close"]').click();

  // Un giro nuevo no cambia solo los códigos preparados; descargar el FIT sí los renueva.
  await edit.click();
  await turn.selectOption('DER');
  await submit.click();
  await dialog.waitFor({ state: 'hidden' });
  const frozen = await openPreview();
  assert.equal(frozen.code, plan.code);
  assert.ok(await dialog.locator('.race-update').isVisible());
  await seek(1157);
  assert.match(await preview.textContent(), /izq/i);
  await dialog.locator('[data-act="rd-compare"]').click();
  assert.match(await page.locator('.rd-diff').innerText(), /Han cambiado los giros del trayecto/);
  await page.locator('.rd-diff [data-keep]').click();
  assert.ok(await dialog.locator('.race-update').isVisible());
  await openFit();
  // El FIT sale siempre con el Planner actual y recuerda copiar los códigos.
  assert.ok(await dialog.locator('.race-update').isVisible());
  const updated = await linkedFit(plan.id, 'DER');
  assert.notDeepEqual(updated, first);
  assert.ok(await dialog.locator('.race-update').isVisible());
  await dialog.locator('[data-act="llevar"]').click();
  await dialog.locator('[data-act="race-open"]').click();
  await dialog.locator('.race-preview-panel > summary').click();
  await seek(1157);
  assert.match(await preview.textContent(), /der/i);
  await checkSimulator(plan.id, /DERECHA/);

  // El acceso directo de la guía lleva al mapa, también con un plan ya preparado.
  await dialog.locator('.race-navigation > summary').click();
  await dialog.locator('.race-navigation [data-act="add-turn"]').click();
  await page.locator('#maphint').waitFor();
  await page.locator('#map').click({ position: { x: 120, y: 133 } });
  await turn.selectOption('RECTO');
  await km.fill('1.237');
  await submit.click();
  assert.match(await form.locator('#wp-error').textContent(), /Ya hay un giro/);
  await form.locator('[data-act="close"]').click();

  // La preparación se recupera con sus giros, aunque TV1 sea idéntico al inicial.
  await page.locator('#homebtn').click();
  await page.reload();
  await page.locator('.welcome [data-act="hub-race"]').click();
  await dialog.locator('[data-act="rd-fit"]').click();
  assert.deepEqual(await linkedFit(plan.id, 'DER'), updated);
  await dialog.locator('[data-act="rd-home"]').click();
  await dialog.locator('[data-act="race-open"]').click();
  assert.equal(await dialog.locator('#race-code-text').inputValue(), plan.code);
  await checkSimulator(plan.id, /DERECHA/);
  // Desde Race Display, editar el giro vuelve a abrir Planner sobre la misma ruta.
  await dialog.locator('.race-navigation > summary').click();
  await dialog.locator('.race-navigation [data-act="add-turn"]').click();
  await page.locator('#maphint').waitFor({ state: 'visible' });
  assert.ok(await dialog.isHidden());
  assert.deepEqual(errors, []);
  console.log('Giro MTB comprobado desde el mapa hasta el FIT vinculado, incluido el cambio de dirección.');
} finally {
  await browser.close();
}
