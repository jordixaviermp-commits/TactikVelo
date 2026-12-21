import test from 'node:test';
import assert from 'node:assert/strict';
import {estimate} from '../tools/cloud-capacity.mjs';
test('Capacidad sintética utiliza delta y escala los bytes sin solicitudes',async()=>{
 const s=await estimate({routes:10,points:100,users:100,edits:8});
 assert.ok(s.usesDelta);assert.ok(s.editSavingPercent>80);
 assert.equal(s.scenarioFullUploadBytes,100*(s.initialUploadBytes+8*s.fullEditBytes));
 assert.equal(s.scenarioIncrementalUploadBytes,100*(s.initialUploadBytes+8*s.incrementalEditBytes));
});
test('Una sola ruta usa respaldo completo; cero ediciones son solo primera copia',async()=>{
 const s=await estimate({routes:1,points:100,users:1,edits:0});
 assert.equal(s.usesDelta,false); assert.equal(s.fullEditBytes,s.incrementalEditBytes);assert.equal(s.scenarioIncrementalUploadBytes,s.initialUploadBytes);
 await assert.rejects(estimate({routes:101}),/routes/);
 await assert.rejects(estimate({routes:100,points:30000}),/millón/);
});
