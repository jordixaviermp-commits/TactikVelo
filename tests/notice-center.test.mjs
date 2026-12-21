import test from 'node:test';
import assert from 'node:assert/strict';
import {noticeRows,confirmedWaterCues} from '../logic.js';
test('preferences never hide risks; suppress only non-critical count',()=>{const r=[{id:'agua-1',level:'warn',text:'Agua pendiente'},{id:'lluvia',level:'warn',text:'Lluvia'},{id:'riesgo',level:'bad',text:'Viento extremo'}];const rows=noticeRows(r,{}, {agua:false,clima:false});assert.equal(rows.length,3);assert.equal(rows.filter(n=>n.badge).length,2);assert.equal(rows[0].level,'bad');});
test('read state is tied to severity and text; critical still highlighted',()=>{const r={id:'lluvia',level:'warn',text:'Lluvia'};const [first]=noticeRows([r]);assert.equal(noticeRows([r],{[first.key]:true})[0].badge,false);assert.equal(noticeRows([{...r,level:'bad'}],{[first.key]:true})[0].badge,true);assert.equal(noticeRows([{...r,text:'Lluvia intensa'}],{[first.key]:true})[0].read,false);const [bad]=noticeRows([{...r,level:'bad'}]);assert.equal(noticeRows([{...r,level:'bad'}],{[bad.key]:true})[0].badge,true);});
test('Garmin supply cues exclude provisional and unavailable water',()=>{assert.deepEqual(confirmedWaterCues([{d:100,confirmed:true},{d:200,confirmed:false},{d:300,confirmed:true,unavailable:true}]),[{type:'W',d:100}]);});

test('El origen coincide con la sección del Planner, independientemente de las preferencias',()=>{
  const rows=noticeRows([
    {id:'limite',level:'bad',text:'1 horario(s) fuera del límite conservador'},
    {id:'luz',level:'bad',text:'Llegada conservadora de noche'},
    {id:'agua-1',level:'warn',ref:'agua',text:'Relleno en avituallamiento'},
    {id:'sodio',level:'warn',ref:'sodio',text:'Sodio con calor en Fuente Alta'},
    {id:'frio',level:'warn',ref:'ropa',text:'Sensación -2 °C en la Fuente'},
    {id:'temperatura-baja',level:'warn',text:'Sensación mín. 3 °C hacia el km 12'},
    {id:'objetivo',level:'warn',text:'Revisar hidratos'},
    {id:'plan',level:'info',text:'Revisar el recorrido'}
  ],{},{horarios:false,clima:false,plan:false});
  assert.deepEqual(rows.map(r=>r.source),['ruta','tiempo','bidones','comida','tiempo','tiempo','comida','ruta']);
  assert.deepEqual(rows.filter(r=>r.badge).map(r=>r.id),['limite','luz','agua-1','sodio','objetivo']);
  assert.deepEqual(rows.slice(0,4).map(r=>r.category),['horarios','horarios','agua','avituallamiento']);
});
