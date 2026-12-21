import test from 'node:test';
import assert from 'node:assert/strict';
import { parseRideFIT } from '../logic.js';

// Registro GPS seguido de resúmenes opcionales. En el mensaje «record», 0 W
// es una lectura de potencia real e independiente de la NP de la sesión.
function fit(...messages) {
  const record = [
    0x40,0,0,20,0,4, 253,4,0x86, 0,4,0x85, 1,4,0x85, 7,2,0x84,
    0, 100,0,0,0, 0,0,0,32, 0,0,0,0, 0,0
  ];
  const data = [...record, ...messages.flat()];
  const bytes = new Uint8Array(14 + data.length + 2);
  bytes.set([14, 0x20, 0, 0, 0, 0, 0, 0, 46, 70, 73, 84]);
  new DataView(bytes.buffer).setUint32(4, data.length, true);
  bytes.set(data, 14);
  return bytes;
}

function summary({ sport = 2, np = 315, hr = 148, cadence = 83, big = false, global = 18 } = {}) {
  const pair = n => big ? [n >>> 8, n & 255] : [n & 255, n >>> 8];
  // Deporte al final, para que la decisión no dependa del orden de campos.
  return [0x41, 0, Number(big), ...pair(global), sport === null ? 3 : 4,
    34,2,0x84, 16,1,2, 18,1,2, ...(sport === null ? [] : [5,1,0]),
    1, ...pair(np), hr, cadence, ...(sport === null ? [] : [sport])];
}

test('FIT conserva los puntos originales y expone aparte un único resumen de sesión', () => {
  const original = parseRideFIT(fit());
  assert.equal(original.session, undefined);
  assert.equal(original[0].w, 0);
  for (const sport of [null, 0, 2, 21, 255]) {
    const ride = parseRideFIT(fit(summary({ sport, big: sport === 2 })));
    assert.deepEqual(ride.session, { np: 315, hr: 148, cadence: 83 });
    assert.equal(Object.prototype.propertyIsEnumerable.call(ride, 'session'), false);
    assert.deepEqual(ride, original);
  }
});

test('FIT omite las cifras ausentes y conserva los ceros válidos', () => {
  const read = opts => parseRideFIT(fit(summary(opts))).session;
  assert.deepEqual(read({ hr: 0, np: 0, cadence: 0 }), { np: 0, cadence: 0 });
  assert.deepEqual(read({ hr: 255, np: 65535 }), { cadence: 83 });
  assert.deepEqual(read({ np: 4000, cadence: 255 }), { hr: 148 });
  assert.equal(read({ np: 65535, hr: 255, cadence: 255 }), undefined);
});

test('FIT no confunde vueltas, otras disciplinas ni varias sesiones con una salida ciclista', () => {
  for (const messages of [[summary({ global: 19 })], [summary({ sport: 1 })],
    [summary(), summary()], [summary(), summary({ sport: 1 })]]) {
    const ride = parseRideFIT(fit(...messages));
    assert.equal(ride.length, 1);
    assert.equal(ride.session, undefined);
  }
});

test('FIT descarta tipos incorrectos y rechaza resúmenes truncados', () => {
  const bad = summary();
  bad[8] = 0x83; // sint16 en lugar de uint16
  assert.deepEqual(parseRideFIT(fit(bad)).session, { hr: 148, cadence: 83 });
  assert.throws(() => parseRideFIT(fit(summary().slice(0, -1))), /mensaje truncado/);
});
