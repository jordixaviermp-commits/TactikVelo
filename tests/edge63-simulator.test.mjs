import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createEdge850, profileHeight, profileWindow} from '../lib/edge850-v50.js';
import {decodeRacePlan, raceChecksum} from '../race-plan.js';
import {encodeDisplay} from '../display-studio.js';

// Canvas instrumental. Comprobar el texto accesible, las posiciones y los
// colores de cada fotograma usando el mismo motor y código que el navegador.
globalThis.Image=class { async decode() {} };
globalThis.document={createElement:()=>({getContext:()=>({
  getImageData:()=>({data:[]}),drawImage(){},putImageData(){},fillRect(){}
})})};
function screen() {
  const fills=new Set(), circles=[], points=[];
  const ctx={
    beginPath(){}, closePath(){}, stroke(){}, fillRect(){},
    fill(){ fills.add(this.fillStyle); },
    arc(x,y,r){circles.push([x,y,r,this.fillStyle]);},
    moveTo(x,y){points.push([x,y]);},lineTo(x,y){points.push([x,y]);},
    drawImage(){}
  };
  return {fills,circles,points,getContext:()=>ctx,setAttribute(name,value){if(name==='aria-label')this.label=value;}};
}

function route(distance=23000,total=2300) {
  const enc=(n,w)=>n.toString(36).toUpperCase().padStart(w,'0');
  const body='TV1C0JAG012KW00'+'00000000000'+enc(201,2)+enc(distance,4)+enc(total,4)+'00000';
  return body+raceChecksum(body);
}
const edge63={relief:350,fitAlerts:false};

test('La demo v66 activa tres subidas, muestra las dos estaciones y mantiene las tomas tras media ruta',async()=>{
  const canvas=screen(), edge=await createEdge850(canvas,{demo:true});
  edge.render(0,{start:true});
  assert.match(canvas.label,/PLAN CARGADO AUTO 3/);
  edge.render(1);
  assert.match(canvas.label,/DEMO 30X/);
  edge.render(0,{start:true});
  assert.match(canvas.label,/GEL 30 g/);
  edge.render(0);
  assert.match(canvas.label,/AVITUALL\. 8,2 km/);
  assert.match(canvas.label,/PLAN TRAMO .*VEL\. MEDIA .*NP TRAMO PRIMEROS 30 s/);
  edge.render(200);
  assert.match(canvas.label,/SUBIDA 1\/3.*NP SUBIDA 247 W.*PARCIAL 0:35 PLAN TOTAL 6:00.*A CIMA/);
  edge.render(600);
  assert.match(canvas.label,/SOLIDO 40 g/);
  edge.render(1200);
  assert.match(canvas.label,/BEBIDA 20 g .*AVITUALL\. 7,2 km/);
  edge.render(1550);
  assert.match(canvas.label,/GEL 50 g .*AVITUALL\. 3,1 km/);
  edge.render(2020);
  assert.doesNotMatch(canvas.label,/AVITUALL\./);
  edge.render(edge.duration);
  assert.match(canvas.label,/TRAYECTO COMPLETADO/);
  edge.render(30);
  assert.match(canvas.label,/GEL 30 g .*AVITUALL\. 7,9 km/);
});

test('La NP de tramo requiere 30 muestras, se reinicia por control y admite ceros reales',async()=>{
  const canvas=screen(), edge=await createEdge850(canvas,{demo:true,effort:'fixed',watts:231});
  assert.equal(edge.render(29).segmentNP,null);
  assert.equal(edge.render(30).segmentNP,231);
  assert.match(canvas.label,/NP TRAMO 231 W/);
  assert.equal(edge.render(166).segmentNP,null);
  assert.equal(edge.render(194).segmentNP,null);
  assert.equal(edge.render(195).segmentNP,231);
  assert.equal(edge.render(29).segmentNP,null);
  const coast=await createEdge850(canvas,{demo:true,effort:'coast'});
  assert.equal(coast.render(30).segmentNP,0);
  const lost=await createEdge850(canvas,{demo:true,effort:'lost'});
  assert.equal(lost.render(100).segmentNP,null);
  assert.match(canvas.label,/NP TRAMO SIN POTENCIA/);
});

