// Planificador de ruta (ruta/logic.js): lectura de tracks, tiempos de paso, subidas y viento.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as R from '../logic.js';

test('La hora prevista se distingue del margen y del día siguiente en todas las pantallas',()=>{
  const start=new Date(2026,1,1,9,0).getTime(),minute=60000;
  assert.deepEqual(R.arrivalClocks(start,243*minute,297*minute),{at:'13:03',margin:'13:57'});
  assert.equal(R.arrivalClocks(start,243*minute,243*minute+15000).margin,'');
  assert.equal(R.arrivalClocks(start,243*minute,240*minute).margin,'');
  assert.equal(R.arrivalClocks(start,243*minute,null).margin,'');
  const late=R.arrivalClocks(start,15*60*minute-15000,16*60*minute);
  assert.match(late.at,/^00:00 \(2\/2\)$/);
  assert.match(late.margin,/^01:00 \(2\/2\)$/);
  assert.deepEqual(R.arrivalClocks(start,undefined,297*minute),{at:'',margin:''});
});
import { buildCourseFit, fitPlanSchedule } from '../fit.js';

const ejemplo = async () => R.parseGPX(await readFile(new URL('../ejemplo.gpx', import.meta.url), 'utf8'));

test('lee un GPX con track, nombre y altitud', async () => {
  const g = await ejemplo();
  assert.equal(g.name, 'Ejemplo: Monzón – Alquézar');
  assert.ok(g.points.length > 1000);
  assert.equal(typeof g.points[0].ele, 'number');
});

test('GPX solo con ruta (rtept), sin altitud y con prefijos de espacio de nombres', () => {
  const g = R.parseGPX(`<gpx><rte><name>A &amp; B</name><rtept lon="0.2" lat="41.9"/><rtept lat='41.91' lon='0.21'></rtept></rte></gpx>`);
  assert.equal(g.name, 'A & B');
  assert.deepEqual(g.points, [{ lat: 41.9, lon: 0.2, ele: null }, { lat: 41.91, lon: 0.21, ele: null }]);
  const n = R.parseGPX('<gpx:gpx><gpx:trk><gpx:trkseg><gpx:trkpt lat="1" lon="2"><gpx:ele>5</gpx:ele></gpx:trkpt><gpx:trkpt lat="1.1" lon="2"/></gpx:trkseg></gpx:trk></gpx:gpx>');
  assert.equal(n.points[0].ele, 5);
});

/** FIT mínimo: cabecera de 14 bytes, definición del mensaje 20 (record) con lat, lon y altitud, y dos registros. */
function fakeFit(points) {
  const def = [0x40, 0, 0, 20, 0, 3, 0, 4, 0x85, 1, 4, 0x85, 2, 2, 0x84];
  const recs = points.flatMap(([la, lo, e]) => {
    const b = new DataView(new ArrayBuffer(11));
    b.setUint8(0, 0);
    b.setInt32(1, Math.round(la / (180 / 2 ** 31)), true);
    b.setInt32(5, Math.round(lo / (180 / 2 ** 31)), true);
    b.setUint16(9, (e + 500) * 5, true);
    return [...new Uint8Array(b.buffer)];
  });
  const data = [...def, ...recs];
  const h = new DataView(new ArrayBuffer(14));
  h.setUint8(0, 14); h.setUint8(1, 0x20); h.setUint16(2, 2132, true); h.setUint32(4, data.length, true);
  [...'.FIT'].forEach((c, i) => h.setUint8(8 + i, c.charCodeAt(0)));
  return new Uint8Array([...new Uint8Array(h.buffer), ...data, 0, 0]);
}

test('lee los registros con posición de un archivo FIT', () => {
  const f = R.parseFIT(fakeFit([[41.9, 0.19, 280], [41.91, 0.2, 300]]));
  assert.equal(f.points.length, 2);
  assert.ok(Math.abs(f.points[1].lat - 41.91) < 1e-6);
  assert.equal(f.points[1].ele, 300);
  assert.throws(() => R.parseFIT(new Uint8Array(20)), /No es un archivo FIT/);
});

test('distancia, desnivel y subida del ejemplo', async () => {
  const t = R.buildTrack((await ejemplo()).points);
  assert.ok(Math.abs(t.distance / 1000 - 69.6) < 0.2);
  assert.ok(t.gain > 450 && t.gain < 650, `desnivel ${t.gain}`);
  const climbs = R.findClimbs(t.points);
  // a la ida, el puerto hasta Radiquero (≈ 6 km al 5 %); a la vuelta, el repecho de Alquézar a Radiquero (≈ 60 m)
  assert.equal(climbs.length, 2);
  assert.equal(climbs[0].kind, 'puerto');
  assert.ok(climbs[0].avg >= 0.04 && climbs[0].gain > 250);
  assert.equal(R.climbCategory(climbs[0]), '3');
  assert.ok(climbs[1].gain > 40 && climbs[1].gain < 80);
});

test('modelo de velocidad: en llano da la media indicada, subiendo va más lento y bajando tiene tope', () => {
  const P = R.powerFor(30 / 3.6, 0);
  assert.ok(Math.abs(R.speedFor(P, 0) * 3.6 - 30) < 0.01);
  assert.ok(R.speedFor(P, 0.06) * 3.6 < 18);
  const flat = [0, 1000, 2000].map((d, i) => ({ lat: 0, lon: i * 0.008983, d, es: 0 }));
  const { total } = R.timeline(flat, { flatKmh: 30 });
  assert.ok(Math.abs(total / 60000 - 4) < 0.05, `${total / 60000} min`);
  const down = [0, 1000, 2000].map((d) => ({ d, es: -d * 0.1 }));
  assert.ok(R.timeline(down, { flatKmh: 30, vmaxKmh: 50 }).total >= (2000 / (50 / 3.6)) * 1000 - 1);
});

test('viento relativo a la marcha', () => {
  assert.equal(R.windRelative(0, 0, 20).kind, 'cara'); // voy al norte, viene del norte
  assert.equal(R.windRelative(0, 180, 20).kind, 'favor');
  assert.equal(R.windRelative(90, 0, 20).kind, 'lateral');
  assert.ok(R.windRelative(350, 10, 10).head > 9);
});

test('interpolación horaria y de la dirección del viento entre 350° y 10°', () => {
  assert.equal(R.interpHourly([0, 3600], [10, 20], 1800 * 1000), 15);
  const d = R.interpDirection([0, 3600], [350, 10], [10, 10], 1800 * 1000);
  assert.ok(d < 1 || d > 359, `${d}`);
});

test('previsión a lo largo de la ruta con la respuesta de varios puntos', () => {
  const samples = [{ lat: 0, lon: 0, d: 0, heading: 0 }, { lat: 0, lon: 0.1, d: 1000, heading: 90 }];
  const h = { time: [0, 3600], temperature_2m: [10, 12], apparent_temperature: [9, 11], precipitation_probability: [0, 50], precipitation: [0, 1],
    weather_code: [0, 61], wind_speed_10m: [10, 10], wind_direction_10m: [0, 0], wind_gusts_10m: [20, 20] };
  const w = R.weatherAlong(samples, [0, 3600000], [{ hourly: h }, { hourly: h }]);
  assert.equal(w[0].rel.kind, 'cara');
  assert.equal(w[1].rel.kind, 'lateral');
  assert.equal(w[1].rainProb, 50);
  assert.match(R.forecastUrl(samples, 0, 3600000), /latitude=0.000%2C0.000/);
});

test('tomas de avituallamiento y GPX exportado con waypoints y horas', async () => {
  const t = R.buildTrack((await ejemplo()).points);
  const tl = R.timeline(t.points, { flatKmh: 27 });
  const plan = R.feedingPlan(t.points, tl.t, { gph: 90, everyMin: 30 });
  assert.ok(plan.length >= 4);
  assert.equal(plan[0].grams, 45);
  assert.equal(plan[0].ms, 25 * 60000);
  const gpx = R.toGPX('Ruta <1>', t.points.slice(0, 3), [{ lat: 1, lon: 2, name: 'Agua & más' }], { startMs: 0, t: tl.t });
  assert.match(gpx, /<name>Ruta &lt;1&gt;<\/name>/);
  assert.match(gpx, /<wpt lat="1.000000" lon="2.000000"><name>Agua &amp; más<\/name>/);
  assert.match(gpx, /<time>2020-01-01T\d{2}:\d{2}:\d{2}Z<\/time>/);
  assert.equal(R.parseGPX(gpx).points.length, 3);
});

/** Perfil sintético: puntos cada 50 m con altitud dada por f(d en km). */
const perfil = (km, f) => R.buildTrack(Array.from({ length: Math.round(km * 20) + 1 }, (_, i) => ({ lat: 41.9, lon: 0.19 + (i * 50) / 82900, ele: f((i * 50) / 1000) })));

test('subidas: una larga y tendida con rellanos y bajaditas cuenta como una sola', () => {
  // 0-20 km llano a 100 m; 20-50 km sube a ~720 m (≈2,1 %) con rellanos y dos bajadas de ~20 m; luego baja
  const f = (k) => {
    if (k < 20) return 100 + 3 * Math.sin(k * 3);
    if (k < 50) { const x = (k - 20) / 30; return 100 + 620 * x + 8 * Math.sin(k * 4) - (Math.abs(k - 31) < 0.6 ? 20 : 0) - (Math.abs(k - 42) < 0.6 ? 20 : 0); }
    return Math.max(100, 720 - (k - 50) * 40);
  };
  const t = perfil(70, f);
  const c = R.findClimbs(t.points);
  assert.equal(c.length, 1, JSON.stringify(c.map((x) => [x.start, x.gain])));
  assert.ok(c[0].gain > 500, `sube ${c[0].gain}`);
  assert.ok(c[0].start / 1000 > 18 && c[0].start / 1000 < 24, `empieza en ${c[0].start}`);
});

test('subidas: los repechos cortos siguen saliendo y un falso llano no es subida', () => {
  const corto = perfil(10, (k) => (k < 4 ? 200 : k < 5.2 ? 200 + (k - 4) * 60 : 272 - Math.min(72, (k - 5.2) * 50)));
  assert.equal(R.findClimbs(corto.points).length, 1);
  const falso = perfil(20, (k) => 200 + k * 10); // 1 % durante 20 km
  assert.equal(R.findClimbs(falso.points).length, 0);
});

test('avituallamiento inteligente: reparte el total y no pone tomas en las bajadas', () => {
  // 0-20 km llano, 20-35 km bajada al 5 %, 35-70 km llano
  const tr = perfil(70, (k) => (k < 20 ? 800 : k < 35 ? 800 - (k - 20) * 50 : 50));
  const tl = R.timeline(tr.points, { flatKmh: 27 });
  const plan = R.feedingPlan(tr.points, tl.t, { gph: 90, everyMin: 30, smart: true });
  const total = Math.round((90 * tl.total) / 3600000 / 10) * 10;
  assert.ok(Math.abs(plan.reduce((a, f) => a + f.grams, 0) - total) <= plan.length * 5, 'suma ≈ total');
  for (const f of plan) assert.ok(!(f.d > 20200 && f.d < 34800), `toma en la bajada, km ${f.d / 1000}`);
  assert.ok(plan.every((f, i) => i === 0 || f.ms - plan[i - 1].ms >= 15 * 60000));
  assert.ok(plan[plan.length - 1].ms <= tl.total - 5 * 60000);
});

test('subidas: perfil real de 117 km (puerto tendido al ~1,9 % y cuatro repechos)', () => {
  // altitudes leídas del perfil de una ruta de un usuario (km, m)
  const K = [[0, 100], [5, 105], [10, 110], [15, 120], [16.7, 122], [17.7, 178], [19, 140], [20, 150], [25, 230], [28, 290], [30, 300], [35, 345],
    [40, 400], [43, 450], [45, 520], [47, 600], [49, 700], [50, 720], [55, 722], [58, 700], [62, 640], [66.9, 580], [68.1, 646], [72, 560],
    [80, 480], [81.7, 470], [83.4, 544], [85, 500], [87, 497], [88.8, 551], [93, 400], [100, 150], [110, 110], [117, 150]];
  const f = (k) => { let i = 1; while (i < K.length - 1 && K[i][0] < k) i++; const [a, b] = [K[i - 1], K[i]]; return a[1] + (b[1] - a[1]) * ((k - a[0]) / (b[0] - a[0])) + 4 * Math.sin(k * 2.3); };
  const c = R.findClimbs(perfil(117, f).points).map((x) => [Math.round(x.start / 1000), Math.round(x.gain)]);
  const near = (km) => c.some(([s]) => Math.abs(s - km) <= 3);
  assert.ok(c.some(([s, g]) => s >= 18 && s <= 30 && g > 400), `falta el puerto largo: ${JSON.stringify(c)}`);
  for (const km of [17, 67, 82, 87]) assert.ok(near(km), `falta la subida del km ${km}: ${JSON.stringify(c)}`);
});

test('ritmo por potencia y peso, terreno y paradas por hora', () => {
  const llano = perfil(30, () => 100);
  const a = R.timeline(llano.points, { mode: 'power', pFlat: 200, rider: 72, bike: 8 });
  const kmh = 30 / (a.moving / 3600000);
  assert.ok(kmh > 29 && kmh < 35, `200 W en llano: ${kmh} km/h`);
  const mtb = R.timeline(llano.points, { mode: 'power', pFlat: 200, rider: 72, bike: 8, terrain: 'mtb' });
  assert.ok(mtb.moving > a.moving * 1.1);
  const paradas = R.timeline(llano.points, { mode: 'power', pFlat: 200, stopsPerHour: 10 });
  assert.ok(Math.abs(paradas.total / paradas.moving - 1.2) < 1e-9); // 10 min de cada hora parado: 60/50
  const subida = perfil(10, (k) => 100 + k * 70); // 7 %
  const c1 = R.timeline(subida.points, { mode: 'power', pFlat: 200, pClimb: 200 }).moving, c2 = R.timeline(subida.points, { mode: 'power', pFlat: 200, pClimb: 260 }).moving;
  assert.ok(c2 < c1 * 0.85, 'más vatios en subida, menos tiempo');
});

test('filtros de subidas: todas, medianas y grandes, solo grandes', () => {
  const c = [{ length: 600, avg: 0.04, gain: 24 }, { length: 1200, avg: 0.04, gain: 48 }, { length: 2400, avg: 0.043, gain: 103 }, { length: 5100, avg: 0.078, gain: 398 }];
  assert.deepEqual(['todas', 'medianas', 'grandes'].map((k) => R.climbFilter(c, k).length), [4, 3, 2]);
  assert.equal(R.climbCategory(c[3]), '2');
  assert.equal(R.climbCategory({ length: 3100, avg: 0.074 }), '3');
});

test('altitud del terreno: muestras, peticiones de 100 en 100 e interpolación', () => {
  const t = perfil(30, () => 0);
  const s = R.demSamples(t.points, { step: 100 });
  assert.equal(s.length, 301);
  const urls = R.demUrls(s);
  assert.equal(urls.length, 4);
  assert.match(urls[0], /^https:\/\/api\.open-meteo\.com\/v1\/elevation\?latitude=/);
  const ele = R.applyDem(t.points, s, s.map((p) => p.d / 100)); // 1 m cada 100 m
  assert.ok(Math.abs(ele[ele.length - 1] - t.distance / 100) < 1e-6);
  assert.ok(Math.abs(ele[100] - t.points[100].d / 100) < 1e-6);
});

test('altitud del terreno: nunca más de 500 puntos (límite por minuto de Open-Meteo)', () => {
  const t = perfil(150, () => 0);
  const s = R.demSamples(t.points);
  assert.ok(s.length <= 501, `${s.length} puntos`);
  assert.equal(R.demUrls(s).length, Math.ceil(s.length / 100));
  assert.equal(R.demSamples(perfil(30, () => 0).points).length, 301); // rutas cortas: uno cada 100 m
  assert.ok(R.isMinuteLimit(429, 'Minutely API request limit exceeded. Please try again in one minute.'));
  assert.ok(!R.isMinuteLimit(429, 'Daily API request limit exceeded.'));
  assert.ok(!R.isMinuteLimit(400, 'Minutely'));
});

test('fuentes: consulta de Overpass y solo las que quedan a menos de 500 m', () => {
  const t = perfil(10, () => 300);
  const q = R.fountainsQuery(t.points);
  assert.match(q, /node\["amenity"="drinking_water"\]\["access"!="private"\]\(41\.89\d+,0\.18\d+,41\.90\d+,0\.31\d+\);/);
  assert.ok(!q.includes('around:'), 'sin «around»: es la parte cara para el servidor');
  assert.match(q, /"amenity"="drinking_water"/);
  const lon = (km) => 0.19 + (km * 1000) / 82900;
  const json = { elements: [
    { type: 'node', id: 1, lat: 41.9 + 0.002, lon: lon(5), tags: { amenity: 'drinking_water', name: 'Font del Poble' } }, // ~220 m
    { type: 'node', id: 2, lat: 41.9 + 0.01, lon: lon(2), tags: { amenity: 'drinking_water' } }, // ~1,1 km: fuera
    { type: 'node', id: 3, lat: 41.9, lon: lon(8), tags: { natural: 'spring', drinking_water: 'yes', seasonal: 'yes' } },
    { type: 'node', id: 1, lat: 41.9 + 0.002, lon: lon(5), tags: { amenity: 'drinking_water' } }, // repetida
  ] };
  const f = R.parseFountains(json, t.points);
  assert.deepEqual(f.map((x) => x.id), [1, 3]);
  assert.equal(f[0].name, 'Font del Poble');
  assert.ok(Math.abs(f[0].d / 1000 - 5) < 0.05 && f[0].off > 150 && f[0].off < 300);
  assert.equal(f[1].kind, 'Manantial');
  assert.equal(f[1].unsure, true);
});

test('viento flojo: «poco viento» venga de donde venga', () => {
  assert.equal(R.windRelative(0, 0, 4).kind, 'poco');
  assert.equal(R.windRelative(0, 0, 12).kind, 'cara');
});

test('dureza en puntos: desnivel, distancia y rampas', () => {
  const llano = R.difficulty(perfil(40, () => 100));
  assert.equal(llano.points, 20); assert.equal(llano.label, 'Muy suave');
  const muro = R.difficulty(perfil(12, (k) => (k < 2 ? 100 : k < 4 ? 100 + (k - 2) * 100 : 300))); // 2 km al 10 %
  assert.ok(muro.steepKm > 1.5, `${muro.steepKm}`);
  assert.ok(muro.points >= 20 + 6 + 8 && muro.points <= 45, `${muro.points}`);
});

test('superficie: clases de OpenStreetMap', () => {
  assert.equal(R.surfaceClass({ highway: 'secondary' }), 'carretera');
  assert.equal(R.surfaceClass({ highway: 'unclassified', surface: 'gravel' }), 'pista');
  assert.equal(R.surfaceClass({ highway: 'track', tracktype: 'grade3' }), 'pista');
  assert.equal(R.surfaceClass({ highway: 'track', surface: 'asphalt' }), 'carretera');
  assert.equal(R.surfaceClass({ highway: 'path' }), 'sendero');
  assert.equal(R.surfaceClass({ highway: 'path', surface: 'asphalt' }), 'carretera');
});

