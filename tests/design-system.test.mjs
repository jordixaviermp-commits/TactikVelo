import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');

test('el sistema visual común se carga al final y funciona sin conexión',()=>{
 const links=[...read('index.html').matchAll(/rel="stylesheet" href="([^"]+)"/g)].map(m=>m[1]);
 assert.equal(links.at(-1),'css/design-system.css');
 assert.ok(read('sw.js').includes("'css/design-system.css'"));
});
test('la escala visual y las tres familias están centralizadas',()=>{
 const tokens=read('css/tokens.css'), css=read('css/design-system.css');
 for(const name of ['ui-title','ui-section','ui-body','ui-label','ui-caption','ui-radius','ui-condensed']) {
  assert.ok(tokens.includes('--'+name+':'),name);
  assert.ok(css.includes('var(--'+name+')'),name);
 }
 for(const family of ['font','font-display','mono']) assert.ok(css.includes('var(--'+family+')'),family);
 for(const selector of ['.setup-title','.an-heading','.rd-head','.rm-top','.sim-header','.pv-btn','.hub-module','.sechead','.library-share-dlg','.cloud-dlg']) assert.ok(css.includes(selector),selector);
 assert.doesNotMatch(css,/!important|@font-face|linear-gradient|backdrop-filter/);
});
