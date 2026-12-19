// PDF de las tiras de tubo: estructura y tabla xref con desplazamientos exactos.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makePdf } from '../pdf.js';

const fakeJpeg = (n) => Uint8Array.from({ length: n }, (_, i) => (i * 7 + 3) & 255);
const str = (u8) => Buffer.from(u8).toString('latin1');

test('makePdf: xref exacto, número de páginas e imágenes, tamaño de las tiras', () => {
  const strips = (k) => Array.from({ length: k }, () => ({ jpeg: fakeJpeg(500 + k), wPx: 413, hPx: 1772 }));
  const pdf = makePdf([{ title: 'Ruta · prueba', strips: strips(5) }, { title: 'Ruta · prueba (2)', strips: strips(2) }]);
  const s = str(pdf);
  assert.ok(s.startsWith('%PDF-1.4'));
  assert.match(s, /\/Count 2/);
  const sx = Number(/startxref\n(\d+)\n%%EOF/.exec(s)[1]);
  assert.equal(s.slice(sx, sx + 4), 'xref');
  const size = Number(/xref\n0 (\d+)\n/.exec(s.slice(sx))[1]);
  assert.equal(size, 3 + 2 + 5 + 2 + 2 + 1 - 0 + 0 - 0, 'catálogo, páginas, fuente, 2×(página+contenido) y 7 imágenes');
  const body = s.slice(sx).split('\n').slice(2, 2 + size); // 0000000000 65535 f + entradas
  assert.equal(body.length, size);
  body.slice(1).forEach((line, i) => {
    assert.equal(line.length + 1, 20, 'cada entrada ocupa 20 bytes');
    const off = Number(line.slice(0, 10));
    assert.equal(s.slice(off, off + `${i + 1} 0 obj`.length), `${i + 1} 0 obj`, `objeto ${i + 1} en su sitio`);
  });
  // 35 × 150 mm en puntos
  assert.match(s, /99\.21 0 0 425\.20 /);
  assert.equal((s.match(/\/Subtype \/Image/g) || []).length, 7);
  assert.match(s, /Debe medir 5 cm/);
});

import { packTubeRows, tubeSize } from '../tubo-tiras.js';
import { tubeItems, tubeLabel } from '../tubo.js';

test('chuleta de tubo: conserva registros y excluye puertos en ambos tamaños', () => {
  const rows = Array.from({length: 80}, (_,i)=>({d:i*1000,kind:['toma','agua','bidon','parada','puerto'][i%5],eat:'Registro',title:'Punto '+i}));
  for(const mm of [150,200]){
    const usable=Math.round(mm*300/25.4)-56-35;
    const pages=packTubeRows(rows,r=>[tubeLabel(r)],usable);
    assert.ok(pages.length>1);
    assert.deepEqual(pages.flat().map(x=>x.r),tubeItems(rows));
    assert.ok(pages.every(p=>p.reduce((sum,r)=>sum+r.height,0)<=usable));
    assert.deepEqual(tubeSize(mm),[35,mm]);
  }
});
test('chuleta de tubo: un nombre largo continúa sin perder texto',()=>{
  const row={kind:'parada',d:12345,title:'Punto'};
  const lines=Array.from({length:100},(_,i)=>'Texto '+i);
  const pages=packTubeRows([row],()=>lines,400);
  assert.deepEqual(pages.flat().flatMap(x=>x.lines),lines);
  assert.ok(pages.every(p=>p.reduce((sum,r)=>sum+r.height,0)<=400));
  assert.equal(pages.flat()[0].continuation,false);
  assert.ok(pages.flat().slice(1).every(x=>x.continuation));
});
test('PDF: tira de 35 × 200 mm a escala real',()=>{
  assert.match(str(makePdf([{title:'Prueba',strips:[{jpeg:fakeJpeg(50),wPx:413,hPx:2362}]}],{stripMm:tubeSize(200)})),/99\.21 0 0 566\.93 /);
});
