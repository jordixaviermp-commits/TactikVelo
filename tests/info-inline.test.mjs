import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const app=fs.readFileSync(new URL('../app.js',import.meta.url),'utf8');
const css=fs.readFileSync(new URL('../css/estilo.css',import.meta.url),'utf8');

test('todas las ayudas tienen un anclaje contextual declarado',()=>{
  const keys=[...app.matchAll(/class="hint info" data-info="([^"]+)"/g)].map(m=>m[1]);
  const anchors=[...app.matchAll(/data-info-anchor="([^"]+)"/g)].flatMap(m=>m[1].split(' '));
  const fa=app.match(/const FA_INFO = \{([^}]+)\}/)[1];
  anchors.push(...[...fa.matchAll(/'([^']+)'/g)].flatMap(m=>m[1].split(' ')));
  assert.equal(keys.length,22);
  for(const key of keys) assert.ok(anchors.includes(key),key);
  assert.match(css,/\.info-body\[hidden\]\s*\{ display: none !important;/);
  assert.doesNotMatch(css,/details\.info > summary/);
});
test('el botón de ayuda no activa el encabezado y conserva su estado',()=>{
  const code=app.slice(app.indexOf('const infoOpen = new Set()'),app.indexOf('\n{\n  let infoQ=false;'));
  const root={querySelectorAll:()=>[el]},summary={parentElement:{open:false},nextElementSibling:{prepend(e){assert.equal(e,el)}}};
  const btn={attrs:{},setAttribute(k,v){this.attrs[k]=v},addEventListener(k,f){this.click=f}};
  const anchor={closest:()=>summary,append(b){assert.equal(b,btn)}};
  const el={dataset:{info:'paradas-vacio'},textContent:'Ayuda prueba',parentElement:{querySelector:()=>anchor},classList:{remove(){},add(){}},removeAttribute(){}};
  const ctx=vm.createContext({document:{createElement:()=>btn},CSS:{escape:x=>x}});
  vm.runInContext(code+'\nthis.wrap=infoWrap;',ctx);ctx.wrap(root);
  assert.equal(el.hidden,true);assert.equal(btn.attrs['aria-expanded'],'false');
  summary.nextElementSibling=el;
  el.prepend=()=>assert.fail('La ayuda ya está justo después del resumen');
  ctx.wrap(root);
  let prevented=0,stopped=0;const ev={preventDefault(){prevented++},stopPropagation(){stopped++}};
  btn.click(ev);assert.equal(el.hidden,false);assert.equal(summary.parentElement.open,true);
  assert.equal(btn.attrs['aria-expanded'],'true');assert.equal(prevented,1);assert.equal(stopped,1);
  btn.click(ev);assert.equal(el.hidden,true);assert.equal(summary.parentElement.open,true);
});
