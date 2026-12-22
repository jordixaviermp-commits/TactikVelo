import {test} from 'node:test';
import assert from 'node:assert/strict';
import {rideProfile,groupedHistory} from '../analytics-menu.js';

test('Perfil usa el trazado completo y diferencia los intervalos reconocidos',()=>{
 const pts=[{d:0,es:20},{d:1000,es:100},{d:2000,es:15}];
 const r={ranges:[{a:0,b:1000}],splits:[{distance:1000,start:0,end:1000,real:120000,plan:60000}]};
 const html=rideProfile({points:pts},r);
 assert.match(html,/2,0 km/);
 assert.match(html,/#ffd9cf/);
 assert.match(html,/var\(--card-2\)/);
 assert.doesNotMatch(html,/NaN|Infinity|undefined/);
 assert.match(rideProfile({points:[{d:0,es:null},{d:2000,es:100}]},r),/no disponible/);
});
test('Copias agrupadas, conserva cada informe y escapa los nombres',()=>{
 const a={id:'a',routeName:'<ruta>',at:2}, b={id:'b',at:1};
 const l={entries:new Map([['a',{primary:a}],['b',{primary:a}]])};
 const html=groupedHistory(l,[a,b],xs=>xs.map(x=>x.id).join(','));
 assert.match(html,/2 informes/);
 assert.match(html,/&lt;ruta&gt;/);
 assert.match(html,/a,b/);
});
