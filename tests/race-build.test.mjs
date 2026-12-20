import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildRacePlan, raceChecksum } from '../race-plan.js';

const cli = fileURLToPath(new URL('../garmin/race-display/build-plan.py', import.meta.url));
const python = ['python3', 'python'].find(p => spawnSync(p, ['-c', 'import sys; assert sys.version_info.major == 3']).status === 0);
const needsPython = { skip: python ? false : 'Necesita Python 3 para probar la herramienta Garmin' };
const run = args => spawnSync(python, args, { encoding: 'utf8' });
function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'tv plan '));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return { txt: join(dir, 'plan.txt'), out: join(dir, 'salida.prg') };
}
function plan(count = 3, mode = 'central') {
  const points = Array.from({ length: count }, (_, i) => ({ d: i * 100, lat: 41 + i / 1000, lon: 0, es: 0 }));
  const t = Float64Array.from(points, (_, i) => i * 60000 + (i % 2) * 12000);
  return buildRacePlan(points, { t, total: t.at(-1) }, mode);
}

test('Garmin valida los planes web TV1 mínimo y máximo sin SDK y sin volcar el código', needsPython, t => {
  const { txt } = fixture(t);
  for (const [count, mode] of [[2, 'central'], [73, 'slow']]) {
    const p = plan(count, mode);
    assert.equal(p.rows.length, count);
    writeFileSync(txt, '\uFEFF' + p.code + '\r\n');
    const r = run([cli, '--check-only', '--code', txt]);
    assert.equal(r.status, 0, r.stderr);
    assert.equal(r.stdout.trim(), 'TV' + p.id + ' · ' + (mode === 'slow' ? 'conservador' : 'central') + ' · ' + count + ' controles · ' + p.total + ' s');
  }
});

test('Garmin rechaza planes truncados, dañados o con tiempos incoherentes antes de compilar', needsPython, t => {
  const { txt } = fixture(t), code = plan().code;
  const badTime = code.slice(0, 15 + 13 + 8) + 'ZZZ' + code.slice(15 + 13 + 11, -3);
  for (const [value, reason] of [[code.slice(0, -1), /Longitud/], [code.replace('TV1C', 'TV1S'), /integridad/],
    [badTime + raceChecksum(badTime), /Control TV1/], [Buffer.from([255]), /texto/]]) {
    writeFileSync(txt, value);
    const r = run([cli, '--check-only', '--code', txt]);
    assert.equal(r.status, 2);
    assert.match(r.stderr, reason);
    assert.doesNotMatch(r.stderr, /Traceback/);
  }
});

// Interceptar el compilador en memoria. Comprueba el proyecto temporal que se
// entregaría al SDK sin necesitar Garmin, claves de firma ni un dispositivo.
const inspectBuild = `
import sys, subprocess, runpy, xml.etree.ElementTree as ET
from pathlib import Path
from unittest.mock import patch
def inspect(command, cwd, check):
    assert check and command[command.index('-d')+1] == sys.argv[sys.argv.index('--device')+1]
    assert cwd != Path(sys.argv[0]).parent
    assert (cwd/'manifest.xml').is_file() and (cwd/'monkey.jungle').is_file()
    view = (cwd/'source/RaceView.mc').read_text(encoding='utf-8')
    xml = ET.parse(cwd/'resources/settings/settings.xml')
    prop = xml.find("./properties/property[@id='planCode']")
    setting = xml.find("./settings/setting[@propertyKey='@Properties.planCode']")
    if '--code' in sys.argv:
        code = Path(sys.argv[sys.argv.index('--code')+1]).read_text()
        assert prop.text == code and setting is None
        assert '"' + code + '"' in view and 'getValue("planCode")' not in view
    else:
        assert not prop.text and setting is not None and 'getValue("planCode")' in view
    Path(command[command.index('-o')+1]).write_bytes(b'simulado')
sys.argv.pop(0)
sys.argv.extend(['--monkeyc', sys.executable, '--key', sys.argv[0]])
with patch('subprocess.run', side_effect=inspect):
    runpy.run_path(sys.argv[0], run_name='__main__')
`;

test('El piloto prepara el campo con plan fijo o editable, sin sobrescribir una salida anterior', needsPython, t => {
  for (const [device, fixed] of [['edge540',true],['edge850',false],['edge1050',true],['edgeexplore2',false]]) {
    const { txt, out } = fixture(t);
    writeFileSync(txt, plan(73, 'slow').code);
    const args = ['-c', inspectBuild, cli, '--device', device, '--out', out, ...(fixed ? ['--code', txt] : [])];
    assert.ok(!existsSync(out));
    const r = run(args);
    assert.equal(r.status, 0, r.stderr);
    assert.equal(readFileSync(out, 'utf8'), 'simulado');
    writeFileSync(out, 'anterior');
    const repeated = run(args);
    assert.equal(repeated.status, 2);
    assert.match(repeated.stderr, /ya existe/);
    assert.equal(readFileSync(out, 'utf8'), 'anterior');
  }
});

test('La compilación requiere un modelo explícito incluido en el manifiesto', needsPython, t => {
  const { out }=fixture(t);
  const missing=run([cli,'--monkeyc',python,'--key',cli,'--out',out]);
  assert.equal(missing.status,2);
  assert.match(missing.stderr,/--device/);
  const unsupported=run([cli,'--device','edge530','--monkeyc',python,'--key',cli,'--out',out]);
  assert.equal(unsupported.status,2);
  assert.match(unsupported.stderr,/invalid choice/);
  assert.ok(!existsSync(out));
  const help=run([cli,'--help']);
  assert.match(help.stdout,/edge540,edge550,edge840,edge850,edge1040,edge1050,edge1060,edgeexplore2,edgeexplore3,edgeexplore3plus,edgemtb/);
});

test('Race Display evita símbolos matemáticos de API 6.0.3 incompatibles con el mínimo 5.0.0',()=>{
  for (const file of ['RaceView.mc','RacePlan.mc','DisplaySettings.mc','RaceApp.mc']){
    const source=readFileSync(new URL('../garmin/race-display/source/'+file,import.meta.url),'utf8');
    assert.doesNotMatch(source,/\bMath\s*\.\s*(?:max|min|abs)\s*\(/);
  }
  const view=readFileSync(new URL('../garmin/race-display/source/RaceView.mc',import.meta.url),'utf8');
  assert.match(view,/var labelHeight=RaceView\.maxValue\(/);
});
