import assert from 'node:assert/strict';
import {resolve, sep} from 'node:path';
import {chromium} from 'playwright';
import {buildRacePlan} from '../race-plan.js';
import {encodeDisplay, encodeTerrainDisplay} from '../display-studio.js';

const root = resolve(import.meta.dirname, '..');
const base = 'http://localhost/TactikVelo/';
const points = [0,24000].map(d => ({d, lat:41 + d / 100000, lon:2, es:100}));
const plan = buildRacePlan(points, {t:[0,4800000]});
const profile = Array.from({length:48}, (_, i) => (7 * i) % 36);
const portions = [
  {kind:'gel', grams:30}, {kind:'gel', grams:50}, {kind:'solid', grams:40},
  {kind:'drink', grams:20}, {kind:'mixed', grams:60}, {kind:'food', grams:null},
  {kind:'food', grams:0}
];
const water = [{type:'Q',d:12050},{type:'H',d:16000},{type:'W',d:22600}];
const stops = [{type:'S',d:20000}];
const fixed = portions.map((_, i) => ({type:'F', d:(i + 1) * 3000}));
const terrain = {gain:100, samples:[{d:0,gain:0},{d:24000,gain:100}], summits:[16400]};
const dynamic = mode => ({
  mode, firstKj:120, everyKj:120, firstMin:10, everyMin:10, backupMin:20,
  count:portions.length, budget:960, samples:[{d:0,kj:0},{d:24000,kj:960}]
});

const browser = await chromium.launch(process.env.CHROMIUM_PATH
  ? {executablePath:process.env.CHROMIUM_PATH} : {channel:'chrome'});
try {
  const page = await browser.newPage({viewport:{width:520,height:700}});
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  await page.route('**/*', route => {
    const url = route.request().url();
    if (url === base) return route.fulfill({contentType:'text/html', body:'<!doctype html><canvas></canvas>'});
    if (!url.startsWith(base)) return route.abort();
    const file = resolve(root, url.slice(base.length));
    return file.startsWith(root + sep) ? route.fulfill({path:file}) : route.abort();
  });
  await page.goto(base);
  const load = displayCode => page.evaluate(async opts => {
    const {createEdge850} = await import('./lib/edge850-v50.js');
    window.edge = await createEdge850(document.querySelector('canvas'), opts);
  }, {displayCode, planCode:plan.code, navigation:{points, turns:[]}, speed:10});
  const canvas = page.locator('canvas');
  const frame = async (second, options = {}, snapshot) => {
    await page.evaluate(({second, options}) => window.edge.render(second, options), {second, options});
    if (snapshot && process.env.STUDIO_SCREENSHOTS) {
      await canvas.screenshot({path:resolve(process.env.STUDIO_SCREENSHOTS, snapshot + '.png')});
    }
    return canvas.getAttribute('aria-label');
  };
  // Leer el color del anillo en la fila de iconos, independientemente de
  // dónde esté cada celda tras apartarla de las otras y de la escala.
  const pinCount = color => canvas.evaluate((el, color) => {
    const ctx = el.getContext('2d');
    let count = 0;
    for (let x = 14; x < 420; x += 17) {
      const [r,g,b] = ctx.getImageData(x + 6, 393, 1, 1).data;
      if ((r << 16 | g << 8 | b) === color) count++;
    }
    return count;
  }, color);

  await load(encodeDisplay(plan, {}, profile, [...water,...fixed], null, [], stops, portions));
  assert.match(await frame(0,{start:true},'tomas-salida'), /GEL 30 g km 3,0.*GEL 30 g km 3,0/);
  // La fuente original no incluye «g». Su trazo inferior debe existir
  // y el icono del bidón de la segunda columna no debe pisar la primera.
  const firstTitle = await canvas.evaluate(el => {
    const ctx = el.getContext('2d');
    const strip = ctx.getImageData(0, 456, 104, 1).data;
    const gram = Array.from({length:104}, (_, x) => strip[x*4] === 255).filter(Boolean).length;
    const edge = ctx.getImageData(95, 431, 9, 28).data;
    return {gram, blue:edge.some((v,i) => i % 4 === 2 && v === 255)};
  });
  assert.deepEqual(firstTitle, {gram:8, blue:false});
  assert.match(await frame(600), /GEL 30 g AQUI/);
  assert.match(await frame(629), /GEL 30 g AQUI/);
  assert.match(await frame(630), /GEL 50 g 2,9 km/);
  assert.match(await frame(1500,{dark:false},'tomas-solido'), /SOLIDO 40 g 1,5 km/);
  assert.equal(await pinCount(0xFFE062), 1);
  const drink = await frame(2300,{},'tomas-bebida');
  assert.match(drink, /BEBIDA 20 g 500 m BEBIDA 1\/4 550 m.*BEBIDA 20 g km 12,0/);
  assert.doesNotMatch(drink, / · Bebida km/);
  assert.equal(await pinCount(0x31CFFF), 1, 'Una sola gota a 50 m del aviso del bidón');
  assert.match(await frame(2700,{},'tomas-mezcla'), /MIX 60 g 1,5 km/);
  assert.equal(await pinCount(0xFFAF24), 1);
  assert.match(await frame(3500), /COMIDA 500 m/);
  assert.match(await frame(4000), /COMIDA 0 g 1,0 km/);
  assert.doesNotMatch(await frame(4231), /COMIDA/);
  assert.match(await frame(1200,{signal:'off'}), /GEL 50 g EST\..*DESVIO/);
  assert.match(await frame(1200), /GEL 50 g AQUI/);
  await load(encodeDisplay(plan, {}, profile, [{type:'Q',d:12051},...fixed], null, [], stops, portions));
  assert.match(await frame(2300), /BEBIDA 20 g km 12,0 · Bebida km 12,1/);
  assert.equal(await pinCount(0x31CFFF), 2, 'Se conservan las dos bebidas separadas más de 50 m');

  for (const mode of ['kj','time']) {
    await load(encodeTerrainDisplay(plan, {}, profile, water, terrain, dynamic(mode), [], stops, portions));
    assert.match(await frame(0,{start:true}), mode === 'kj' ? /GEL 30 g 120 kJ/ : /GEL 30 g 10 MIN/);
    assert.match(await frame(600,{signal:'lost'}), /GEL 30 g AHORA.*SIN GPS/);
    assert.match(await frame(629), /GEL 30 g AHORA/);
    assert.match(await frame(630), mode === 'kj' ? /GEL 50 g 114 kJ/ : /GEL 50 g 10 MIN/);
    assert.match(await frame(1200,{map:true},'tomas-mapa'), /GEL 50 g AHORA/);
    assert.match(await frame(1800,{layout:'kj'},'tomas-ahora'), /SOLIDO 40 g AHORA/);
    assert.match(await frame(2400,{layout:'climb'}), /BEBIDA 20 g AHORA/);
    assert.match(await frame(3000), /MIX 60 g AHORA/);
    assert.match(await frame(3600), /COMIDA AHORA/);
    assert.match(await frame(4200), /COMIDA 0 g AHORA/);
    assert.doesNotMatch(await frame(4230), /COMIDA/);
    assert.match(await frame(600), /GEL 30 g AHORA/);
  }
  // El TD antiguo conserva las leyendas e iconos que ya usaba.
  await load(encodeDisplay(plan, {}, profile, fixed));
  assert.match(await frame(601), /COMIDA AQUI.*Comida km 6,0/);
  assert.deepEqual(errors, []);
  console.log('Porciones fijas, dinámicas, coincidencias y compatibilidad del perfil verificadas');
} finally {
  await browser.close();
}
