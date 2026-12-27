import test from 'node:test';
import assert from 'node:assert/strict';
import {buildCourseFit} from '../fit.js';
import {readProjectBackup} from '../logic.js';
import {readStages,stageStart} from '../etapas-archivos.js';

const gpx=(xml,name='Etapa.gpx')=>new File(['<gpx>'+xml+'</gpx>'],name);
const track=(lon,name)=>gpx('<wpt lat="41.01" lon="'+lon+'"><name>Avituallamiento '+name+'</name></wpt>'+
  '<trk><name>XCM del Valle</name><trkseg>'+[41,41.01,41.02].map((lat,i)=>
  '<trkpt lat="'+lat+'" lon="'+lon+'"><ele>'+(100+i*45)+'</ele></trkpt>').join('')+'</trkseg></trk>');
const route='<rte><rtept lat="41" lon="1"/><rtept lat="41.05" lon="1"/></rte>';
const fit=()=>buildCourseFit({name:'Puerto',points:[{lat:41,lon:1,d:0,es:210},{lat:41.02,lon:1,d:2224,es:280}]});

test('Cuatro etapas del mismo nombre mantienen el orden, los recorridos y los puestos de cada archivo',async()=>{
  const files=['Norte','Sur','Este','Oeste'].map((name,i)=>track(1+i,name));
  const stages=await readStages(files);
  assert.equal(new Set(stages.map(r=>r.id)).size,4);
  assert.deepEqual(stages.map(r=>r.pts[0][1]),[1,2,3,4]);
  assert.deepEqual(stages.map(r=>r.wps[0].name),['Avit. Norte','Avit. Sur','Avit. Este','Avit. Oeste']);
  for(const s of stages){
    assert.equal(s.name,'XCM del Valle');
    assert.equal(s.filename,'Etapa.gpx');
    assert.equal(s.routeFormat,'GPX');
    assert.ok(Math.abs(s.km-2.224)<.001);
    assert.equal(s.gain,90);
    assert.equal(s.wps.length,1);
    assert.equal(s.wps[0].type,'oficial');
    assert.equal(s.wps[0].file,true);
    assert.ok(Math.abs(s.wps[0].d-1112)<1);
  }
  const backup={format:'tactikvelo-backup',version:1,routes:stages.map(({id,name,pts})=>({id,name,pts,at:1})),
    strategies:[],plans:[],reports:[],calibration:[]};
  assert.equal(readProjectBackup(JSON.stringify(backup)).routes.length,4);
});

test('FIT entre dos GPX y ruta sin cotas. El título y el fichero tienen límites independientes',async()=>{
  const [a,b,c]=await readStages([gpx(route,'Paseo.GPX'),new File([fit()],'Dia 2.FiT'),gpx(route,'A'.repeat(160)+'.gpx')]);
  assert.equal(a.name,'Paseo');
  assert.equal(a.gain,null);
  assert.deepEqual(a.pts[0],[41,1,null]);
  assert.equal(b.name,'Puerto');
  assert.equal(b.routeFormat,'FIT');
  assert.ok(Math.abs(b.km-2.224)<.001);
  assert.deepEqual(b.wps,[]);
  assert.equal(c.name.length,120);
  assert.equal(c.filename.length,120);
  assert.match(c.filename,/\.gpx$/);
});

test('Un archivo incorrecto invalida el lote y señala su nombre',async()=>{
  const broken=fit();broken[broken.length-1]^=1;
  for(const file of [new File(['<gpx>'+route],'Mala.gpx'),new File([broken],'Mala.fit'),
      new File([fit().slice(0,-4)],'Mala.fit'),new File(['abc'],'Mala.txt'),gpx('','Mala.gpx'),
      gpx(route.replace('41.05','91'),'Mala.gpx'),gpx(route.replace('41.05','41'),'Mala.gpx'),
      gpx(route.replace('<rte>','<rte><rtept lon="3"/>'),'Mala.gpx')]){
    await assert.rejects(readStages([track(1,'Norte'),file,track(2,'Sur')]),/Mala\./);
  }
  await assert.rejects(readStages([gpx('<trkpt lat="41" lon="1"/>'.repeat(60001),'Larga.gpx')]),/Larga\.gpx.*60.000/);
});

test('La hora de salida se mantiene al cambiar de horario y al cruzar el año',()=>{
  const zone=process.env.TZ;
  try{
    process.env.TZ='Europe/Madrid';
    for(const [month,day,duration] of [[2,28,23],[9,24,25],[11,31,24]]){
      const base=new Date(2026,month,day,8,15).getTime();
      assert.equal(stageStart(base,0),base);
      assert.equal(stageStart(base,1)-base,duration*3600000);
      assert.equal(stageStart(base,6),new Date(2026,month,day+6,8,15).getTime());
    }
  }finally{if(zone==null)delete process.env.TZ;else process.env.TZ=zone}
});
