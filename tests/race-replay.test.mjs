import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { decodeRacePlan, raceReference } from '../race-plan.js';
import { decodeDisplay, displayTerrainAt } from '../display-studio.js';

const root = new URL('../garmin/race-display/', import.meta.url);
const read = file => readFileSync(new URL(file, root), 'utf8').trim();
const tv = read('ejemplo/plan-TV1.txt');
const td = read('ejemplo/pantalla-TD2.txt');
const td3 = read('ejemplo/pantalla-TD3.txt');

test('Los códigos integrados de la demo son planes válidos de Planner y Display Studio', () => {
  const replay = read('source/RaceReplay.mc');
  assert.ok(replay.includes('"'+tv+'"') && replay.includes('"'+td3+'"'));
  const plan = decodeRacePlan(tv);
  const display = decodeDisplay(td,plan);
  assert.equal(plan.distance,18000);
  assert.equal(plan.total,2160);
  assert.equal(display.profile.length,24);
  assert.equal(display.cues.length,8);
  assert.deepEqual(displayTerrainAt(display.terrain,0),{ascent:670,summits:[3600,8200,14600]});
  assert.deepEqual(displayTerrainAt(display.terrain,8200),{ascent:263,summits:[14600]});
  assert.deepEqual(displayTerrainAt(display.terrain,18000),{ascent:0,summits:[]});
  const stop = plan.rows.findIndex(row => row.stop > 0);
  assert.equal(raceReference(plan,8200,0,stop).t,1094);
  assert.equal(raceReference(plan,8200,90,stop).t,1154);
  assert.deepEqual(display.cues.filter(c=>c.d===8200).map(c=>c.type),['F','W']);
});

const py = ['python3','python'].find(cmd=>spawnSync(cmd,['-c','import sys; assert sys.version_info.major == 3']).status===0);
const cli = fileURLToPath(new URL('build-plan.py', root));
test('Ajustes Garmin configurables y copias USB fijas mantienen separado el modo real', {skip:!py}, () => {
  const check = `
import sys, runpy, tempfile, shutil, xml.etree.ElementTree as ET
from pathlib import Path
src=Path(sys.argv[1]).parent
tool=runpy.run_path(sys.argv[1])
settings='resources/settings/settings.xml'
xml=ET.parse(src/settings)
strings={s.attrib['id'] for s in ET.parse(src/'resources/strings/strings.xml').findall('string')}
for key, default, values in [('raceMode','0',['0','1','2']),('raceScenario','0',['0','1','2']),('replaySpeed','60',['10','30','60','120'])]:
    assert xml.find(f"./properties/property[@id='{key}']").text==default
    setting=xml.find(f"./settings/setting[@propertyKey='@Properties.{key}']")
    entries=setting.findall('./settingConfig/listEntry')
    assert [entry.attrib['value'] for entry in entries]==values
    assert all(name in {'@Strings.'+i for i in strings} for name in [setting.attrib['title']]+[e.text for e in entries])
for mode in ['simulation','demo']:
    with tempfile.TemporaryDirectory() as tmp:
        tmp=Path(tmp)
        for folder in ['resources','source']:
            shutil.copytree(src/folder,tmp/folder)
        if mode=='simulation':
            tv=tool['validate']((src/'ejemplo/plan-TV1.txt').read_text().strip())
            td=tool['validate_display']((src/'ejemplo/pantalla-TD2.txt').read_text().strip(),tv)
            tool['embed_plan'](tmp,tv)
            tool['embed_display'](tmp,td)
        tool['embed_replay'](tmp,mode,'behind',120)
        locked=ET.parse(tmp/settings)
        props={p.attrib['id']:p.text for p in locked.findall('./properties/property')}
        assert props['raceMode']==('1' if mode=='simulation' else '2')
        assert props['raceScenario']=='2' and props['replaySpeed']=='120'
        assert (props['planCode'],props['displayCode'])==((tv,td) if mode=='simulation' else (None,None))
        assert len(locked.findall('./settings/setting'))==(0 if mode=='simulation' else 2)
`;
  const result=spawnSync(py,['-c',check,cli],{encoding:'utf8'});
  assert.equal(result.status,0,result.stderr);
  for(const args of [['--mode','simulation'],['--speed','120'],['--mode','demo','--code','plan.txt'],['--mode','demo','--speed','0']]){
    assert.equal(spawnSync(py,[cli,...args]).status,2);
  }
});

import html from '../tools/race-preview/build.cjs';
import { runInNewContext } from 'node:vm';
import { createHash } from 'node:crypto';

