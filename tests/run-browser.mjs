// Pruebas de navegador, cada archivo en su propio proceso.
//   node tests/run-browser.mjs        todas
//   node tests/run-browser.mjs 2/4    solo el segundo de cuatro grupos (así las reparte GitHub)
// Un fallo no detiene a las demás: al final se ven todos juntos.
import {spawn} from 'node:child_process';
import {readdir} from 'node:fs/promises';
import {resolve} from 'node:path';

// La más larga va primero para que ocupe un grupo casi entero.
const LONGEST='dashboard.browser.mjs';
// No forman parte de la comprobación automática.
const MANUAL=new Set(['altitud-reabrir','analytics-learning','mtb-osm','roadbook-editable','roadbook-planner'].map(n=>n+'.browser.mjs'));

const [group,groups]=(process.argv[2]||'1/1').split('/').map(Number);
if(!(group>=1&&group<=groups))throw Error('Grupo no válido. Ejemplo: 2/4');
const rest=(await readdir(import.meta.dirname)).filter(f=>f.endsWith('.browser.mjs')&&!MANUAL.has(f)&&f!==LONGEST).sort();
const files=groups===1?[LONGEST,...rest]:group===1?[LONGEST]:rest.filter((_,i)=>i%(groups-1)===group-2);

const run=file=>new Promise(done=>{
  const started=Date.now(),child=spawn(process.execPath,[resolve(import.meta.dirname,file)],{stdio:['ignore','pipe','pipe']});
  let out='';
  for(const s of [child.stdout,child.stderr])s.on('data',d=>{out+=d;});
  child.on('error',e=>done({file,out:String(e),code:1,seconds:0}));
  child.on('close',code=>done({file,out,code,seconds:Math.round((Date.now()-started)/1000)}));
});
const CI=!!process.env.GITHUB_ACTIONS;
const note=(level,title,text)=>console.log(`::${level} title=${title}::`+text.replace(/%/g,'%25').replace(/\r/g,'').replace(/\n/g,'%0A'));

const results=[];
for(const file of files){
  const r=await run(file);
  results.push(r);
  console.log(`${r.code===0?'✔':'✖'} ${file} · ${r.seconds} s\n${r.out}`);
  if(r.code!==0&&CI)note('error',file,r.out.split('\n').slice(-45).map(l=>l.slice(0,300)).join('\n'));
}
const failed=results.filter(r=>r.code!==0);
const summary=results.map(r=>`${r.file.replace('.browser.mjs','')} ${r.seconds} s`).join(' · ');
if(CI)note('notice',`Grupo ${group}`,summary);
console.log(`\n${results.length-failed.length} de ${results.length} archivos bien${failed.length?'. Fallan: '+failed.map(r=>r.file).join(', '):''}\n${summary}`);
process.exitCode=failed.length?1:0;
