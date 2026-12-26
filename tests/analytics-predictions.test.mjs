import test from 'node:test';
import assert from 'node:assert/strict';
import { overview } from '../analytics-report.js';
import { STRATEGY_ENGINES } from '../logic.js';

const report={at:1,elapsed:4300000,moving:3900000,reference:4200000,unknown:400000,coverage:.6,distance:37800,
  stopped:0,plannedStop:0,graph:[],splits:[]};
const comparison={version:1,distance:34500,realMs:3600000,powerMs:2700000,watts:270,plannedWatts:230,
  rows:[{key:'motion',predictedMs:3672000,error:2},{key:'astra',predictedMs:3546000,error:1.5}]};
const render=(contest,issue='')=>overview({...report,contest},()=>'',null,STRATEGY_ENGINES.motion,issue);

test('Resumen ordena las previsiones de los mismos metros sin confundirlas con el plan ni con el tramo común general',()=>{
  const html=render(comparison);
  assert.match(html,/37,8 km comunes/);
  assert.match(html,/01:00:00 en marcha · 34,5 km/);
  assert.match(html,/GPT 6\.3 Astra Mountain Bike · 00:54 de diferencia/);
  assert.ok(html.indexOf('GPT 6.3 Astra Mountain Bike')<html.indexOf('Motor Opus 5.6'));
  assert.match(html,/Motor Opus 5\.6<br><small>Tu plan/);
  assert.match(html,/00:59:06<br>\+00:54.*1,5 %/);
  assert.match(html,/01:01:12<br>−01:12.*2 %/);
  assert.match(html,/270 W frente a 230 W del plan · 75 %/);
  assert.match(html,/Una sola no cambia la recomendación/);
  assert.equal(comparison.rows[0].key,'motion');
});

test('Informa de empates, falta de vatios y limitaciones para aprender sin inventar cobertura ni modificar informes antiguos',()=>{
  const tied={...comparison,powerMs:0,watts:null,plannedWatts:null,
    rows:[comparison.rows[0],{key:'astra',predictedMs:3528000,error:2}]};
  const html=render(tied,'Referencia guardada después del inicio. Solo para consulta.');
  assert.match(html,/Empate al segundo/);
  assert.match(html,/Sin potencia comparable/);
  assert.doesNotMatch(html,/cuenta junto|NaN|undefined/);
  assert.match(html,/Referencia guardada después del inicio/);
  assert.doesNotMatch(render(undefined),/data-engine-report/);
  assert.doesNotMatch(render({...tied,rows:[tied.rows[0],{key:'<script>',error:1,predictedMs:1000}]}),/data-engine-report|<script>/);
});
