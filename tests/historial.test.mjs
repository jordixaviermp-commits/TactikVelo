import test from 'node:test';
import assert from 'node:assert/strict';
import {historyDiff,addHistory,normalizeHistory,historyHtml,lastText,historyPins,HISTORY_MAX} from '../historial.js';
const st=(facts={},points={},shape='1')=>({shape,facts:Object.fromEntries(Object.entries(facts).map(([k,v])=>[k,{name:k,value:v,to:'pace'}])),points});
test('Anota valores, puntos añadidos, quitados y movidos con su km',()=>{
  const a=st({FTP:'250 W'},{food:[{d:10000,label:'Gel'},{d:40000,label:'Barrita'}],stop:[]}),b=st({FTP:'260 W'},{food:[{d:12000,label:'Gel'}],stop:[{d:30000,label:'Bar',to:'x'}]});
  assert.deepEqual(historyDiff(a,b).map(r=>[r.name,r.was,r.now]),[['FTP','250 W','260 W'],['Toma movida','Gel · km 10,0','Gel · km 12,0'],['Toma quitada','Barrita · km 40,0',''],['Parada añadida','','Bar · km 30,0']]);
  // Con otro horario las tomas cambian de km solas: no son cambios del ciclista.
  assert.deepEqual(historyDiff(a,{...st({FTP:'250 W'},{food:[{d:12000,label:'Gel'},{d:43000,label:'Barrita'}],stop:[]}),shape:'2'}),[]);
});
test('Los cambios seguidos sobre lo mismo son uno, y deshacerlos enseguida los borra',()=>{
  const e=(was,now,k='ftp')=>({k,name:'x',was,now});
  let l=addHistory([],[e('250','255')],1e6);l=addHistory(l,[e('255','260')],1e6+5000);
  assert.deepEqual(l.map(r=>[r.was,r.now]),[['250','260']]);
  assert.deepEqual(addHistory(l,[e('260','250')],1e6+9000),[]);
  assert.equal(addHistory(l,[e('260','250')],1e6+9e6).length,2);
  // Añadir y mover: sigue siendo una toma añadida, en su km final. Quitarla enseguida no deja rastro.
  l=addHistory([],[{k:'food:added',name:'Toma añadida',was:'',now:'Gel · km 10,0',d:10000}],1);l=addHistory(l,[{k:'food:moved',name:'Toma movida',was:'Gel · km 10,0',now:'Gel · km 12,0',d:12000}],2);
  assert.deepEqual(l.map(r=>[r.name,r.was,r.now,r.d]),[['Toma añadida','','Gel · km 12,0',12000]]);
  assert.deepEqual(addHistory(l,[{k:'food:missing',name:'Toma quitada',was:'Gel · km 12,0',now:'',d:12000}],3),[]);
  // Dos tomas distintas añadidas a la vez son dos.
  assert.equal(addHistory([],[{k:'food:added',name:'a',was:'',now:'Gel · km 1,0'},{k:'food:added',name:'a',was:'',now:'Gel · km 9,0'}],1).length,2);
  assert.equal(Array.from({length:90}).reduce((l,_,i)=>addHistory(l,[e(''+i,''+(i+1))],i*1e7),[]).length,HISTORY_MAX);
});
test('El texto se limpia y se puede leer por hora y por km',()=>{
  const l=normalizeHistory([{k:'stop:added',at:1e12,name:"Bar 'L\"Alp' <b>",was:'',now:'x',d:30000,to:'f-paradas'},{at:'no'}]);
  assert.equal(l.length,1);assert.doesNotMatch(l[0].name,/['"<>]/);
  const html=historyHtml(l,69600,1e12);assert.match(html,/Por kilómetro/);assert.match(html,/km 30,0 de 69,6/);assert.match(lastText(l,1e12),/km 30,0/);
  assert.match(historyHtml([],1),/se apuntará aquí/);
});
test('En la gráfica solo sale lo que sigue en el plan, donde está ahora',()=>{
  const r=(k,was,now,d)=>({k,at:1,name:k,was,now,d});
  const l=[r('food:added','','Gel · km 10,0',10000),r('food:moved','Gel · km 10,0','Gel · km 20,0',20000),r('stop:added','','Bar · km 30,0',30000),r('stop:missing','Bar · km 30,0','',30000),r('w5000','Los del motor','200 W',5000),r('w5000','200 W','231 W',5000),r('ftp','250 W','260 W')];
  assert.deepEqual(historyPins(l).map(p=>[p.kind,p.d,p.i]),[['food',20000,1],['climb',5000,5]]);
});

test('Volver a los vatios de la intensidad se anota y cierra el cambio',()=>{
  const d=historyDiff(st({watts:'Llano 215'}),st({}));assert.equal(d.length,1);assert.equal(d[0].now,'Los de la intensidad');
  assert.equal(historyDiff(st({}),st({watts:'Llano 215'})).length,0);
});
test('Lo que trae la app al activar la comida no es un cambio del ciclista',()=>{
  const a=st({FTP:'250 W'},{stop:[],food:null,bottle:[]}),b=st({FTP:'250 W',gph:'Los del motor','p-gel':'Lo llevas','p-mio-1':'Lo llevas'},{stop:[],food:null,bottle:[{d:1,label:'x'}]});
  assert.deepEqual(historyDiff(a,b),[]);assert.deepEqual(historyDiff(b,a),[]);
  // Con la comida ya activada, desmarcar un alimento o añadir uno propio sí es suyo.
  const c=st({FTP:'250 W',gph:'Los del motor','p-gel':'No lo llevas','p-mio-1':'Lo llevas','p-mio-2':'Lo llevas'},{stop:[],food:null,bottle:[{d:1,label:'x'}]});
  assert.deepEqual(historyDiff(b,c).map(r=>r.k),['p-gel','p-mio-2']);
  // Y lo que ya se había apuntado mal se limpia al abrir la ruta.
  const row=(k,was,now)=>({k,at:5e11,name:k,was,now});
  assert.deepEqual(normalizeHistory([{k:'new',at:1,name:'n',was:'',now:''},row('p-gel','','No lo llevas'),row('p-mio-1','','Lo llevas'),row('gph','','Los del motor'),row('ftp','250','260'),row('stop:added','','Bar')]).map(r=>r.k),['new','ftp','stop:added']);
});
