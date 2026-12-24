import test from 'node:test';
import assert from 'node:assert/strict';
import {engineFold,engineTable} from '../engine-fold.js';

const H=36e5,base={sec:'motion-study',name:'Motor Opus 5.6',base:H,arrival:ms=>'h'+ms/H,body:'<p>detalle</p>'};
test('la fila cerrada ya compara duración, diferencia, llegada y motivo',()=>{
  const html=engineFold({...base,total:H+8*6e4,tag:'Elegido',why:'El viento suma 4 min.'});
  assert.match(html,/01:08:00 · \+8 min · llega/);
  assert.match(html,/is-active/);
  assert.match(html,/<em>Elegido<\/em>/);
  assert.match(html,/<small class="engine-why">El viento suma 4 min\.<\/small><\/summary>/);
  assert.match(engineFold({...base,total:H-2e4}),/ · casi igual · /);
  assert.match(engineFold({...base,total:H}),/ · igual · /);
  assert.doesNotMatch(engineFold({...base,total:H}),/is-active|engine-why|<em>/);
  assert.match(engineFold({...base,sec:'central-study',total:H}),/referencia/);
});
test('la tabla no inventa trabajo si no hay potencia prevista',()=>{
  const html=engineTable({...base,total:H+6e4,load:null,baseLoad:{kJ:500,np:150}});
  assert.match(html,/500 kJ<\/td><td class="num">—/);
  assert.match(html,/\+00:01:00 frente al Central/);
});
