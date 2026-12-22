import assert from 'node:assert/strict';
import test from 'node:test';
import {forecastUrl, gustAt, interpDirection, interpHourly, planVerdict, weatherAlong, weekUrl} from '../logic.js';

const H = 3600000;
const point = {lat: 41, lon: 1, d: 2000, heading: 90};
const hours = [0, 3600, 7200];
const forecast = (overrides = {}) => ({hourly: {
  time: hours, temperature_2m: [10, 12, 14], apparent_temperature: [1, 7, 9],
  wind_speed_10m: [10, 20, 30], wind_direction_10m: [90, 90, 90], wind_gusts_10m: [21, 63, 35],
  weather_code: [1, 2, 3], precipitation_probability: [0, 10, 20], ...overrides
}});
const sample = (ms, overrides) => weatherAlong([point], [ms], forecast(overrides))[0];

test('La previsión diaria y la semanal piden aire, sensación, viento y rachas en las mismas unidades', () => {
  const start = Date.UTC(2026, 11, 31, 23, 45);
  const daily = new URL(forecastUrl([point], start, start)).searchParams;
  const weekly = new URL(weekUrl([point], start)).searchParams;
  for (const params of [daily, weekly]) {
    const fields = params.get('hourly').split(',');
    for (const key of ['temperature_2m', 'apparent_temperature', 'wind_speed_10m', 'wind_gusts_10m'])
      assert.ok(fields.includes(key), key);
    assert.equal(params.get('temperature_unit'), 'celsius');
    assert.equal(params.get('wind_speed_unit'), 'kmh');
    assert.equal(params.get('timezone'), 'GMT');
    assert.equal(params.get('timeformat'), 'unixtime');
  }
  assert.equal(daily.get('end_date'), '2027-01-01', 'incluye el cierre de la última hora de rachas');
});

test('Una muestra nula no hereda la sensación de la hora anterior ni de la siguiente', () => {
  const gap = [1, null, 10];
  for (const t of [.5 * H, H, 1.5 * H]) {
    assert.equal(interpHourly(hours, gap, t), null);
    const w = sample(t, {apparent_temperature: gap});
    assert.equal(w.feels, null);
    assert.equal(w.temp, 10 + 2 * t / H);
  }
  for (const missing of [undefined, NaN, Infinity, '0', null]) {
    assert.equal(interpHourly(hours, [missing, 0, missing], H), 0);
    assert.equal(interpHourly(hours, [0, missing, 5], H), null);
  }
  assert.equal(interpHourly(hours, [3, 5], 2 * H), null, 'una serie truncada no repite su último valor');
  assert.equal(interpDirection(hours, [90, null, 180], [10, 10, 10], H), null);
  assert.equal(interpDirection(hours, [null, 90, null], [null, 10, null], H), 90);
});

test('La racha se asigna a la hora que termina en la marca. El viento sostenido se interpola', () => {
  for (const [ms, expected] of [[0, 21], [1, 63], [H / 2, 63], [H, 63], [H + 1, 35], [2 * H, 35]]) {
    assert.equal(sample(ms).gust, expected, 'ms ' + ms);
  }
  assert.equal(sample(H / 2).wind, 15);
  assert.equal(sample(H / 2).feels, 4);
  assert.equal(sample(H / 2, {wind_gusts_10m: [21, null, 35]}).gust, null);
  assert.equal(sample(H, {wind_gusts_10m: [21, 0, 35]}).gust, 0);
  assert.equal(sample(H, {wind_gusts_10m: [21, -2, 35]}).gust, null);
});

test('Un hueco en las horas no extiende la racha ni inventa temperatura o viento', () => {
  const times = [0, 7200], gusts = [15, 70];
  assert.equal(gustAt(times, gusts, H), null);
  assert.equal(gustAt(times, gusts, H + 1), 70);
  const w = sample(H, {time: times, wind_gusts_10m: gusts});
  assert.equal(w.temp, null);
  assert.equal(w.feels, null);
  assert.equal(w.wind, undefined);
  assert.equal(w.gust, null);
  assert.equal(w.code, null);
});

test('Fuera de la previsión se conserva el punto y se marca la cobertura incompleta', () => {
  const valid = sample(0);
  for (const ms of [-1, 2 * H + 1, NaN]) {
    const w = sample(ms);
    assert.equal(w.d, point.d);
    assert.equal(w.outsideForecast, true);
    for (const key of ['wind', 'temp', 'feels', 'gust', 'code']) assert.ok(!Number.isFinite(w[key]), key);
    assert.equal(gustAt(hours, [21, 63, 35], ms), null);
    const verdict = planVerdict({start: 0, end: 2 * H, sun: {rise: 0, set: 9 * H},
      central: [valid], slow: [w]});
    assert.ok(verdict.reasons.some(r => /previsión incompleta/i.test(r.text)));
  }
  // El motor de tiempos sigue pudiendo consultar los extremos directamente.
  assert.equal(interpHourly(hours, [10, 12, 14], -1), 10);
  assert.equal(interpHourly(hours, [10, 12, 14], 3 * H), 14);
});

test('Las lagunas de una ubicación no desplazan los datos de las demás', () => {
  const route = [point, {...point, d: 4000}, {...point, d: 6000}];
  const rows = weatherAlong(route, [0, H, 2 * H], [forecast(), {}, forecast()]);
  assert.equal(rows[1].outsideForecast, true);
  assert.equal(rows[1].wind, undefined);
  assert.equal(rows[2].d, 6000);
  assert.equal(rows[2].gust, 35);
  assert.equal(rows[2].temp, 14);
});
