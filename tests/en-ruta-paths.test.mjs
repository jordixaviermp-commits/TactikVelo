import test from 'node:test';
import assert from 'node:assert/strict';
import { pathSketch, savePaths, readPaths, clearPaths } from '../en-ruta-paths.js';

const way = (highway, geometry) => ({type:'way',tags:{highway,name:'Omite este nombre'},geometry});
const line = [{lat:41,lon:1},{lat:41,lon:1.003}];
const sketch = pathSketch([way('track',line)]);

test('solo vías OSM con coordenadas válidas y la clasificación de firme de Planner',()=>{
  const result = pathSketch([
    way('track',line),way('residential',line),way('path',line),
    way('construction',line),way('track',[line[0]]),
    {...way('track',line),type:'node'},null,{}, {geometry:line,tags:{}},
    way('track',[{lat:Infinity,lon:3},{lat:92,lon:9}])
  ]);
  assert.deepEqual(result,['pista','carretera','sendero'].map(cls=>({cls,coords:[[41,1],[41,1.003]]})));
  assert.deepEqual(pathSketch(null),[]);
});

test('simplifica geometría sin unir cortes, duplicar vértices ni borrar una horquilla',()=>{
  const nodes=[...line,line[1],line[0],null,{lat:41,lon:1.00200002},{lat:41,lon:1.003},{lat:41,lon:1.004}];
  const result=pathSketch([way('path',nodes)]);
  assert.deepEqual(result.map(p=>p.coords),[[[41,1],[41,1.003],[41,1]],[[41,1.002],[41,1.004]]]);
});

test('los límites por segmento y trozo acotan datos grandes',()=>{
  const nodes=Array.from({length:20000},(_,i)=>({lat:41+i%2*.001,lon:1+i*.0001}));
  const lines=pathSketch([way('track',nodes)]);
  assert.ok(lines.length>1&&lines.length<=640);
  assert.ok(lines.every(p=>p.coords.length<=256));
  assert.ok(lines.reduce((n,p)=>n+p.coords.length,0)<=6000);
  assert.ok(JSON.stringify(lines).length<=162000);
  assert.equal(pathSketch(Array(900).fill(way('path',line))).length,640);
});

test('sin IndexedDB no se bloquea el trazado ni se recurre a otro almacén',async()=>{
  assert.equal(await savePaths('a',0,1,sketch),false);
  assert.deepEqual(await readPaths('a'),[]);
  assert.equal(await clearPaths('a'),false);
});

// Optativo para entornos con Chromium. Cada prueba se ejecuta en un origen
// de prueba aislado y solo recibe módulos locales.
test('IndexedDB reemplaza por tramo, deduplica, limita y borra solo la clave elegida',
  { skip: !process.env.CHROMIUM_PATH }, async () => {
    const {createRequire} = await import('node:module');
    const {chromium} = createRequire(import.meta.url)('playwright');
    const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
    try {
      const page = await browser.newPage();
      const base = 'http://localhost/';
      await page.route('**/*', r => {
        const path = r.request().url().slice(base.length);
        if (!path) return r.fulfill({body:'<!doctype html>',contentType:'text/html'});
        if (!['en-ruta-paths.js','logic.js','mtb-history.js','mtb-engine.js','motion-engine.js','motion-learning.js','rider-profile.js','bike-setup.js','lib/track.js'].includes(path)) return r.abort();
        return r.fulfill({path:new URL('../'+path,import.meta.url).pathname});
      });
      await page.goto(base);
      const result = await page.evaluate(async lines => {
        const {savePaths,readPaths,clearPaths}=await import('./en-ruta-paths.js');
        const other=[{...lines[0],cls:'sendero',name:'test'}];
        const writes=await Promise.all([
          savePaths('uno|n',0,200,lines),savePaths('uno|n',200,400,lines),
          savePaths('uno|r',0,200,other)
        ]);
        const before=await readPaths('uno|n');
        await savePaths('uno|n',0,200,other);
        const after=await readPaths('uno|n');
        await clearPaths('uno|n');
        const empty=await readPaths('uno|n'),otherKey=await readPaths('uno|r');
        for(let i=0;i<65;i++)await savePaths('ruta-'+i,0,200,lines);
        return {writes,before,after,empty,otherKey,old:await readPaths('uno|r'),last:await readPaths('ruta-64')};
      },sketch);
      const other={...sketch[0],cls:'sendero'};
      assert.deepEqual(result,{writes:[true,true,true],before:sketch,after:[other,...sketch],empty:[],otherKey:[other],old:[],last:sketch});
    } finally { await browser.close(); }
  });