// Ejecuta en un contexto aislado el modelo traducido incluido en el HTML.
// No necesita navegador. La prueba Playwright comprueba también el lienzo.
test('La reproducción portátil mantiene el ritmo, los avisos y la separación de sesiones', () => {
  const js=html.match(/<script>([\s\S]+)<\/script>/)[1];
  assert.ok(html.includes("script-src 'sha256-"+createHash('sha256').update(js).digest('base64')+"'"));
  assert.ok(html.includes("connect-src 'none'"));
  const model=js.slice(0,js.indexOf('const el=id=>'))+
    'return {makeView,settings,Activity};})();';
  const {makeView,settings,Activity}=runInNewContext(model);
  settings.raceMode=0;
  settings.planCode='TV1C0S2SW12KW00000000000000007PS01UO01O000FFK02TO00000X77';
  for(const raceMode of [1,2]) for(const replaySpeed of [10,30,60,120]) for(const raceScenario of [0,1,2]){
    const v=makeView({raceMode,raceScenario,replaySpeed,planCode:raceMode===1?tv:'',displayCode:raceMode===1?td:''});
    const sim=v.replay;
    const sign=[0,-1,1][raceScenario];
    assert.equal(sim.duration,2160+sign*105);
    v.compute({timerState:Activity.TIMER_STATE_OFF});
    assert.equal(sim.second,0);
    sim.tick(v,0);
    sim.tick(v,1000);
    sim.tick(v,1000);
    assert.equal(sim.second,replaySpeed);
    sim.seek(v,599);
    assert.equal(v.normalizedPower(),'--');
    sim.seek(v,600);
    assert.ok(Number(v.normalizedPower())>0);
    const stop=sim.arrivals[5];
    sim.seek(v,stop);
    assert.equal(v.cueDistance(15),'AQUI');
    if (raceMode===1) {
      assert.equal(v.cueDistance(32),'AQUI');
    } else {
      assert.equal(v.cueDistance(13),'AQUI');
      assert.equal(v.cueDistance(27),'AQUI');
      assert.equal(v.cueDistance(32),'--');
    }
    const before=v.delta;
    sim.seek(v,stop+30);
    assert.equal(v.actual,0);
    assert.equal(v.progress,8200);
    assert.equal(v.delta,before);
    sim.seek(v,sim.duration);
    assert.equal(v.finishDelta,sign*105);
    assert.equal(v.progress,18000);
    assert.equal(v.studio.climbsRemaining(v.progress),0);
    v.compute({timerState:Activity.TIMER_STATE_ON,elapsedTime:0,elapsedDistance:0});
    assert.equal(v.plan.id,'X77');
    assert.equal(v.replay,null);
    assert.equal(v.delta,null);
    assert.equal(v.finishTime,null);
    assert.equal(v.npWindows,0);
    assert.equal(v.actual,null);
    assert.equal(v.status,'SIN REFERENCIA');
  }
  assert.equal(makeView({raceMode:1,planCode:''}).plan,null);
  assert.equal(makeView({raceMode:1,planCode:'TV1BAD'}).status,'CODIGO INVALIDO');
  assert.ok(makeView({raceMode:1,displayCode:td}).studioInvalid);
});

test('El campo separa GPS, navegación incompleta, trayecto y salida correcta sin arrancar el reloj', () => {
  const js=html.match(/<script>([\s\S]+)<\/script>/)[1];
  const {makeView,Activity}=runInNewContext(js.slice(0,js.indexOf('const el=id=>'))+'return {makeView,Activity};})();');
  const v=makeView({raceMode:0,planCode:tv,displayCode:td3});
  const info={timerState:Activity.TIMER_STATE_OFF,elapsedTime:0,elapsedDistance:0};
  const expect=(extra,message)=>{
    Object.assign(info,extra);
    v.compute(info);
    assert.equal(v.status,message);
    assert.equal(v.verified,false);
    assert.equal(v.started,false);
  };
  expect({},'ESPERANDO GPS');
  expect({currentLocation:{toDegrees:()=>[0,0]},currentLocationAccuracy:4},'ACTIVA EL TRAYECTO');
  expect({nameOfDestination:'TVXYZ Ruta'},'TRAYECTO DISTINTO');
  expect({nameOfDestination:'TV1O7 Ruta',distanceToDestination:18000},'SIN REFERENCIA');
  expect({offCourseDistance:0,currentLocation:{toDegrees:()=>[1,2]}},'REVISA TRAYECTO');
  expect({currentLocation:{toDegrees:()=>[0,0]}},'PLAN LISTO');
  assert.equal(v.planAverage(v.plan),30);
  assert.equal(v.planAverage({distance:156600,total:18877}).toFixed(1),'29.9');
  assert.equal(v.cueDistance(27),'8.2 km');
  v.compute({...info,timerState:Activity.TIMER_STATE_ON});
  assert.ok(v.started && v.verified && v.delta===0 && v.replay===null);
});

test('El mismo TD3 conserva tres avisos simultáneos en Planner, en el campo y en la compilación USB', {skip:!py}, () => {
  const config=decodeDisplay(td3,decodeRacePlan(tv));
  assert.deepEqual(config.cues.filter(c=>c.d===8200).map(c=>c.type).sort(),['D','F','R']);
  const js=html.match(/<script>([\s\S]+)<\/script>/)[1];
  const {makeView}=runInNewContext(js.slice(0,js.indexOf('const el=id=>'))+'return {makeView};})();');
  const v=makeView({raceMode:1,raceScenario:0,planCode:tv,displayCode:td3});
  assert.equal(v.studio.splitWater,true);
  v.replay.seek(v,1094);
  for(const kind of [13,15,27])assert.equal(v.cueDistance(kind),'AQUI');
  assert.equal(v.cueDistance(32),'--');
  const check=spawnSync(py,[cli,'--check-only','--code',fileURLToPath(new URL('ejemplo/plan-TV1.txt',root)),'--display',fileURLToPath(new URL('ejemplo/pantalla-TD3.txt',root))],{encoding:'utf8'});
  assert.equal(check.status,0,check.stderr);
});