test('Los planes anteriores conservan la rampa y la NP parcial al perder la potencia, sin inventar puestos de comida',async()=>{
  const planCode=route(), plan=decodeRacePlan(planCode);
  const profile=[0,1,4,10,20,0,...Array(18).fill(0)];
  const displayCode=encodeDisplay(plan,{edge63,fields:[1,2]},profile,[{type:'W',d:4550}],null,[],[{type:'R',d:4550}]);
  const canvas=screen(), edge=await createEdge850(canvas,{planCode,displayCode,effort:'gap'});
  const {editableSlots}=edge.render(0);
  assert.deepEqual(editableSlots.map(p=>[p.y,p.h]),[[103,85],[103,85],[188,78],[188,78],[459,29],[459,29]]);
  for (const c of ['#299d61','#e2b528','#ef7924','#dc3247']) assert.ok(canvas.fills.has(c),c);
  assert.match(canvas.label,/PARADA 4,6 km/);
  assert.doesNotMatch(canvas.label,/AVITUALL\./);
  assert.ok(canvas.circles.some(([, ,r,c])=>r===7.5 && c==='#c099ff'));
  edge.render(350);
  assert.match(canvas.label,/NP TRAMO P\./);
  assert.ok(canvas.points.every(p=>p.every(Number.isFinite)));
  edge.render(260);
  assert.doesNotMatch(canvas.label,/NP TRAMO P\./);
});

test('El perfil extenso interpola los límites, mantiene los puestos y recoloca las tomas coincidentes',async()=>{
  assert.deepEqual(profileWindow(75000,28500),{start:24500,end:44500});
  assert.deepEqual(profileWindow(75000,70000),{start:55000,end:75000});
  assert.deepEqual(profileWindow(75000,0,true),{start:0,end:75000});
  assert.equal(profileHeight([0,24,16],100,75),20);
  const planCode=route(75000,7500), plan=decodeRacePlan(planCode);
  const profile=Array.from({length:192},(_,i)=>i%36);
  const displayCode=encodeDisplay(plan,{edge63,fields:[0,0]},profile,[{type:'F',d:40810},{type:'H',d:40810}],null,[],[{type:'U',d:40810},{type:'R',d:40810}]);
  const canvas=screen(), edge=await createEdge850(canvas,{planCode,displayCode});
  edge.render(2850);
  assert.match(canvas.label,/24,5 44,5 km/);
  // El círculo del ciclista tiene el mismo radio interior que las marcas.
  const icons=canvas.circles.filter(([x, ,r,c])=>x>200&&r===7.5 && c!=='#060a10');
  assert.equal(icons.length,3);
  assert.equal(new Set(icons.map(([x])=>x)).size,3);
  assert.equal(new Set(icons.map(([,y])=>y)).size,1);
  assert.ok(icons.some(([, , ,c])=>c==='#c2ff19'));
  edge.render(4082);
  assert.match(canvas.label,/AVITUALL\. AQUI/);
  edge.render(4085);
  assert.doesNotMatch(canvas.label,/AVITUALL\./);
});

test('Una ruta sin cotas conserva el próximo puesto',async()=>{
  const planCode=route(), plan=decodeRacePlan(planCode);
  const canvas=screen();
  const displayCode=encodeDisplay(plan,{edge63},[],[],null,[],[{type:'U',d:1850}]);
  const edge=await createEdge850(canvas,{planCode,displayCode});
  edge.render(0,{start:true});
  assert.match(canvas.label,/PERFIL NO DISPONIBLE/);
  edge.render(40);
  assert.match(canvas.label,/AVITUALL\. 1,5 km/);
});

