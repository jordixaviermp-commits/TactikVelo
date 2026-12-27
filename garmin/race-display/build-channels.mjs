import { parseArgs } from 'node:util';
import { readFileSync, writeFileSync, existsSync, mkdirSync, mkdtempSync, cpSync, copyFileSync, constants } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';

const root = dirname(fileURLToPath(import.meta.url));
const { values: opt } = parseArgs({options:{
  version:{type:'string'}, channel:{type:'string',default:'ambas'},
  sdk:{type:'string'}, key:{type:'string'}, out:{type:'string',default:join(root,'releases')},
  'seven-zip':{type:'string'}, 'prepare-only':{type:'boolean',default:false}
}});
if(!/^\d+(\.\d+){0,2}$/.test(opt.version??'')) throw Error('Indica --version, por ejemplo 56.');
if(!['beta','publica','ambas'].includes(opt.channel)) throw Error('Canal inválido: beta, publica o ambas.');
const config=JSON.parse(readFileSync(join(root,'release-channels.json'),'utf8'));
const base=readFileSync(join(root,'manifest.xml'),'utf8');
function appId(xml){
  const found=xml.match(/<iq:application\b[^>]*\bid="([0-9a-f]{32})"/);
  if(!found) throw Error('ID del manifest no encontrado.');
  return found[1];
}
function sha256(file){return createHash('sha256').update(readFileSync(file)).digest('hex').toUpperCase();}
if(appId(base)!==config.publica.id || config.beta.id===config.publica.id) throw Error('Identidad del manifest o mapa de canales incorrecto.');
const windows=process.platform==='win32';
let compiler,key,seven;
if(!opt['prepare-only']){
  if(!opt.sdk || !opt.key) throw Error('Indica --sdk y --key originales.');
  compiler=join(resolve(opt.sdk),'bin',windows?'monkeyc.bat':'monkeyc');
  key=resolve(opt.key);
  if(!existsSync(compiler)||!existsSync(key)) throw Error('No se encuentra el compilador o la clave de firma.');
  seven=opt['seven-zip']??(windows?join(process.env.ProgramFiles??'C:\\Program Files','7-Zip','7z.exe'):'7z');
}
function run(command,args,env=process.env){
  const result=spawnSync(command,args,{stdio:'inherit',env});
  if(result.error || result.status!==0) throw Error('Fallo del comando: '+command);
}
function compile(staging,candidate){
  const jungle=join(staging,'monkey.jungle');
  if(windows){
    // No interpolar rutas en el comando del shell. Se pasan por variables de entorno.
    run('powershell.exe',['-NoProfile','-NonInteractive','-Command',
      '& $env:TV_COMPILER -f $env:TV_JUNGLE -e -r -w -o $env:TV_OUTPUT -y $env:TV_KEY; exit $LASTEXITCODE'],
      {...process.env,TV_COMPILER:compiler,TV_JUNGLE:jungle,TV_OUTPUT:candidate,TV_KEY:key});
  }else run(compiler,['-f',jungle,'-e','-r','-w','-o',candidate,'-y',key]);
}
const output=resolve(opt.out);
mkdirSync(output,{recursive:true});
const channels=opt.channel==='ambas'?['beta','publica']:[opt.channel];
for(const channel of channels){
  const spec=config[channel];
  if(!/^[0-9a-f]{32}$/.test(spec.id)) throw Error('ID inválido: '+channel);
  const name='TactikVelo-Race-Display-v'+opt.version+'-'+spec.suffix+'.iq';
  const final=join(output,name);
  if(!opt['prepare-only'] && existsSync(final)) throw Error('Ya existe, no se sobrescribe: '+final);
  const staging=mkdtempSync(join(output,'.build-'+opt.version+'-'+channel+'-'));
  for(const item of ['source','classic','source850','assets850','resources','monkey.jungle']){
    cpSync(join(root,item),join(staging,item),{recursive:true});
  }
  const manifest=join(staging,'manifest.xml');
  writeFileSync(manifest,base.replace('id="'+config.publica.id+'"','id="'+spec.id+'"'));
  // El Edge muestra ambos campos por nombre si están instalados a la vez.
  // Sólo la copia de compilación cambia de nombre, igual que el identificador.
  const strings=join(staging,'resources','strings','strings.xml');
  const title='TactikVelo v'+opt.version+(channel==='beta'?' BETA':' Race Display');
  writeFileSync(strings,readFileSync(strings,'utf8').replace(/(<string id="AppName">)[^<]+/, '$1'+title));
  if(appId(readFileSync(manifest,'utf8'))!==spec.id) throw Error('El manifest temporal no corresponde al canal.');
  if(opt['prepare-only']){
    console.log(JSON.stringify({channel,appId:spec.id,manifest,package:final}));
    continue;
  }
  const candidate=join(staging,name);
  compile(staging,candidate);
  const verification=join(staging,'verification');
  mkdirSync(verification);
  run(seven,['t',candidate]);
  run(seven,['e','-y','-o'+verification,candidate,'manifest.xml','dev_key.pub']);
  const actualId=appId(readFileSync(join(verification,'manifest.xml'),'utf8'));
  const actualKey=sha256(join(verification,'dev_key.pub'));
  if(actualId!==spec.id||actualKey!==config.signingPublicKeySha256) throw Error('ID o firma no coincide con '+channel+'. No se entrega.');
  // COPYFILE_EXCL evita sobrescribir incluso si aparece un archivo durante la compilación.
  copyFileSync(candidate,final,constants.COPYFILE_EXCL);
  console.log(JSON.stringify({channel,appId:actualId,package:final,sha256:sha256(final)}));
}