test('superficie: cada tramo de ruta toma el camino por el que va, no el que lo cruza', () => {
  const t = perfil(3, () => 100); // ruta hacia el este, 3 km
  const lon = (km) => 0.19 + (km * 1000) / 82900;
  const ways = [
    { tags: { highway: 'tertiary' }, geometry: [{ lat: 41.9, lon: lon(0) }, { lat: 41.9, lon: lon(1.5) }] },
    { tags: { highway: 'track' }, geometry: [{ lat: 41.9, lon: lon(1.5) }, { lat: 41.9, lon: lon(3) }] },
    { tags: { highway: 'path' }, geometry: [{ lat: 41.89, lon: lon(0.7) }, { lat: 41.91, lon: lon(0.7) }] }, // cruza en el km 0,7
  ];
  const segs = R.matchSurface(t.points, ways, 0, t.distance);
  const at = (km) => segs.find((s) => s.d0 <= km * 1000 && s.d1 > km * 1000)?.cls;
  assert.equal(at(0.7), 'carretera');
  assert.equal(at(1), 'carretera');
  assert.equal(at(2.5), 'pista');
  const share = R.surfaceShare(segs, t.distance);
  assert.ok(Math.abs(share.carretera - 0.5) < 0.05 && Math.abs(share.pista - 0.5) < 0.05, JSON.stringify(share));
  assert.equal(R.matchSurface(t.points, [], 0, 1000)[0].cls, '');
  assert.match(R.surfaceQuery(t.points, 0, 1000), /way\["highway"\]\(around:30,41\.90000,0\.19000/);
  assert.equal(R.surfaceChunks(perfil(70, () => 0).points).length, 2);
});

test('puertos que suben «a escalones»: el ascenso largo cuenta entero aunque tenga bajaditas', () => {
  // de 150 m a 390 m entre los km 10 y 22, con tres bajaditas de 25-35 m por el camino
  const K = [[0, 150], [10, 150], [13, 230], [13.8, 200], [16, 290], [16.8, 255], [19, 340], [19.7, 310], [22, 390], [30, 150]];
  const t = perfil(30, (k) => { let i = 1; while (i < K.length - 1 && K[i][0] < k) i++; const [a, b] = [K[i - 1], K[i]]; return a[1] + (b[1] - a[1]) * ((k - a[0]) / (b[0] - a[0])); });
  const c = R.findClimbs(t.points);
  const big = c.find((x) => x.gain > 200);
  assert.ok(big, JSON.stringify(c.map((x) => [x.start, x.end, Math.round(x.gain)])));
  assert.ok(big.start < 11000 && big.end > 21500, `${big.start}-${big.end}`);
  assert.equal(big.kind, 'puerto');
});

test('detalle de un puerto: pendiente por kilómetro y el kilómetro más duro', () => {
  const t = perfil(10, (k) => (k < 2 ? 100 : k < 4 ? 100 + (k - 2) * 50 : k < 5 ? 200 + (k - 4) * 100 : k < 7 ? 300 + (k - 5) * 40 : 380));
  const c = R.findClimbs(t.points).find((x) => x.gain > 200);
  const det = R.climbDetail(t.points, c);
  assert.ok(det.splits.length >= 4);
  assert.ok(Math.abs(det.hardest1k.grade - 0.1) < 0.012, `${det.hardest1k.grade}`);
  assert.ok(det.hardest1k.d0 > 3700 && det.hardest1k.d0 < 4300, `${det.hardest1k.d0}`);
});

test('GPX con horas de paso: nunca fechas futuras (Garmin las rechaza), misma hora del día y mismo ritmo', () => {
  const t = R.buildTrack(perfil(30, (k) => 100 + k * 10).points);
  const tl = R.timeline(t.points, { flatKmh: 27 });
  const salida = new Date(); salida.setDate(salida.getDate() + 3); salida.setHours(9, 30, 0, 0); // dentro de 3 días a las 9:30
  const gpx = R.toGPX('Ruta', t.points, [], { startMs: salida.getTime(), t: tl.t });
  const times = [...gpx.matchAll(/<time>([^<]+)<\/time>/g)].map((m) => Date.parse(m[1]));
  assert.equal(times.length, t.points.length);
  assert.ok(times.every((x) => x < Date.now()), 'hay horas en el futuro');
  const first = new Date(times[0]);
  assert.equal(first.getHours(), 9); assert.equal(first.getMinutes(), 30);
  // el ritmo (tiempo entre puntos) es el mismo, al segundo
  for (let i = 1; i < times.length; i += 97) assert.ok(Math.abs((times[i] - times[0]) - tl.t[i]) < 1000);
  assert.ok(Math.abs((times[times.length - 1] - times[0]) - tl.total) < 1000);
  // sin horas de paso, el .gpx no lleva <time>
  assert.ok(!R.toGPX('Ruta', t.points).includes('<time>'));
});

test('Overpass: respuestas que no son datos se explican y se dice si reintentar', () => {
  assert.deepEqual(R.readOverpass(200, '{"elements":[]}'), { json: { elements: [] } });
  assert.equal(R.readOverpass(429, '').retry, true);
  assert.equal(R.readOverpass(504, '<html>Gateway Timeout</html>').retry, true);
  const html = R.readOverpass(200, '<?xml version="1.0"?><osm><remark>runtime error</remark></osm>');
  assert.equal(html.retry, false); assert.match(html.error, /no son datos/);
  const remark = R.readOverpass(200, '{"elements":[],"remark":"runtime error: Query timed out in \\"query\\" at line 1 after 61 seconds."}');
  assert.equal(remark.retry, true); assert.match(remark.error, /tardado/);
  assert.equal(R.readOverpass(200, 'rate_limited').retry, true);
});

test('fuentes: una ruta larga se consulta por varios rectángulos, no por uno enorme', () => {
  const t = R.buildTrack(perfil(100, () => 300).points);
  const q = R.fountainsQuery(t.points);
  assert.equal((q.match(/node\["amenity"="drinking_water"\]/g) || []).length, 3); // 100 km en trozos de 40 km
});

test('avituallamiento: plan por toma con alimentos variados, sin sólidos en subida y cuadrando el total', () => {
  // 5 h aprox.: 40 km llanos, 10 km de subida al 6 %, 90 km llanos
  const t = R.buildTrack(perfil(140, (k) => (k < 40 ? 100 : k < 50 ? 100 + (k - 40) * 60 : 700)).points);
  const tl = R.timeline(t.points, { flatKmh: 28 });
  const foods = R.FOODS_DEFAULT.filter((f) => ['gel', 'gelcaf', 'barrita', 'platano', 'gomi', 'sales'].includes(f.id));
  const byId = Object.fromEntries(R.FOODS_DEFAULT.map((f) => [f.id, f]));
  const bottles = R.makeBottles(2, 500, byId.isot);
  const drink = R.drinkPlan(tl.total, { mlh: 500, bottles, refills: [tl.total / 2], refill: byId.isot });
  const plan = R.fuelPlan(t.points, tl.t, { gph: 80, everyMin: 30, foods, drink, tempC: 25 });
  assert.ok(plan.length >= 8);
  const tot = R.fuelTotals(plan, byId, tl.total, { gph: 80, drink });
  const target = 80 * tl.total / 3600000;
  assert.ok(Math.abs(tot.hc - target) / target < 0.12, `HC ${Math.round(tot.hc)} de ${Math.round(target)}`);
  // variado: al menos 3 alimentos distintos
  assert.ok(new Set(plan.flatMap((x) => x.items.map((i) => i.id))).size >= 3);
  // nada sólido en la subida (km 40-50)
  for (const tk of plan) if (tk.d > 40500 && tk.d < 49500) assert.ok(tk.items.every((i) => byId[i.id].kind !== 'solido'), `sólido en subida km ${tk.d / 1000}`);
  // cafeína solo a partir de la mitad
  for (const tk of plan) if (tk.items.some((i) => byId[i.id].caf)) assert.ok(tk.ms >= tl.total / 2);
  // sales con calor: cada hora más o menos
  const salts = plan.reduce((a, x) => a + (x.items.find((i) => i.id === 'sales')?.n || 0), 0);
  assert.ok(salts >= Math.floor(tl.total / 3600000) - 1, `sales ${salts}`);
});

test('avituallamiento: con unidades contadas no se gasta más de lo que se lleva', () => {
  const t = R.buildTrack(perfil(120, () => 100).points);
  const tl = R.timeline(t.points, { flatKmh: 28 });
  const foods = R.FOODS_DEFAULT.filter((f) => ['gel', 'barrita'].includes(f.id));
  const plan = R.fuelPlan(t.points, tl.t, { gph: 90, foods, stock: { gel: 3, barrita: 2 } });
  const used = (id) => plan.reduce((a, x) => a + (x.items.find((i) => i.id === id)?.n || 0), 0);
  assert.ok(used('gel') <= 3 && used('barrita') <= 2);
});

test('bebida: cuándo se acaba el agua y cuánto aporta un bidón con hidratos', () => {
  const H = 3600000, isot = R.FOODS_DEFAULT.find((f) => f.id === 'isot');
  const d = R.drinkPlan(4 * H, { mlh: 600, bottles: R.makeBottles(2, 600, isot) }); // 1200 ml a 600 ml/h: 2 h
  assert.ok(Math.abs(d.runOut - 2 * H) < 1000, `${d.runOut / H} h`);
  assert.ok(Math.abs(d.hcAt(4 * H) - 2 * 36) < 0.5); // 600 ml de isotónica = 36 g, dos bidones
  const r = R.drinkPlan(4 * H, { mlh: 600, bottles: R.makeBottles(2, 600, isot), refills: [2 * H], refill: R.FOODS_DEFAULT.find((f) => f.id === 'agua') });
  assert.equal(r.runOut, null);
  assert.ok(Math.abs(r.hcAt(4 * H) - 72) < 0.5); // tras rellenar con agua ya no suma hidratos
});

test('aviso de la toma para Garmin: sin emojis, corto y con los gramos', () => {
  const byId = Object.fromEntries(R.FOODS_DEFAULT.map((f) => [f.id, f]));
  assert.equal(R.fuelLabel([{ id: 'gel', n: 1 }, { id: 'barrita', n: 1 }], byId), 'Gel+Barr 65g');
  assert.equal(R.fuelLabel([{ id: 'gel', n: 2 }], byId), '2Gel 50g');
  const long = R.fuelLabel([{ id: 'gelcaf', n: 1 }, { id: 'casero', n: 1 }, { id: 'sales', n: 1 }], byId);
  assert.ok(long.length <= 15 && /65g$/.test(long), long);
  assert.equal(R.fuelLabel([{ id: 'barrita', n: 1 }, { id: 'gel', n: 1 }, { id: 'datil', n: 1 }], byId), 'Barr+Gel+1 97g');
  assert.equal(R.fuelLabel([{ id: 'x', n: 1, food: { abbr: 'Mío🍕', hc: 10 } }], byId), 'Mio 10g');
});

test('nombres de puertos: collado en la cima, pico encima del puerto (no), pueblo arriba sí y abajo no, nombre en castellano', () => {
  // ruta hacia el este: llano 0-5 km, subida 5-10 km (100 → 500 m), bajada 10-15 km
  const t = perfil(15, (k) => (k < 5 ? 100 : k < 10 ? 100 + (k - 5) * 80 : 500 - (k - 10) * 80));
  const climbs = R.findClimbs(t.points);
  const c = climbs.find((x) => x.gain > 300);
  const lon = (km) => 0.19 + (km * 1000) / 82900, top = c.end / 1000;
  const node = (id, km, dLat, tags) => ({ type: 'node', id, lat: 41.9 + dLat, lon: lon(km), tags });
  // pico a 300 m del track pero 200 m más alto que la cima: es la montaña de encima
  let n = R.climbNames([node(1, top, 0.0027, { natural: 'peak', name: 'Tossal Gros', ele: '700' })], t.points, [c]);
  assert.equal(n[0], null);
  // pueblo abajo (al pie de la subida): no
  n = R.climbNames([node(2, 5.2, 0.001, { place: 'village', name: 'Baix' })], t.points, [c]);
  assert.equal(n[0], null);
  // pueblo arriba: «Subida a»
  n = R.climbNames([node(3, top - 0.4, 0.002, { place: 'hamlet', name: 'Dalt' })], t.points, [c]);
  assert.equal(n[0].name, 'Subida a Dalt');
  // collado en la cima, con nombre en castellano: gana a todo
  n = R.climbNames([node(3, top - 0.4, 0.002, { place: 'hamlet', name: 'Dalt' }), node(4, top + 0.1, 0.001, { mountain_pass: 'yes', name: 'Coll de la Creu', 'name:es': 'Collado de la Cruz' })], t.points, [c]);
  assert.deepEqual(n[0], { name: 'Collado de la Cruz', source: 'collado' });
  // pico a la altura de la cima: sí
  n = R.climbNames([node(5, top, 0.0015, { natural: 'peak', name: 'Alto de la Muela', ele: '510' })], t.points, [c]);
  assert.equal(n[0].name, 'Alto de la Muela');
  assert.deepEqual(R.climbNames([], t.points, [c]), [null]);
  // los nodos de nombres no cuentan como fuentes
  assert.equal(R.parseFountains({ elements: [node(6, top, 0, { natural: 'peak', name: 'X', ele: '500' })] }, t.points).length, 0);
});

test('nombre de puerto para el Garmin y clave de la cima igual en los dos sentidos', () => {
  assert.equal(R.garminName('Puerto de Monrepós'), 'Pto Monrepos');
  assert.equal(R.garminName('Coll de la Creu de Perves'), 'Coll Creu de Pe');
  assert.equal(R.garminName('Subida a Alquézar'), 'A Alquezar');
  const t = perfil(15, (k) => (k < 5 ? 100 : k < 10 ? 100 + (k - 5) * 80 : 500 - (k - 10) * 80));
  const c = R.findClimbs(t.points).find((x) => x.gain > 300);
  const back = R.buildTrack([...t.points].reverse().map((p) => ({ lat: p.lat, lon: p.lon, ele: p.ele })));
  const cb = R.findClimbs(back.points).find((x) => x.gain > 300);
  const saved = { [R.summitKey(t.points, c)]: 'Mi puerto' };
  assert.equal(R.manualName(saved, back.points, cb), 'Mi puerto');
  assert.equal(R.manualName(saved, t.points, R.findClimbs(t.points)[0].gain < 300 ? R.findClimbs(t.points)[0] : { end: 0 }), null);
});

test('caché de OpenStreetMap: solo agua cercana y nombres cercanos, con las etiquetas justas', () => {
  const t = perfil(10, () => 300), lon = (km) => 0.19 + (km * 1000) / 82900;
  const els = [
    { type: 'node', id: 1, lat: 41.9, lon: lon(2), tags: { amenity: 'drinking_water', note: 'larga nota', wheelchair: 'yes' } },
    { type: 'node', id: 2, lat: 41.95, lon: lon(5), tags: { natural: 'peak', name: 'Lejos', ele: '900' } }, // ~5,5 km
    { type: 'node', id: 3, lat: 41.905, lon: lon(5), tags: { place: 'village', name: 'Cerca', population: '100', wikidata: 'Q1' } },
    { type: 'node', id: 4, lat: 41.9, lon: lon(6), tags: { natural: 'tree' } },
  ];
  const r = R.trimOsm(els, t.points);
  assert.deepEqual(r.map((e) => e.id), [1, 3]);
  assert.deepEqual(r[0].tags, { amenity: 'drinking_water' });
  assert.deepEqual(r[1].tags, { name: 'Cerca', place: 'village', population: '100' });
});

test('muros: un tramo de 300 m al 15 % sale (con altitud del archivo y limpia), 8 % no, y el DEM los descarta', () => {
  const t = perfil(10, (k) => (k < 4 ? 300 : k < 4.3 ? 300 + (k - 4) * 1000 * 0.15 : k < 6 ? 345 + (k - 4.3) * 80 : 345 + 1.7 * 80 + (k - 6) * 20)); // km 4-4,3 al 15 %, luego 8 %
  const w = R.findWalls(t.points);
  assert.equal(w.length, 1, JSON.stringify(w));
  assert.ok(w[0].start > 3700 && w[0].start < 4100 && w[0].length >= 250 && w[0].avg > 0.12, JSON.stringify(w[0]));
  assert.equal(R.wallLabel({ length: 300, avg: 0.14 }), 'Muro14%300m');
  assert.equal(R.wallLabel({ length: 1240, avg: 0.13 }), 'Muro13%1.2km');
  assert.equal(R.wallsUnavailable(t, 'file'), '');
  assert.match(R.wallsUnavailable(t, 'dem'), /terreno/);
  assert.match(R.wallsUnavailable({ hasEle: true, quality: { noise: 6 } }, 'file'), /ruido/);
  // un puerto largo al 6 % no tiene muros
  assert.equal(R.findWalls(perfil(10, (k) => 100 + k * 60).points).length, 0);
  // con el ruido típico del GPS (4 m) y un muro real, sigue saliendo
  const ruido = R.buildTrack(perfil(10, () => 0).points.map((p, i) => ({ lat: p.lat, lon: p.lon, ele: (p.d < 4000 ? 300 : p.d < 4300 ? 300 + (p.d - 4000) * 0.15 : 345) + 2.5 * Math.sin(i * 1.7) })));
  assert.ok(R.findWalls(ruido.points).length >= 1);
});

test('mejor día: elige el día tranquilo, penaliza la lluvia y el frío, y etiqueta la fiabilidad', () => {
  const H = 3600000, day0 = Date.UTC(2030, 0, 1), days = [0, 1, 2, 3].map((i) => day0 + i * 86400000);
  const time = []; for (let t = day0 / 1000 - 86400; t <= day0 / 1000 + 6 * 86400; t += 3600) time.push(t);
  const di = (t) => Math.floor((t * 1000 - day0) / 86400000);
  // día 0: viento fuerte de cara; día 1: calma; día 2: lluvia; día 3: calma pero helada
  const hourly = { time, temperature_2m: time.map((t) => (di(t) === 3 ? -4 : 14)), precipitation_probability: time.map((t) => (di(t) === 2 ? 80 : 0)),
    precipitation: time.map((t) => (di(t) === 2 ? 2 : 0)), weather_code: time.map((t) => (di(t) === 2 ? 63 : 0)),
    wind_speed_10m: time.map((t) => (di(t) === 0 ? 32 : 6)), wind_direction_10m: time.map(() => 90), wind_gusts_10m: time.map(() => 30) };
  const daily = { time: days.map((d) => d / 1000), sunrise: days.map((d) => (d + 7 * H) / 1000), sunset: days.map((d) => (d + 18 * H) / 1000) };
  const json = [{ hourly, daily }, { hourly, daily }];
  const samples = [{ lat: 42, lon: 0, heading: 90 }, { lat: 42, lon: 0.1, heading: 90 }]; // vamos al este: el viento del este es de cara
  const r = R.bestDays(json, samples, [0, 2 * H], 3 * H, days, { now: day0 - 86400000 });
  assert.equal(r.length, 4);
  assert.ok(r.every((x) => !x.none));
  const best = r.reduce((b, x) => (x.score < b.score ? x : b));
  assert.equal(best.day, days[1]);
  assert.ok(r[0].meanHead > 25 && r[0].headShare === 1, JSON.stringify(r[0]));
  assert.ok(r[2].rain === 80 && r[2].code === 63);
  assert.ok(r[3].score > r[1].score + 20, 'el frío penaliza'); // -4 °C
  // sale con luz: entre las 7:00 y las 15:00 (3 h de ruta, ocaso a las 18:00)
  const hh = (best.st - best.day) / H; assert.ok(hh >= 6.5 && hh <= 15.5, `salida a las ${hh}`);
  assert.deepEqual(r.map((x) => x.reliability), ['fiable', 'fiable', 'fiable', 'orientativa']);
  assert.equal(r[1].darkMin, 0);
  // si solo quedan horas de noche (son las 20:00), se dice cuánta noche hay
  const noche = R.bestDays(json, samples, [0, 2 * H], 3 * H, [day0 + 86400000], { now: day0 + 86400000 + 20 * H });
  assert.ok(noche[0].darkMin >= 150, JSON.stringify(noche[0]));
  // sin previsión para ese día
  assert.equal(R.bestDays(json, samples, [0, 2 * H], 3 * H, [day0 + 30 * 86400000], { now: day0 })[0].none, true);
  assert.match(R.weekUrl(samples, day0, 8), /hourly=temperature_2m.*daily=sunrise%2Csunset/);
});

test('enlace del plan: ida y vuelta, tamaño pequeño y valores acotados', async () => {
  // ruta de 100 km con 3000 puntos y un puerto
  const t = R.buildTrack(perfil(100, (k) => 300 + 250 * Math.sin(k / 9)).points.map((p, i) => ({ lat: p.lat + 0.02 * Math.sin(i / 300), lon: p.lon, ele: p.ele })));
  const plan = { name: 'Vuelta al Cinca', start: Date.UTC(2031, 5, 1, 7), pace: { ftp: 260, intent: 'tempo', profile: 'gravel', rider: 70, bike: 8, drift: { on: true, afterH: 3, afterKm: 80, pct: 6 } }, range: [10000, 80000],
    wps: [{ d: 12000, type: 'agua', name: 'Fuente' }], cnames: { '41.90000,0.31000': 'Mi puerto' } };
  const code = await R.encodePlan(plan, t.points, { max: 250 });
  assert.ok(code.length < 2800, `enlace de ${code.length} caracteres`);
  const back = await R.decodePlan(code);
  assert.equal(back.name, 'Vuelta al Cinca');
  assert.ok(back.points.length <= 250 && back.points.length >= 50);
  // el tramo y los avisos se reescalan a la ruta simplificada (que es un pelín más corta): casi iguales, pero no idénticos
  assert.ok(Math.abs(back.range[0] - 10000) < 100 && Math.abs(back.range[1] - 80000) < 800, `${back.range}`);
  // el final del tramo es el final de la ruta real, un poco más larga que la simplificada: no se pierde
  const full = await R.decodePlan(await R.encodePlan({ name: 'x', range: [5000, t.distance] }, t.points));
  assert.ok(full.range && Math.abs(full.range[0] - 5000) < 60 && full.range[1] > full.km * 1000 - 1, 'el tramo hasta el final no llega');
  assert.equal(back.pace.terrain, 'gravel'); assert.equal(back.pace.profile, 'gravel'); assert.equal(back.pace.ftp, 260); assert.equal(back.pace.intent, 'tempo');
  assert.deepEqual(back.pace.drift, { on: true, afterH: 3, afterKm: 80, pct: 6 });
  assert.equal(back.wps.length, 1); assert.ok(Math.abs(back.wps[0].d - 12000) < 120 && back.wps[0].name === 'Fuente');
  assert.equal(back.cnames['41.90000,0.31000'], 'Mi puerto');
  assert.ok(Math.abs(back.km - t.distance / 1000) / (t.distance / 1000) < 0.01, `${back.km} km`);
  // el perfil se conserva: la altitud máxima y mínima salen casi iguales
  const mx = Math.max(...back.points.map((p) => p[2])), mn = Math.min(...back.points.map((p) => p[2]));
  assert.ok(Math.abs(mx - t.maxEle) < 25 && Math.abs(mn - t.minEle) < 25, `${mx}/${mn} vs ${t.maxEle}/${t.minEle}`);
});

test('enlace del plan: lo que llega de fuera se rechaza o se acota', async () => {
  const t = R.buildTrack(perfil(20, (k) => 100 + k).points);
  const bad = { name: '<img src=x onerror=alert(1)>' + 'x'.repeat(200), start: 'ayer', pace: { ftp: 9999, intent: 'volando', profile: 'x', rider: -4, drift: { on: true, pct: 90 } }, range: [5, 1], wps: [{ d: 99999999, type: 'x', name: 'a' }, { d: 100, type: '<b>', name: '<script>' }], cnames: { 'no-es-una-clave': 'x', '41.9,0.3': 'ok' } };
  const b = await R.decodePlan(await R.encodePlan(bad, t.points));
  assert.ok(!/[<>]/.test(b.name) && b.name.length <= 60);
  assert.equal(b.pace.ftp, 600); assert.equal(b.pace.rider, 30); assert.equal(b.pace.profile, 'road_endurance'); assert.equal(b.pace.terrain, 'road'); assert.equal(b.pace.drift.pct, 30);
  assert.equal(b.range, null);
  assert.equal(b.wps.length, 1); assert.ok(!/[<>]/.test(b.wps[0].name + b.wps[0].type));
  assert.deepEqual(Object.keys(b.cnames), ['41.9,0.3']);
  await assert.rejects(R.decodePlan('basura'), /cortado/);
  await assert.rejects(R.decodePlan('z' + 'A'.repeat(30)), /dañado|cortado/);
  await assert.rejects(R.decodePlan('z' + 'A'.repeat(13000)), /cortado/);
  // bomba de compresión: un megabyte de ceros comprimido ocupa poco, pero no se infla
  const bomb = 'z' + btoa(String.fromCharCode(...new Uint8Array(await new Response(new Blob([new Uint8Array(1_000_000)]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  await assert.rejects(R.decodePlan(bomb), /grande/);
  // ruta cortada a mitad
  const good = await R.encodePlan({ name: 'x' }, t.points);
  await assert.rejects(R.decodePlan(good.slice(0, Math.floor(good.length / 2))), /dañado|cortado/);
});

// ---- comparar lo previsto con lo real ----
/** Actividad sintética: se recorre `plan` con la línea de tiempos de `tl` (y una parada), con una muestra cada 5 s y algo de ruido. */
function rideOf(points, tl, { everyS = 5, stopAt = null, stopMin = 0, noise = 4, t0 = Date.UTC(2026, 5, 6, 7) } = {}) {
  seed2 = 11; const rnd = () => (seed2 = (seed2 * 16807) % 2147483647) / 2147483647 - 0.5;
  const out = []; let shift = 0, stopped = false;
  for (let s = 0; s <= tl.total / 1000; s += everyS) {
    const d = R.distAtTime(points, tl.t, s * 1000);
    if (stopAt !== null && !stopped && d >= stopAt) { stopped = true; for (let k = 0; k < stopMin * 60 / everyS; k++) { const p = R.pointAt(points, stopAt); out.push({ lat: p.lat + rnd() * 1e-5, lon: p.lon + rnd() * 1e-5, t: t0 + (s + k * everyS) * 1000, w: 0 }); } shift = stopMin * 60; }
    const p = R.pointAt(points, d);
    out.push({ lat: p.lat + rnd() * noise / 111000, lon: p.lon + rnd() * noise / 82000, t: t0 + (s + shift) * 1000, w: 180 });
  }
  return out;
}
let seed2 = 1;

test('comparar: ritmo real más lento y una parada de 10 min → diferencia, paradas y ritmo ajustado', () => {
  const t = R.buildTrack(perfil(40, (k) => (k < 10 ? 100 : k < 15 ? 100 + (k - 10) * 60 : k < 25 ? 400 - (k - 15) * 30 : 100)).points);
  const pace = { ftp: 250, intent: 'z2', profile: 'road_endurance', rider: 72, bike: 8, drift: { on: false }, ok: R.paceOk(undefined) };
  const plan = R.timeline(t.points, R.paceTimeline(pace));
  const real = R.timeline(t.points, R.paceTimeline({ ...pace, ftp: 215 }));
  const ride = rideOf(t.points, real, { stopAt: 20000, stopMin: 10 });
  const c = R.compareRide(t.points, plan, ride, R.findClimbs(t.points));
  assert.ok(c.coverage > 0.97 && c.offFrac < 0.02, `${c.coverage} ${c.offFrac}`);
  assert.ok(Math.abs(c.stopsMs / 60000 - 10) < 1.2, `paradas ${c.stopsMs / 60000} min`);
  assert.ok(Math.abs(c.realMoving - real.total) / real.total < 0.02, `real ${c.realMoving} vs ${real.total}`);
  assert.ok(Math.abs(c.ratio - real.total / plan.total) < 0.03, `ratio ${c.ratio} vs ${real.total / plan.total}`);
  assert.equal(c.rows.length, 1); assert.ok(c.rows[0].pct > 3 && c.rows[0].watts > 150);
  const f = R.fitPace(t.points, c.dA, c.dB, c.realMoving, pace);
  assert.ok(Math.abs(f.pace.ftp - 215) <= 3, `FTP ajustado ${f.pace.ftp}`);
  // «Personalizado»: los tres vatios se escalan con un factor común
  const cu = { ...pace, intent: 'custom', pFlat: 200, pClimb: 220, pDown: 100 };
  const pw = R.fitPace(t.points, c.dA, c.dB, c.realMoving, cu);
  assert.ok(pw.pace.pFlat < 200 && Math.abs(pw.pace.pClimb / pw.pace.pFlat - 1.1) < 0.02 && pw.pace.pDown < 100, JSON.stringify(pw.pace));
});

test('comparar: en una ida y vuelta por la misma carretera la vuelta no salta a la ida', () => {
  const A = perfil(20, () => 200).points, back = [...A].reverse().map((p) => ({ lat: p.lat, lon: p.lon, ele: p.ele }));
  const t = R.buildTrack([...A.map((p) => ({ lat: p.lat, lon: p.lon, ele: p.ele })), ...back]);
  const tl = R.timeline(t.points, { mode: 'speed', flatKmh: 26, terrain: 'road' });
  const ride = rideOf(t.points, tl, { noise: 6 });
  const m = R.matchRide(t.points, ride);
  assert.equal(m.off, 0);
  assert.ok(m.pts.every((q, i) => i === 0 || q.d >= m.pts[i - 1].d), 'la distancia nunca retrocede');
  assert.ok(m.pts[m.pts.length - 1].d > t.distance * 0.99);
  const mid = m.pts.find((q) => q.t >= ride[0].t + (tl.total / 1000 / 2) * 1000);
  assert.ok(Math.abs(mid.d - t.distance / 2) < 800, `a mitad de la salida va por el km ${mid.d / 1000}`);
  const c = R.compareRide(t.points, tl, ride, []);
  assert.ok(Math.abs(c.ratio - 1) < 0.03, `ratio ${c.ratio}`);
});

test('comparar: otra ruta se avisa y un archivo sin horas no sirve', () => {
  const t = R.buildTrack(perfil(20, () => 100).points);
  const lejos = Array.from({ length: 200 }, (_, i) => ({ lat: 42.5 + i * 1e-4, lon: 1 + i * 1e-4, t: i * 5000, w: null }));
  assert.throws(() => R.compareRide(t.points, R.timeline(t.points, {}), lejos, []), /misma ruta/);
  assert.deepEqual(R.parseRideGPX('<gpx><trk><trkseg><trkpt lat="1" lon="2"><ele>1</ele></trkpt></trkseg></trk></gpx>'), []);
  const g = R.parseRideGPX('<gpx><trkpt lat="41.5" lon="0.5"><time>2026-06-06T07:00:00Z</time><extensions><gpxtpx:TrackPointExtension><gpxtpx:power>213</gpxtpx:power></gpxtpx:TrackPointExtension></extensions></trkpt><trkpt lat="41.6" lon="0.5"><time>2026-06-06T07:00:05Z</time></trkpt></gpx>');
  assert.equal(g.length, 2); assert.equal(g[0].w, 213); assert.equal(g[1].w, null); assert.equal(g[1].t - g[0].t, 5000);
  assert.equal(R.medianOf([20, 24, 25, 40, 26, 25], 5), 25);
});

test('Analytics rechaza los trayectos FIT y GPX de Planner aunque tengan horas, y Planner puede abrirlos', () => {
  const { points } = R.buildTrack(perfil(3, () => 200).points);
  const tl = R.timeline(points, { mode: 'speed', kmh: 24 });
  for (const mode of ['central', 'off']) {
    const fit = buildCourseFit({ name: 'TVABC Ruta', ...fitPlanSchedule(points, tl, null, mode) });
    assert.equal(R.parseFIT(fit).points.length, points.length);
    assert.throws(() => R.parseRideFIT(fit), /trayecto.+actividad grabada/);
  }
  const gpx = R.toGPX('Ruta', points, [], { startMs: Date.UTC(2026, 0, 1), t: tl.t });
  assert.equal(R.parseGPX(gpx).points.length, points.length);
  assert.throws(() => R.parseRideGPX(gpx), /plan de TactikVelo.+actividad grabada/);
  assert.throws(() => R.parseRideGPX(gpx.replace('creator="TactikVelo"', "creator = 'TactikVelo'")), /actividad grabada/);
  assert.equal(R.parseRideGPX(gpx.replace('creator="TactikVelo"', 'creator="Garmin"')).length, points.length);
});

test('FIT de actividad: horas completas y comprimidas (con el cambio de ciclo de 32 s) y potencia', () => {
  const b = [];
  const u16 = (v) => b.push(v & 255, (v >> 8) & 255), u32 = (v) => b.push(v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255);
  const semi = (deg) => Math.round(deg / (180 / 2 ** 31));
  // definición 0: hora (253), lat, lon, potencia
  b.push(0x40, 0, 0); u16(20); b.push(4, 253, 4, 0x86, 0, 4, 0x85, 1, 4, 0x85, 7, 2, 0x84);
  b.push(0x00); u32(1000); u32(semi(41.5)); u32(semi(0.5)); u16(210);
  // definición 1 (sin hora): para los registros de hora comprimida
  b.push(0x41, 0, 0); u16(20); b.push(3, 0, 4, 0x85, 1, 4, 0x85, 7, 2, 0x84);
  const comp = (off, la, lo, w) => { b.push(0x80 | (1 << 5) | off); u32(semi(la)); u32(semi(lo)); u16(w); };
  comp(10, 41.501, 0.5, 220);  // 1000 = ..8 en el ciclo de 32 → 1002
  comp(20, 41.502, 0.5, 230);  // 1012
  comp(2, 41.503, 0.5, 240);   // el contador de 5 bits «da la vuelta»: 1026
  const body = Uint8Array.from(b), hdr = new Uint8Array(14); hdr[0] = 14; hdr[1] = 0x20; new DataView(hdr.buffer).setUint32(4, body.length, true); hdr.set([46, 70, 73, 84], 8);
  const file = new Uint8Array(14 + body.length); file.set(hdr); file.set(body, 14);
  const r = R.parseRideFIT(file), E = 631065600;
  assert.equal(r.length, 4);
  assert.deepEqual(r.map((q) => (q.t / 1000) - E), [1000, 1002, 1012, 1026]);
  assert.deepEqual(r.map((q) => q.w), [210, 220, 230, 240]);
  assert.ok(Math.abs(r[3].lat - 41.503) < 1e-5);
  // Mensaje file_id en el número local 2, con fabricante antes del tipo.
  const withType = (type) => {
    const fileId = [0x42, 0, 0, 0, 0, 2, 1, 2, 0x84, 0, 1, 0, 0x02, 1, 0, type];
    const typed = Uint8Array.from([...hdr, ...fileId, ...body]);
    new DataView(typed.buffer).setUint32(4, fileId.length + body.length, true);
    return typed;
  };
  assert.deepEqual(R.parseRideFIT(withType(4)), r);
  assert.throws(() => R.parseRideFIT(withType(5)), /FIT no es de actividad/);
  assert.throws(() => R.parseRideFIT(new Uint8Array(20)), /No es un archivo FIT/);
});

test('compararRide: una pausa sin puntos (pausa automática) cuenta como parada', () => {
  const t = R.buildTrack(perfil(40, () => 100).points);
  const tl0 = R.timeline(t.points, { mode: 'speed', kmh: 30, stopsPerHour: 0, stopsMin: 0 });
  const ride = []; let tt = 0;
  for (let d = 0; d <= t.distance; d += 8) { // 30 km/h = 8,3 m/s, un punto por segundo
    const p = R.pointAt(t.points, d); ride.push({ lat: p.lat, lon: p.lon, t: tt * 1000, w: null }); tt++;
    if (Math.abs(d - 20000) < 4) tt += 30 * 60; // 30 min sin grabar
  }
  const c = R.compareRide(t.points, tl0, ride, []);
  assert.ok(Math.abs(c.realMoving / 60000 - 80) < 4, `en movimiento ${c.realMoving / 60000} min`);
  assert.ok(c.stopsMs / 60000 > 25, `paradas ${c.stopsMs / 60000} min`);
});

test('matchRide: ida y vuelta con una pausa larga no salta a la vuelta', () => {
  const half = perfil(10, () => 100).points, back = half.slice(0, -1).reverse();
  const raw = [...half, ...back.map((p) => ({ ...p, lat: p.lat + 0.00003 }))];
  const t = R.buildTrack(raw.map((p, i) => ({ lat: p.lat, lon: p.lon, ele: 100 })));
  const ride = []; let tt = 0, seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 - 0.5; };
  for (let d = 0; d <= t.distance; d += 8) {
    const p = R.pointAt(t.points, d); ride.push({ lat: p.lat + rnd() * 0.0001, lon: p.lon + rnd() * 0.0001, t: tt * 1000, w: null }); tt++;
    if (Math.abs(d - 5000) < 4) tt += 1800;
  }
  const m = R.matchRide(t.points, ride);
  assert.ok(m.off / m.n < 0.05, `${m.off} de ${m.n} fuera`);
  assert.ok(m.pts[m.pts.length - 1].d > t.distance * 0.97, `llega a ${m.pts[m.pts.length - 1].d}`);
});

// Circuito de 20 km que cierra a unos 100 m, como una ruta real dibujada a mano.
function circuito() {
  const R0 = 20000 / (2 * Math.PI), KY = 110540, KX = 111320 * Math.cos(41.9 * Math.PI / 180);
  const en = (m) => ({ lat: 41.9 + R0 * Math.sin(m / R0) / KY, lon: 0.3 + R0 * Math.cos(m / R0) / KX });
  const raw = []; for (let m = 0; m <= 19900; m += 50) raw.push({ ...en(m), ele: 200 });
  // Actividad a 8 m/s entre dos metros del circuito (negativos: antes de la salida).
  const salida = (desde, hasta) => { const out = []; for (let m = desde, i = 0; m <= hasta; m += 8, i++) out.push({ ...en(m), t: i * 1000, w: null }); return out; };
  return { t: R.buildTrack(raw), salida };
}

test('matchRide: en una circular, grabar desde antes de la salida no pierde la actividad', () => {
  const { t, salida } = circuito(), ride = salida(-250, 19600);
  const m = R.matchRide(t.points, ride);
  assert.ok(m.pts[0].d < 50, `empieza en el km ${m.pts[0].d / 1000}`);
  assert.ok(m.pts.at(-1).d > t.distance - 600, `llega al km ${m.pts.at(-1).d / 1000}`);
  assert.ok(m.pts.length / m.n > 0.99, `${m.pts.length} de ${m.n}`);
  // Lo grabado antes de pasar por la salida queda fuera, no como tiempo parado en el km 0.
  assert.ok(m.pts[0].t >= 25000 && m.pts[0].t <= 40000, `primer punto a los ${m.pts[0].t / 1000} s`);
});

test('matchRide: empezar a mitad de una circular se sigue leyendo desde ese punto', () => {
  const { t, salida } = circuito(), ride = salida(10000, 29000);
  const m = R.matchRide(t.points, ride);
  assert.equal(m.n, ride.length);
  assert.ok(Math.abs(m.pts[0].d - 10000) < 100, `empieza en el km ${m.pts[0].d / 1000}`);
});

test('enlace del plan: una ruta muy sinuosa conserva el tramo y los avisos', async () => {
  const raw = []; for (let i = 0; i < 3000; i++) raw.push({ lat: 41.9 + i * 0.00002 + 0.01 * Math.sin(i / 8), lon: 0.3 + 0.01 * Math.cos(i / 8), ele: 200 });
  const t = R.buildTrack(raw);
  const code = await R.encodePlan({ name: 's', range: [t.distance * 0.2, t.distance * 0.7], wps: [{ d: t.distance * 0.9, type: 'agua', name: 'a' }] }, t.points);
  const back = await R.decodePlan(code);
  assert.ok(back.range, 'el tramo se ha perdido');
  assert.equal(back.wps.length, 1);
  const f = back.km * 1000;
  assert.ok(Math.abs(back.range[0] / f - 0.2) < 0.01 && Math.abs(back.wps[0].d / f - 0.9) < 0.01);
});

test('enlace del plan: una ruta de puntos iguales se rechaza', async () => {
  const pts = Array.from({ length: 5 }, () => ({ lat: 41.9, lon: 0.3, d: 0, es: 100 }));
  await assert.rejects(R.decodePlan(await R.encodePlan({ name: 'x' }, pts)));
});

test('muros: el aviso mide solo el tramo empinado', () => {
  const pts = []; for (let d = 0; d <= 1000; d += 10) pts.push({ d, lat: 41.9 + d * 9e-6, lon: 0.3, es: 100 + (d < 400 ? 0 : d < 520 ? (d - 400) * 0.2 : 24) });
  const t = R.buildTrack(pts.map((p) => ({ lat: p.lat, lon: p.lon, ele: p.es })));
  const w = R.findWalls(t.points);
  assert.equal(w.length, 1);
  assert.ok(w[0].avg > 0.17 && w[0].length < 170, `${w[0].avg} ${w[0].length}`);
});

test('poblaciones: por dónde pasa la ruta, por orden de importancia y sin pisarse en el perfil', () => {
  const t = perfil(20, () => 300); // de oeste a este por la latitud 41.9, 20 km
  const lonAt = (m) => 0.19 + m / 82900;
  const node = (id, name, place, m, extra = {}) => ({ type: 'node', id, lat: 41.9 + 0.002, lon: lonAt(m), tags: { name, place, ...extra } });
  const els = [node(1, 'Aldea', 'hamlet', 2000), node(2, 'Villa', 'town', 10000, { population: '17.000' }), node(3, 'Pueblo', 'village', 10500, { population: '800' }),
    node(4, 'Grande', 'village', 15000, { population: '1500' }), { type: 'node', id: 5, lat: 42.1, lon: lonAt(5000), tags: { name: 'Lejos', place: 'town' } },
    { type: 'node', id: 6, lat: 41.9, lon: lonAt(6000), tags: { name: 'Fuente', amenity: 'drinking_water' } }];
  const all = R.townsAlong(els, t.points);
  assert.deepEqual(all.map((x) => x.name), ['Villa', 'Grande', 'Pueblo', 'Aldea']); // «Lejos» queda a 22 km
  assert.ok(Math.abs(all[0].d - 10000) < 60);
  assert.equal(all[0].pop, 17000);
  assert.deepEqual(R.townsAlong(els, t.points, { types: ['city', 'town', 'village'] }).map((x) => x.name), ['Villa', 'Grande', 'Pueblo']);
  // ida y vuelta: el mismo pueblo sale en las dos pasadas
  const ida = Array.from({ length: 201 }, (_, i) => ({ lat: 41.9, lon: lonAt(i * 50), ele: 300 }));
  const iv = R.buildTrack([...ida, ...ida.slice(0, -1).reverse()]);
  assert.deepEqual(R.townsAlong([node(2, 'Villa', 'town', 5000)], iv.points).map((x) => Math.round(x.d / 1000)), [5, 15]);
  // en el perfil: «Pueblo» (a 500 m de «Villa») no cabe y se queda fuera; los demás, por orden de km
  const x = (d) => d / 20000 * 700, w = (n) => n.length * 6.5;
  assert.deepEqual(R.placeTowns(all, x, w, { x0: 0, x1: 700 }).map((p) => p.name), ['Aldea', 'Villa', 'Grande']);
  // en la lupa (más ancho por km) sí caben los dos
  assert.deepEqual(R.placeTowns(all, (d) => (d - 9000) / 3000 * 700, w, { x0: 0, x1: 700 }).filter((p) => p.x >= 0 && p.x <= 700).map((p) => p.name), ['Villa', 'Pueblo']);
});

test('avituallamientos: waypoints del .gpx, km a mano y nombre de la ruta', () => {
  const gpx = `<gpx><wpt lat="41.9" lon="0.2"><name>Avituallament 1</name><sym>Food</sym></wpt>
    <wpt lat="41.9" lon="0.25"><name>Mirador</name></wpt><wpt lat="41.9" lon="0.30"><name><![CDATA[Ravito & eau]]></name></wpt>
    <wpt lat="42.5" lon="0.2"><name>Avituallamiento lejos</name></wpt>
    <trk><name>Pedal de Foc</name><trkseg>${Array.from({ length: 201 }, (_, i) => `<trkpt lat="41.9" lon="${(0.19 + i * 50 / 82900).toFixed(6)}"></trkpt>`).join('')}</trkseg></trk></gpx>`;
  const g = R.parseGPX(gpx);
  assert.equal(g.name, 'Pedal de Foc');
  assert.equal(g.wpts.length, 4);
  const t = R.buildTrack(g.points);
  const st = R.stationsFromWpts(g.wpts, t.points);
  assert.deepEqual(st.map((x) => x.name), ['Avituallament 1', 'Ravito & eau']); // el mirador no; el lejano tampoco
  assert.ok(Math.abs(st[0].d - 829) < 60);
  assert.deepEqual(R.parseKmList('42, 85,5; 131 170 999', 200000), [42000, 85500, 131000, 170000]);
});

test('avituallamientos: tomas encajadas, comer de lo que dan y rellenar agua', () => {
  const t = perfil(120, () => 300), tl = R.timeline(t.points, { kmh: 25 }).t; // ~4 h 48 min
  const total = tl[tl.length - 1], P = t.points;
  const st = (km, food) => ({ d: km * 1000, ms: R.timeAt(P, tl, km * 1000), food, name: `Avit ${km}` });
  const foods = R.FOODS_DEFAULT.filter((f) => ['gel', 'barrita', 'platano'].includes(f.id));
  const base = R.fuelPlan(P, tl, { foods, everyMin: 30, smart: false });
  // un avituallamiento «paso de largo» no cambia nada
  assert.deepEqual(R.fuelPlan(P, tl, { foods, everyMin: 30, smart: false, stations: [st(50, 'no')] }).map((x) => x.ms), base.map((x) => x.ms));
  const plan = R.fuelPlan(P, tl, { foods, everyMin: 30, smart: false, stations: [st(50, 'suyo'), st(90, 'mio')] });
  const a = plan.find((x) => x.station === 'Avit 50'), b = plan.find((x) => x.station === 'Avit 90');
  assert.ok(a && b);
  assert.equal(a.ms, st(50).ms);
  assert.deepEqual(a.items.map((x) => x.id), ['avit']); // de lo que dan: no sale de los bolsillos
  assert.ok(a.items[0].hc >= 20);
  assert.ok(b.items.every((x) => x.id !== 'avit') && b.items.length > 0);
  // ninguna otra toma a menos de 10 min de un avituallamiento
  for (const x of plan) if (!x.station) assert.ok(Math.abs(x.ms - a.ms) >= 600000 && Math.abs(x.ms - b.ms) >= 600000);
  // con la toma cada hora, si no hay ninguna cerca se añade una
  const sparse = R.stationTomas([{ ms: 3600000, d: 0 }], [{ ms: 3 * 3600000, d: 1, food: 'suyo' }]);
  assert.equal(sparse.length, 2);
  // agua: un relleno en el avituallamiento evita quedarse seco
  const bottles = R.makeBottles(1, 600, null);
  assert.notEqual(R.drinkPlan(total, { mlh: 500, bottles }).runOut, null);
  const refills = [1, 2, 3, 4].map((h) => h * 3600000); // 600 ml a 500 ml/h duran 72 min: con un relleno cada hora, llega
  assert.equal(R.drinkPlan(total, { mlh: 500, bottles: R.makeBottles(1, 600, null), refills }).runOut, null);
});

test('bidones distintos: cada uno suma sus propios hidratos y sodio, y el relleno «igual» los repite', () => {
  const total = 6 * 3600000;
  const bottles = R.bottlesFrom([{ ml: 750, hc: 120, na: 600 }, { ml: 500, hc: 0, na: 0 }]);
  const p = R.drinkPlan(total, { mlh: 500, bottles });
  assert.ok(Math.abs(p.hcAt(total) - 120) < 0.01, `hc ${p.hcAt(total)}`);
  assert.ok(Math.abs(p.naAt(total) - 600) < 0.01);
  assert.equal(p.carried, 1250);
  // con un relleno a media salida y «igual» (refill null), el bidón de 120 g vuelve a salir con 120 g
  const q = R.drinkPlan(total, { mlh: 750, bottles, refills: [2 * 3600000], refill: null });
  assert.ok(q.hcAt(total) > 120 + 60, `con relleno ${q.hcAt(total)}`);
  assert.equal(R.autoNa(30), 300);
  assert.equal(R.autoNa(0), 0);
});

test('migra los bidones antiguos conservando el sodio real y sin perder el relleno', () => {
  const byId = Object.fromEntries(R.FOODS_DEFAULT.map((f) => [f.id, f]));
  const F = R.migrateBottles({ bottlesN: 2, bottleMl: 600, drink: 'bebener', refillWith: 'agua' }, byId);
  assert.equal(F.bottles.length, 2);
  assert.deepEqual([F.bottles[0].ml, F.bottles[0].hc, F.bottles[0].na], [600, 72, 480]); // 60 g y 400 mg cada 500 ml
  assert.equal(F.refillWith, 'agua');
  assert.equal(F.v, 3);
  assert.equal(F.bottlesN, undefined);
  // bebida que ya no existe: agua; y no se vuelve a migrar
  const G = R.migrateBottles({ bottlesN: 1, bottleMl: 750, drink: 'mio-borrada' }, byId);
  assert.deepEqual([G.bottles[0].hc, G.bottles[0].na], [0, 0]);
  assert.equal(G.refillWith, 'igual');
  assert.equal(R.migrateBottles(G, byId).bottles.length, 1);
});

test('avituallamiento: con solo dátiles el plan se monta con dátiles, también en subida y sin gel', () => {
  const t = R.buildTrack(perfil(100, (k) => (k < 30 ? 100 : k < 40 ? 100 + (k - 30) * 60 : 700)).points);
  const tl = R.timeline(t.points, { flatKmh: 26 });
  const datil = R.FOODS_DEFAULT.find((f) => f.id === 'datil');
  const drink = R.drinkPlan(tl.total, { mlh: 500, bottles: R.bottlesFrom([{ ml: 750, hc: 60, na: 600 }]) });
  const plan = R.fuelPlan(t.points, tl.t, { gph: 60, everyMin: 30, foods: [datil], drink, tempC: 15 });
  assert.ok(plan.length >= 6);
  const ids = new Set(plan.flatMap((x) => x.items.map((i) => i.id)));
  assert.deepEqual([...ids], ['datil']);
  const con = R.fuelTotals(plan, { datil }, tl.total, { gph: 60, drink });
  assert.ok(con.hc >= 0.85 * (60 * tl.total) / 3600000, `hc ${con.hc}`);
  // algún dátil cae fuera de los dos primeros tercios o en subida: antes se saltaba la toma
  assert.ok(plan.some((x) => x.ms > tl.total * 2 / 3));
});

test('avituallamiento con «solo lo que llevo»: no se gasta todo en las primeras tomas', () => {
  const t = R.buildTrack(perfil(80, () => 100).points);
  const tl = R.timeline(t.points, { flatKmh: 26 });
  const byId = Object.fromEntries(R.FOODS_DEFAULT.map((f) => [f.id, f]));
  const plan = R.fuelPlan(t.points, tl.t, { gph: 120, everyMin: 60, foods: [byId.datil, byId.gel], stock: { datil: 3, gel: 2 }, tempC: 15 });
  const units = plan.map((x) => x.items.reduce((a, i) => a + i.n, 0));
  assert.ok(units[0] <= 2, `primera toma ${units}`);
  assert.ok(units.reduce((a, b) => a + b, 0) <= 5);
});

test('paradas concretas: el rato parado se suma a lo que viene después y no mueve la llegada a la parada', () => {
  const t = R.buildTrack(perfil(60, () => 100).points);
  const base = R.timeline(t.points, { flatKmh: 27 });
  const con = R.timeline(t.points, { flatKmh: 27, dwells: [{ d: 20000, min: 30 }] });
  assert.ok(Math.abs(con.total - base.total - 30 * 60000) < 1000, `total ${con.total - base.total}`);
  assert.ok(Math.abs(R.timeAt(t.points, con.t, 20000) - R.timeAt(t.points, base.t, 20000)) < 30000, 'llegada a la parada');
  assert.ok(R.timeAt(t.points, con.t, 40000) - R.timeAt(t.points, base.t, 40000) > 29 * 60000);
});

test('una parada donde te traen comida entra en el plan en su km y el resto se ajusta', () => {
  const t = R.buildTrack(perfil(100, () => 100).points);
  const tl = R.timeline(t.points, { flatKmh: 26 });
  const foods = R.FOODS_DEFAULT.filter((f) => ['gel', 'barrita', 'platano'].includes(f.id));
  const st = { d: 50000, ms: R.timeAt(t.points, tl.t, 50000), name: 'Casa', food: 'trae', bring: [{ name: 'Arroz y pollo', g: 150, hc: 45, na: 400 }] };
  const sin = R.fuelPlan(t.points, tl.t, { gph: 60, everyMin: 30, foods });
  const con = R.fuelPlan(t.points, tl.t, { gph: 60, everyMin: 30, foods, stations: [st] });
  const tk = con.find((x) => x.station);
  assert.ok(tk && Math.abs(tk.ms - st.ms) < 1000);
  assert.equal(tk.items[0].hc, 45);
  assert.equal(tk.items[0].name, 'Arroz y pollo');
  const hc = (pl) => pl.reduce((a, x) => a + x.items.reduce((b, i) => b + (i.hc ?? R.FOODS_DEFAULT.find((f) => f.id === i.id).hc * i.n), 0), 0);
  assert.ok(hc(con) < hc(sin) + 40, `con ${hc(con)} sin ${hc(sin)}`); // lo que te traen sustituye comida tuya
  // sin hidratos escritos no cuenta: se comporta como «lo mío»
  const vacio = R.fuelPlan(t.points, tl.t, { gph: 60, everyMin: 30, foods, stations: [{ ...st, bring: [{ name: 'Nada', hc: 0 }] }] });
  assert.ok(!vacio.some((x) => x.items.some((i) => i.id === R.AVIT_FOOD.id)));
  // un enlace ajeno: acota lo que trae
  const lim = R.cleanBring([{ name: '<b>x</b>'.repeat(10), hc: 9999, na: -5, g: 'a' }])[0];
  assert.ok(lim.name.length <= 20 && !/[<>]/.test(lim.name));
  assert.deepEqual([lim.g, lim.hc, lim.na], [0, 300, 0]);
});

test('enlace del plan: lo que te traen en una parada y el rato parado viajan en el enlace y se acotan', async () => {
  const t = R.buildTrack(perfil(60, () => 100).points);
  const plan = { name: 'Fondo', start: Date.UTC(2031, 5, 1, 7), wps: [
    { d: 30000, type: 'oficial', name: 'Bar', food: 'trae', stop: 15, water: true, bring: [{ name: 'Arroz y pollo', g: 150, hc: 45, na: 400 }] },
    { d: 40000, type: 'oficial', name: 'Raro', food: 'trae', stop: 99999, bring: [{ name: 'x', hc: 9999 }] },
  ] };
  const back = await R.decodePlan(await R.encodePlan(plan, t.points, { max: 200 }));
  const [a, b] = back.wps.filter((w) => w.type === 'oficial');
  assert.equal(a.food, 'trae');
  assert.equal(a.stop, 15);
  assert.deepEqual(a.bring[0], { name: 'Arroz y pollo', g: 150, hc: 45, na: 400 });
  assert.ok(!b.stop || b.stop <= 180);
  assert.ok(b.bring.every((i) => i.hc <= 300));
});

test('paradas entre dos puntos: se llega a su hora, la posición no avanza mientras dura y luego sigue', () => {
  // puntos cada 1 km y una parada de 30 min en el km 40,4 (entre dos puntos)
  const t = R.buildTrack(perfil(60, () => 100).points);
  const base = R.timeline(t.points, { flatKmh: 27 });
  const con = R.timeline(t.points, { flatKmh: 27, dwells: [{ d: 40400, min: 30 }] });
  const llega = R.timeAt(t.points, con.t, 40400), antes = R.timeAt(t.points, base.t, 40400);
  assert.ok(Math.abs(llega - antes) < 1000, `llegada ${(llega - antes) / 60000} min de más`);
  assert.ok(Math.abs(R.distAtTime(t.points, con.t, llega + 10 * 60000) - 40400) < 1, 'parado');
  assert.ok(Math.abs(R.distAtTime(t.points, con.t, llega + 30 * 60000) - 40400) < 5, 'al terminar');
  assert.ok(R.distAtTime(t.points, con.t, llega + 35 * 60000) > 40400);
  assert.ok(Math.abs(R.timeAt(t.points, con.t, 41000) - R.timeAt(t.points, base.t, 41000) - 30 * 60000) < 1000);
  // las tomas automáticas dentro del rato parado se quitan
  const tomas = [{ ms: 100 }, { ms: 1000 }, { ms: 1200 + 20 * 60000 }, { ms: 1200 + 60 * 60000 }];
  const st = { ms: 1200, d: 1, food: 'mio', name: 'Bar', stop: 45 };
  const out = R.stationTomas(tomas, [st]);
  assert.ok(!out.some((x) => !x.station && x.ms > 1200 && x.ms < 1200 + 45 * 60000), JSON.stringify(out.map((x) => x.ms)));
});

test('chuleta: solo salen los puntos de agua que usas, sin duplicados, y la parada gana al relleno', () => {
  const w = R.usedWater({ refills: [{ d: 30000, ms: 1, name: 'Fuente de X' }, { d: 30100, ms: 1, name: 'otra' }, { d: 60000, ms: 2, name: 'Rellenar bidones' }], stations: [{ d: 60100, ms: 2, name: 'Avit 1' }] });
  assert.deepEqual(w.map((x) => [x.d, x.name, x.src]), [[30000, 'Fuente de X', 'relleno'], [60100, 'Avit 1', 'parada']]);
  assert.deepEqual(R.usedWater({}), []);
});

test('chuleta de tubo: filas por km, la toma de una parada es una sola fila y el agua de la parada no se repite', () => {
  const stops = [{ d: 50000, ms: 5, name: 'Bar', stop: 15, water: true }, { d: 80000, ms: 8, name: 'Meta volante', stop: 0, water: false }];
  const tomas = [{ d: 20000, ms: 2, text: 'Gel + Barrita', grams: 45 }, { d: 50000, ms: 5, text: 'Arroz y pollo', grams: 45, station: 'Bar' }];
  const water = R.usedWater({ refills: [{ d: 35000, ms: 3, name: 'Fuente de X' }], stations: [stops[0]] });
  const rows = R.tubeRows({ tomas, stops, water, puertos: [{ d: 20000, ms: 2, n: 1, name: 'Subida 1', len: 4000, avg: 0.06 }] });
  assert.deepEqual(rows.map((r) => [r.kind, r.d]), [['puerto', 20000], ['toma', 20000], ['agua', 35000], ['parada', 50000], ['parada', 80000]]);
  const bar = rows.find((r) => r.title === 'Bar');
  assert.equal(bar.eat, 'Arroz y pollo'); assert.equal(bar.stop, 15); assert.ok(bar.water);
  assert.equal(R.tubeRows({}).length, 0);
});

test('bidón que coges por el camino: no cuenta hasta que lo coges, y si llegas sin agua antes, se avisa', () => {
  const H = 3600000, bot = (extra = {}) => ({ ml: 600, ml0: 600, hc: 0, na: 0, pickMs: null, ...extra });
  // dos bidones al salir a 600 ml/h: 2 h de agua; en 4 h te quedas sin agua a las 2 h
  const base = R.drinkPlan(4 * H, { mlh: 600, bottles: [bot(), bot()] });
  assert.equal(base.runOut, 2 * H);
  // un tercero que coges en la hora 1,5 sustituye al bidón vacío (solo caben dos) y alarga hasta las 3 h
  const con = R.drinkPlan(4 * H, { mlh: 600, bottles: [bot(), bot(), bot({ pickMs: 1.5 * H })] });
  assert.ok(Math.abs(con.runOut - 3 * H) < 1000, `${con.runOut / H} h`);
  assert.equal(con.carried, 1200); assert.equal(con.picked, 600); assert.equal(con.capacity, 1800);
  // lo coges cuando ya te has quedado sin agua: el aviso se mantiene a las 2 h (antes de cogerlo)
  assert.equal(R.drinkPlan(4 * H, { mlh: 600, bottles: [bot(), bot(), bot({ pickMs: 3 * H })] }).runOut, 2 * H);
  // un relleno antes de cogerlo no «crea» el bidón: dos llenos hasta las 3 h, luego el cogido a las 3 h
  const rel = R.drinkPlan(4 * H, { mlh: 600, bottles: [bot(), bot(), bot({ pickMs: 3 * H })], refills: [1 * H] });
  assert.equal(rel.runOut, null);
  const sinCoger = R.drinkPlan(4 * H, { mlh: 600, bottles: [bot(), bot(), bot({ pickMs: 3 * H })], refills: [1 * H, 2.5 * H] });
  assert.equal(sinCoger.runOut, null);
  // cogerlo después de la meta no cuenta; el de siempre sigue igual sin `pick`
  assert.equal(R.drinkPlan(4 * H, { mlh: 600, bottles: [bot(), bot(), bot({ pickMs: 5 * H })] }).runOut, 2 * H);
  // lo que lleva el bidón cogido solo se bebe desde que lo coges
  const hc = R.drinkPlan(4 * H, { mlh: 600, bottles: [bot(), bot({ hc: 0 }), bot({ hc: 60, pickMs: 1 * H })] });
  assert.equal(hc.hcAt(0.9 * H), 0); assert.ok(hc.hcAt(3 * H) > 0);
  assert.deepEqual(R.bottlesFrom([{ ml: 600, hc: 30, na: 300, pick: { d: 50000 } }, { ml: 750, hc: 0, na: 0 }], (d) => d * 100).map((b) => b.pickMs), [5000000, null]);
});

test('chuleta de tubo: el bidón que coges sale como fila propia', () => {
  const rows = R.tubeRows({ picks: [{ d: 40000, ms: 4, name: 'Bar', ml: 750 }], water: [{ d: 20000, ms: 2, name: 'Fuente', src: 'relleno' }] });
  assert.deepEqual(rows.map((r) => [r.kind, r.d]), [['agua', 20000], ['bidon', 40000]]);
  assert.equal(rows[1].ml, 750);
});

test('mi hora tipo: se repite cada hora, la última hora sale parcial y no se cuelan alimentos ni sales ni cafeína', () => {
  const t = R.buildTrack(perfil(100, () => 100).points);
  const tl = R.timeline(t.points, { flatKmh: 25 });                        // ~4 h
  const foods = R.FOODS_DEFAULT.filter((f) => ['dátil', 'guayaba', 'dat', 'platano', 'gel', 'sales', 'cafeina'].some((k) => f.id.includes(k) || f.kind === k));
  const dat = foods.find((f) => f.id === 'platano') || foods[0], gel = foods.find((f) => f.id === 'gel') || foods[1];
  const pattern = { every: 60, slots: [{ min: 15, items: [{ id: dat.id, n: 2 }] }, { min: 45, items: [{ id: gel.id, n: 1 }] }] };
  const plan = R.fuelPlan(t.points, tl.t, { gph: 60, foods: foods.filter((f) => f.kind !== 'bebida'), pattern });
  const mins = plan.map((x) => Math.round(x.ms / 60000));
  assert.deepEqual(mins.slice(0, 4), [15, 45, 75, 105]);
  assert.ok(mins.every((m) => m % 60 === 15 || m % 60 === 45));
  assert.ok(plan.every((x) => x.items.every((i) => [dat.id, gel.id].includes(i.id))), 'sin sales ni cafeína automáticas');
  assert.deepEqual(plan[0].items, [{ id: dat.id, n: 2 }]);
  assert.ok(plan[plan.length - 1].ms <= tl.total - 10 * 60000, 'no se come en la meta');
  // alimento que ya no existe y patrón vacío: se limpia / vuelve al plan automático
  assert.deepEqual(R.normalizeHourSlots([{ min: 15, items: [{ id: 'nada', n: 2 }] }], { ids: new Set([dat.id]) }), []);
  const auto = R.fuelPlan(t.points, tl.t, { gph: 60, foods: foods.filter((f) => f.kind !== 'bebida'), pattern: { slots: [] } });
  assert.ok(auto.length > 0 && auto.some((x) => x.ms % 3600000 !== 15 * 60000));
  // minutos fuera de rango, dos tomas en el mismo minuto, unidades acotadas
  const nz = R.normalizeHourSlots([{ min: 15, items: [{ id: dat.id, n: 2 }] }, { min: 15.4, items: [{ id: dat.id, n: 9 }, { id: gel.id, n: 1 }] }, { min: 99, items: [{ id: gel.id, n: 1 }] }]);
  assert.deepEqual(nz.map((x) => x.min), [15, 59]);
  assert.equal(nz[0].items.find((i) => i.id === dat.id).n, 6);
  // el interruptor del terreno solo mueve ≤ 8 min y mantiene el orden
  const mv = R.fuelPlan(t.points, tl.t, { gph: 60, foods: foods.filter((f) => f.kind !== 'bebida'), pattern: { ...pattern, terrain: true } });
  assert.equal(mv.length, plan.length);
  assert.ok(mv.every((x, i) => Math.abs(x.ms - plan[i].ms) <= 8 * 60000 && (!i || x.ms > mv[i - 1].ms)));
  // salida corta: la hora tipo no llega a aplicarse
  const short = R.timeline(R.buildTrack(perfil(6, () => 100).points).points, { flatKmh: 25 });
  assert.deepEqual(R.fuelPlan(t.points.slice(0, 5), short.t.slice(0, 5), { foods, pattern: { slots: [{ min: 0, items: [{ id: dat.id, n: 1 }] }] } }).length, 0);
});

test('un relleno «igual» tras coger un bidón vuelve a lo que llevabas al salir en ese hueco', () => {
  const H = 3600000, bot = (hc, extra = {}) => ({ ml: 600, ml0: 600, hc, na: 0, pickMs: null, ...extra });
  // 1 hueco de 40 g; coges uno de 80 g en la hora 1,5 y rellenas en la hora 3: la hora 4 se bebe de lo de 40 g
  const pl = R.drinkPlan(5 * H, { mlh: 600, bottles: [bot(40), bot(80, { pickMs: 1.5 * H })], refills: [3 * H] });
  const hcHour4 = pl.hcAt(4 * H) - pl.hcAt(3 * H);
  assert.ok(Math.abs(hcHour4 - 40) < 0.5, `${hcHour4}`);
});

test('hora tipo: una parada «como lo mío» sin tomas cerca no mete reparto automático y suma las cercanas', () => {
  const foods = [{ id: 'bar', name: 'Barrita', kind: 'solido', hc: 30, on: true }, { id: 'gel', name: 'Gel', kind: 'gel', hc: 25, on: true }];
  const base = { ms: 3600000, d: 20000, station: { ms: 3600000, d: 20000, food: 'mio', stop: 0, name: 'P' } };
  const t = R.stationTomas([{ ms: 1800000, d: 10000, grams: 0, moved: '', items: [{ id: 'bar', n: 2 }] }], [base.station]);
  const st = t.find((x) => x.station);
  assert.ok(st && !st.items);
  const merged = R.stationTomas([{ ms: 1000000, d: 9000, grams: 0, moved: '', items: [{ id: 'bar', n: 2 }] }, { ms: 1200000, d: 9500, grams: 0, moved: '', items: [{ id: 'gel', n: 1 }] }],
    [{ ms: 1100000, d: 9200, food: 'mio', stop: 0, name: 'P' }]);
  assert.equal(merged.length, 1);
  assert.deepEqual(merged[0].items.map((x) => `${x.id}x${x.n}`).sort(), ['barx2', 'gelx1']);
  const plan = R.fuelPlan([{ d: 0, es: 0 }, { d: 40000, es: 0 }].map((p, i) => ({ ...p, lat: 0, lon: i })), new Float64Array([0, 7200000]), { gph: 60, everyMin: 30, smart: false, pattern: { slots: [{ min: 30, items: [{ id: 'bar', n: 2 }] }], terrain: false }, foods, stations: [{ ms: 3600000, d: 20000, food: 'mio', stop: 0, name: 'P' }] });
  assert.ok(plan.filter((x) => x.station).every((x) => (x.items || []).every((i) => i.id === 'bar')));
});

test('sodio orientativo: interpola sin saltos, respeta el sudor y la duración', () => {
  assert.equal(R.sodiumRange(null), null);
  assert.equal(R.sodiumRange(undefined), null);
  assert.equal(R.sodiumRange(NaN), null);
  const a = R.sodiumRange(19.9), b = R.sodiumRange(20.1);
  assert.ok(Math.abs(b.mid - a.mid) <= 50, 'sin salto de 150 mg/h a los 20 °C');
  let prev = null;
  for (let t = -5; t <= 45; t += 0.5) { const r = R.sodiumRange(t); assert.ok(r.lo <= r.mid && r.mid <= r.hi); assert.ok(prev === null || (r.mid >= prev && r.mid - prev <= 50)); assert.equal(r.mid % 50, 0); prev = r.mid; }
  assert.deepEqual([R.sodiumRange(31.5).lo, R.sodiumRange(31.5).hi], [650, 850]);
  const n = R.sodiumRange(24), lo = R.sodiumRange(24, 'low'), hi = R.sodiumRange(24, 'high');
  assert.ok(lo.hi < n.hi && hi.hi > n.hi);
  assert.deepEqual(R.sodiumRange(24, 'raro'), n, 'un valor raro cuenta como normal');
  assert.ok(R.sodiumRange(30, 'normal', 60).skip);
  const m = R.sodiumRange(30, 'normal', 120), f = R.sodiumRange(30, 'normal', 300);
  assert.equal(m.part, 'baja'); assert.ok(m.hi < f.hi && !f.skip);
});

test('sodio orientativo: límites de duración y multiplicadores', () => {
  assert.ok(R.sodiumRange(30, 'normal', 89).skip && !R.sodiumRange(30, 'normal', 90).skip);
  assert.equal(R.sodiumRange(30, 'normal', 179).part, 'baja');
  assert.equal(R.sodiumRange(30, 'normal', 180).part, '');
  assert.equal(R.sodiumRange(30, 'normal', null).part, '');
  const m = R.sodiumRange(30, 'normal', 120), f = R.sodiumRange(30, 'normal', 300);
  assert.equal(m.lo, f.lo); assert.ok(m.lo <= m.mid && m.mid <= m.hi);
  assert.deepEqual([R.sodiumRange(5, 'low').lo, R.sodiumRange(5, 'low').hi], [150, 200]);
  assert.deepEqual([R.sodiumRange(38, 'high').lo, R.sodiumRange(38, 'high').hi], [1100, 1400]);
});

test('fluidRange: rango por temperatura, sin saltos y sin tope máximo', () => {
  assert.equal(R.fluidRange(null), null); assert.equal(R.fluidRange(NaN), null); assert.equal(R.fluidRange(undefined), null); assert.equal(R.fluidRange('x'), null);
  let prev = null;
  for (let t = -5; t <= 45; t += 0.5) {
    const r = R.fluidRange(t);
    assert.ok(r.lo <= r.mid && r.mid <= r.hi, `lo<=mid<=hi a ${t}`);
    assert.ok(r.lo >= 250, `mínimo a ${t}: ${JSON.stringify(r)}`);
    if (prev) { assert.ok(r.mid >= prev.mid && r.hi >= prev.hi, `monótono a ${t}`); assert.ok(r.hi - prev.hi <= 50 && r.mid - prev.mid <= 50, `sin saltos a ${t}`); }
    prev = r;
  }
  for (const sw of ['low', 'normal', 'high']) for (let x = -5; x <= 45; x += 0.5) { const r = R.fluidRange(x, sw); assert.ok(r.lo <= r.mid && r.mid <= r.hi, `${sw} a ${x}: ${JSON.stringify(r)}`); }
  const hot = R.fluidRange(38, 'high'); assert.ok(hot.hi > 1200 && hot.lo <= hot.mid && hot.mid <= hot.hi, JSON.stringify(hot)); // sin tope: 1000 × 1,25
  assert.ok(R.fluidRange(28, 'low').mid <= R.fluidRange(28).mid && R.fluidRange(28).mid <= R.fluidRange(28, 'high').mid);
  assert.deepEqual(R.fluidRange(20, 'raro'), R.fluidRange(20));
  assert.equal(R.drinkPerHour(null), 500); assert.equal(R.drinkPerHour(28), R.fluidRange(28).mid);
});

test('drinkPlan: holders explícito marca el exceso y no cambia el plan por defecto', () => {
  const H = 3600000, b = (n) => Array.from({ length: n }, () => ({ ml: 750, ml0: 750, hc: 0, na: 0 }));
  const a = R.drinkPlan(6 * H, { mlh: 600, bottles: b(4) }), c = R.drinkPlan(6 * H, { mlh: 600, bottles: b(4), holders: 2 });
  assert.equal(a.over, 0); assert.equal(c.over, 2); assert.equal(c.holders, 2); assert.equal(c.runOut, a.runOut);
  // sustitución al coger un bidón con los sitios llenos
  const withPick = (hold) => R.drinkPlan(6 * H, { mlh: 600, bottles: [...b(2), { ml: 750, ml0: 750, hc: 0, na: 0, pickMs: 2 * H }], holders: hold });
  assert.ok(withPick(3).runOut === null || withPick(2).runOut === null || withPick(3).runOut >= withPick(2).runOut, 'con más sitios no se acaba antes');
});

test('fuelTotals reparte el sodio en bebida, comida y pastillas (por tipo, no por id)', () => {
  const byId = { g: { id: 'g', kind: 'gel', hc: 25, na: 50, caf: 0 }, mias: { id: 'mias', kind: 'sales', hc: 0, na: 300, caf: 0 } };
  const drink = { hcAt: () => 60, naAt: () => 400 };
  const tomas = [{ ms: 1800000, items: [{ id: 'g', n: 2 }] }, { ms: 3600000, items: [{ id: 'mias', n: 1 }] }];
  const t = R.fuelTotals(tomas, byId, 7200000, { gph: 60, drink });
  assert.equal(t.naFood, 100); assert.equal(t.naSalts, 300); assert.equal(t.naDrink, 400);
  assert.equal(t.na, t.naFood + t.naSalts + t.naDrink);
  assert.equal(R.fuelTotals([], byId, 3600000).naDrink, 0);
});

test('profileByTime: muestras en tiempo, pendiente por distancia y paradas marcadas', () => {
  const pts = Array.from({ length: 11 }, (_, i) => ({ d: i * 1000, es: 100 + i * 50, lat: 42 + i * 0.009, lon: 0.1 }));
  const tm = pts.map((_, i) => i * 120000); tm.dw = [];
  const pr = R.profileByTime(pts, tm, tm[10], 20);
  assert.equal(pr.length, 21); assert.equal(pr[0].d, 0); assert.ok(Math.abs(pr[20].d - 10000) < 1);
  assert.ok(pr.every((x) => Number.isFinite(x.g) && Number.isFinite(x.es)));
  assert.equal(R.slopeKind(pr[10].g), 'subida'); // 50 m por km = 5 %
  assert.ok(!pr.some((x) => x.stop));
});
test('slopeKind usa los umbrales del plan', () => {
  assert.equal(R.slopeKind(-0.04), 'bajada'); assert.equal(R.slopeKind(0), 'llano'); assert.equal(R.slopeKind(0.03), 'subida'); assert.equal(R.slopeKind(0.08), 'rampa');
});

test('solarTimes: duración del día en Monzón (junio y diciembre) y polos', () => {
  const h = (a) => (a.set - a.rise) / 3600000;
  const jun = R.solarTimes(41.91, 0.19, Date.UTC(2026, 5, 21, 10)), dic = R.solarTimes(41.91, 0.19, Date.UTC(2026, 11, 21, 10));
  assert.ok(Math.abs(h(jun) - 15.3) < 0.25, `junio ${h(jun)}`); assert.ok(Math.abs(h(dic) - 9.2) < 0.25, `diciembre ${h(dic)}`);
  // orto de junio en Monzón: sobre las 04:20 UTC (06:20 hora de verano), con margen de 15 min
  assert.ok(Math.abs(new Date(jun.rise).getUTCHours() * 60 + new Date(jun.rise).getUTCMinutes() - 260) < 15, new Date(jun.rise).toISOString());
  assert.equal(R.solarTimes(80, 0, Date.UTC(2026, 5, 21, 10)), null);
});

test('hoja de ruta: filas por km, subida con categoría en dos filas, repecho en una y toma fundida con su parada', async () => {
  const R = await import('../logic.js');
  const rows = R.hojaRutaRows({
    distance: 60000,
    climbs: [{ start: 12000, end: 20000, len: 8000, gain: 400, avg: 0.05, cat: '3', name: 'Puerto A' }, { start: 40000, end: 41000, len: 1000, gain: 50, avg: 0.05, cat: '' }],
    tomas: [{ d: 5000, items: ['Gel'], grams: 25 }, { d: 30100, items: ['Barrita', 'Plátano'], grams: 60, station: 'Parada 1' }],
    stations: [{ i: 0, d: 30000, name: 'Parada 1', stop: 5, water: true }],
    refills: [{ d: 45000, name: 'Fuente X' }], picks: [{ d: 25000, ml: 750, name: '' }],
    wps: [{ d: 50000, name: 'Bar', type: 'bar' }, { d: 30000, name: 'Parada 1', type: 'oficial' }],
    ele: (d) => 700 + d / 1000,
  });
  const kinds = rows.map((r) => `${r.kind}@${Math.round(r.d / 1000)}`);
  assert.deepEqual(kinds, ['start@0', 'toma@5', 'climb-start@12', 'climb-top@20', 'pick@25', 'station@30', 'refill@45', 'wp@50', 'finish@60'], 'los repechos no salen en la lista de tomas');
  assert.equal(rows.filter((r) => r.kind === 'toma').length, 1, 'la toma de la parada no se repite');
  const st = rows.find((r) => r.kind === 'station'); assert.deepEqual(st.items, ['Barrita', 'Plátano']); assert.equal(st.grams, 60); assert.equal(st.stop, 5); assert.equal(st.tomaRef, 1);
  assert.equal(rows.find((r) => r.kind === 'climb-top').ele, 720);
  assert.equal(rows.filter((r) => r.kind === 'wp').length, 1, 'las paradas oficiales no salen como waypoint');
});

test('hoja de ruta: descarta lo que cae fuera de la ruta y empareja la toma con la parada del mismo nombre', async () => {
  const R = await import('../logic.js');
  const rows = R.hojaRutaRows({ distance: 10000, wps: [{ d: 12000, name: 'Fuera', type: 'bar' }, { d: -5, name: 'Antes', type: 'bar' }],
    stations: [{ i: 0, d: 5000, name: 'A' }, { i: 1, d: 5100, name: 'B' }], tomas: [{ d: 5050, items: ['Gel'], grams: 25, station: 'B' }] });
  assert.deepEqual(rows.map((r) => r.kind), ['start', 'station', 'station', 'finish']);
  assert.deepEqual(rows.filter((r) => r.kind === 'station').map((r) => r.items.length), [0, 1], 'la toma va a la parada B');
});

test('vista rápida: alertas, tiempo por horas y filas pendientes', () => {
  const H = 3600000, e0 = Date.UTC(2026, 5, 6, 7, 0), mk = (i, o = {}) => ({ eta: e0 + i * 0.5 * H, d: i * 5000, temp: 20, feels: 20, rainProb: 0, wind: 10, rel: { kind: 'favor' }, ...o });
  const along = Array.from({ length: 9 }, (_, i) => mk(i));
  assert.deepEqual(R.rideAlerts({ start: e0, end: e0 + 4 * H, along }), []);
  assert.deepEqual(R.rideAlerts({ start: e0, end: e0 + 4 * H, sun: { rise: e0 + H, set: e0 + 9 * H }, along }), ['sales de noche']);
  const dura = R.rideAlerts({ start: e0, end: e0 + 4 * H, along: [mk(0, { rainProb: 60 }), mk(1, { wind: 30 }), mk(2, { feels: 2 }), mk(3, { feels: 35 })] });
  assert.equal(dura.length, 3, 'como mucho tres'); assert.deepEqual(dura.slice(0, 2), ['lluvia 60 %', 'viento fuerte']);
  const hh = R.hourlyRows(along);
  assert.ok(hh.length >= 4 && hh.length <= 8 && hh[0].eta === e0, 'una fila por hora, empezando por la salida');
  assert.deepEqual(R.hourlyRows([]), []);
  const rows = [{ kind: 'start', d: 0, ms: 0 }, { kind: 'climb', d: 1000, ms: 6e5 }, { kind: 'climb-start', d: 2000, ms: 1e6 }, { kind: 'climb-top', d: 3000, ms: 1.5e6 }, { kind: 'wp', type: 'peligro', d: 3500, ms: 1.6e6 },
    { kind: 'wp', type: 'agua', d: 4000, ms: 2e6 }, { kind: 'toma', d: 5000, ms: 2.5e6 }, { kind: 'finish', d: 9000, ms: 5e6 }];
  const antes = R.quickView({ rows, now: e0 - H, start: e0, total: 5e6 });
  assert.equal(antes.mode, 'before'); assert.deepEqual(antes.rest.map((r) => r.kind), ['start', 'climb-start', 'climb-top', 'wp', 'toma', 'finish'], 'sin repechos ni waypoints de peligro; la cima sí sale');
  const durante = R.quickView({ rows, now: e0 + 1.2e6, start: e0, total: 5e6 });
  assert.equal(durante.mode, 'during'); assert.equal(durante.done, 2); assert.equal(durante.rest[0].kind, 'climb-top'); assert.equal(durante.rest[0].next, true);
  const despues = R.quickView({ rows, now: e0 + 9e6, start: e0, total: 5e6 });
  assert.equal(despues.mode, 'after'); assert.equal(despues.rest.length, 0);
});

test('vista rápida 2: horas, resumen del tiempo, lo próximo y bar/reagrupa', () => {
  const rows = [{ kind: 'toma', d: 1000, ms: 1e6, grams: 30 }, { kind: 'toma', d: 9000, ms: 4e6, grams: 40 }, { kind: 'wp', type: 'bar', d: 9500, ms: 4.2e6 }, { kind: 'wp', type: 'reagrupa', d: 9600, ms: 4.3e6 }, { kind: 'wp', type: 'peligro', d: 9700, ms: 4.4e6 }];
  const v = R.quickView({ rows, now: null, start: 0, total: 5e6 });
  assert.deepEqual(v.rest.map((r) => r.type || r.kind), ['toma', 'toma', 'bar', 'reagrupa'], 'bar y reagrupa salen; peligro no');
  const hs = R.qvHours(v.rest, [{ h: 0, hc: 50, target: 60 }, { h: 1, hc: 0, target: 60 }, { h: 2, hc: 0, target: 60 }, { h: 3, hc: 40, target: 60 }, { h: 4, hc: 10, target: 20 }]);
  assert.deepEqual(hs.map((g) => [g.h, g.rows.length, g.hc, g.target]), [[0, 1, 50, 60], [1, 3, 0, 60]], 'una toma en la hora 0 y tres filas en la 1, con los hidratos de fuelTotals');
  assert.equal(R.wxSummary([]), null);
  const w = R.wxSummary([{ temp: 10, wind: 20, rel: { kind: 'cara' }, rainProb: 5 }, { temp: 22, wind: 30, rel: { kind: 'favor' }, rainProb: 40 }]);
  assert.deepEqual(w, { tmin: 10, tmax: 22, wind: 30, head: 50, rain: 40 });
  const rest = [{ kind: 'climb-start', d: 500 }, { kind: 'refill', d: 800 }, { kind: 'toma', d: 1000, items: [] }, { kind: 'toma', d: 1200, items: [{ id: 'gel', n: 1 }] }, { kind: 'toma', d: 2000, items: [{ id: 'gel', n: 1 }] }];
  assert.deepEqual(R.nextUp(rest).map((x) => [x.type, x.row.d]), [['subida', 500], ['agua', 800], ['toma', 1200]]);
  const q = R.quickView({ rows: [{ kind: 'start', d: 0, ms: 0 }, { kind: 'toma', d: 5000, ms: 1e6 }, { kind: 'toma', d: 9000, ms: 2e6 }, { kind: 'finish', d: 12000, ms: 3e6 }], now: 0, start: 0, total: 3e6, posD: 6000 });
  assert.equal(q.done, 2); assert.equal(q.rest[0].d, 9000); assert.equal(q.rest[0].next, true, 'con GPS la siguiente es por distancia');
});

test('routePos: ida y vuelta, ventana que crece, fuera de ruta y tramo', () => {
  // ida de 0 a 10 km hacia el este y vuelta por el mismo camino (d de 10 a 20 km)
  const pts = []; const lat = 41.9, kx = 111320 * Math.cos(lat * Math.PI / 180);
  for (let i = 0; i <= 20; i++) { const d = i * 1000, x = d <= 10000 ? d : 20000 - d; pts.push({ lat, lon: 0.5 + x / kx, d }); }
  const at = (xm) => [lat, 0.5 + xm / kx];
  assert.equal(R.routePos(pts, ...at(3000)).d, 3000, 'sin más datos: el más cercano (la ida)');
  assert.equal(R.routePos(pts, ...at(3000), { expectD: 17000 }).d, 17000, 'a la vuelta manda el reloj');
  assert.equal(R.routePos(pts, ...at(3000), { prevD: 16000, dtMs: 60000 }).d, 17000, 'con posición anterior en la vuelta se queda en la vuelta');
  assert.equal(R.routePos(pts, ...at(8000), { prevD: 2000, dtMs: 30 * 60000 }).d, 8000, 'tras media hora la ventana ya llega 30 km');
  const fuera = R.routePos(pts, lat + 0.02, 0.5 + 5000 / kx); assert.equal(fuera.outside, true); assert.ok(fuera.off > 1000);
  assert.equal(R.routePos([], 0, 0), null);
});

test('vista rápida: con GPS manda la posición aunque el reloj diga que ya debías haber llegado', () => {
  const rows = [{ kind: 'toma', d: 20000, ms: 1000 }, { kind: 'toma', d: 60000, ms: 2000 }, { kind: 'toma', d: 90000, ms: 3000 }];
  const tarde = R.quickView({ rows, now: 10000, start: 0, total: 5000, posD: 50000 });
  assert.equal(tarde.mode, 'during');
  assert.equal(tarde.done, 1);
  assert.equal(tarde.rest[0].d, 60000);
  assert.ok(tarde.rest[0].next);
  // sin GPS, pasada la hora de llegada, todo está hecho; con GPS al final, también
  assert.equal(R.quickView({ rows, now: 10000, start: 0, total: 5000 }).mode, 'after');
  assert.equal(R.quickView({ rows, now: 10000, start: 0, total: 5000, posD: 99000 }).mode, 'after');
});

test('tomas inteligentes: ni en la rampa del 10 % ni en la bajada del −20 %, y bien repartidas', () => {
  // 0-15 km llano · 15-18 km rampa 10 % · 18-30 km llano · 30-32 km bajada −20 % · 32-70 km llano
  const f = (k) => (k < 15 ? 300 : k < 18 ? 300 + (k - 15) * 100 : k < 30 ? 600 : k < 32 ? 600 - (k - 30) * 200 : 200);
  const tr = perfil(70, f), tl = R.timeline(tr.points, { flatKmh: 26 });
  const plan = R.feedingPlan(tr.points, tl.t, { gph: 90, everyMin: 30, smart: true });
  const tm = R.terrainMinutes(tr.points, tl.t);
  for (const x of plan) {
    const c = R.terrainIn(tm, x.ms);
    assert.ok(c.cls !== 'malo' && c.cls !== 'prohibido', `toma mal puesta a ${Math.round(x.ms / 60000)} min (km ${(x.d / 1000).toFixed(1)}): ${c.cls}`);
    assert.ok(!(x.d > 15300 && x.d < 17700) && !(x.d > 30300 && x.d < 31700), `toma dentro de la rampa o la bajada, km ${x.d / 1000}`);
  }
  for (let i = 1; i < plan.length; i++) {
    const gap = (plan[i].ms - plan[i - 1].ms) / 60000;
    assert.ok(gap >= 18 && gap <= 42, `hueco de ${gap} min entre la ${i} y la ${i + 1}`);
  }
  assert.ok(plan[plan.length - 1].ms <= tl.total - 5 * 60000);
  const otra = R.feedingPlan(tr.points, tl.t, { gph: 90, everyMin: 30, smart: true });
  assert.deepEqual(otra.map((x) => x.ms), plan.map((x) => x.ms), 'determinista');
});

test('tomas inteligentes: sin altitud salen exactamente cada 30 min', () => {
  const tr = perfil(60, () => 300), tl = R.timeline(tr.points, { flatKmh: 25 });
  const plan = R.feedingPlan(tr.points, tl.t, { gph: 90, everyMin: 30, smart: true });
  assert.ok(plan.length >= 3);
  plan.forEach((x, i) => assert.equal(x.ms, (25 + 30 * i) * 60000));
});

test('tomas inteligentes: una parada con comida en plena subida se respeta y cada tramo se reparte aparte', () => {
  const tr = perfil(90, (k) => (k < 30 ? 300 : k < 36 ? 300 + (k - 30) * 90 : k < 60 ? 840 : 840 - (k - 60) * 20)), tl = R.timeline(tr.points, { flatKmh: 26 });
  const msSt = R.timeAt(tr.points, tl.t, 33000);
  const st = { ms: msSt, d: 33000, food: 'mio', name: 'Avituallamiento', stop: 5 };
  const plan = R.feedingPlan(tr.points, tl.t, { gph: 90, everyMin: 30, smart: true, stations: [st] });
  const todas = R.stationTomas(plan, [st]);
  assert.ok(todas.some((x) => x.station && x.ms === msSt), 'la parada es una toma');
  for (let i = 1; i < todas.length; i++) {
    const gap = (todas[i].ms - todas[i - 1].ms) / 60000;
    assert.ok(gap >= 10, `dos tomas a ${gap} min`);
  }
});

test('tomas inteligentes: un descenso final largo adelanta la última toma', () => {
  const tr = perfil(60, (k) => (k < 35 ? 300 : 300 - (k - 35) * 12)), tl = R.timeline(tr.points, { flatKmh: 26 });
  const plan = R.feedingPlan(tr.points, tl.t, { gph: 90, everyMin: 30, smart: true });
  const tm = R.terrainMinutes(tr.points, tl.t), ult = plan[plan.length - 1];
  assert.ok(plan.length >= 2);
  assert.ok(ult.ms <= tl.total - 5 * 60000);
  assert.ok(R.terrainIn(tm, ult.ms).cls !== 'prohibido');
});

test('rellenos inteligentes: el último punto de agua antes de quedarse seco, y el menor número de paradas', () => {
  const H = 3600000, bottles = R.bottlesFrom([{ ml: 600, hc: 0, na: 0 }, { ml: 600, hc: 0, na: 0 }]);
  // 500 ml/h y 1,2 l al salir: seco a las 2 h 24 min; salida de 6 h
  const spots = [60, 100, 125, 150, 200, 250, 300].map((m) => ({ ms: m * 60000, d: m * 400, name: `F${m}`, kind: 'fuente' }));
  const r = R.smartRefills(6 * H, { mlh: 500, bottles, holders: 2, spots });
  assert.equal(r.plan.runOut, null);
  assert.ok(r.refills.length >= 1 && r.refills.length <= 3, `${r.refills.length} rellenos`);
  assert.equal(r.refills[0].ms, 125 * 60000, 'la última fuente con 15 min de reserva (seco a los 144 min)');
  // sin fuentes conocidas: propone un km y lo avisa; sin necesidad, no propone nada
  const sin = R.smartRefills(6 * H, { mlh: 500, bottles, holders: 2, spots: [] });
  assert.ok(sin.refills.length >= 1 && sin.refills.every((x) => x.kind === 'km') && sin.warnings.some((w) => w.kind === 'sin-fuente'));
  assert.deepEqual(R.smartRefills(2 * H, { mlh: 500, bottles, holders: 2, spots }).refills, []);
  // un relleno de una parada oficial cuenta y no se duplica
  const fx = R.smartRefills(6 * H, { mlh: 500, bottles, holders: 2, spots, fixed: [120 * 60000] });
  assert.ok(fx.refills.every((x) => Math.abs(x.ms - 120 * 60000) >= 25 * 60000));
  // sin bidones no hay nada que rellenar y no se cuelga
  assert.doesNotThrow(() => R.smartRefills(6 * H, { mlh: 500, bottles: [], spots }));
});

test('sales por déficit de sodio: con objetivo se añaden las pastillas que faltan y nada más', () => {
  const tr = perfil(100, () => 300), tl = R.timeline(tr.points, { flatKmh: 25 }); // 4 h
  const foods = R.DEFAULT_FOODS ? R.DEFAULT_FOODS.filter((f) => ['gel', 'sales'].includes(f.id)) : [{ id: 'gel', name: 'Gel', abbr: 'Gel', kind: 'gel', hc: 25, na: 0, caf: 0 }, { id: 'sales', name: 'Sales', abbr: 'Sales', kind: 'sales', hc: 0, na: 250, caf: 0 }];
  const cuenta = (naTarget) => R.fuelPlan(tr.points, tl.t, { gph: 60, everyMin: 30, smart: true, foods, naTarget }).flatMap((x) => x.items).filter((i) => i.id === 'sales').reduce((a, i) => a + i.n, 0);
  const sin = cuenta(0), pocos = cuenta(300), muchos = cuenta(700);
  assert.ok(muchos > pocos, `700 mg/h (${muchos}) debe pedir más sales que 300 (${pocos})`);
  assert.ok(muchos * 250 <= 700 * 4 * 0.9 + 250, `no pasarse del objetivo: ${muchos * 250} mg`);
  assert.ok(sin >= 0);
});

test('ropa: solo en salidas largas y con lo que dice la previsión', () => {
  const H = 3600000, mk = (i, o = {}) => ({ d: i * 10000, es: 500, eta: i * H / 2, temp: 14, feels: 14, wind: 8, gust: 14, rainProb: 0, rain: 0, uv: 2, isDay: 1, ...o });
  const frio = Array.from({ length: 10 }, (_, i) => mk(i, { temp: i < 2 ? 3 : 15, feels: i < 2 ? 1 : 15 }));
  assert.deepEqual(R.clothingTips(frio, { totalMs: 90 * 60000 }), [], 'una salida de 90 min no lleva recomendaciones');
  const t = R.clothingTips(frio, { totalMs: 5 * H });
  const sal = t.find((x) => x.id === 'frio-salida');
  assert.ok(sal && sal.level === 'importante' && /guantes largos/.test(sal.text) && /plegado/.test(sal.text), sal?.text);
  // caída brusca: chaleco antes de bajar
  const baja = Array.from({ length: 10 }, (_, i) => mk(i, { es: i < 4 ? 1800 : 400, temp: i < 4 ? 12 : 20, feels: i < 4 ? 9 : 20 }));
  baja[3].feels = 15; baja[4].feels = 8; baja[4].temp = 10;
  const t2 = R.clothingTips(baja.map((w, i) => ({ ...w, es: i < 4 ? 1800 : 400 })), { totalMs: 5 * H });
  assert.ok(t2.some((x) => x.id.startsWith('bajada-') && /chaleco/.test(x.text)));
  // lluvia, calor + sol, noche
  const duro = Array.from({ length: 10 }, (_, i) => mk(i, { temp: 34, feels: 36, uv: 9, rainProb: i === 5 ? 80 : 0, isDay: i > 7 ? 0 : 1 }));
  const ids = R.clothingTips(duro, { totalMs: 6 * H, max: 9 }).map((x) => x.id);
  for (const k of ['lluvia', 'calor', 'sol', 'noche']) assert.ok(ids.includes(k), `falta ${k}: ${ids}`);
  // tope y orden: lo importante primero
  const todo = R.clothingTips(duro, { totalMs: 6 * H, max: 3 });
  assert.equal(todo.length, 3);
  assert.ok(todo.every((x) => x.level === 'importante'));
  // sin datos, no se rompe
  assert.deepEqual(R.clothingTips([], { totalMs: 5 * H }), []);
  assert.doesNotThrow(() => R.clothingTips([{ d: 0 }, { d: 1 }, { d: 2 }], { totalMs: 5 * H }));
});

test('revisión: sales sin parejas, huecos junto a una parada con cada 20 min, y agua en una salida larga', () => {
  const H = 3600000;
  // sales: con objetivo no se añaden de dos en dos en la misma toma
  const tr = perfil(150, () => 300), tl = R.timeline(tr.points, { flatKmh: 25 }); // 6 h
  const foods = [{ id: 'gel', name: 'Gel', abbr: 'Gel', kind: 'gel', hc: 25, na: 0, caf: 0 }, { id: 'sales', name: 'Sales', abbr: 'Sales', kind: 'sales', hc: 0, na: 250, caf: 0 }];
  const plan = R.fuelPlan(tr.points, tl.t, { gph: 60, everyMin: 30, smart: true, foods, naTarget: 500 });
  const pastillas = plan.flatMap((x) => x.items).filter((i) => i.id === 'sales').reduce((a, i) => a + i.n, 0);
  assert.ok(pastillas >= 4, `${pastillas} pastillas`);
  assert.ok(plan.every((x) => (x.items.find((i) => i.id === 'sales')?.n || 0) <= 1), 'dos pastillas en una misma toma');
  // parada con comida con cada 20 min: ningún hueco enorme
  const st = { ms: 100 * 60000, d: R.distAtTime(tr.points, tl.t, 100 * 60000), food: 'mio', name: 'Avit', stop: 0 };
  const sol = R.stationTomas(R.feedingPlan(tr.points, tl.t, { gph: 60, everyMin: 20, smart: true, stations: [st] }), [st]);
  for (let i = 1; i < sol.length - 1; i++) assert.ok((sol[i].ms - sol[i - 1].ms) / 60000 <= 30, `hueco de ${(sol[i].ms - sol[i - 1].ms) / 60000} min`);
  // la última toma no cae a menos de 10 min de llegar
  assert.ok(sol[sol.length - 1].ms <= tl.total - 10 * 60000);
  // ir a 42 km/h en llano no hace «mala» ninguna toma
  const rapido = perfil(120, () => 300), tlr = R.timeline(rapido.points, { flatKmh: 42 });
  const tm = R.terrainMinutes(rapido.points, tlr.t);
  assert.ok(tm.every((x) => x.cls === 'ok' || x.cls === 'parada'), 'en llano rápido todo es ok');
  // agua: en una salida larga y con calor o avisa o llega, nunca calla
  const bot = R.bottlesFrom([{ ml: 600, hc: 0, na: 0 }, { ml: 600, hc: 0, na: 0 }]);
  const r = R.smartRefills(10 * H, { mlh: 1000, bottles: bot, holders: 2, spots: [] });
  assert.ok(r.plan.runOut === null || r.warnings.some((w) => w.kind === 'no-llega' || w.kind === 'sin-fuente'));
  assert.ok(r.refills.length > 8, `${r.refills.length} rellenos`);
});

test('bidones: cuánto dura cada uno y dónde te quedas sin agua', () => {
  const H = 3600000, b = (ml) => R.bottlesFrom([{ ml, hc: 0, na: 0 }]);
  const uno = R.drinkPlan(2 * H, { mlh: 300, bottles: b(600), holders: 1 }), sp = R.bottleSpans(uno, 2 * H);
  assert.equal(sp.length, 1);
  assert.ok(Math.abs(sp[0].ms1 - sp[0].ms0 - 2 * H) < 1000, 'un bidón de 600 ml a 300 ml/h dura 2 h');
  assert.equal(sp[0].ends, 'vacío');
  // dos bidones seguidos
  const dos = R.bottleSpans(R.drinkPlan(4 * H, { mlh: 300, bottles: R.bottlesFrom([{ ml: 600, hc: 0, na: 0 }, { ml: 600, hc: 0, na: 0 }]), holders: 2 }), 4 * H);
  assert.equal(dos.filter((x) => !x.dry).length, 2);
  assert.ok(Math.abs(dos[1].ms0 - dos[0].ms1) < 1000);
  // un relleno a mitad de un bidón corta el tramo y abre otro lleno
  const rel = R.bottleSpans(R.drinkPlan(4 * H, { mlh: 300, bottles: b(600), holders: 1, refills: [1 * H] }), 4 * H);
  assert.equal(rel[0].ends, 'relleno');
  assert.ok(rel.length >= 3 && !rel[1].dry, `${JSON.stringify(rel.map((x) => [x.ms0 / H, x.ms1 / H, x.dry]))}`);
  // sin agua: el hueco entre el final del bidón y la meta; dos huecos separados por un relleno
  const seco = R.bottleSpans(R.drinkPlan(5 * H, { mlh: 300, bottles: b(600), holders: 1 }), 5 * H);
  assert.ok(seco.at(-1).dry && Math.abs(seco.at(-1).ms0 - 2 * H) < 1000 && seco.at(-1).ms1 === 5 * H);
  const dosSecos = R.bottleSpans(R.drinkPlan(8 * H, { mlh: 300, bottles: b(600), holders: 1, refills: [3 * H] }), 8 * H);
  assert.equal(dosSecos.filter((x) => x.dry).length, 2, JSON.stringify(dosSecos.map((x) => [x.ms0 / H, x.ms1 / H, x.dry])));
  // sin bidones no hay nada; los totales de hidratos y sodio no cambian
  assert.deepEqual(R.bottleSpans(R.drinkPlan(2 * H, { mlh: 300, bottles: [] }), 2 * H), []);
  const con = R.drinkPlan(2 * H, { mlh: 300, bottles: R.bottlesFrom([{ ml: 600, hc: 60, na: 600 }]), holders: 1 });
  assert.ok(Math.abs(con.hcAt(2 * H) - 60) < 0.01 && Math.abs(con.naAt(2 * H) - 600) < 0.1);
});

test('bidones: lo bebido de un bidón cortado por un relleno, y un tramo mínimo no pierde su final', () => {
  const H = 3600000, bot = R.bottlesFrom([{ ml: 750, hc: 0, na: 0 }]);
  const sp = R.bottleSpans(R.drinkPlan(3 * H, { mlh: 300, bottles: bot, holders: 1, refills: [0.5 * H] }), 3 * H);
  assert.equal(sp[0].ends, 'relleno');
  assert.ok(Math.abs(sp[0].used - 150) < 1, `bebido ${sp[0].used}`);
  const casi = R.bottleSpans(R.drinkPlan(3 * H, { mlh: 300, bottles: bot, holders: 1, refills: [0.5 * H, 0.5 * H + 500] }), 3 * H);
  assert.ok(casi.every((x) => x.ms1 - x.ms0 >= 1000), 'no se pintan barras de menos de 1 s');
});

test('informe del plan: estado de los hidratos, tomas de parada y agua', () => {
  const base = { gph: 90, hrs: 3, tomas: [{ d: 1000, moved: true }, { d: 5000, station: 0 }, { d: 9000 }], need: 1800, carried: 1200, capacity: 1200, refills: [{ d: 40000 }] };
  assert.equal(R.planSummary({ ...base, totHc: 270, drinkHc: 36 }).hc.state, 'ok');
  assert.equal(R.planSummary({ ...base, totHc: 400, drinkHc: 36 }).hc.state, 'exceso');
  assert.equal(R.planSummary({ ...base, totHc: 120, drinkHc: 36 }).hc.state, 'falta');
  const bs = R.planSummary({ ...base, totHc: 400, drinkHc: 330 });   // 110 g/h de bebida con objetivo 90
  assert.equal(bs.hc.state, 'bebida');
  assert.ok(Math.abs(bs.hc.drink - 110) < 0.01 && Math.abs(bs.hc.food - 23.33) < 0.1);
  const ok = R.planSummary({ ...base, totHc: 270, drinkHc: 36 });
  assert.deepEqual([ok.tomas.n, ok.tomas.moved, ok.tomas.station, ok.tomas.own], [3, 1, 1, 2]);
  assert.equal(ok.water.short, 600);
  assert.equal(R.planSummary({ ...base, totHc: 270, drinkHc: 36, hrs: 0 }).hc.total > 0, true);
});

test('bidones inteligentes: número, tamaño del cliente, concentraciones y topes', () => {
  const H = 3600000, base = { gph: 90, holders: 2, ml: 600, naTarget: 450, tempC: 15 };
  const a = R.smartBottles({ ...base, totalMs: 3 * H, mlh: 500 });            // 1,5 l → 3 bidones, caben 2
  assert.equal(a.bottles.length, 2); assert.equal(a.bottles[0].ml, 600);
  assert.equal(R.smartBottles({ ...base, totalMs: 1 * H, mlh: 500 }).bottles.length, 1);   // 0,5 l: basta uno
  assert.equal(R.smartBottles({ ...base, totalMs: 6 * H, mlh: 500, holders: 3 }).bottles.length, 3);
  assert.equal(R.smartBottles({ ...base, totalMs: 6 * H, mlh: 500, holders: 1 }).bottles.length, 1);
  // la bebida no pasa del objetivo ni de 80 g/L, y el sodio de 800 mg/L
  for (const [mlh, t] of [[300, 5], [500, 15], [900, 35]]) {
    const r = R.smartBottles({ ...base, totalMs: 4 * H, mlh, tempC: t });
    assert.ok(r.why.hcL <= 80.01 && r.why.naL <= 800.01, `${mlh}: ${JSON.stringify(r.why)}`);
    assert.ok(r.why.hcH <= 90 * 0.6 + 0.01, 'la bebida sola no pasa del 60 % del objetivo');
  }
  assert.ok(R.smartBottles({ ...base, totalMs: 4 * H, mlh: 300 }).why.hcL <= 60.01, 'bebiendo poco, máximo 60 g/L');
  // calor → más hidratos en bebida; sin objetivo de sodio → bidón sin sal
  assert.ok(R.smartBottles({ ...base, totalMs: 4 * H, mlh: 700, tempC: 30 }).why.share > R.smartBottles({ ...base, totalMs: 4 * H, mlh: 700, tempC: 10 }).why.share);
  assert.equal(R.smartBottles({ ...base, totalMs: 4 * H, mlh: 500, naTarget: null }).bottles[0].na, 0);
  // casos raros: sin ml/h, sin duración, tamaño 0
  const z = R.smartBottles({ gph: 90, totalMs: 0, mlh: 0, ml: 0 });
  assert.equal(z.bottles.length, 1); assert.ok(z.bottles[0].ml > 0);
  // el plan de agua cuadra con drinkPlan: un bidón de 600 a 500 ml/h dura 1 h 12
  const dp = R.drinkPlan(2 * H, { mlh: 500, bottles: R.bottlesFrom(R.smartBottles({ ...base, totalMs: 2 * H, mlh: 500 }).bottles), holders: 2 });
  assert.ok(Math.abs(dp.carried - 1200) < 1);
});

test('bidones inteligentes: casos límite (sin objetivo, más sitios que bidones, sodio redondeado, relleno de agua)', () => {
  const H = 3600000, z = R.smartBottles({ totalMs: 2 * H, mlh: 500, gph: 0, naTarget: 400, holders: 6 });
  assert.equal(z.bottles.length, 2, 'con 6 sitios solo salen los que hacen falta');
  assert.ok(Number.isFinite(z.bottles[0].hc) && z.bottles[0].hc === 0, 'sin objetivo de hidratos, el bidón no lleva');
  assert.equal(z.bottles[0].na % 10, 0, 'el sodio va redondeado a 10');
  assert.ok(R.smartBottles({ totalMs: 3 * H, mlh: 600, gph: 90, tempC: 25 }).why.share > R.smartBottles({ totalMs: 3 * H, mlh: 600, gph: 90, tempC: 24.9 }).why.share, 'a 25 °C justos ya cuenta como calor');
  // un relleno de agua no aporta hidratos ni sodio después de rellenar
  const bot = R.bottlesFrom([{ ml: 600, hc: 60, na: 600 }]), agua = { hc: 0, na: 0, ml: 500 };
  const sp = R.drinkPlan(3 * H, { mlh: 600, bottles: bot, holders: 1, refills: [1 * H], refill: agua });
  assert.ok(Math.abs(sp.hcAt(1 * H) - 60) < 0.5 && Math.abs(sp.hcAt(3 * H) - sp.hcAt(1 * H)) < 0.01, 'tras el relleno de agua ya no entran hidratos');
});

test('vista rápida: qué filas piden hacer algo', () => {
  assert.equal(R.qvActionable({ kind: 'toma', items: [] }), false);
  assert.equal(R.qvActionable({ kind: 'toma' }), false, 'sin items tampoco');
  assert.equal(R.qvActionable({ kind: 'toma', items: [{ id: 'gel', n: 1 }] }), true);
  assert.equal(R.qvActionable({ kind: 'station', stop: 0, water: false, items: [] }), false);
  assert.equal(R.qvActionable({ kind: 'station', stop: 5, water: false }), true);
  assert.equal(R.qvActionable({ kind: 'station', stop: 0, water: true }), true);
  assert.equal(R.qvActionable({ kind: 'station', stop: 0, water: false, items: [{ id: 'gel', n: 1 }] }), true);
  for (const k of ['start', 'finish', 'climb-start', 'climb-top', 'climb', 'refill', 'pick', 'wp']) assert.equal(R.qvActionable({ kind: k }), true, k);
  assert.equal(R.qvActionable(null), false);
});

test('alertas de seguridad: rachas y frío bajo cero, con gravedad y sin datos no inventan', async () => {
  const R = await import('../logic.js');
  const w = (d, o = {}) => ({ d, wind: 10, gust: 20, feels: 12, temp: 12, ...o });
  assert.deepEqual(R.safetyAlerts({ along: [] }), []);
  assert.deepEqual(R.safetyAlerts({ along: [{ d: 0 }, { d: 5000 }] }), [], 'sin viento ni sensación: nada');
  assert.deepEqual(R.safetyAlerts({ along: [w(0), w(5000)] }), []);
  const a1 = R.safetyAlerts({ along: [w(0), w(40000, { gust: 58 })] });
  assert.equal(a1.length, 1); assert.equal(a1[0].level, 'warn'); assert.match(a1[0].text, /Rachas 58 km\/h hacia el km 40/);
  assert.equal(R.safetyAlerts({ along: [w(0), w(40000, { gust: 74 })] })[0].level, 'warn', 'hasta 75 km/h es aviso, como en el veredicto');
  assert.equal(R.safetyAlerts({ along: [w(0), w(40000, { gust: 78 })] })[0].level, 'bad');
  assert.equal(R.safetyAlerts({ along: [w(0), w(40000, { gust: 50 })] }).length, 0, 'justo 50 km/h no avisa');
  const climbs = [{ start: 30000, end: 38000, name: 'Port X' }];
  const c1 = R.safetyAlerts({ along: [w(0), w(34000, { feels: -3 })], climbs });
  assert.equal(c1[0].level, 'bad'); assert.match(c1[0].text, /Sensación -3 °C hacia el km 34 \(Port X\)/);
  assert.equal(R.safetyAlerts({ along: [w(0), w(90000, { feels: -1 })], climbs })[0].level, 'warn', 'frío fuera de subida y bajada: ámbar');
  assert.equal(R.safetyAlerts({ along: [w(0), w(42000, { feels: -2 })], climbs })[0].level, 'bad', 'en la bajada tras la cima también');
  const both = R.safetyAlerts({ along: [w(0, { feels: -1 }), w(10000, { gust: 80 })], climbs });
  assert.deepEqual(both.map((x) => x.level), ['bad', 'warn'], 'rojo antes que ámbar');
  assert.match(R.safetyAlerts({ along: [w(0), w(40000, { gust: 74 })], off: 20000 })[0].text, /km 60/, 'con tramo, km de la ruta entera');
});

test('reglas de riesgo: combinaciones, sin duplicar y sin previsión no evalúa', async () => {
  const R = await import('../logic.js');
  const w = (d, o = {}) => ({ d, wind: 10, gust: 20, feels: 15, temp: 15, rel: { kind: 'favor' }, ...o });
  assert.deepEqual(R.riskRules({ along: [] }), []);
  assert.deepEqual(R.riskRules({ along: [{ d: 0 }, { d: 9000 }] }), [], 'sin viento/temperatura: nada');
  const big = { start: 100000, end: 112000, gain: 800, length: 12000, avg: 0.067, name: 'Port' };
  assert.ok(R.climbCategory(big), 'el puerto del test tiene categoría');
  const lat = R.riskRules({ along: [w(0), w(110000, { gust: 70, rel: { kind: 'lateral' } })], climbs: [big] });
  assert.equal(lat.length, 1, 'la regla de la cima sustituye a la de rachas del mismo sitio');
  assert.equal(lat[0].level, 'warn', 'rachas de 70 km/h en la cima: aviso, no peligro (el veredicto no dice NO-GO hasta 75)'); assert.match(lat[0].text, /Rachas laterales de 70 km\/h en la cima del km 112/); assert.match(lat[0].hint, /perfil alto/);
  assert.equal(R.riskRules({ along: [w(0), w(110000, { gust: 78, rel: { kind: 'lateral' } })], climbs: [big] })[0].level, 'bad');
  assert.doesNotMatch(R.riskRules({ along: [w(0), w(110000, { gust: 70, rel: { kind: 'lateral' } })], climbs: [big], bike: 'gravel' })[0].hint, /perfil alto/, 'en gravel no habla de ruedas de perfil alto');
  assert.equal(R.riskRules({ along: [w(0), w(110000, { gust: 70, rel: { kind: 'cara' } })], climbs: [big] })[0].id, 'rachas', 'sin viento lateral queda la de rachas');
  const along = [w(0, { temp: 30 }), w(40000, { temp: 31 }), w(80000, { temp: 33 }), w(120000, { temp: 30 })];
  const seco = R.riskRules({ along, dry: [{ d0: 62000, d1: 125000, ms: 2.5 * 3600000 }], mlh: 700, fountains: [{ d: 70000, off: 120, name: 'F' }] });
  assert.equal(seco[0].level, 'bad'); assert.match(seco[0].text, /Del km 62 al 125 no hay agua prevista y harán 33 °C/); assert.match(seco[0].hint, /1750 ml.*fuente cerca del km 70 \(a 120 m\)/);
  assert.deepEqual(R.riskRules({ along: [w(0), w(80000)], dry: [{ d0: 62000, d1: 125000, ms: 9e6 }] }), [], 'sin calor no hay aviso');
  assert.deepEqual(R.riskRules({ along, dry: [{ d0: 62000, d1: 70000, ms: 9e6 }] }), [], 'tramo corto: nada');
  assert.match(R.riskRules({ along, dry: [{ d0: 62000, d1: 125000, ms: 9e6 }], mlh: null })[0].hint, /sin fuentes marcadas/);
  const muro = R.riskRules({ along: [w(0), w(50000, { wind: 38, rel: { kind: 'cara' } })], walls: [{ start: 50000, end: 50300, avg: 0.14 }] });
  assert.equal(muro[0].level, 'warn'); assert.match(muro[0].text, /Muro del km 50 \(14 %\) con 38 km\/h de viento de cara/);
  assert.deepEqual(R.riskRules({ along: [w(0), w(50000, { wind: 20, rel: { kind: 'cara' } })], walls: [{ start: 50000, end: 50300, avg: 0.14 }] }), [], 'viento flojo no cuenta');
  const na = R.riskRules({ along, na: { perH: 100, sweat: 'normal', durMin: 360 } });
  assert.equal(na[0].id, 'sodio'); assert.match(na[0].hint, /se suele llevar de/);
  assert.deepEqual(R.riskRules({ along, na: { perH: 900, sweat: 'normal', durMin: 360 } }), [], 'con sodio suficiente no avisa');
  const all = R.riskRules({ along: [w(0, { feels: -2 }), w(60000, { gust: 60 })], max: 1 });
  assert.equal(all.length, 1, 'respeta el tope');
});

test('resumen para la grupeta: líneas limpias, sin inventar lo que falta', async () => {
  const R = await import('../logic.js');
  const full = R.groupBrief({ name: 'Lleida – Crestes', day: 'sáb 20 dic', start: '08:30', end: '14:40', km: 164.2, gain: 2265.4, wind: { dir: 'NO', kmh: 23.6, head: 0.38 }, temp: { min: 4, max: 17 }, rain: 10,
    ports: { n: 3, best: { name: 'Port X', km: 80.2, len: 7.8, avg: 0.062 } }, water: [78.2, 112, 78.4], stops: [{ name: 'Bar Pepe', km: 95.4 }], risk: 'Rachas 74 km/h hacia el km 112' }).split('\n');
  assert.equal(full[0], 'Lleida – Crestes · sáb 20 dic');
  assert.equal(full[1], 'Salida 08:30 · 164 km / +2265 m');
  assert.equal(full[2], 'Viento NO 24 km/h (38 % de cara) · 4 a 17 °C');
  assert.match(full[3], /^3 puertos, el más duro: Port X, 7,8 km al 6,2 % \(km 80\)$/);
  assert.equal(full[4], 'Agua km 78, 112 · Paradas: Bar Pepe km 95');
  assert.equal(full[5], 'Llegada 14:40'); assert.equal(full[6], 'Ojo: Rachas 74 km/h hacia el km 112');
  assert.equal(R.groupBrief({ name: 'R', start: '09:00', end: '11:00' }), 'R\nSalida 09:00\nLlegada 11:00', 'sin datos de viento, puertos ni agua: no salen');
  assert.ok(!/lluvia/.test(R.groupBrief({ name: 'R', rain: 10 })), 'lluvia pequeña no sale');
  assert.match(R.groupBrief({ name: 'R', ports: { n: 1, best: null } }), /1 puerto$/m);
});

test('viento por hora de salida: km de cara/favor, penalización y comparación', async () => {
  const R = await import('../logic.js');
  const ds = [0, 20000, 40000, 60000], total = 80000;
  const mk = (kind, head, gust = 20) => ({ wind: 20, gust, rel: { kind, head } });
  const a = R.windKm(ds, [mk('cara', 20), mk('cara', 20), mk('favor', -20), mk('lateral', 0)], total);
  assert.equal(a.head, 30000 + 0, 'los dos primeros tramos de cara: de 0 a 30 km');
  assert.ok(Math.abs(a.head - 30000) < 1 && Math.abs(a.favor - 20000) < 1 && Math.abs(a.cross - 30000) < 1, 'cara 30, favor 20, lateral 30');
  assert.equal(a.head + a.favor + a.cross + a.calm, total, 'todo el recorrido queda repartido');
  assert.ok(Math.abs(a.penalty - 20 * 30000 / total) < 1e-9, 'media de la componente de cara sobre la ruta');
  assert.equal(R.windKm(ds, [mk('cara', 20, 70), mk('poco', 2, 30), mk('favor', -5), mk('favor', -5)], total).gustAt, 0);
  assert.equal(R.windKm(ds, [mk('cara', 20, 70), mk('poco', 2, 30), mk('favor', -5), mk('favor', -5)], total).gust, 70);
  assert.deepEqual(R.windKm([], [], 10), { head: 0, favor: 0, cross: 0, calm: 0, penalty: 0, gust: 0, gustAt: null });
  assert.deepEqual(R.windKm(ds, [{ wind: undefined }, {}, {}, {}], total).head, 0, 'sin previsión no suma nada');
  const base = { st: 1, head: 50000, penalty: 12 }, c1 = { st: 2, head: 15000, penalty: 4 }, c2 = { st: 3, head: 44000, penalty: 10 };
  const ins = R.windInsight([base, c1, c2], base);
  assert.equal(ins.st, 2); assert.equal(Math.round(ins.saveKm), 35);
  assert.equal(R.windInsight([base, c2], base), null, 'ahorro de 6 km y 2 km/h: no llega al umbral');
  assert.equal(R.windInsight([{ st: 1, head: 20000, penalty: 12 }, { st: 2, head: 19000, penalty: 5 }], { st: 1, head: 20000, penalty: 12 })?.st, 2, 'basta con 5 km/h menos de media');
  assert.equal(R.windInsight([base], base), null);
});

// ---------- Equipo ----------
const gAlong = (over = {}) => Array.from({ length: 8 }, (_, i) => ({ d: i * 4000, eta: 1e12 + i * 600000, temp: 14, feels: 14, rainProb: 0, uv: 3, ...over }));
const ids = (l) => l.map((x) => x.id);
test('gearList: frío por sensación mínima de toda la ruta', () => {
  assert.deepEqual(ids(R.gearList({ along: gAlong({ feels: 10 }) })), []);
  const l9 = R.gearList({ along: gAlong({ feels: 9.9 }) });
  assert.deepEqual(ids(l9), ['manguitos', 'chaleco']);
  assert.match(l9[0].why, /^MÍN 10°C/);
  const l4 = R.gearList({ along: gAlong({ feels: 4 }) });
  assert.deepEqual(ids(l4), ['manguitos', 'chaleco', 'guantes']);
  assert.ok(!ids(R.gearList({ along: gAlong({ feels: 5 }) })).includes('guantes'));
  // el mínimo puede estar en cualquier punto, no solo al salir
  const mid = gAlong(); mid[5].feels = 2;
  assert.ok(ids(R.gearList({ along: mid })).includes('guantes'));
});
test('gearList: lluvia desde el 40 %, UV desde 7, sin dato no hay ítem', () => {
  assert.ok(!ids(R.gearList({ along: gAlong({ rainProb: 39 }) })).includes('chubasquero'));
  const r = R.gearList({ along: gAlong({ rainProb: 40 }) });
  assert.deepEqual(ids(r), ['chubasquero', 'bolsa-movil']);
  assert.match(r[0].why, /40 % LLUVIA/);
  assert.deepEqual(ids(R.gearList({ along: gAlong({ uv: 7 }) })), ['crema', 'gafas']);
  assert.deepEqual(ids(R.gearList({ along: gAlong({ uv: null }) })), []);
});
test('gearList: luces según el margen al ocaso (menos de 45 min o ya de noche) y el amanecer', () => {
  const sun = { rise: 6 * 3600000, set: 18 * 3600000 };
  const start = 9 * 3600000;
  assert.deepEqual(ids(R.gearList({ sun, start, end: 17 * 3600000 + 15 * 60000 })), []); // 45 min justos: no
  assert.deepEqual(ids(R.gearList({ sun, start, end: 17 * 3600000 + 16 * 60000 })), ['luz-trasera', 'foco']);
  const noche = R.gearList({ sun, start, end: 18 * 3600000 + 60000 });
  assert.match(noche[0].why, /LLEGAS DE NOCHE/);
  assert.deepEqual(ids(R.gearList({ sun, start: 5 * 3600000, end: 9 * 3600000 })), ['luz-trasera', 'foco']); // sale antes del amanecer
  assert.deepEqual(ids(R.gearList({ along: [], sun: null, start, end: 20 * 3600000 })), []); // sin sol conocido, solo la base la pone la app
});
test('longDescents y chaleco en la cima: más de 12 min de bajada y menos de 12 °C', () => {
  // sube 0-10 km, baja 10-20 km (de 1000 a 400 m), sube otra vez desde el 20
  const P = [], t = [];
  for (let i = 0; i <= 30; i++) { const d = i * 1000, es = i <= 10 ? 400 + i * 60 : i <= 20 ? 1000 - (i - 10) * 60 : 400 + (i - 20) * 60; P.push({ d, es, lat: 0, lon: 0 }); t.push(i * 120000); }
  const climbs = [{ start: 0, end: 10000, gain: 600 }, { start: 20000, end: 30000, gain: 600 }];
  const along = [{ d: 10000, temp: 8, feels: 6, eta: 1 }, { d: 20000, temp: 12, feels: 12, eta: 2 }, { d: 30000, temp: 8, feels: 8, eta: 3 }];
  const d = R.longDescents(P, t, climbs, along);
  assert.equal(d.length, 1);
  assert.equal(Math.round(d[0].ms / 60000), 20); // 10 km a 2 min por km
  const l = R.gearList({ along: [{ ...along[0] }, { ...along[1] }, { ...along[2] }], climbs, points: P, t });
  assert.ok(ids(l).includes('chaleco-cima'));
  assert.match(l.find((x) => x.id === 'chaleco-cima').why, /BAJADA 20 MIN · 6°C/);
  // con 12 °C o más en la cima no sale
  assert.ok(!ids(R.gearList({ along: [{ ...along[0], feels: 12 }, along[1], along[2]], climbs, points: P, t })).includes('chaleco-cima'));
  // una bajada de 12 min o menos no cuenta
  const t2 = t.map((x, i) => (i <= 10 ? x : 10 * 120000 + (i - 10) * 72000));
  assert.equal(R.longDescents(P, t2, climbs, along).length, 0);
});
test('mergeGear: las marcas se vacían al cambiar de día y los manuales se quedan', () => {
  const items = [{ id: 'manguitos' }, { id: 'chaleco' }];
  const prev = { day: '2026-12-20', done: { manguitos: true, luz: true }, manual: [{ id: 'm1', label: 'Batería' }] };
  const mismo = R.mergeGear(prev, items, '2026-12-20');
  assert.deepEqual(mismo.done, { manguitos: true }); // 'luz' ya no existe
  assert.equal(mismo.manual.length, 1);
  const otro = R.mergeGear(prev, items, '2026-12-27');
  assert.deepEqual(otro.done, {});
  assert.equal(otro.manual.length, 1);
  assert.deepEqual(R.mergeGear(null, items, 'x'), { day: 'x', done: {}, manual: [] });
  assert.equal(R.gearBase().length, 5);
});

// ---------- Inventario ----------
const gel = { id: 'gel', name: 'Gel', hc: 30, na: 40, kind: 'gel' }, bar = { id: 'barrita', name: 'Barrita', hc: 45, na: 100, kind: 'solido' }, bebida = { id: 'isot', name: 'Isotónico', hc: 20, kind: 'bebida' };
const mt = (min, ...its) => ({ ms: min * 60000, items: its.map(([food, n]) => ({ id: food.id, n, food })) });
test('inventory: reparte las tomas en dos bolsillos con horas reales, sin avituallamiento ni bebida', () => {
  const tomas = [mt(25, [gel, 1]), mt(55, [bar, 1]), mt(85, [gel, 2]), mt(115, [bar, 1]), mt(150, [gel, 1]), mt(180, [gel, 1], [bebida, 1]), { ms: 200 * 60000, items: [{ id: R.AVIT_FOOD.id, n: 1, hc: 60 }] }, mt(210, [bebida, 2])];
  const r = R.inventory({ tomas, bottles: [{ n: 2, ml: 750, hc: 60, na: 400 }], totalMs: 4 * 3600000, gph: 70 });
  assert.equal(r.pockets.length, 2);
  assert.match(r.pockets[0].label, /^Bolsillo izquierdo · horas 1–2$/);
  assert.match(r.pockets[1].label, /^Bolsillo derecho · horas 3–4$/);
  const all = r.pockets.flatMap((p) => p.items);
  assert.ok(!all.some((x) => x.id === 'avit' || x.id === 'isot'));
  const gels = all.filter((x) => x.id === 'gel').reduce((a, x) => a + x.n, 0), bars = all.filter((x) => x.id === 'barrita').reduce((a, x) => a + x.n, 0);
  assert.equal(gels, 5); assert.equal(bars, 2); // nada se pierde
  assert.equal(r.totals.hc, 120 + 5 * 30 + 2 * 45 + 3 * 20); // bidones + bolsillos + las 3 bebidas que van en tomas (el plan también las cuenta)
  assert.equal(r.totals.objective, 280);
  assert.equal(r.bike.bottles[0].n, 2);
});
test('inventory: aviso cuando lo cargado no llega al objetivo hasta el primer avituallamiento', () => {
  const tomas = [mt(30, [gel, 1])];
  const corto = R.inventory({ tomas, bottles: [{ n: 1, ml: 600, hc: 0, na: 0 }], totalMs: 3 * 3600000, gph: 60, firstStopMs: 90 * 60000 });
  assert.equal(corto.totals.objectiveUp, 90); assert.match(corto.warn, /primera parada o recarga/);
  const ok = R.inventory({ tomas: [mt(30, [gel, 3])], bottles: [], totalMs: 3 * 3600000, gph: 60, firstStopMs: 90 * 60000 });
  assert.equal(ok.warn, '');
  assert.equal(R.inventory({}).pockets.length, 0);
  const una = R.inventory({ tomas: [mt(30, [gel, 1])], bottles: [], totalMs: 3600000, gph: 0 });
  assert.equal(una.pockets.length, 1); assert.match(una.pockets[0].label, /^Bolsillo izquierdo · horas 1$/);
  assert.equal(R.inventory({ tomas: [], sachets: { n: 3, hc: 60, na: 400 } }).central[0], 'sobres');
});

test('tubeStrips: reparte las filas sin perder ninguna y numera las tiras', () => {
  const rows = Array.from({ length: 14 }, (_, i) => ({ d: i * 5000, kind: 'toma' }));
  const s = R.tubeStrips(rows, { per: 6 });
  assert.equal(s.length, 3);
  assert.deepEqual(s.map((x) => x.rows.length), [6, 6, 2]);
  assert.deepEqual(s.map((x) => `${x.n}/${x.of}`), ['1/3', '2/3', '3/3']);
  assert.equal(s[1].kmFrom, 30000); assert.equal(s[2].kmTo, 65000);
  assert.equal(s.flatMap((x) => x.rows).length, 14);
  assert.deepEqual(R.tubeStrips([], { per: 6 }), []);
});

test('ropa y equipo usan los mismos umbrales de frío al salir (<10 manguitos y chaleco, <5 guantes largos)', () => {
  const H = 3600000, mk = (i, f) => ({ d: i * 10000, es: 500, eta: i * H / 2, temp: f, feels: f, wind: 8, gust: 14, rainProb: 0, rain: 0, uv: 2, isDay: 1 });
  const con = (f) => Array.from({ length: 8 }, (_, i) => mk(i, f));
  const tip = (f) => R.clothingTips(con(f), { totalMs: 5 * H }).find((x) => x.id === 'frio-salida')?.text || '';
  const lista = (f) => R.gearList({ along: con(f) }).map((x) => x.id);
  assert.ok(/^Al salir la sensación es de 4 °C: guantes largos/.test(tip(4)) && lista(4).includes('guantes'));
  assert.ok(/manguitos y chaleco cortavientos/.test(tip(9)) && !/guantes largos/.test(tip(9)) && lista(9).includes('manguitos') && !lista(9).includes('guantes'));
  assert.ok(/sin manguitos/.test(tip(11)) && !lista(11).includes('manguitos'));
});

test('inventory: cuenta las tomas que no van en los bolsillos (paradas y solo bebida)', () => {
  const tomas = [mt(25, [gel, 1]), { ms: 60 * 60000, items: [{ id: R.AVIT_FOOD.id, n: 1, hc: 60 }] }, mt(90, [bebida, 1]), mt(120, [bar, 1])];
  const r = R.inventory({ tomas, totalMs: 3 * 3600000, gph: 60 });
  assert.deepEqual(r.plan, { tomas: 4, carried: 2, parada: 1, bebida: 1 });
});

test('fuelPlan no deja tomas vacías y el inventario cuadra con las tomas (cada toma con comida va a un bolsillo)', async () => {
  const raw = await ejemplo(), tr = R.buildTrack(raw.points || raw), tl = R.timeline(tr.points, { flatKmh: 14 });
  const foods = [{ id: 'datil', name: 'Dátiles (3)', kind: 'solido', hc: 48, na: 0, caf: 0 }, { id: 'mio-guay', name: 'Guayaba XL', kind: 'solido', hc: 40, na: 0, caf: 0 }];
  const tomas = R.fuelPlan(tr.points, tl.t, { gph: 80, everyMin: 30, smart: true, foods });
  assert.ok(tomas.length >= 8 && tomas.every((x) => x.items.length > 0), 'sin tomas vacías');
  const byId = Object.fromEntries(foods.map((f) => [f.id, f]));
  const inv = R.inventory({ tomas: tomas.map((x) => ({ ...x, items: x.items.map((i) => ({ ...i, food: byId[i.id] })) })), bottles: [], totalMs: tl.total, gph: 80 });
  const piezas = tomas.reduce((a, x) => a + x.items.reduce((b, i) => b + i.n, 0), 0);
  assert.equal(inv.pockets.flatMap((p) => p.items).reduce((a, i) => a + i.n, 0), piezas, 'cada pieza del plan está en un bolsillo');
  assert.equal(inv.plan.tomas, inv.plan.carried);
  // aunque el alimento ya no esté en la despensa, no desaparece del inventario
  const sinFicha = R.inventory({ tomas: [{ ms: 600000, items: [{ id: 'xx', n: 2, name: 'Membrillo', hc: 30 }] }], totalMs: 3600000, gph: 30 });
  assert.equal(sinFicha.pockets[0].items[0].n, 2);
  assert.equal(R.inventory({ tomas: [{ ms: 1, items: [{ id: R.AVIT_FOOD.id, n: 1, hc: 60 }] }], totalMs: 3600000, gph: 80 }).totals.stopHc, 60);
});

test('terreno: en carretera se come rodando en una bajada suave, en gravel no, y se anticipa el puerto', () => {
  // 0-10 llano · 10-25 bajada −3,5 % · 25-40 llano · 40-52 subida del 6 % (≈ 720 m) · 52-70 llano
  const f = (k) => (k < 10 ? 700 : k < 25 ? 700 - (k - 10) * 35 : k < 40 ? 175 : k < 52 ? 175 + (k - 40) * 60 : 895);
  const tr = perfil(70, f), tl = R.timeline(tr.points, { flatKmh: 24 });
  const at = (km) => Math.round(R.timeAt(tr.points, tl.t, km * 1000) / 60000);
  const road = R.terrainMinutes(tr.points, tl.t, { terrain: 'road' }), grav = R.terrainMinutes(tr.points, tl.t, { terrain: 'gravel' });
  assert.equal(road[at(17)].cls, 'ok', 'bajada suave a ritmo normal: se puede comer rodando');
  assert.notEqual(grav[at(17)].cls, 'ok', 'en gravel sigue estricto');
  assert.equal(road[at(34)].before, 'puerto', 'unos 15 min antes de un puerto de 700 m');
  assert.ok(!road[at(25)].before, 'a 35 min del puerto todavía no');
  assert.ok(road[at(34)].cost < road[at(25)].cost - 10, 'comer antes del puerto sale más barato que en el llano lejano');
});

test('unitCadence: la cadencia sale de lo que llevas, y sin datos se queda como está', () => {
  assert.equal(R.unitCadence(80, 30, 44), 30);
  assert.equal(R.unitCadence(80, 30, 0), 30);
  assert.equal(R.unitCadence(0, 30, 44), 30);
  for (const [g, u] of [[60, 44], [90, 25], [100, 48], [70, 30]]) {
    const c = R.unitCadence(g, 30, u);
    assert.ok(c >= 23 && c <= 45 && c % 5 === 0, `${g} g/h con unidades de ${u} g → ${c} min`);
  }
});

test('plan de comida con dátiles y guayaba: cada hora cuadra, sin huecos, y siguen las tomas tras una parada', () => {
  const prof = [[0, 300], [15, 300], [30, 520], [36, 470], [55, 470], [62, 720], [70, 540], [85, 540], [92, 800], [101, 620], [116, 620], [123, 900], [131, 640], [150, 420], [160, 300]];
  const f = (k) => { let i = 0; while (i < prof.length - 2 && prof[i + 1][0] < k) i++; const [k0, e0] = prof[i], [k1, e1] = prof[i + 1]; return e0 + (e1 - e0) * ((k - k0) / (k1 - k0)); };
  const tr = perfil(160, f), tl = R.timeline(tr.points, { flatKmh: 30 });
  const foods = [{ id: 'datil', name: 'Dátiles', abbr: 'Datil', kind: 'solido', hc: 48, na: 0, caf: 0 }, { id: 'guay', name: 'Guayaba', abbr: 'Guay', kind: 'solido', hc: 40, na: 0, caf: 0 }];
  const byId = Object.fromEntries(foods.map((x) => [x.id, x]));
  const msSt = tl.total * 0.71, st = { ms: msSt, d: R.distAtTime(tr.points, tl.t, msSt), name: 'Parada 1', stop: 20, food: 'suyo' };
  for (const stations of [[], [st]]) {
    const tomas = R.fuelPlan(tr.points, tl.t, { gph: 80, everyMin: 30, smart: true, foods, stations });
    assert.ok(tomas.length >= 8, `${tomas.length} tomas`);
    tomas.forEach((x, i) => assert.ok(x.items.length, `la toma ${i + 1} sale sin alimento`));
    for (let i = 1; i < tomas.length; i++) {
      const gap = (tomas[i].ms - tomas[i - 1].ms) / 60000 - (tomas[i - 1].station ? 20 : 0);   // el rato parado no cuenta
      assert.ok(gap <= 45, `hueco de ${Math.round(gap)} min rodando antes de la toma ${i + 1}`);
    }
    const conAvit = tomas.map((x) => ({ ...x, items: x.items.map((it) => (it.id === R.AVIT_FOOD.id ? { ...it, food: { hc: it.hc, na: 0 } } : it)) }));
    const ft = R.fuelTotals(conAvit, byId, tl.total, { gph: 80 });
    ft.hours.slice(0, -1).forEach((h, i) => assert.ok(Math.abs(h.hc - 80) <= 48, `hora ${i + 1}: ${Math.round(h.hc)} g frente a 80`));
    const objetivo = (80 * tl.total) / 3600000;
    assert.ok(ft.hc >= 0.85 * objetivo && ft.hc <= 1.2 * objetivo, `${Math.round(ft.hc)} g frente a ${Math.round(objetivo)}`);
    if (stations.length) assert.ok(tomas.filter((x) => x.ms > msSt + 20 * 60000).length >= 1, 'tras la parada siguen las tomas');
  }
});

test('plan de comida: de 40 a 90 g/h y con unidades de 25, 40 y 48 g, el total cuadra, no hay huecos y a lo sumo una hora floja', () => {
  const prof = [[0, 300], [15, 300], [30, 520], [36, 470], [55, 470], [62, 720], [70, 540], [85, 540], [92, 800], [101, 620], [116, 620], [123, 900], [131, 640], [150, 420], [160, 300]];
  const f = (k) => { let i = 0; while (i < prof.length - 2 && prof[i + 1][0] < k) i++; const [k0, e0] = prof[i], [k1, e1] = prof[i + 1]; return e0 + (e1 - e0) * ((k - k0) / (k1 - k0)); };
  const tr = perfil(160, f), tl = R.timeline(tr.points, { flatKmh: 30 });
  for (const gph of [40, 60, 80, 90]) for (const [kind, u] of [['gel', 25], ['solido', 40], ['solido', 48]]) {
    const foods = [{ id: 'a', name: 'A', abbr: 'A', kind, hc: u, na: 0, caf: 0 }];
    const tomas = R.fuelPlan(tr.points, tl.t, { gph, everyMin: 30, smart: true, foods });
    const tag = `${gph} g/h con unidades de ${u} g`;
    tomas.forEach((x) => assert.ok(x.items.length, `${tag}: toma sin alimento`));
    for (let i = 1; i < tomas.length; i++) assert.ok((tomas[i].ms - tomas[i - 1].ms) / 60000 <= 1.4 * tomas.cadence + 2, `${tag}: hueco de ${Math.round((tomas[i].ms - tomas[i - 1].ms) / 60000)} min`);
    const ft = R.fuelTotals(tomas, { a: foods[0] }, tl.total, { gph }), objetivo = (gph * tl.total) / 3600000;
    assert.ok(ft.hc >= 0.85 * objetivo && ft.hc <= 1.15 * objetivo, `${tag}: ${Math.round(ft.hc)} g frente a ${Math.round(objetivo)}`);
    assert.ok(ft.low.length <= 1, `${tag}: horas flojas ${JSON.stringify(ft.low)}`);
  }
});

test('plan de comida: la cadencia que eliges a mano se respeta, y la real se devuelve', () => {
  const tr = perfil(160, () => 300), tl = R.timeline(tr.points, { flatKmh: 30 });
  const foods = [{ id: 'a', name: 'A', abbr: 'A', kind: 'solido', hc: 48, na: 0, caf: 0 }];
  const man = R.fuelPlan(tr.points, tl.t, { gph: 60, everyMin: 60, autoCadence: false, smart: true, foods });
  assert.equal(man.cadence, 60);
  for (let i = 1; i < man.length; i++) assert.ok(Math.abs((man[i].ms - man[i - 1].ms) / 60000 - 60) <= 12, 'cada 60 min, con el margen del terreno');
  const auto = R.fuelPlan(tr.points, tl.t, { gph: 80, everyMin: 30, smart: true, foods });
  assert.ok(auto.cadence >= 25 && auto.cadence <= 45);
  assert.equal(R.fuelPlan(tr.points, tl.t, { gph: 80, everyMin: 30, smart: false, foods }).cadence, 30, 'en manual, la que pides');
});

test('fuelTotals: una hora corta no es «floja» si las dos seguidas llegan', () => {
  const H = 3600000, f = { hc: 48 };
  const mk = (...hs) => hs.flatMap((n, h) => Array.from({ length: n }, () => ({ ms: h * H + 600000, items: [{ n: 1, food: f }] })));
  const t1 = R.fuelTotals(mk(2, 1, 2, 2), {}, 4 * H, { gph: 80 });
  assert.deepEqual(t1.low, [], '96 · 48 · 96 · 96 g a 80 g/h no es una carencia');
  const t2 = R.fuelTotals(mk(2, 1, 1, 2), {}, 4 * H, { gph: 80 });
  assert.deepEqual(t2.low, [2], 'dos horas seguidas con 48 g sí');
  assert.equal(t2.hours[2].low, true);
});

test('veredicto de la salida: GO, PRECAUCIÓN y NO-GO con sus razones', () => {
  const H = 3600000, start = 9 * H, end = 15 * H, sun = { rise: 7 * H, set: 19 * H };
  const w = (d, o = {}) => ({ d, wind: 12, gust: 25, temp: 15, feels: 15, rainProb: 5, code: 1, ...o });
  const calm = [w(0), w(40000), w(80000), w(120000)];
  const fmt = (ms) => `${String(Math.floor(ms / H)).padStart(2, '0')}:00`;
  const ok = R.rideVerdict({ start, end, sun, along: calm, fmt });
  assert.equal(ok.level, 'go'); assert.equal(ok.label, 'GO // ÓPTIMO');
  assert.match(ok.line, /Rachas máx\. 25 km\/h/); assert.match(ok.line, /Sin lluvia prevista/);
  // precaución: rachas > 50, frío, lluvia > 40, margen del ocaso < 45 min
  const rachas = R.rideVerdict({ start, end, sun, along: [w(0), w(40000, { gust: 58 }), w(80000, { gust: 61 }), w(120000)], fmt });
  assert.equal(rachas.level, 'warn'); assert.match(rachas.reasons[0].text, /Rachas máx\. 61 km\/h en km 40–80/);
  assert.equal(R.rideVerdict({ start, end, sun, along: [w(0, { feels: 3 }), w(40000)], fmt }).level, 'warn');
  assert.equal(R.rideVerdict({ start, end, sun, along: [w(0, { rainProb: 55 }), w(40000)], fmt }).level, 'warn');
  const tarde = R.rideVerdict({ start, end: 18.4 * H, sun, along: calm, fmt });
  assert.equal(tarde.level, 'warn'); assert.match(tarde.line, /Ocaso con 36 min de margen/);
  assert.doesNotMatch(rachas.line, /Ocaso/, 'con 4 h de margen el ocaso no se menciona');
  assert.match(R.rideVerdict({ start, end: 16.5 * H, sun, along: [w(0, { gust: 58 })], fmt }).line, /Ocaso con 2 h 30 min de margen/, 'con menos de 3 h sí');
  // los límites son «mayor que»: justo 50 km/h no avisa
  assert.equal(R.rideVerdict({ start, end, sun, along: [w(0, { gust: 50 })], fmt }).level, 'go');
  // NO-GO: rachas > 75 en la cima de un puerto con categoría, tormenta, o llegar de noche
  const cima = { start: 60000, end: 70000, gain: 700, length: 10000, avg: 0.07, top: 1000 };
  assert.ok(R.climbCategory(cima), 'el puerto de la prueba tiene categoría');
  const exp = R.rideVerdict({ start, end, sun, along: [w(0), w(68000, { gust: 78 }), w(120000)], climbs: [cima], fmt });
  assert.equal(exp.level, 'bad'); assert.equal(exp.label, 'NO-GO // RIESGO'); assert.match(exp.reasons[0].text, /cima expuesta/);
  const llano = R.rideVerdict({ start, end, sun, along: [w(0), w(20000, { gust: 78 }), w(120000)], climbs: [cima], fmt });
  assert.equal(llano.level, 'warn', 'las mismas rachas lejos de una cima no son NO-GO');
  assert.equal(R.rideVerdict({ start, end, sun, along: [w(0), w(40000, { code: 96 })], fmt }).level, 'bad');
  const noche = R.rideVerdict({ start, end: 19.5 * H, sun, along: calm, fmt });
  assert.equal(noche.level, 'bad'); assert.match(noche.reasons[0].text, /Llegas de noche: ocaso a las 19:00/);
  // sin previsión no hay veredicto (no dice «GO» sin saber)
  assert.equal(R.rideVerdict({ start, end, along: [], fmt }), null);
  assert.equal(R.rideVerdict({ start, end, sun, along: [{ d: 0 }], fmt }), null);
  // tormenta: un 95 aislado es «posible» (ámbar); granizo, un 95 con lluvia ≥ 50 % o un 95 repetido, NO-GO
  const t95 = R.rideVerdict({ start, end, sun, along: [w(0), w(40000, { code: 95 }), w(80000)], fmt });
  assert.equal(t95.level, 'warn'); assert.match(t95.reasons[0].text, /Posible tormenta hacia el km 40/);
  assert.equal(R.rideVerdict({ start, end, sun, along: [w(0), w(40000, { code: 96 })], fmt }).level, 'bad');
  assert.equal(R.rideVerdict({ start, end, sun, along: [w(0), w(40000, { code: 95, rainProb: 60 })], fmt }).level, 'bad');
  assert.equal(R.rideVerdict({ start, end, sun, along: [w(0), w(40000, { code: 95 }), w(80000, { code: 95 })], fmt }).level, 'bad');
  // lo más grave va primero y la línea no pasa de tres razones
  const mix = R.rideVerdict({ start: 6 * H, end: 19.5 * H, sun, along: [w(0, { feels: 2, rainProb: 70, gust: 60 })], fmt });
  assert.equal(mix.reasons[0].level, 'bad'); assert.ok(mix.line.split(' · ').length <= 4);
});

test('barro: suma la lluvia del mismo día solo hasta la hora de salir', () => {
  assert.match(R.mudUrl(41.9, 0.2), /hourly=precipitation&/);
  const day = '2026-05-04', at = Date.UTC(2026, 4, 4, 5), hour = (h) => Date.UTC(2026, 4, 4, h - 2);
  const time = ['2026-05-03T23:00', ...Array.from({ length: 24 }, (_, h) => `${day}T${String(h).padStart(2, '0')}:00`)];
  const json = { utc_offset_seconds: 7200, daily: { time: ['2026-05-01', '2026-05-02', '2026-05-03', day], precipitation_sum: [1, 1, 1, 99] },
    hourly: { time, precipitation: time.map((t) => (t.endsWith('03T23:00') ? 50 : t.endsWith('T06:00') ? 4 : t.endsWith('T09:00') ? 6 : t.endsWith('T18:00') ? 30 : 0)) } };
  const mud = { at, ...R.parseMud(json, { day, today: day }) };
  assert.equal(mud.hours.length, 24, 'la noche anterior ya está en la suma de su día');
  assert.deepEqual(R.mudTotal(mud, hour(5)), { mm: 3, same: 0, forecast: false });
  assert.deepEqual(R.mudTotal(mud, hour(7)), { mm: 7, same: 4, forecast: false }, 'lo ya caído de madrugada');
  assert.deepEqual(R.mudTotal(mud, hour(8.9)), { mm: 7, same: 4, forecast: true }, 'la hora en curso no cuenta');
  assert.deepEqual(R.mudTotal(mud, hour(10)), { mm: 13, same: 10, forecast: true }, 'cambia al retrasar la salida, sin otra consulta');
  assert.deepEqual(R.mudTotal({ mm: 3, forecast: false, hours: null, at }, hour(10)), { mm: 3, same: null, forecast: false });
});

test('barro: lluvia de los 3 días anteriores al de la salida y su riesgo', () => {
  assert.match(R.mudUrl(41.9, 0.2), /past_days=3.*forecast_days=1/);
  assert.match(R.mudUrl(41.9, 0.2, 4), /forecast_days=4/); assert.match(R.mudUrl(41.9, 0.2, 40), /forecast_days=7/, 'tope de 7 días');
  const j = { daily: { time: ['2026-05-01', '2026-05-02', '2026-05-03', '2026-05-04', '2026-05-05', '2026-05-06'], precipitation_sum: [2, 8.5, 6, 0.4, 12, 3] } };
  assert.deepEqual(R.parseMud(j, { day: '2026-05-04', today: '2026-05-04' }), { mm: 16.5, forecast: false, hours: null }, 'salida hoy: los 3 días pasados');
  assert.deepEqual(R.parseMud(j, { day: '2026-05-06', today: '2026-05-04' }), { mm: 18.4, forecast: true, hours: null }, 'salida en 2 días: mezcla lo caído y lo previsto, y lo dice');
  assert.equal(R.parseMud(j, { day: '2026-05-30', today: '2026-05-04' }), null, 'un día que no está en la respuesta no se inventa');
  assert.equal(R.parseMud({ daily: { time: ['2026-05-01'], precipitation_sum: [2] } }, { day: '2026-05-01' }), null);
  assert.equal(R.parseMud(null), null);
  assert.deepEqual(R.mudRisk(4.9), { level: 'bajo', mm: 4.9 });
  assert.equal(R.mudRisk(5).level, 'medio'); assert.equal(R.mudRisk(20).level, 'medio'); assert.equal(R.mudRisk(20.1).level, 'alto');
  assert.equal(R.mudRisk(NaN), null);
});

test('hoja de ruta: los repechos solo salen si se piden y las filas se agrupan por hora (también las horas sin tomas)', async () => {
  const R = await import('../logic.js');
  const input = { distance: 60000, climbs: [{ start: 40000, end: 41000, len: 1000, gain: 50, avg: 0.05, cat: '' }], tomas: [{ d: 5000, items: ['Gel'], grams: 25 }] };
  assert.equal(R.hojaRutaRows(input).some((r) => r.kind === 'climb'), false);
  assert.equal(R.hojaRutaRows({ ...input, repechos: true }).some((r) => r.kind === 'climb'), true);
  const H = 3600000, rows = [{ kind: 'start', ms: 0 }, { kind: 'toma', ms: 0.4 * H, grams: 25 }, { kind: 'wp', ms: 2.2 * H }, { kind: 'station', ms: 2.5 * H, grams: 0 }, { kind: 'finish', ms: 3 * H }];
  const g = R.hojaRutaHours(rows, [{ h: 0, hc: 25, target: 80 }, { h: 1, hc: 0, target: 80 }, { h: 2, hc: 0, target: 80, low: true }]);
  assert.deepEqual(g.map((x) => x.rows.length), [2, 0, 3], 'la hora 2 sale vacía, la meta cae en la última');
  assert.deepEqual(g.map((x) => x.tomas), [1, 0, 0], 'una parada sin comida no cuenta como toma');
  assert.deepEqual(R.hojaRutaHours(rows, []), []);
});

test('fuelTotals separa por hora lo que viene de la comida y lo que viene de la bebida', async () => {
  const R = await import('../logic.js');
  const foods = { g: { id: 'g', hc: 40, kind: 'solido', na: 0 } };
  const tomas = [{ ms: 0.5 * 3600000, items: [{ id: 'g', n: 1 }] }];
  const drink = { hcAt: (ms) => (ms / 3600000) * 60, naAt: () => 0 };
  const t = R.fuelTotals(tomas, foods, 2 * 3600000, { gph: 80, drink });
  assert.deepEqual(t.hours.map((x) => [Math.round(x.food), Math.round(x.drink), Math.round(x.hc)]), [[40, 60, 100], [0, 60, 60]]);
});

test('con bebida muy cargada, la comida sigue repartida: ningún hueco de más de 65 min y también hay tomas al final', async () => {
  const R = await import('../logic.js');
  const km = 160, f = (k) => (k < 60 ? 300 + k * 5 : k < 110 ? 600 : k < 130 ? 600 + (k - 110) * 12 : 840 - (k - 130) * 18);
  const tr = R.buildTrack(Array.from({ length: km * 20 + 1 }, (_, i) => ({ lat: 41.9, lon: 0.19 + (i * 50) / 82900, ele: f((i * 50) / 1000) })));
  const tl = R.timeline(tr.points, { flatKmh: 30 });
  const foods = [{ id: 'd', name: 'Dátiles', abbr: 'D', kind: 'solido', hc: 48, na: 0, caf: 0 }, { id: 'g', name: 'Guayaba', abbr: 'G', kind: 'solido', hc: 40, na: 0, caf: 0 }];
  for (const dg of [0, 30, 60, 90, 160]) {
    const drink = { hcAt: (ms) => (Math.min(ms, tl.total * 0.66) / 3.6e6) * dg, naAt: () => 0 };
    const tomas = R.fuelPlan(tr.points, tl.t, { gph: 80, everyMin: 30, smart: true, foods, drink });
    let prev = 0, max = 0; for (const x of tomas) { max = Math.max(max, (x.ms - prev) / 60000); prev = x.ms; }
    assert.ok(max <= 65, `bebida ${dg} g/h: hueco de ${Math.round(max)} min`);
    assert.ok(tomas.at(-1).ms > tl.total * 0.8, `bebida ${dg} g/h: la última toma llega tarde`);
  }
});

test('vista rápida: la lista de bloques escondidos coincide con el CSS y deja a la vista lo esencial', async () => {
  const R = await import('../logic.js');
  const fs = await import('node:fs');
  const css = fs.readFileSync(new URL('../css/estilo.css', import.meta.url), 'utf8');
  for (const k of R.QUICK_HIDDEN) assert.ok(k === 'compare' ? css.includes('#sec-compare') : css.includes(`data-sec="${k}"`), `falta la regla CSS de ${k}`);
  for (const k of ['f-hidratos', 'f-bidones', 'f-paradas', 'f-lista', 'f-equipo', 'f-pasa', 'f-agua', 'tiempo']) assert.equal(R.quickHides(k), false, `${k} debe verse en la vista rápida`);
  assert.equal(R.quickHides('f-despensa'), true);
  const hay = R.clothingTips([{ temp: 4, feels: 2, wind: 10, eta: 0, d: 0 }, { temp: 5, feels: 3, wind: 10, eta: 1800000, d: 15000 }, { temp: 6, feels: 4, wind: 10, eta: 3600000, d: 30000 }], { totalMs: 5400000, minMin: 60 });
  assert.ok(hay.length > 0, 'con 90 min y minMin 60 hay recomendaciones de ropa');
  assert.deepEqual(R.clothingTips([{ temp: 4, wind: 10, eta: 0 }, { temp: 5, wind: 10, eta: 1 }, { temp: 6, wind: 10, eta: 2 }], { totalMs: 5400000 }), [], 'con el mínimo de 120 min no sale nada');
});

test('el contenedor #rest no lleva data-view: el manejador de los botones de vista se tragaría todos los clics de dentro', async () => {
  const fs = await import('node:fs');
  const app = fs.readFileSync(new URL('../app.js', import.meta.url), 'utf8'), css = fs.readFileSync(new URL('../css/estilo.css', import.meta.url), 'utf8');
  assert.ok(!/dataset\.view\s*=/.test(app), 'ningún dataset.view = …');
  assert.ok(!css.includes('#rest[data-view'), 'el CSS de la vista rápida usa data-vista');
  assert.ok(css.includes('#rest[data-vista="rapida"]'));
});

test('servicios: tipos, consulta por trozos con la polilínea y recorte de nodos, vías y relaciones', async () => {
  const R = await import('../logic.js');
  assert.deepEqual(['cafe', 'bar', 'pub', 'restaurant'].map((a) => R.serviceKind({ amenity: a })), ['bar', 'bar', 'bar', 'bar']);
  assert.equal(R.serviceKind({ amenity: 'toilets' }), 'wc'); assert.equal(R.serviceKind({ tourism: 'alpine_hut' }), 'refugio');
  assert.equal(R.serviceKind({ shop: 'bicycle' }), 'taller'); assert.equal(R.serviceKind({ shop: 'bakery' }), 'tienda');
  assert.equal(R.serviceKind({ amenity: 'bank' }), null); assert.equal(R.serviceKind({ shop: 'clothes' }), null); assert.equal(R.serviceKind(), null);
  const tr = R.buildTrack(Array.from({ length: 2001 }, (_, i) => ({ lat: 41.9, lon: 0.19 + (i * 50) / 82900, ele: 300 })));   // 100 km
  const qs = R.servicesQuery(tr.points);
  assert.equal(qs.length, 3, '100 km en trozos de 40 km');
  assert.ok(qs.every((q) => q.includes('around:400,') && q.includes('out center tags') && !q.includes('(41.')), 'con la polilínea, no con recuadros');
  assert.ok(qs[0].split(',').length < 700, 'la consulta no se hace enorme');
  const lon = (km) => 0.19 + (km * 1000) / 82900, lat = 41.9;
  const els = [
    { type: 'node', id: 1, lat: lat + 0.0005, lon: lon(10), tags: { amenity: 'cafe', name: 'Bar Pepe', opening_hours: 'Mo-Su 08:00-20:00' } },
    { type: 'way', id: 2, center: { lat: lat + 0.001, lon: lon(20) }, tags: { shop: 'supermarket', name: 'Súper X' } },
    { type: 'node', id: 3, lat: lat + 0.0003, lon: lon(30), tags: { amenity: 'toilets' } },
    { type: 'node', id: 4, lat: lat + 0.05, lon: lon(40), tags: { amenity: 'cafe', name: 'Lejos' } },
    { type: 'node', id: 5, lat: lat, lon: lon(50), tags: { amenity: 'bank', name: 'Banco' } },
    { type: 'node', id: 1, lat: lat + 0.0005, lon: lon(10), tags: { amenity: 'cafe', name: 'Bar Pepe' } },
  ];
  const trimmed = R.trimServices(els, tr.points);
  assert.deepEqual(trimmed.map((x) => x.i).sort(), ['node1', 'node3', 'way2'], 'sin lejanos, sin otros tipos, sin repetidos; incluye vías y baños sin nombre');
  assert.equal(trimmed.find((x) => x.i === 'node1').h, 'Mo-Su 08:00-20:00', 'el horario se guarda tal cual');
  assert.equal(trimmed.find((x) => x.i === 'node3').n, undefined);
  const list = R.parseServices(trimmed, tr.points);
  assert.deepEqual(list.map((x) => Math.round(x.d / 1000)), [10, 20, 30]); assert.equal(list[2].name, 'Baños'); assert.equal(list[2].named, false);
  assert.ok(list.every((x) => x.off < 400));
  const many = Array.from({ length: 300 }, (_, i) => ({ type: 'node', id: 100 + i, lat: lat + 0.0001, lon: lon(1 + i * 0.1), tags: { amenity: 'cafe', name: `Bar ${i}` } }));
  assert.equal(R.trimServices(many, tr.points).length, 150, 'tope por tipo');
});

test('servicios: el tope por tipo se aplica una vez a toda la ruta, no por trozo', () => {
  const pts = Array.from({ length: 200 }, (_, i) => ({ lat: 41.9, lon: 0.2 + i * 0.001, ele: 300, d: i * 83 }));
  const mk = (n, base) => Array.from({ length: n }, (_, i) => ({ type: 'node', id: base + i, lat: 41.9 + (i % 5) * 0.0002, lon: 0.2 + (i % 150) * 0.001, tags: { amenity: 'toilets' } }));
  const a = R.trimServices(mk(120, 1000), pts, { cap: false }), b = R.trimServices(mk(120, 2000), pts, { cap: false });
  assert.equal(a.length, 120, 'sin tope por trozo');
  const all = R.capServices([...a.map((x) => ({ ...x, off: 5 })), ...b.map((x) => ({ ...x, off: 5 }))]);
  assert.ok(all.length <= 80, 'tope de baños (80) sobre el total, no 80 por trozo');
  assert.ok(all.every((x) => !('off' in x)), 'se guarda sin el desvío');
});

test('servicios: con un tramo elegido se descartan los que quedan fuera de él', () => {
  const pts = Array.from({ length: 100 }, (_, i) => ({ lat: 41.9, lon: 0.2 + i * 0.001, ele: 300, d: i * 83 }));
  const items = [{ i: 'node1', la: 41.9002, lo: 0.25, k: 'bar', n: 'Dentro' }, { i: 'node2', la: 41.9002, lo: 0.9, k: 'bar', n: 'Fuera' }];
  const r = R.parseServices(items, pts);
  assert.deepEqual(r.map((x) => x.name), ['Dentro']);
});

test('inventory: sin reparto por bolsillos hay una sola lista con las cantidades totales y los mismos gramos', () => {
  const tomas = [mt(25, [gel, 1]), mt(55, [bar, 1]), mt(85, [gel, 2]), mt(115, [bar, 1]), mt(150, [gel, 1]), mt(180, [gel, 1])];
  const base = { tomas, bottles: [{ n: 1, ml: 750, hc: 60, na: 400 }], totalMs: 4 * 3600000, gph: 70 };
  const con = R.inventory({ ...base, byPocket: true }), sin = R.inventory({ ...base, byPocket: false });
  assert.equal(con.pockets.length, 2);
  assert.equal(sin.pockets.length, 1);
  assert.equal(sin.pockets[0].key, 'maillot');
  assert.equal(sin.byPocket, false);
  const n = (inv, id) => inv.pockets.flatMap((p) => p.items).filter((x) => x.id === id).reduce((a, x) => a + x.n, 0);
  assert.equal(n(sin, 'gel'), 5);
  assert.equal(n(sin, 'barrita'), 2);
  assert.equal(n(sin, 'gel'), n(con, 'gel'));
  assert.deepEqual(sin.pockets[0].items.map((x) => x.id).sort(), ['barrita', 'gel']);
  assert.equal(sin.totals.hc, con.totals.hc);
  assert.equal(sin.totals.pocketHc, 5 * 30 + 2 * 45);
  assert.equal(R.inventory({ ...base, tomas: [], byPocket: false }).pockets.length, 0);
});

test('inventoryBreakdown: los trozos suman lo que se lleva y la frase dice dónde están los gramos', () => {
  const t = { hc: 400, na: 900, objective: 560, stopHc: 60, bikeHc: 120, pocketHc: 280, rest: 100, extra: 0 };
  const b = R.inventoryBreakdown(t);
  assert.deepEqual(b.parts.map((x) => x.key), ['bici', 'maillot', 'parada', 'falta']);
  assert.equal(b.gap, 100);
  assert.match(b.note, /Faltan 100 g para llegar a los 560 g/);
  assert.match(b.note, /60 g más te los dan en paradas/);
  assert.doesNotMatch(b.note, /médic|salud/i);
  const ok = R.inventoryBreakdown({ hc: 560, objective: 560, stopHc: 0, bikeHc: 200, pocketHc: 360, rest: 0, extra: 0 });
  assert.equal(ok.gap, 0); assert.match(ok.note, /Cuadra con el objetivo de 560 g/);
  assert.ok(!ok.parts.some((x) => x.key === 'falta'));
  const sobra = R.inventoryBreakdown({ hc: 700, objective: 560, stopHc: 0, bikeHc: 200, pocketHc: 500, rest: 0, extra: 140 });
  assert.equal(sobra.extra, 140); assert.match(sobra.note, /Llevas 140 g más/);
  assert.deepEqual(R.inventoryBreakdown(null).parts, []);
});

// ---------- Roadbook: muros, km parcial y tipo de fila ----------
const W = (start, length, avg, max = avg) => ({ start, end: start + length, length, avg, max });
test('muros en la hoja de ruta: sin muros el resultado es el de siempre', () => {
  const base = { distance: 20000, climbs: [{ start: 2000, end: 6000, len: 4000, gain: 300, avg: 0.075, cat: '3' }], tomas: [{ d: 9000, items: ['gel'], grams: 30 }] };
  assert.deepEqual(R.hojaRutaRows({ ...base, walls: [] }).map((r) => r.kind), R.hojaRutaRows(base).map((r) => r.kind));
  assert.equal(R.hojaRutaRows(base).some((r) => r.kind === 'wall'), false);
});
test('muros: solo ≥ 12 % de media y los cercanos se juntan en una fila', () => {
  const rows = R.hojaRutaRows({ distance: 30000, walls: [W(5000, 200, 0.10), W(8000, 300, 0.14, 0.17), W(8600, 100, 0.12), W(20000, 150, 0.13)] }).filter((r) => r.kind === 'wall');
  assert.equal(rows.length, 2, 'el de 10 % no cuenta; los de 8000 y 8600 (a menos de 1 km) se juntan');
  assert.equal(rows[0].d, 8000);
  assert.equal(rows[0].length, 400);
  assert.equal(rows[0].n, 2);
  assert.ok(Math.abs(rows[0].avg - (0.14 * 300 + 0.12 * 100) / 400) < 1e-9, 'pendiente media ponderada por el largo');
  assert.equal(rows[0].max, 0.17);
  assert.equal(rows[1].d, 20000);
});
test('muros: dentro de un puerto con categoría no hay fila propia, se anota en el puerto', () => {
  const climbs = [{ start: 10000, end: 16000, len: 6000, gain: 500, avg: 0.083, cat: '2' }];
  const rows = R.hojaRutaRows({ distance: 30000, climbs, walls: [W(12000, 200, 0.13), W(13000, 300, 0.15, 0.18), W(25000, 200, 0.12)] });
  assert.equal(rows.filter((r) => r.kind === 'wall').length, 1, 'solo el de fuera del puerto (km 25)');
  const cs = rows.find((r) => r.kind === 'climb-start');
  assert.equal(cs.wall.d, 13000, 'el más duro del puerto');
  assert.equal(cs.wall.more, 1);
  assert.equal(rows.find((r) => r.kind === 'climb-top').wall.d, 13000);
});
test('muros: un repecho sin categoría no los esconde, y el tope es de 8 (los más duros)', () => {
  const climbs = [{ start: 1000, end: 3000, len: 2000, gain: 150, avg: 0.075, cat: '' }];
  const many = Array.from({ length: 12 }, (_, i) => W(5000 + i * 2000, 120, 0.12 + i * 0.002));
  const rows = R.hojaRutaRows({ distance: 40000, climbs, walls: [W(1500, 150, 0.13), ...many] }).filter((r) => r.kind === 'wall');
  assert.equal(rows.length, 8);
  assert.ok(rows.every((r) => r.avg >= 0.13), 'quedan los más duros');
  assert.deepEqual(rows.map((r) => r.d), [...rows.map((r) => r.d)].sort((a, b) => a - b));
});
test('km parcial: desde la salida, desde tu posición con GPS o desde la última fila pasada', () => {
  const rows = [{ kind: 'toma', d: 5000 }, { kind: 'toma', d: 9000 }, { kind: 'finish', d: 12000 }];
  assert.deepEqual(R.qvPartial(rows).map((r) => r.part), [5000, 4000, 3000]);
  assert.deepEqual(R.qvPartial(rows, { from: 4200 }).map((r) => r.part), [800, 4000, 3000]);
  assert.deepEqual(R.qvPartial([{ kind: 'toma', d: 4950 }, ...rows.slice(1)], { from: 5000 }).map((r) => r.part), [0, 4050, 3000], 'una fila 50 m por detrás de ti no da parcial negativo');
  assert.deepEqual(R.qvPartial(rows, { from: NaN }).map((r) => r.part), [5000, 4000, 3000]);
  assert.equal(rows[0].part, undefined, 'no toca las filas de entrada');
});
test('quickView da el punto desde el que cuenta el parcial', () => {
  const rows = [{ kind: 'start', d: 0, ms: 0 }, { kind: 'toma', d: 5000, ms: 1e6 }, { kind: 'toma', d: 9000, ms: 2e6 }, { kind: 'finish', d: 12000, ms: 3e6 }];
  assert.equal(R.quickView({ rows, now: null, start: 0, total: 5e6 }).from, 0);
  assert.equal(R.quickView({ rows, now: 1.2e6, start: 0, total: 5e6 }).from, 5000, 'por reloj: la última fila ya pasada');
  assert.equal(R.quickView({ rows, now: 1.2e6, start: 0, total: 5e6, posD: 6200 }).from, 6200, 'con GPS: donde estás');
});
test('tipo de fila para el color y el icono', () => {
  assert.equal(R.qvTone({ kind: 'toma' }), 'eat');
  assert.equal(R.qvTone({ kind: 'station', items: ['gel'], water: true }), 'eat');
  assert.equal(R.qvTone({ kind: 'station', items: [], water: true }), 'water');
  assert.equal(R.qvTone({ kind: 'station', items: [], water: false, stop: 5 }), 'other');
  assert.equal(R.qvTone({ kind: 'refill' }), 'water');
  assert.equal(R.qvTone({ kind: 'wp', type: 'agua' }), 'water');
  assert.equal(R.qvTone({ kind: 'wp', type: 'bar' }), 'other');
  assert.equal(R.qvTone({ kind: 'wall' }), 'danger');
  assert.equal(R.qvTone({ kind: 'climb-start' }), 'climb');
  assert.equal(R.qvTone({ kind: 'finish' }), 'start');
  assert.equal(R.qvTone(null), 'other');
});

test('simplifyIdx: una recta deja solo los extremos y los quiebros se quedan', () => {
  const recta = Array.from({ length: 50 }, (_, i) => ({ x: i * 4, y: 100 - i * 2 }));
  assert.deepEqual(R.simplifyIdx(recta, 1.5), [0, 49]);
  // sube 25 puntos y baja otros 25: el quiebro es el índice 25
  const pico = Array.from({ length: 51 }, (_, i) => ({ x: i * 4, y: i <= 25 ? 100 - i * 3 : 100 - 75 + (i - 25) * 3 }));
  assert.deepEqual(R.simplifyIdx(pico, 1.5), [0, 25, 50]);
  assert.deepEqual(R.simplifyIdx([{ x: 0, y: 0 }, { x: 1, y: 1 }], 1.5), [0, 1]);
  assert.deepEqual(R.simplifyIdx([], 1.5), []);
});
test('simplifyIdx: respeta el tope de puntos subiendo la tolerancia, sin perder los extremos', () => {
  const ruido = Array.from({ length: 400 }, (_, i) => ({ x: i * 2, y: 120 + 30 * Math.sin(i / 7) + (i % 5) }));
  const todo = R.simplifyIdx(ruido, 0.2);
  assert.ok(todo.length > 40, 'con tolerancia pequeña salen muchos');
  const tope = R.simplifyIdx(ruido, 0.2, 40);
  assert.ok(tope.length <= 40 && tope.length >= 2);
  assert.equal(tope[0], 0); assert.equal(tope[tope.length - 1], 399);
  assert.deepEqual(tope, [...tope].sort((a, b) => a - b));
});

test('foodGlyph: un icono de línea por tipo de alimento, sin emojis', () => {
  assert.equal(R.foodGlyph(R.FOODS_DEFAULT.find((f) => f.id === 'gel')), 'bolt');
  assert.equal(R.foodGlyph(R.FOODS_DEFAULT.find((f) => f.id === 'barrita')), 'fork');
  assert.equal(R.foodGlyph(R.FOODS_DEFAULT.find((f) => f.id === 'isot')), 'bottle');
  assert.equal(R.foodGlyph(R.FOODS_DEFAULT.find((f) => f.id === 'agua')), 'drop');
  assert.equal(R.foodGlyph(R.FOODS_DEFAULT.find((f) => f.id === 'sales')), 'pill');
  assert.equal(R.foodGlyph(R.FOODS_DEFAULT.find((f) => f.id === 'cafe')), 'pill');
  assert.equal(R.foodGlyph(null), 'fork');
  assert.equal(R.foodGlyph({ kind: 'cosa rara' }), 'fork');
});

test('weatherLabel devuelve una clave de icono de línea y el texto, nunca un emoji', () => {
  for (const [code, key, lab] of [[0, 'sun', 'Despejado'], [2, 'partly', 'Poco nuboso'], [3, 'cloud', 'Cubierto'], [45, 'fog', 'Niebla'], [63, 'rain', 'Lluvia'], [73, 'snow', 'Nieve'], [95, 'storm', 'Tormenta']]) {
    assert.deepEqual(R.weatherLabel(code), [key, lab]);
  }
  assert.deepEqual(R.weatherLabel(null), ['', '']);
});

test('drinkPlan etiqueta de dónde sale cada bidón y la suma por origen es lo bebido', () => {
  const H = 3600000;
  const bottles = R.bottlesFrom([{ ml: 600, hc: 120, na: 480 }, { ml: 600, hc: 0, na: 480 }, { ml: 600, hc: 60, na: 200, pick: { d: 100 } }], () => 3 * H);
  const dp = R.drinkPlan(6 * H, { mlh: 500, bottles, refills: [2 * H], refill: { hc: 50, na: 300, ml: 500 }, holders: 2 });
  const por = { start: 0, refill: 0, pick: 0 };
  for (const l of dp.legs) { assert.ok(l.src in por, `origen desconocido: ${l.src}`); por[l.src] += l.hc * (l.ms1 - l.ms0); }
  assert.ok(por.start > 0 && por.refill > 0 && por.pick > 0, JSON.stringify(por));
  assert.ok(Math.abs(por.start + por.refill + por.pick - dp.hcAt(6 * H)) < 1e-6);
});

test('drinkPlan solo incluye el balance a petición y distingue el sobrante de una recarga', () => {
  const H = 3600000;
  const opts = {mlh: 400, bottles: R.bottlesFrom([{ml: 600, hc: 60}])};
  const plain = R.drinkPlan(H, opts);
  assert.ok(!('supply' in plain));
  assert.deepEqual(R.drinkPlan(H, {...opts, traceSupply: true}).supply,
    {events: [], finishMl: 200, finishHc: 20});
  const plan = R.drinkPlan(H, {...opts, traceSupply: true, refills: [H/2, H/2]});
  assert.deepEqual(plan.supply, {events: [
    {ms: H/2, kind: 'refill', ml: 200, hc: 20, leftMl: 0, leftHc: 0}
  ], finishMl: 400, finishHc: 40});
  assert.equal(plan.hcAt(H), plain.hcAt(H));
});

test('drinkPlan sustituye la mezcla anterior una sola vez y después completa lo que falta', () => {
  const H = 3600000;
  const plan = R.drinkPlan(1.5*H, {mlh: 400, bottles: R.bottlesFrom([{ml: 600, hc: 60}]),
    refills: [H/2, H], refill: {ml: 500, hc: 25, na: 100}, traceSupply: true});
  assert.deepEqual(plan.supply, {events: [
    {ms: H/2, kind: 'refill', ml: 600, hc: 30, leftMl: 400, leftHc: 40},
    {ms: H, kind: 'refill', ml: 200, hc: 10, leftMl: 0, leftHc: 0}
  ], finishMl: 400, finishHc: 20});
  assert.equal(plan.hcAt(1.5*H), 40);
});

test('drinkPlan distingue recoger con hueco libre, sustituir un bidón y rellenar en ese mismo punto', () => {
  const H = 3600000, ms = H/2;
  const opts = {mlh: 400, bottles: R.bottlesFrom([{ml: 500, hc: 50},
    {ml: 600, hc: 30, pick: {d: 1000}}], () => ms)};
  const pick = {ms, kind: 'pick', ml: 600, hc: 30, leftMl: 0, leftHc: 0};
  assert.deepEqual(R.drinkPlan(H, {...opts, holders: 2, traceSupply: true}).supply,
    {events: [pick], finishMl: 700, finishHc: 40});
  const replaced = {...pick, leftMl: 300, leftHc: 30};
  assert.deepEqual(R.drinkPlan(H, {...opts, traceSupply: true}).supply,
    {events: [replaced], finishMl: 400, finishHc: 20});
  const concurrent = {...opts, refills: [ms], refill: {ml: 500, hc: 0, na: 0}};
  const saved = structuredClone(concurrent);
  const before = R.drinkPlan(H, concurrent), after = R.drinkPlan(H, {...concurrent, traceSupply: true});
  assert.deepEqual(after.supply, {events: [
    {ms, kind: 'refill', ml: 0, hc: 0, leftMl: 0, leftHc: 0}, replaced
  ], finishMl: 400, finishHc: 20});
  assert.deepEqual(after.legs, before.legs);
  assert.equal(after.hcAt(H), before.hcAt(H));
  assert.equal(after.runOut, before.runOut);
  assert.deepEqual(concurrent, saved);
});

test('drinkPlan completa únicamente los bidones que se conservan al recoger varios a la vez', () => {
  const H = 3600000, ms = H/2;
  const bottles = R.bottlesFrom([{ml: 750, hc: 75}, {ml: 500, hc: 50}, {ml: 600, hc: 30},
    {ml: 800, hc: 40, pick: {d: 1000}}, {ml: 900, hc: 45, pick: {d: 1000}}], () => ms);
  const plan = R.drinkPlan(H, {mlh: 400, bottles, refills: [ms], traceSupply: true});
  assert.deepEqual(plan.supply, {events: [
    {ms, kind: 'refill', ml: 200, hc: 20, leftMl: 0, leftHc: 0},
    {ms, kind: 'pick', ml: 800, hc: 40, leftMl: 500, leftHc: 50},
    {ms, kind: 'pick', ml: 900, hc: 45, leftMl: 600, leftHc: 30}
  ], finishMl: 2250, finishHc: 140});
});

test('drinkPlan conserva fracciones y evita restos ficticios por redondeo o falta de agua', () => {
  const H = 3600000, bottles = R.bottlesFrom([{ml: 500, hc: 30}]);
  const {supply} = R.drinkPlan(H, {mlh: 500, bottles, refills: [H/3], traceSupply: true});
  assert.ok(Math.abs(supply.events[0].ml - 500/3) < 1e-8);
  assert.equal(supply.events[0].hc, 10);
  assert.equal(supply.finishHc, 10);
  const empty = R.drinkPlan(3*H, {mlh: 500, bottles, refills: [2*H], traceSupply: true});
  assert.equal(empty.runOut, H);
  assert.deepEqual(empty.supply, {events: [
    {ms: 2*H, kind: 'refill', ml: 500, hc: 30, leftMl: 0, leftHc: 0}
  ], finishMl: 0, finishHc: 0});
});

test('inventory conserva los HC del puesto en una edición manual sin sumar de nuevo lo del maillot', () => {
  const {totals} = R.inventory({tomas: [{ms: 1, station: 'Puesto', items: [
    {id: 'avit', n: 1, food: {...R.AVIT_FOOD, hc: 45}},
    {id: 'gel', n: 1, food: {id: 'gel', kind: 'gel', name: 'Gel', hc: 30}}
  ]}], totalMs: 3600000, gph: 75});
  assert.equal(totals.stopHc, 45);
  assert.equal(totals.hc, 30);
  assert.equal(totals.rest, 0);
});

test('inventory con drinkBySrc cuenta recargas y bidones que coges, como el plan de ingesta', () => {
  const H = 3600000;
  const gel = { id: 'gel', name: 'Gel', hc: 25, na: 50, kind: 'gel' };
  const tomas = [0.5, 1.5, 2.5, 3.5].map((h) => ({ ms: h * H, items: [{ id: 'gel', n: 2, food: gel }] }));
  const base = { tomas, bottles: [{ n: 1, ml: 600, hc: 120, na: 480 }], totalMs: 5 * H, gph: 80 };
  const sin = R.inventory(base);
  assert.equal(sin.totals.hc, 120 + 200);              // comportamiento de siempre: bidón al salir + maillot
  const con = R.inventory({ ...base, drinkBySrc: { start: { hc: 120, na: 480 }, refill: { hc: 50, na: 300 }, pick: { hc: 29, na: 100 } } });
  assert.equal(con.totals.bikeHc, 120); assert.equal(con.totals.refillHc, 50); assert.equal(con.totals.pickHc, 29);
  assert.equal(con.totals.hc, 120 + 50 + 29 + 200);
  assert.equal(con.totals.na, 480 + 300 + 100 + 8 * 50);
  assert.equal(con.totals.rest, 400 - 399);            // objetivo 400 g
  const bd = R.inventoryBreakdown(con.totals);
  assert.deepEqual(bd.parts.map((x) => x.key), ['bici', 'recarga', 'coges', 'maillot']);
  assert.equal(sin.totals.refillHc, 0);
  assert.ok(R.inventoryBreakdown(sin.totals).parts.every((x) => !['recarga', 'coges'].includes(x.key)));
});

test('el inventario cuadra con fuelTotals: una toma de bebida, una recarga, un bidón que coges y una parada', () => {
  const H = 3600000;
  const gel = { id: 'gel', name: 'Gel', hc: 25, na: 50, kind: 'gel' }, isot = { id: 'isot', name: 'Bebida isotónica', hc: 30, na: 300, kind: 'bebida', ml: 500 };
  const tomas = [
    { ms: 0.5 * H, items: [{ id: 'gel', n: 2, food: gel }] },
    { ms: 1.5 * H, items: [{ id: 'isot', n: 1, food: isot }] },
    { ms: 2.5 * H, items: [{ id: R.AVIT_FOOD.id, n: 1, hc: 40, na: 0, food: { ...R.AVIT_FOOD, hc: 40 } }] },
  ];
  const by = { start: { hc: 120, na: 480 }, refill: { hc: 50, na: 300 }, pick: { hc: 29, na: 100 } };
  const drink = { hcAt: () => 199, naAt: () => 880 };
  const plan = R.fuelTotals(tomas, { gel, isot }, 4 * H, { gph: 80, drink });
  const inv = R.inventory({ tomas, bottles: [{ n: 1, ml: 600, hc: 120, na: 480 }], totalMs: 4 * H, gph: 80, drinkBySrc: by });
  assert.equal(inv.totals.hc + inv.totals.stopHc, Math.round(plan.hc));
  assert.equal(inv.totals.tomaDrinkHc, 30);
  assert.ok(R.inventoryBreakdown(inv.totals).parts.some((x) => x.key === 'bebida'));
});

test('el aviso de lo que cargas habla de lo cargado al salir y de la primera parada o recarga', () => {
  const H = 3600000;
  const r = R.inventory({ tomas: [], bottles: [{ n: 1, ml: 600, hc: 30, na: 0 }], totalMs: 4 * H, gph: 80, firstStopMs: 1.5 * H });
  assert.match(r.warn, /^Al salir cargas 30 g de hidratos y hasta la primera parada o recarga necesitas 120 g\.$/);
});

test('sheetSnap: elige la altura más cercana y un empujón rápido cambia de estado', () => {
  const H = { collapsed: 130, half: 400, expanded: 720 };
  assert.equal(R.sheetSnap(135, H), 'collapsed');
  assert.equal(R.sheetSnap(290, H), 'half');                 // más cerca de 400 que de 130
  assert.equal(R.sheetSnap(260, H), 'collapsed');
  assert.equal(R.sheetSnap(650, H), 'expanded');
  assert.equal(R.sheetSnap(300, H, -2.5), 'expanded');       // empujón rápido hacia arriba: 300 + 375 = 675
  assert.equal(R.sheetSnap(300, H, -0.6), 'half');           // empujón suave: 300 + 90 = 390
  assert.equal(R.sheetSnap(500, H, 2), 'collapsed');         // empujón rápido hacia abajo: 500 - 300 = 200
  assert.equal(R.sheetSnap(NaN, H), 'collapsed');
  assert.equal(R.sheetSnap(300, { collapsed: 130 }), 'collapsed');
  assert.equal(R.sheetNext('collapsed'), 'half'); assert.equal(R.sheetNext('half'), 'expanded'); assert.equal(R.sheetNext('expanded'), 'collapsed');
});
test('kpiLine: km, altitud y viento con su procedencia, y omite lo que no hay', () => {
  assert.equal(R.kpiLine({ km: 82.4, ele: 512.4, wind: 30.6, from: 'NO' }), 'KM 82,4 // ALT. 512 m // VIENTO 31 km/h NO');
  assert.equal(R.kpiLine({ km: 0, ele: 100 }), 'KM 0,0 // ALT. 100 m');
  assert.equal(R.kpiLine({ km: 5, wind: 12 }), 'KM 5,0 // VIENTO 12 km/h');
  assert.equal(R.kpiLine({}), '');
});

const PQ_OK = { ftp: true, pFlat: true, pClimb: true, rider: true, bike: true, profile: true };
test('paceQuality: con una intención de FTP pide el FTP y los pesos, no los vatios sueltos', () => {
  const q = R.paceQuality({ pace: { intent: 'z2', profile: 'road_endurance', ok: { ...PQ_OK, ftp: false, rider: false } }, calibrated: true });
  assert.deepEqual(q.items.map((i) => i.id), ['ftp', 'kg']);
  assert.equal(q.allOk, false);
});
test('paceQuality: en «Personalizado» pide los vatios y no el FTP', () => {
  const q = R.paceQuality({ pace: { intent: 'custom', profile: 'gravel', ok: { ...PQ_OK, ftp: false, pClimb: false } } });
  assert.deepEqual(q.items.map((i) => i.id), ['watts']);
});
test('paceQuality: todo confirmado → allOk, y una media migrada avisa una vez sin bloquear', () => {
  assert.equal(R.paceQuality({ pace: { intent: 'z2', profile: 'mtb', ok: PQ_OK } }).allOk, true);
  const q = R.paceQuality({ pace: { intent: 'custom', profile: 'mtb', ok: PQ_OK, migrated: { kmh: 27, w: 190 } } });
  assert.equal(q.allOk, true); assert.deepEqual(q.tips.map((i) => i.id), ['migrated']);
  assert.match(q.tips[0].text, /27 km\/h a 190 W/);
});
test('paceQuality: mucha pista con bici de carretera propone Gravel; con Gravel o MTB ya no avisa', () => {
  const base = { calibrated: true, unpavedPct: 41 };
  const a = R.paceQuality({ ...base, pace: { intent: 'z2', profile: 'road_aero', ok: PQ_OK } });
  assert.equal(a.items[0].id, 'profile'); assert.deepEqual(a.items[0].fix, { profile: 'gravel' });
  for (const pr of ['gravel', 'mtb']) assert.equal(R.paceQuality({ ...base, pace: { intent: 'z2', profile: pr, ok: PQ_OK } }).allOk, true);
  assert.equal(R.paceQuality({ ...base, unpavedPct: 12, pace: { intent: 'z2', profile: 'road_endurance', ok: PQ_OK } }).allOk, true);
});
test('paceQuality: la altitud con ruido propone la del terreno y ya no se ofrece afinar con una salida', () => {
  const p = { intent: 'z2', profile: 'road_endurance', ok: PQ_OK };
  const a = R.paceQuality({ pace: p, calibrated: false, ridesOther: true });
  assert.ok(!a.tips.some((t) => t.id === 'cal')); assert.equal(a.allOk, true);
  assert.deepEqual(R.paceQuality({ pace: p, eleSrc: 'file', eleNoise: 6 }).items.map((i) => i.id), ['ele']);
  assert.equal(R.paceQuality({ pace: p, eleSrc: 'dem', eleNoise: 6 }).allOk, true);
});
test('paceOk: sin dato (ajustes antiguos o enlace) todo cuenta como confirmado', () => {
  assert.ok(Object.values(R.paceOk(undefined)).every(Boolean));
  assert.ok(Object.values(R.paceOk({ ftp: 'sí' })).every((v) => v === false));
  assert.equal(R.paceOk({ ftp: true }).ftp, true);
});

test('paceWatts: Z2 al 62/74/25 % del FTP, cada intención con su tabla y «Personalizado» con sus casillas, todo acotado', () => {
  assert.deepEqual(R.paceWatts({ ftp: 250, intent: 'z2' }), { flat: 155, climb: 185, down: 63 });
  assert.deepEqual(R.paceWatts({ ftp: 260, intent: 'tempo' }), { flat: 198, climb: 218, down: 78 });
  assert.deepEqual(R.paceWatts({ ftp: 260, intent: 'sweet' }), { flat: 187, climb: 234, down: 65 });
  assert.deepEqual(R.paceWatts({ ftp: 260, intent: 'race' }), { flat: 208, climb: 250, down: 91 });
  assert.deepEqual(R.paceWatts({ intent: 'custom', pFlat: 180, pClimb: 230, pDown: 90, ftp: 400 }), { flat: 180, climb: 230, down: 90 });
  assert.deepEqual(R.paceWatts({ intent: 'custom', pFlat: 5, pClimb: 9999, pDown: 1 }), { flat: 60, climb: 600, down: 20 });
  assert.equal(R.paceWatts({ ftp: 9999, intent: 'z2' }).flat, Math.round(600 * 0.62), 'el FTP se acota a 600 W');
  assert.equal(R.paceWatts({}).flat, 200, 'sin datos, los de siempre');
});
test('paceWatts: en bici de montaña la subida no cambia y el llano y la bajada bajan', () => {
  const mtb = (intent) => R.paceWatts({ ftp: 310, intent, profile: 'mtb' });
  assert.deepEqual(mtb('z2'), { flat: 140, climb: 229, down: 31 });
  assert.deepEqual(mtb('tempo'), { flat: 161, climb: 260, down: 34 });
  assert.deepEqual(mtb('sweet'), { flat: 171, climb: 279, down: 34 });
  assert.deepEqual(mtb('race'), { flat: 183, climb: 298, down: 37 });
  assert.deepEqual(R.paceWatts({ ftp: 310, intent: 'z2', profile: 'gravel' }), { flat: 192, climb: 229, down: 78 });
  assert.deepEqual(R.paceWatts({ profile: 'mtb', intent: 'custom', pFlat: 180, pClimb: 230, pDown: 90 }), { flat: 180, climb: 230, down: 90 });
});

test('paceTimeline: el perfil fija terreno, CdA, Crr y tope de bajada; la deriva solo si está encendida', () => {
  const o = R.paceTimeline({ ftp: 250, intent: 'z2', profile: 'road_aero', rider: 70, bike: 9 });
  assert.deepEqual([o.terrain, o.cda, o.crr, o.vmaxKmh, o.pFlat, o.pDown, o.drift], ['road', 0.28, 0.004, 60, 155, 63, null]);
  assert.deepEqual([R.paceTimeline({ ftp: 250, intent: 'z2', profile: 'gravel' }).vmaxKmh, R.paceTimeline({ ftp: 250, intent: 'z2', profile: 'mtb' }).vmaxKmh], [48, 40]);
  const d = R.paceTimeline({ ftp: 250, intent: 'z2', drift: { on: true, afterH: 4, afterKm: 100, pct: 5 } }).drift;
  assert.deepEqual([d.f, d.afterMs, d.afterM], [0.95, 14400000, 100000]);
});
test('timeline: sin las opciones nuevas da exactamente lo que daba antes del cambio (lo comparte Pacing)', () => {
  // valores fijados con el lib/track.js de antes de la fase 1 (commit 5906b1c): si cambian, Pacing cambia de tiempos
  const a = perfil(40, (k) => 300 + 120 * Math.sin(k / 5)), b = perfil(30, () => 200), c = perfil(10, (k) => 1200 - k * 110);
  const mid = (tr, tl) => tl.t[Math.floor(tr.points.length / 2)];
  const t1 = R.timeline(a.points, { mode: 'power', pFlat: 200, pClimb: 230, rider: 72, bike: 8, terrain: 'gravel' });
  assert.equal(t1.total, 5414596.972105507); assert.equal(mid(a, t1), 2450858.0356284557);
  const t2 = R.timeline(a.points, { mode: 'speed', flatKmh: 27 });
  assert.equal(t2.total, 6136311.120722715); assert.equal(mid(a, t2), 2690380.1671406846);
  const t3 = R.timeline(b.points, { mode: 'power', pFlat: 180, pClimb: 220, rider: 70, bike: 9, terrain: 'mtb', stopsMin: 10 });
  assert.equal(t3.total, 5281180.549344019); assert.equal(mid(b, t3), 2640590.274672009);
  const t4 = R.timeline(c.points, { mode: 'speed', flatKmh: 30, terrain: 'road' });
  assert.equal(t4.total, 653469.9321554806); assert.equal(mid(c, t4), 326734.9660777401);
  // en modo velocidad la deriva no hace nada
  assert.equal(R.timeline(a.points, { flatKmh: 27, drift: { f: 0.9, afterMs: 1 } }).total, t2.total);
});
test('deriva de fatiga: solo se nota pasado el umbral, por tiempo en marcha o por kilómetros', () => {
  const t = perfil(80, () => 300);
  const base = { mode: 'power', pFlat: 200, pClimb: 220, rider: 72, bike: 8 };
  const km = (tl, d) => R.timeAt(t.points, tl.t, d);
  const sin = R.timeline(t.points, base);
  const porKm = R.timeline(t.points, { ...base, drift: { f: 0.9, afterM: 40000 } });
  assert.equal(km(porKm, 39000), km(sin, 39000), 'antes del km 40 no cambia nada');
  assert.ok(km(porKm, 80000) > km(sin, 80000) * 1.02, 'después, va más lento');
  const h = km(sin, 40000);
  const porTiempo = R.timeline(t.points, { ...base, drift: { f: 0.9, afterMs: h } });
  assert.ok(Math.abs(km(porTiempo, 80000) - km(porKm, 80000)) / km(sin, 80000) < 0.01, 'mismo umbral, mismo efecto');
});
test('perfiles: en un llano largo cuanto menos aire y rodadura, más rápido; en una bajada, cada uno con su tope', () => {
  const llano = perfil(30, () => 200), bajada = perfil(10, (k) => 1200 - k * 110);
  const w = { ftp: 250, intent: 'z2', rider: 72, bike: 8 };
  const tt = (prof, tr) => R.timeline(tr.points, R.paceTimeline({ ...w, profile: prof })).moving;
  assert.ok(tt('road_aero', llano) < tt('road_endurance', llano) && tt('road_endurance', llano) < tt('gravel', llano) && tt('gravel', llano) < tt('mtb', llano));
  const vmed = (prof) => bajada.distance / (tt(prof, bajada) / 1000) * 3.6;
  assert.ok(vmed('road_aero') <= 60.01 && vmed('gravel') <= 48.01 && vmed('mtb') <= 40.01, `${vmed('road_aero')} ${vmed('gravel')} ${vmed('mtb')}`);
  assert.ok(vmed('road_aero') > vmed('gravel') && vmed('gravel') > vmed('mtb'));
});
test('migratePace: una media de 27 km/h conserva el llano y el tiempo en subida, también en una subida larga y constante', () => {
  const llano = perfil(60, () => 200), subida = perfil(10, (k) => 200 + 40 * k), ondulada = perfil(60, (k) => 300 + 150 * Math.sin(k / 6));
  for (const terrain of ['road', 'gravel', 'mtb']) {
    const np = R.migratePace({ mode: 'speed', kmh: 27, terrain, rider: 72, bike: 8, ok: { kmh: true, terrain: true } });
    for (const [tr, max, nm] of [[llano, 0.01, 'llano'], [subida, 0.02, 'subida del 4 %'], [ondulada, 0.04, 'ondulada']]) {
      const old = R.timeline(tr.points, { mode: 'speed', flatKmh: 27, terrain }).total, nu = R.timeline(tr.points, R.paceTimeline(np)).total;
      assert.ok(Math.abs(nu / old - 1) < max, `${terrain} ${nm}: ${old} → ${nu}`);
    }
  }
  const np = R.migratePace({ mode: 'speed', kmh: 27, terrain: 'road', rider: 72, bike: 8, ok: { kmh: true, terrain: true } });
  assert.equal(np.intent, 'custom'); assert.equal(np.profile, 'road_endurance'); assert.equal(np.migrated.kmh, 27);
  assert.ok(np.pClimb > np.pFlat && np.pDown === np.pFlat, 'más vatios en subida (misma potencia que antes en la pendiente) y bajada como el llano');
  assert.equal(np.ok.pFlat, true, 'lo que ya estaba confirmado sigue confirmado'); assert.equal(np.ok.ftp, false);
});
test('migratePace: vatios de antes se conservan (100 W en bajada), el terreno pasa a perfil y lo nuevo se deja como está', () => {
  const a = R.migratePace({ mode: 'power', pFlat: 190, pClimb: 230, rider: 70, bike: 9, terrain: 'gravel', ok: { pFlat: true, pClimb: true, rider: false, bike: true, terrain: true } });
  assert.deepEqual([a.intent, a.pFlat, a.pClimb, a.pDown, a.profile, a.terrain], ['custom', 190, 230, 100, 'gravel', 'gravel']);
  assert.deepEqual([a.ok.pFlat, a.ok.rider, a.ok.profile], [true, false, true]);
  const n = { ftp: 280, intent: 'sweet', profile: 'mtb', rider: 75, bike: 11, drift: { on: true, afterH: 5, afterKm: 120, pct: 4 }, ok: { ...PQ_OK, ftp: false } };
  const m = R.migratePace(n);
  assert.deepEqual([m.ftp, m.intent, m.profile, m.terrain, m.drift.afterH, m.ok.ftp], [280, 'sweet', 'mtb', 'mtb', 5, false]);
  const f = R.migratePace(undefined);
  assert.deepEqual([f.intent, f.ftp, f.ok.ftp, f.migrated], ['z2', 250, false, undefined], 'sin nada que migrar: ritmo de fábrica, sin afinar y sin aviso');
  assert.equal(R.migratePace({ intent: 'tempo' }).intent, 'tempo', 'una intención válida sin FTP no se pierde');
  assert.deepEqual([R.migratePace({ intent: 'tempo' }).ftp, R.migratePace({ intent: 'tempo' }).ok.ftp], [250, false]);
  assert.equal(R.migratePace({ pFlat: 180, pClimb: 210 }).intent, 'custom', 'vatios sueltos sin modo');
  const mv = R.migratePace({ mode: 'speed', kmh: 27, terrain: 'road' });
  assert.deepEqual(R.migratePace(mv).migrated, mv.migrated, 'el aviso de la media migrada se conserva al volver a cargar');
});
test('enlace antiguo con velocidad media: se abre con vatios y todo confirmado', async () => {
  const t = R.buildTrack(perfil(30, (k) => 300 + 100 * Math.sin(k / 4)).points);
  const code = await R.encodePlan({ name: 'Antiguo', pace: { mode: 'speed', kmh: 26, terrain: 'road', rider: 72, bike: 8 } }, t.points);
  const back = await R.decodePlan(code);
  assert.equal(back.pace.intent, 'custom'); assert.equal(back.pace.migrated, undefined, '«tu media» era de quien hizo el enlace');
  assert.ok(back.pace.pClimb > back.pace.pFlat);
  assert.ok(Object.values(back.pace.ok).every(Boolean), 'un enlace trae todo confirmado');
  const sin = await R.decodePlan(await R.encodePlan({ name: 'Sin ritmo' }, t.points));
  assert.deepEqual([sin.pace.intent, sin.pace.migrated], ['z2', undefined], 'un enlace sin ritmo abre con el de fábrica, sin avisar de nada');
});

test('skySummary: media de nubes de día, palabra, UV máximo y el tramo más largo con sol; sin datos no inventa', () => {
  const H = 3600000, w = (clouds, h, extra = {}) => ({ clouds, uv: 3, isDay: 1, eta: h * H, ...extra });
  const s = R.skySummary([w(10, 9), w(30, 10, { uv: 5.4 })]);
  assert.deepEqual({ ...s, sun: undefined }, { word: 'Poco nuboso', clouds: 20, uv: 5, sunny: true, sun: undefined });
  assert.equal(R.skySummary([w(5, 9), w(10, 10)]).word, 'Despejado');
  assert.equal(R.skySummary([w(90, 9), w(95, 10)]).word, 'Cubierto');
  assert.equal(R.skySummary([w(95, 9), w(0, 10, { isDay: 0 })]).clouds, 95, 'la noche no cuenta');
  assert.equal(R.skySummary([]), null);
  assert.equal(R.skySummary([{ temp: 3 }]), null);
  assert.equal(R.skySummary([{ clouds: 40, isDay: 1, eta: 0 }]).uv, null);
  // 9 sol, 10 sol, 11 nubes, 12 sol, 13 sol, 14 sol → gana el tramo 12–14 (más largo)
  const m = R.skySummary([w(10, 9), w(10, 10), w(90, 11), w(20, 12), w(20, 13), w(20, 14)]);
  assert.deepEqual(m.sun, { t0: 12 * H, t1: 14 * H, whole: false });
  // todo el rato con sol
  assert.equal(R.skySummary([w(10, 9), w(10, 10), w(10, 11)]).sun.whole, true);
  // un tramo de menos de 20 min no cuenta
  assert.equal(R.skySummary([w(90, 9), w(10, 10), w(90, 10.2)]).sun, null);
});

test('startReasons solo cuenta lo que mejora de verdad', () => {
  assert.deepEqual(R.startReasons({ headKm: 30, rain: 20, dark: 0 }, { headKm: 12, rain: 20, dark: 0 }), ['18 km menos de viento de cara']);
  assert.deepEqual(R.startReasons({ headKm: 10, rain: 60, dark: 40 }, { headKm: 10, rain: 20, dark: 0 }), ['lluvia del 60 al 20 %', '40 min menos de noche']);
  assert.deepEqual(R.startReasons({ headKm: 30, rain: 60, dark: 40 }, { headKm: 10, rain: 20, dark: 0 }).length, 2);
  assert.deepEqual(R.startReasons({ headKm: 10.4, rain: 15, dark: 10 }, { headKm: 10, rain: 10, dark: 0 }), ['condiciones algo mejores']);
});

test('refillDwells: una parada por relleno, sin duplicar donde ya hay una parada con su rato', () => {
  assert.deepEqual(R.refillDwells([30000, 10000, 10100], [], 5), [{ d: 10000, min: 5 }, { d: 30000, min: 5 }], 'ordenadas y sin dos juntas');
  assert.deepEqual(R.refillDwells([10000, 50000], [{ d: 10200, min: 10 }], 5), [{ d: 50000, min: 5 }], 'ya hay parada a menos de 300 m');
  assert.deepEqual(R.refillDwells([10000], [], 0), [], '0 min = sin paradas de rellenar');
  assert.deepEqual(R.refillDwells([NaN, 5000], [], 99), [{ d: 5000, min: 15 }], 'tope de 15 min y sin km raros');
});
test('migratePace: recargas y paradas nuevas empiezan a cero y se conserva la duración elegida', () => {
  const a = R.migratePace(undefined), b = R.migratePace({ intent: 'z2', ftp: 250, refillMin: 99, stopMin: -3 });
  assert.deepEqual([a.refillMin, a.stopMin, b.refillMin, b.stopMin], [0, 0, 15, 0]);
  assert.equal(R.migratePace({ mode: 'speed', kmh: 27 }).refillMin, 0);
  assert.deepEqual(R.refillDwells([10000]), []);
  const times=p=>{const {refillMin,stopMin}=R.migratePace(p);return [refillMin,stopMin]};
  const legacy={refillMin:5,stopMin:10};
  assert.deepEqual(times(legacy), [0,0]);
  assert.deepEqual(times({refillMin:3,stopMin:15}), [3,15]);
  assert.deepEqual(times(R.migratePace({...legacy,manualStopTimes:true})), [5,10]);
});
test('las paradas de rellenar alargan la ruta y desplazan la hora de lo que viene después, sin tocar lo anterior', () => {
  const t = perfil(60, () => 200), pace = { ftp: 250, intent: 'z2', profile: 'road_endurance', rider: 72, bike: 8 };
  const sin = R.timeline(t.points, R.paceTimeline(pace)), con = R.timeline(t.points, R.paceTimeline(pace, R.refillDwells([20000, 40000], [], 5)));
  assert.ok(Math.abs(con.total - sin.total - 10 * 60000) < 1, 'dos paradas de 5 min suman 10 min');
  assert.equal(con.moving, sin.moving, 'el tiempo en movimiento no cambia');
  assert.equal(R.timeAt(t.points, con.t, 19000), R.timeAt(t.points, sin.t, 19000), 'antes de la primera parada nada cambia');
  assert.ok(Math.abs(R.timeAt(t.points, con.t, 30000) - R.timeAt(t.points, sin.t, 30000) - 5 * 60000) < 1, 'entre las dos, 5 min más');
});

// ---- Viento y densidad del aire en el tiempo (fase 2b) ----
const llano = () => perfil(40, () => 300);   // 40 km al este, llano
const T0 = Date.UTC(2026, 5, 20, 6, 0);       // 08:00 hora de España
const opts = { mode: 'power', pFlat: 180, pClimb: 220, pDown: 100, rider: 72, bike: 8, terrain: 'road' };
test('powerFor: sin viento da lo de siempre; de cara pide más potencia y a favor menos', () => {
  const v = 8, base = R.powerFor(v, 0, { mass: 80 });
  assert.equal(R.powerFor(v, 0, { mass: 80, wind: 0 }), base);
  assert.ok(R.powerFor(v, 0, { mass: 80, wind: 4 }) > base);
  assert.ok(R.powerFor(v, 0, { mass: 80, wind: -4 }) < base);
  assert.ok(R.powerFor(v, 0, { mass: 80, rho: 1.0 }) < base, 'aire menos denso, menos potencia');
});
test('timeline con envAt: calma con la misma densidad = sin envAt; de cara va más lento y a favor más rápido', () => {
  const a = llano(), sin = R.timeline(a.points, opts).total;
  assert.equal(R.timeline(a.points, { ...opts, envAt: () => ({ wind: 0, rho: 1.2 }) }).total, sin);
  const cara = R.timeline(a.points, { ...opts, envAt: () => ({ wind: 5, rho: 1.2 }) }).total;
  const favor = R.timeline(a.points, { ...opts, envAt: () => ({ wind: -5, rho: 1.2 }) }).total;
  assert.ok(cara > sin * 1.15 && favor < sin * 0.9, `${cara} ${sin} ${favor}`);
  assert.equal(R.timeline(a.points, opts).wind, false); assert.equal(R.timeline(a.points, { ...opts, envAt: () => ({ wind: 0, rho: 1.2 }) }).wind, true);
});
test('timeline con envAt: con un viento de cola fortísimo la velocidad sale bien y se acota', () => {
  const a = llano(), r = R.timeline(a.points, { ...opts, envAt: () => ({ wind: -15, rho: 1.2 }) });
  const kmh = (a.distance / r.total) * 3600;
  assert.ok(kmh > 30 && kmh <= 60, `${kmh}`);
});
test('timeline con envAt: se pregunta por la hora de reloj de cada tramo, con las paradas ya hechas', () => {
  const a = llano(), calls = [];
  const dw = [{ d: 10000, min: 30 }];
  R.timeline(a.points, { ...opts, dwells: dw, envAt: (d, tMs) => { calls.push([d, tMs]); return { wind: 0, rho: 1.2 }; } });
  const antes = calls.filter(([d]) => d < 9900), despues = calls.filter(([d]) => d > 10100);
  assert.ok(antes.every(([, t]) => t < 30 * 60000), 'antes de la parada, sin su rato');
  assert.ok(despues[0][1] >= 30 * 60000, 'tras la parada, con su rato');
  // pasa el mismo viento a las mismas horas de reloj: el viento que sube a las 09:00 se nota más si hay una parada antes
  const subeLas = 3600000, env = (d, t) => ({ wind: t >= subeLas ? 5 : 0, rho: 1.2 });
  const sinP = R.timeline(a.points, { ...opts, envAt: env }).total, conP = R.timeline(a.points, { ...opts, dwells: [{ d: 5000, min: 60 }], envAt: env }).total;
  assert.ok(conP - sinP > 60 * 60000 + 60000, `la parada empuja el resto al viento: ${(conP - sinP) / 60000} min`);
});
test('airDensity: 1.225 a nivel del mar a 15 °C y un 14-16 % menos a 1.500 m', () => {
  assert.ok(Math.abs(R.airDensity(0, 15) - 1.225) < 0.002);
  const r = R.airDensity(1500, 20) / R.airDensity(0, 20);
  assert.ok(r > 0.82 && r < 0.86, `${r}`);
  assert.ok(R.airDensity(1500) < R.airDensity(0), 'sin temperatura usa la atmósfera estándar');
  assert.ok(R.airDensity(500, -5) > R.airDensity(500, 30), 'más frío, aire más denso');
  assert.ok(Number.isFinite(R.airDensity(NaN, NaN)));
});
test('airEnv: lee la previsión en la hora de reloj de cada tramo y solo cuenta el viento de cara', () => {
  const samples = [{ d: 0 }, { d: 20000 }, { d: 40000 }];
  const hours = Array.from({ length: 12 }, (_, i) => Math.floor(T0 / 1000) + i * 3600);
  const mk = (kmh, dir) => ({ hourly: { time: hours, wind_speed_10m: hours.map((_, i) => (i >= 4 ? kmh : 0)), wind_direction_10m: hours.map(() => dir), temperature_2m: hours.map(() => 20) } });
  const resp = [mk(30, 90), mk(30, 90), mk(30, 90)];
  const env = R.airEnv(samples, resp, T0);
  assert.equal(env(1000, 0, 90, 300).wind, 0, 'a las 08:00 aún no sopla');
  const cara = env(1000, 5 * 3600000, 90, 300).wind;   // rumbo este, el viento viene del este: de cara
  assert.ok(Math.abs(cara - (30 / 3.6) * R.WIND_AT_RIDER) < 0.05, `${cara}`);
  assert.ok(Math.abs(env(1000, 5 * 3600000, 270, 300).wind + (30 / 3.6) * R.WIND_AT_RIDER) < 0.05, 'rumbo oeste: de cola');
  assert.ok(Math.abs(env(1000, 5 * 3600000, 0, 300).wind) < 0.05, 'rumbo norte: lateral, no frena');
  assert.ok(env(1000, 0, 90, 1500).rho < env(1000, 0, 90, 0).rho, 'más alto, menos denso');
  assert.deepEqual(Object.keys(R.airEnv([], resp, T0)(0, 0, 0, 0)).sort(), ['rho', 'wind']);
});
test('el viento previsto cambia el tiempo de la ruta: salir antes del viento fuerte es más rápido', () => {
  const a = llano(), samples = R.samplePoints(a.points, { max: 5, minStep: 2000 });
  const hours = Array.from({ length: 30 }, (_, i) => Math.floor(T0 / 1000) + (i - 4) * 3600);
  const resp = samples.map(() => ({ hourly: { time: hours, wind_speed_10m: hours.map((h) => (h * 1000 >= T0 + 2 * 3600000 ? 35 : 0)), wind_direction_10m: hours.map(() => 90), temperature_2m: hours.map(() => 20) } }));
  const tl = (st) => R.timeline(a.points, R.paceTimeline({ ftp: 250, intent: 'z2' }, [], { envAt: R.airEnv(samples, resp, st) })).total;
  assert.ok(tl(T0 + 3 * 3600000) > tl(T0) * 1.1, 'con el viento fuerte desde el principio tarda más');
  assert.equal(R.paceTimeline({ ftp: 250, intent: 'z2' }).envAt, null, 'sin previsión no hay aire');
});
test('airEnv: el resultado no cambia por memoizar y la previsión parcial repite el último valor', () => {
  const samples = [{ d: 0 }], hours = Array.from({ length: 5 }, (_, i) => Math.floor(T0 / 1000) + i * 3600);
  const resp = [{ hourly: { time: hours, wind_speed_10m: hours.map(() => 20), wind_direction_10m: hours.map(() => 90), temperature_2m: hours.map(() => 15) } }];
  const env = R.airEnv(samples, resp, T0), a = env(100, 3600000, 90, 100), b = env(100, 3600000, 90, 100);
  assert.deepEqual(a, b);
  const tarde = env(100, 30 * 3600000, 90, 100);   // mucho después de la última hora de la previsión
  assert.ok(Math.abs(tarde.wind - a.wind) < 1e-9, 'airEnv conserva el último valor en el cálculo físico');
  assert.ok(Math.abs(a.wind - (20 / 3.6) * R.WIND_AT_RIDER) < 0.05);
  assert.ok(Number.isFinite(R.airEnv(samples, [{ hourly: { time: hours } }], T0)(100, 0, 90, 100).rho), 'sin viento en la previsión no revienta');
  assert.equal(R.airEnv(samples, [{}], T0)(100, 0, 90, 100).wind, 0);
});
test('timeline: varias paradas desordenadas se suman en el orden de entrada y dan lo mismo que antes', () => {
  const a = perfil(40, (k) => 300 + 120 * Math.sin(k / 5));
  const x = R.timeline(a.points, { ...opts, dwells: [{ d: 30000, min: 7 }, { d: 10000, min: 5 }, { d: 20000, min: 11 }] });
  const y = R.timeline(a.points, { ...opts, dwells: [{ d: 10000, min: 5 }, { d: 20000, min: 11 }, { d: 30000, min: 7 }] });
  assert.ok(Math.abs(x.total - y.total) < 1e-6, 'el orden de la lista no mueve el total');
  assert.deepEqual(x.t.dw.map((w) => w.d), [10000, 20000, 30000], 't.dw sale ordenado por distancia');
  assert.ok(Math.abs(x.total - (R.timeline(a.points, { ...opts }).total + 23 * 60000)) < 1e-6, 'las tres paradas suman 23 min');
});

// ---- Carga de la salida y nutrición (fase 3) ----
test('timeline guarda por tramo el tiempo en marcha y los vatios de pedal; solo en modo potencia', () => {
  const a = llano(), tl = R.timeline(a.points, { ...opts, pFlat: 180 });
  assert.equal(tl.seg.dt.length, a.points.length - 1);
  assert.ok(Math.abs(tl.seg.dt.reduce((x, y) => x + y, 0) - tl.moving) < 1e-3, 'suma el tiempo en marcha');
  assert.ok(tl.seg.w.every((w) => w === 180), 'en llano pedalea los vatios del perfil');
  assert.equal(R.timeline(a.points, { mode: 'speed', flatKmh: 27 }).seg, undefined);
  // con paradas el tiempo en marcha no las cuenta
  const par = R.timeline(a.points, { ...opts, pFlat: 180, dwells: [{ d: 10000, min: 20 }], stopsMin: 10 });
  assert.ok(Math.abs(par.seg.dt.reduce((x, y) => x + y, 0) - par.moving) < 1e-3);
});
test('rideLoad: potencia constante → kJ = vatios × tiempo y NP = esa potencia; con vatios variables NP supera la media', () => {
  const a = llano(), tl = R.timeline(a.points, { ...opts, pFlat: 180 }), L = R.rideLoad(tl.seg, 250);
  assert.ok(Math.abs(L.kJ - (180 * tl.moving) / 1e6) < 0.01, `${L.kJ}`);
  assert.ok(Math.abs(L.np - 180) < 0.5 && Math.abs(L.avgW - 180) < 0.01 && Math.abs(L.if - 180 / 250) < 0.01, JSON.stringify(L));
  const m = perfil(40, (k) => 300 + 150 * Math.sin(k / 3)), tm = R.timeline(m.points, { ...opts, pFlat: 150, pClimb: 280, pDown: 40 }), M = R.rideLoad(tm.seg, 250);
  assert.ok(M.np > M.avgW + 3, `NP ${M.np} > media ${M.avgW}`);
  assert.equal(R.rideLoad(undefined, 250), null);
  assert.equal(R.rideLoad({ dt: new Float64Array(0), w: new Float32Array(0) }, 250), null);
  const corto = R.rideLoad({ dt: Float64Array.of(10000), w: Float32Array.of(200) }, 0);   // menos de 30 s: NP = la media
  assert.equal(corto.np, 200); assert.equal(corto.if, null);
});
test('rideLoad: tramos de duración desigual dan lo mismo que la potencia constante', () => {
  const dt = Float64Array.of(400, 2500, 130, 9000, 700, 60000), w = Float32Array.of(200, 200, 200, 200, 200, 200);
  const L = R.rideLoad({ dt, w }, 250);
  assert.ok(Math.abs(L.np - 200) < 1e-6 && Math.abs(L.kJ - (200 * 72730) / 1e6) < 1e-6, JSON.stringify(L));
});
test('timeline: en una bajada topada por vmax se pedalea menos que el perfil (nunca negativo); en una rampa durísima no se infla', () => {
  const baja = perfil(10, (k) => 1200 - k * 110), tb = R.timeline(baja.points, { ...opts, pDown: 100 });
  assert.ok(Math.min(...tb.seg.w) >= 0 && Math.max(...tb.seg.w) <= 100.001, 'a lo sumo los vatios de bajada del perfil');
  assert.ok(tb.seg.w.some((w) => w < 100), 'topada por la velocidad máxima: pedalea menos');
  const sube = perfil(2, (k) => 300 + k * 260), ts = R.timeline(sube.points, { ...opts, pClimb: 220 });
  assert.ok(ts.seg.w.every((w) => Math.abs(w - 220) < 0.01), 'con vmin se cuenta el nominal');
  // con viento de cola y densidad la bajada topada usa la física del tramo
  const tv = R.timeline(baja.points, { ...opts, pDown: 100, envAt: () => ({ wind: -6, rho: 1.1 }) });
  assert.ok(Math.min(...tv.seg.w) >= 0 && Math.max(...tv.seg.w) <= 100.001);
});
test('carbSuggest: bandas por intención; «Personalizado» solo con FTP confirmado y por el IF', () => {
  assert.deepEqual([R.carbSuggest({ intent: 'z2' }).lo, R.carbSuggest({ intent: 'z2' }).hi, R.carbSuggest({ intent: 'z2' }).mid], [50, 60, 55]);
  assert.deepEqual([R.carbSuggest({ intent: 'tempo' }).lo, R.carbSuggest({ intent: 'tempo' }).hi, R.carbSuggest({ intent: 'tempo' }).mid], [70, 80, 75]);
  const sw = R.carbSuggest({ intent: 'sweet' }), rc = R.carbSuggest({ intent: 'race' });
  assert.deepEqual([sw.lo, sw.hi, sw.mid, sw.plus, rc.mid], [85, 100, 90, true, 95]);
  assert.equal(R.carbSuggest({ intent: 'custom', ok: { ftp: false } }, { if: 0.9 }), null, 'sin FTP no inventa');
  assert.equal(R.carbSuggest({ intent: 'custom', ok: { ftp: true } }, null), null);
  assert.equal(R.carbSuggest({ intent: 'custom', ok: { ftp: true } }, { if: 0.6 }).intent, 'z2');
  assert.equal(R.carbSuggest({ intent: 'custom', ok: { ftp: true } }, { if: 0.8 }).intent, 'tempo');
  assert.equal(R.carbSuggest({ intent: 'custom', ok: { ftp: true } }, { if: 0.95 }).intent, 'sweet');
  assert.equal(R.carbSuggest(undefined, null), null);
});
test('climbWatts: media de los vatios del puerto, con la deriva por tiempo en marcha y no por la hora de reloj', () => {
  const a = perfil(40, (k) => (k < 10 ? 300 : k < 20 ? 300 + (k - 10) * 60 : 900)), c = { start: 10000, end: 20000 };
  const base = { ...opts, pFlat: 150, pClimb: 280, pDown: 60 };
  const tl = R.timeline(a.points, base), w = R.climbWatts(a.points, tl.seg, c);
  assert.ok(Math.abs(w - 280) < 5, `${w}`);
  assert.equal(R.climbWatts(a.points, undefined, c), null);
  // deriva a las 30 min en marcha: con 40 min de paradas antes del puerto el puerto es de piernas cansadas solo si ya llevan 30 min pedaleando
  const dr = { f: 0.9, afterMs: 30 * 60000, afterM: 0 };
  const conParada = R.timeline(a.points, { ...base, drift: dr, dwells: [{ d: 2000, min: 40 }] });
  const sinParada = R.timeline(a.points, { ...base, drift: dr });
  assert.ok(Math.abs(R.climbWatts(a.points, conParada.seg, c) - R.climbWatts(a.points, sinParada.seg, c)) < 0.5, 'las paradas no adelantan la fatiga');
  assert.ok(R.climbWatts(a.points, sinParada.seg, c) < w - 5, 'cansado pedalea menos');
});

// ---------- Tramos con viento de cara (Rutómetro) ----------
{
  // 10 km al norte, 10 km al sur y 10 km al norte: con viento norte, cara, favor y cara.
  const km=1/111.195, legs=[];
  for(let i=0;i<=300;i++)legs.push({lat:41+km*(i<=100?i/10:i<=200?20-i/10:i/10-20),lon:1+(i>100&&i<=200?.0001:0),ele:100});
  const track=R.buildTrack(legs), total=track.distance;
  const row=(d,extra={})=>({d,wind:20,windFrom:0,gust:35,outsideForecast:false,...extra});
  const rows=(f=()=>({}))=>Array.from({length:31},(_,i)=>row(total*i/30,f(i)));
  test('headwindStretches da los km de cara según la dirección real del recorrido',()=>{
    const w=R.headwindStretches(track.points,rows());
    assert.equal(w.stretches.length,2);
    assert.ok(Math.abs(w.stretches[0].from)<1&&Math.abs(w.stretches[0].to-10000)<=500,JSON.stringify(w.stretches[0]));
    assert.ok(Math.abs(w.stretches[1].from-20000)<=500&&Math.abs(w.stretches[1].to-total)<1);
    assert.ok(Math.abs(w.headM-20000)<=1000);
    assert.equal(w.unknownM,0);
    assert.ok(Math.abs(w.stretches[0].head-20)<.5);
    assert.equal(w.stretches[0].level,'moderado');
    assert.equal(w.stretches[0].gust,35);
  });
  test('headwindStretches señala el tramo que más perjudica, no el primero ni el más largo',()=>{
    const w=R.headwindStretches(track.points,rows(i=>i>=20?{wind:40,gust:null}:{}));
    assert.equal(w.worst,1);
    assert.equal(w.stretches[1].level,'fuerte');
    assert.equal(w.stretches[1].gust,null);
  });
  test('headwindStretches no confunde falta de previsión con calma',()=>{
    const cut=R.headwindStretches(track.points,rows(i=>i>=15?{outsideForecast:true,wind:undefined,windFrom:null}:{}));
    assert.equal(cut.stretches.length,1);
    assert.ok(Math.abs(cut.unknownM-15500)<=1000,String(cut.unknownM));
    const none=R.headwindStretches(track.points,rows(()=>({windFrom:null})));
    assert.equal(none.headM,0);
    assert.ok(Math.abs(none.unknownM-total)<1);
    assert.ok(Math.abs(R.headwindStretches(track.points,[]).unknownM-total)<1);
    const calm=R.headwindStretches(track.points,rows(()=>({wind:3,windFrom:null})));
    assert.equal(calm.unknownM,0);
    assert.equal(calm.headM,0);
  });
  test('headLevel separa suave, moderado y fuerte por la componente frontal',()=>{
    assert.deepEqual([6,11.9,12,21.9,22].map(R.headLevel),['suave','suave','moderado','moderado','fuerte']);
  });
}

test('sodio orientativo: sube con la sudoración y con el nivel medio no cambia', () => {
  assert.deepEqual(R.sodiumRange(24, 'normal', 300, 'normal'), R.sodiumRange(24, 'normal', 300));
  assert.deepEqual(R.sodiumRange(24, 'normal', 300, 'raro'), R.sodiumRange(24, 'normal', 300));
  const mids = ['low', 'mediumLow', 'normal', 'mediumHigh', 'high'].map((level) => R.sodiumRange(31.5, 'normal', 300, level).mid);
  assert.deepEqual(mids, [...mids].sort((a, b) => a - b)); assert.ok(mids[0] < mids[2] && mids[2] < mids[4]);
});
