import test from 'node:test';
import assert from 'node:assert/strict';
import {plannerWindSpans,plannerMajorClimbs} from '../planner-profile.js';

const face=(d,wind=9)=>({d,kind:'cara',wind});
const side=d=>({d,kind:'lateral',wind:18});

test('El contorno rojo sigue el primer y último metro de cada tramo y conserva su viento máximo',()=>{
  const rows=[side(0),face(34000),face(34600,13),face(35100,10),side(36000)];
  assert.deepEqual(plannerWindSpans(rows,69600),[{from:34000,to:36000,wind:13}]);
});

test('Ni un hueco de previsión ni un breve cambio de dirección se pintan de rojo',()=>{
  const rows=[face(0),{...face(1000),out:true},face(1200),side(1400),face(1500),face(1800,null),face(2000)];
  assert.deepEqual(plannerWindSpans(rows,2400),[
    {from:0,to:1000,wind:9},{from:1200,to:1400,wind:9},
    {from:1500,to:1800,wind:9},{from:2000,to:2400,wind:9}
  ]);
});

test('El perfil muestra todos los tramos cortos aunque también haya uno largo',()=>{
  const rows=[face(0),side(4000),face(22000),side(26000),face(34000),side(36000),
    face(40000),side(44000),face(64000),side(68000)];
  const spans=plannerWindSpans(rows,69600);
  assert.deepEqual(spans.map(s=>[s.from,s.to]),[
    [0,4000],[22000,26000],[34000,36000],[40000,44000],[64000,68000]
  ]);
});

test('La última muestra se corta en meta y una muestra en meta no añade distancia',()=>{
  assert.deepEqual(plannerWindSpans([face(0),face(3000,23)],2400),[{from:0,to:2400,wind:9}]);
  assert.deepEqual(plannerWindSpans([face(2400)],2400),[]);
});

test('Sin viento de cara confirmado se mantiene el contorno original',()=>{
  assert.deepEqual(plannerWindSpans([],5000),[]);
  assert.deepEqual(plannerWindSpans([side(0),{...face(1000),kind:'favor'},face(2500,NaN),
    {...face(4000),out:true}],5000),[]);
});

test('Se colorea todo el intervalo de cada puerto de 1.ª o HC, ninguno de categoría inferior',()=>{
  const climb=(start,end,avg)=>({start,end,length:end-start,avg});
  assert.deepEqual(plannerMajorClimbs([
    climb(0,8000,.04),climb(9000,19000,.065),climb(20000,32000,.08),climb(33000,44000,.065)
  ],42000),[
    {from:9000,to:19000,cat:'1'},
    {from:20000,to:32000,cat:'HC'},
    {from:33000,to:42000,cat:'1'}
  ]);
  assert.deepEqual(plannerMajorClimbs([],42000),[]);
});
