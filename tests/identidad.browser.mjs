import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');

const demo = new URL('../docs/estilo/index.html', import.meta.url).href;
const executablePath = process.env.TV_CHROME || process.env.CHROMIUM_PATH;
const browser = await chromium.launch({
  ...(executablePath ? { executablePath } : { channel: 'chrome' }),
  headless: true,
});

async function checkType(page, width) {
  for (const [role, family] of [
    ['.tv-title', 'Saira'], ['.tv-row', 'Inter'], ['.tv-value', 'JetBrains Mono'],
  ]) {
    const element = page.locator('#app ' + role + ':visible').first();
    const result = await element.evaluate(async (el, name) => {
      const style = getComputedStyle(el);
      const first = style.fontFamily.split(',')[0].trim().replace(/["']/g, '');
      const faces = await document.fonts.load(style.fontWeight + ' 16px "' + name + '"');
      return { first, loaded: faces.some(face => face.status === 'loaded') };
    }, family);
    assert.deepEqual(result, { first: family, loaded: true }, width + ' px · ' + role);
  }
}

async function checkLayout(page, width, screen) {
  await page.locator('body[data-page="' + screen + '"]').waitFor();
  const issues = await page.evaluate(async () => {
    await document.fonts.ready;
    const app = document.querySelector('#app');
    const nav = document.querySelector('#navigation');
    const problems = [];
    for (const el of [document.documentElement, app]) {
      if (el && el.clientWidth && el.scrollWidth > el.clientWidth + 1) {
        problems.push((el.id || 'document') + ' desborda ' + (el.scrollWidth - el.clientWidth) + ' px');
      }
    }
    if (!app) return ['Falta la pantalla'];
    const primary=[...app.querySelectorAll('.tv-action.is-primary')].filter(el=>el.checkVisibility());
    if(document.body.dataset.page==='home'){
      if(primary.map(el=>el.dataset.go).join(',')!=='sample,share')problems.push('Inicio debe destacar Nueva ruta y Compartir');
    }else if(primary.length>1){
      problems.push('Hay más de una acción principal visible');
    }
    for (const value of app.querySelectorAll('.stats .tv-value')) {
      if (value.clientWidth && value.scrollWidth > value.clientWidth + 1) problems.push('Cifra sin espacio ' + value.textContent);
    }
    if (!nav || !nav.getClientRects().length) return problems;

    // El desplazamiento puede pertenecer al documento o al interior del marco móvil.
    const scrollables = new Set([document.scrollingElement]);
    for (let el = app; el; el = el.parentElement) scrollables.add(el);
    for (const el of app.querySelectorAll('*')) {
      if (el.scrollHeight > el.clientHeight && /auto|scroll/.test(getComputedStyle(el).overflowY)) {
        scrollables.add(el);
      }
    }
    for (const el of scrollables) el.scrollTo({ top: el.scrollHeight, behavior: 'instant' });
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const bar = nav.getBoundingClientRect();
    const walker = document.createTreeWalker(app, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (!node.textContent.trim() || nav.contains(node) || !node.parentElement.checkVisibility()) continue;
      range.selectNodeContents(node);
      const overlaps = [...range.getClientRects()].some(r =>
        r.bottom > bar.top + 1 && r.top < bar.bottom - 1 &&
        r.right > bar.left + 1 && r.left < bar.right - 1);
      if (overlaps) problems.push('Texto bajo la navegación: ' + node.textContent.trim().slice(0, 60));
    }
    return problems;
  });
  assert.deepEqual(issues, [], width + ' px · ' + screen + ' · ' + issues.join(' / '));
}

try {
  for (const width of [320, 390, 768, 1280]) {
    const page = await browser.newPage({ viewport: { width, height: 844 }, reducedMotion: 'reduce' });
    page.setDefaultTimeout(6000);
    const errors = [];
    page.on('pageerror', err => errors.push(err.message));
    const goto = async (action, screen = action, scope = '') => {
      await page.locator(scope + '[data-go="' + action + '"]:visible').first().click();
      await checkLayout(page, width, screen);
    };
    await page.goto(demo);
    await checkLayout(page, width, 'home');
    await checkType(page, width);
    if (width === 320) {
      const enlarged = await page.addStyleTag({ content: 'html { font-size: 125% }' });
      await checkLayout(page, width, 'home');
      await enlarged.evaluate(el => el.remove());
    }
    await goto('planner', 'planner', '#app ');
    const strategy=page.locator('.tv-strategy-bar');
    const before=await strategy.boundingBox();
    assert.ok(before.height>=48&&before.height<=56,width+' px: botón compacto');
    assert.equal(await strategy.locator('svg').first().evaluate(el=>el.getBoundingClientRect().height),20);
    assert.ok(await page.locator('.tv-strategy-status').isVisible());
    await strategy.locator('[data-go="strategy-info"]').click();
    await page.locator('#sheet [data-go="close"]').click();
    await strategy.locator('[data-go="strategy"]').click();
    assert.equal(await page.locator('#sheet').evaluate(el=>el.open),false);
    assert.equal(await page.locator('.tv-strategy-status').count(),0);
    const after=await strategy.boundingBox();
    assert.equal(after.height,before.height,width+' px: el estado no cambia la altura');
    await goto('water', 'water', '#app ');
    await page.locator('#app [data-go="water-profiles"]').click();
    assert.equal(await page.locator('#sheet .timeline li').count(),5);
    await page.locator('#sheet .icon[data-go="close"]').click();
    const warning = page.locator('#bell [data-count]');
    await warning.first().waitFor({ state: 'visible' });
    await goto('select-B', 'water', '.tv-row');
    assert.equal(await page.locator('[data-go="add-stop"]').count(), 0, 'La fuente B no está verificada');
    await goto('select-A', 'water', '.tv-row');
    await goto('add-stop', 'water');
    await warning.first().waitFor({ state: 'detached' });
    await goto('race');
    await page.locator('[data-go="edge-send"]').click();
    assert.match(await page.locator('#sheet').innerText(),/Pendiente de descarga/);
    await page.locator('[data-go="edge-saved"]').click();
    assert.match(await page.locator('#sheet').innerText(),/Guardado en el Edge/);
    await page.locator('#sheet [data-go="close"]').click();
    await goto('live');
    assert.match(await page.locator('.next .tv-value').textContent(), /2,4/);
    await page.locator('#scrub').press('End');
    assert.match(await page.locator('#next').textContent(), /Fin de la simulación/);
    await goto('exit-live', 'race');
    await goto('analytics');
    await goto('guide');
    await goto('g-1', 'guide');
    await goto('g-2', 'guide');
    assert.deepEqual(errors, [], width + ' px · errores de la demo');
    await page.close();
    console.log('Identidad visual y recorrido de la demo comprobados a ' + width + ' px.');
  }
} finally {
  await browser.close();
}
