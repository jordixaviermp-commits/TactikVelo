import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { fontData } from '../lib/edge850-fonts.js';
import { grayscaleCoverage,makeFontData } from '../tools/edge-font-masks.mjs';
test('Cada máscara web conserva exactamente la cobertura y métricas de los glifos Garmin',()=>{
 assert.deepEqual(fontData,makeFontData());
 for(const [name,entry] of Object.entries(fontData)){
  const original=grayscaleCoverage(readFileSync(new URL('../garmin/race-display/assets850/fonts/'+name+'_0.png',import.meta.url)));
  const png=Buffer.from(entry.png.split(',')[1],'base64');
  assert.equal(png[25],4,'PNG con alfa');
  const chunks=[];for(let off=8;off<png.length;){const n=png.readUInt32BE(off);if(png.toString('ascii',off+4,off+8)==='IDAT')chunks.push(png.subarray(off+8,off+8+n));off+=n+12;}
  const bytes=inflateSync(Buffer.concat(chunks));
  assert.ok(original.pixels.includes(0)&&original.pixels.includes(255));
  for(let y=0;y<original.h;y++)for(let x=0;x<original.w;x++){
   const j=y*(2*original.w+1)+1+2*x;
   assert.equal(bytes[j],255);
   assert.equal(bytes[j+1],original.pixels[y*original.w+x]);
  }
 }
});
test('El renderizador no lee píxeles de canvas para crear fuentes',()=>{
 const source=readFileSync(new URL('../lib/edge850-v50.js',import.meta.url),'utf8');
 assert.doesNotMatch(source,/\.getImageData\s*\(|\.putImageData\s*\(/);
 assert.match(source,/const mask = image/);
 assert.match(source,/source-in/);
});