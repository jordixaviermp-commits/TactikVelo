import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildCourseFit } from '../fit.js';
import { storeListing, fitForSharing, shareFit } from '../garmin-transfer.js';

const id = 'a4d34c20-9397-4a56-b27c-910fd77fab23';
const bytes = buildCourseFit({
  name: 'TV1A2 Puerto',
  points: [{lat: 42, lon: 1, d: 0, es: 800}, {lat: 42.01, lon: 1, d: 1110, es: 850}],
  tSec: [0, 300],
  baseUnixMs: Date.UTC(2026, 0, 1)
});
const fit = {file: 'Puerto-TV1A2.fit', blob: new Blob([bytes], {type: 'application/octet-stream'})};

test('Connect IQ construye la ficha oficial a partir del UUID público', () => {
  for (const uuid of [id, id.toUpperCase()]) {
    assert.equal(storeListing(uuid), 'https://apps.garmin.com/es-ES/apps/' + uuid);
  }
});

test('Connect IQ descarta enlaces completos, identificadores incompletos y el formato del manifest', () => {
  for (const value of [
    null, undefined, '', [id], id.replaceAll('-', ''), id.slice(1), 'z' + id.slice(1),
    'https://apps.garmin.com/apps/' + id, 'https://apps.garmin.com/es-ES/apps/' + id, 'https://example.org/' + id,
    'javascript:alert(1)', id + '/extra', id + '?q=1', id + '#enlace', id + ' '
  ]) assert.equal(storeListing(value), null, String(value));
});

test('Compartir comprueba y entrega solo el mismo FIT con su nombre, tipo y bytes originales', async () => {
  let checked, sent;
  const device = {
    canShare(data) { checked = data; return true; },
    async share(data) { sent = data; }
  };
  const files = fitForSharing(fit, device);
  assert.equal(checked.files, files);
  assert.equal(files.length, 1);
  assert.ok(files[0] instanceof File);
  assert.equal(files[0].name, fit.file);
  assert.equal(files[0].type, fit.blob.type);
  assert.deepEqual(new Uint8Array(await files[0].arrayBuffer()), bytes);
  assert.equal(sent, undefined);
  const result = shareFit(files, device);
  assert.equal(sent.files, files, 'abre el selector en el mismo gesto del usuario');
  assert.deepEqual(Object.keys(sent), ['files']);
  assert.equal(await result, 'shared');
});

test('Sin soporte para archivos FIT o si falla canShare no se abre el selector', async () => {
  let opened = false;
  const share = () => { opened = true; };
  for (const device of [
    {}, {share}, {canShare: () => true},
    {share, canShare: ({files}) => !files[0].name.endsWith('.fit')},
    {share, canShare() { throw new TypeError('Formato no admitido'); }}
  ]) assert.equal(fitForSharing(fit, device), null);
  assert.equal(await shareFit(null, {share}), 'unavailable');
  assert.equal(opened, false);
});

test('Compartir distingue cancelar el selector de un rechazo del sistema', async () => {
  const files = fitForSharing(fit, {canShare: () => true, share() {}});
  const cancelled = {async share() { throw new DOMException('Cancelado', 'AbortError'); }};
  const denied = {async share() { throw new DOMException('Denegado', 'NotAllowedError'); }};
  assert.equal(await shareFit(files, cancelled), 'cancelled');
  assert.equal(await shareFit(files, denied), 'unavailable');
  assert.equal(await shareFit(files, {share() { throw new TypeError(); }}), 'unavailable');
});