test('El plan guardado y la simulación sin TD usan las mismas casillas y el mismo cálculo de desvíos',async()=>{
  const planCode=route(), plan=decodeRacePlan(planCode), canvas=screen();
  for (const displayCode of [encodeDisplay(plan,{},Array(24).fill(1),[]), '']) {
    const edge=await createEdge850(canvas,{planCode,displayCode,effort:'fixed',watts:207});
    assert.equal(edge.render(65).segmentNP,207);
    assert.match(canvas.label,/PLAN TRAMO .*VEL\. MEDIA .*NP TRAMO 207 W/);
    edge.render(75,{signal:'off'});
    assert.equal(edge.render(87).detourSeconds,12);
    assert.match(canvas.label,/RUTA RECUPERADA 0:00:12 FUERA/);
    assert.ok(canvas.points.every(p=>p.every(Number.isFinite)));
  }
});

test('Fuera de trayecto se estima el plan, se suman varios desvíos y se recupera la subida',async()=>{
  const canvas=screen(), edge=await createEdge850(canvas,{demo:true});
  const off={signal:'off'},lost={signal:'lost'};
  edge.render(190);
  assert.match(canvas.label,/NP SUBIDA/);
  assert.equal(edge.render(190,off).detourSeconds,0);
  assert.equal(edge.render(191,off).detourSeconds,0);
  assert.equal(edge.render(192,off).detourSeconds,2);
  assert.match(canvas.label,/FUERA DE RUTA 0:00:02 REVISA EL MAPA VUELVE AL TRAYECTO/);
  assert.doesNotMatch(canvas.label,/NP SUBIDA/);
  assert.equal(edge.render(200).detourSeconds,10);
  assert.match(canvas.label,/RUTA RECUPERADA 0:00:10 FUERA/);
  assert.match(canvas.label,/NP SUBIDA/);
  assert.equal(edge.render(201,lost).detourSeconds,10);
  assert.equal(edge.render(230,lost).detourSeconds,10);
  assert.equal(edge.render(231,off).detourSeconds,10);
  assert.equal(edge.render(270,off).detourSeconds,49);
  assert.equal(edge.render(189).detourSeconds,0);
  assert.doesNotMatch(canvas.label,/DESVIO/);
});

test('El pitido del FIT conserva el perfil y la próxima toma en marcha',async()=>{
  const planCode=route(), plan=decodeRacePlan(planCode);
  const displayCode=encodeDisplay(plan,{edge63:{...edge63,fitAlerts:true}},Array(24).fill(5),[{type:'F',d:3200}]);
  const canvas=screen(), edge=await createEdge850(canvas,{planCode,displayCode});
  edge.render(0,{start:true});
  assert.match(canvas.label,/COMIDA/);
  canvas.circles.length=0;
  edge.render(150);
  assert.match(canvas.label,/COMIDA 1,7 km/);
  assert.ok(canvas.circles.some(([, ,r,c])=>r===7.5 && c==='#ffaf24'));
});

test('El aviso por tiempo usa el reloj de marcha durante el desvío sin cancelar la próxima toma',async()=>{
  const planCode=route(), plan=decodeRacePlan(planCode);
  const work={mode:'time',count:2,budget:0,firstKj:130,everyKj:200,firstMin:10,everyMin:15,backupMin:40,
    samples:[{d:0,kj:0},{d:plan.distance,kj:460}]};
  const portions=[{kind:'gel',grams:30},{kind:'solid',grams:50}];
  const displayCode=encodeDisplay(plan,{edge63},Array(24).fill(10),[],work,[],[],portions);
  const canvas=screen(), edge=await createEdge850(canvas,{planCode,displayCode,speed:30});
  edge.render(0,{start:true});
  assert.match(canvas.label,/GEL 30 g/);
  edge.render(590,{signal:'off'});
  const frame=edge.render(600,{signal:'off'});
  assert.equal(frame.alerts.length,1);
  assert.equal(frame.alerts[0].reason,'time');
  assert.match(canvas.label,/FUERA DE RUTA/);
  assert.doesNotMatch(canvas.label,/GEL 30 g AHORA/);
  edge.render(610);
  assert.match(canvas.label,/RUTA RECUPERADA/);
  edge.render(620);
  assert.match(canvas.label,/GEL 30 g AHORA/);
  edge.render(710);
  assert.match(canvas.label,/SOLIDO 50 g/);
  assert.equal(edge.advanceToAlert(),1500);
});
