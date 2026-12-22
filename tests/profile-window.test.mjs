import test from 'node:test';
import assert from 'node:assert/strict';
import { profileWindow, profileHeight } from '../lib/edge850-v50.js';

test('El perfil completo se conserva en salida y meta y en rutas de hasta 20 km', () => {
  for (const distance of [1200, 19999, 20000, 20001, 300000, 1679615]) {
    const full = {start:0, end:distance};
    assert.deepEqual(profileWindow(distance, 0, true), full);
    assert.deepEqual(profileWindow(distance, distance), full);
    assert.deepEqual(profileWindow(distance, distance + 1), full);
    if (distance <= 20000) assert.deepEqual(profileWindow(distance, distance / 2), full);
  }
});

test('La ventana móvil mantiene el cursor al 20 % salvo en los extremos', () => {
  const total = 300000;
  for (const d of [0, 1, 1500, 3999, 4000, 4000.2, 57500, 151281.5, 283999, 284000, 298000, 299999]) {
    const {start, end} = profileWindow(total, d);
    assert.equal(end - start, 20000);
    assert.ok(start >= 0 && start <= d && d <= end && end <= total);
    if (d < 4000) assert.equal(start, 0);
    else if (d > total - 16000) assert.equal(end, total);
    else assert.equal(d - start, 4000);
  }
});

test('La interpolación respeta ambas cotas en los perfiles clásicos y ampliados', () => {
  for (const n of [24, 25, 70, 192]) {
    const profile = Array.from({length:n}, (_, i) => (i * 13) % 36);
    const distance = (n - 1) * 5000;
    for (let i = 0; i < n; i++) {
      assert.equal(profileHeight(profile, distance, i * 5000), profile[i]);
      if (i < n - 1) {
        assert.equal(profileHeight(profile, distance, i * 5000 + 1250),
          0.75 * profile[i] + 0.25 * profile[i + 1]);
      }
    }
    const d = 31600.5, {start, end} = profileWindow(distance, d);
    for (const at of [start, d, end]) {
      const idx = Math.floor(at / 5000);
      const expected = profile[idx] + (profile[idx + 1] - profile[idx]) * ((at % 5000) / 5000);
      assert.ok(Math.abs(profileHeight(profile, distance, at) - expected) < 1e-10);
    }
  }
});
