// Los ajustes del ciclista viajan en el archivo y en la nube (servidor simulado).
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {launch,root} from './detalle.mjs';
import {extname,resolve} from 'node:path';
const T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.gpx':'application/xml'};
const O='http://localhost/TactikVelo/',CLOUD='https://tvtest.supabase.co',UID='aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee';
const mio={id:'mio-a',name:'Gel "casero"',abbr:'GelCas',kind:'gel',hc:45,na:120,caf:0,ml:0};
const DATA={'tv-despensa':{edits:{gel:{hc:40}},own:[mio],on:{gel:true,'mio-a':true}},'tv-horatipo':{slots:[{min:20,items:[{id:'mio-a',n:1}]}],terrain:false},'tv-sudor-ml':'high','tv-equipo-base':{hidden:['bomba']},
  'tv-rider-garage-v1':{rider:{ftp:245,mass:68},bikes:[{id:'b-1',name:'Mi bici',profile:'gravel',subtype:'Aventura',mass:9,ftp:null,tires:'40" sin cámara'}],defaultId:'b-1'}};
let rider=null,lib=null;
const browser=await launch();
async function device(width,{data={},answer=()=>true}={}){
  const ctx=await browser.newContext({viewport:{width,height:844},serviceWorkers:'block',acceptDownloads:true}),p=await ctx.newPage(),errors=[],asked=[];
  p.setDefaultTimeout(8000);p.on('pageerror',e=>errors.push(e.message));
  p.on('dialog',d=>{asked.push(d.message());return answer(d.message())?d.accept():d.dismiss()});
  await p.route('**/*',async r=>{
    const q=r.request(),u=new URL(q.url()),m=q.method();
    if(u.origin==='http://localhost'){
      const f=u.pathname.replace('/TactikVelo/','')||'index.html';
      if(f==='config.js')return r.fulfill({contentType:T['.js'],body:`export const PACING_URL=null,GARMIN_STORE_ID=null,SUPABASE_SYNC={url:'${CLOUD}',publishableKey:'sb_publishable_fixture',revisionGuard:'v1',enabled:true};`});
      try{return r.fulfill({contentType:T[extname(f)]||'application/octet-stream',body:await readFile(resolve(root,f))})}catch{return r.fulfill({status:404,body:''})}
    }
    if(u.origin!==CLOUD)return r.abort();
    const say=(status,b)=>r.fulfill({status,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*,authorization,apikey,content-type,prefer','access-control-allow-methods':'*'},contentType:'application/json',body:JSON.stringify(b)});
    if(m==='OPTIONS')return say(200,{});
    if(u.pathname==='/auth/v1/otp')return say(200,{});
    if(u.pathname==='/auth/v1/verify')return say(200,{user:{id:UID,email:'fixture@example.test'},access_token:'a',refresh_token:'r',expires_in:3600});
    if(u.pathname.endsWith('/tactikvelo_beta_members'))return say(200,[{owner:UID}]);
    const body=m==='POST'||m==='PATCH'?q.postDataJSON():null;
    if(u.pathname.endsWith('/tactikvelo_rider_v1')){
      if(m==='GET')return say(200,rider?[rider]:[]);
      if(m==='POST'){if(rider)return say(409,{});rider={revision:body.revision,garage:body.garage};return say(201,[{revision:body.revision}])}
      if(!rider||u.searchParams.get('revision')!=='eq.'+rider.revision)return say(200,[]);
      if(m==='PATCH'){rider={revision:body.revision,garage:body.garage};return say(200,[{revision:body.revision}])}
      const old=rider;rider=null;return say(200,[{revision:old.revision}]);
    }
    if(u.pathname.includes('/rpc/tactikvelo_sync_write')){lib={revision:(lib?.revision||0)+1,generation:lib?.generation||crypto.randomUUID(),snapshot:body.p_snapshot||body.snapshot,updated_at:new Date().toISOString()};return say(200,[{revision:lib.revision,generation:lib.generation}])}
    if(u.pathname.endsWith('/tactikvelo_sync_v1'))return say(200,m==='GET'&&lib?[u.searchParams.get('select')==='revision,generation'?{revision:lib.revision,generation:lib.generation}:lib]:[]);
    return say(401,{});
  });
  await p.goto(O);await p.evaluate(o=>{for(const[k,v]of Object.entries(o))localStorage.setItem(k,JSON.stringify(v))},data);await p.reload();
  const read=k=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),k),set=(k,v)=>p.evaluate(([k,v])=>v===null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v)),[k,v]);
  const login=async()=>{await p.evaluate(()=>document.querySelector('#accountbtn, [data-act="account"], [data-act="cloud-open"]')?.click());await p.locator('#cloud-mail').fill('fixture@example.test');await p.locator('[data-act="cloud-code"]').click();await p.locator('#cloud-otp').fill('01234567');await p.locator('[data-act="cloud-verify"]').click();await p.locator('[data-act="cloud-sync"]').waitFor()};
  const sync=async()=>{await p.locator('[data-act="cloud-sync"]:enabled').click();await p.locator('[data-act="cloud-sync"]:enabled').waitFor();return p.locator('#dialog [role=status]').innerText()};
  return {p,ctx,errors,asked,read,set,login,sync};
}
async function file(){
  const a=await device(390,{data:DATA});await a.p.locator('[data-act="recent"]').click();await a.p.locator('.library-backup summary').click();
  const wait=a.p.waitForEvent('download');await a.p.locator('[data-act="backup-export"]').click();const buffer=await readFile(await(await wait).path());
  const put=async d=>{await d.p.locator('[data-act="recent"]').click();await d.p.locator('#backup-file').setInputFiles({name:'copia.json',mimeType:'application/json',buffer});await d.p.getByText('Importadas 0 rutas',{exact:false}).waitFor()};
  // Dispositivo nuevo: llega todo y no pregunta nada.
  const b=await device(320);await put(b);for(const[k,v]of Object.entries(DATA))assert.deepEqual(await b.read(k),v,k);assert.deepEqual(b.asked,[]);
  // Con otros valores: pregunta; al cancelar manda lo de aquí, pero los alimentos propios se suman.
  const mine={'tv-despensa':{edits:{gel:{hc:22}}},'tv-sudor-ml':'low'},c=await device(1280,{data:mine,answer:()=>false});await put(c);
  assert.equal(c.asked.length,1);assert.match(c.asked[0],/Despensa, Sudoración/);const kept=await c.read('tv-despensa');assert.equal(kept.edits.gel.hc,22);assert.equal(kept.own[0].id,'mio-a');assert.equal(await c.read('tv-sudor-ml'),'low');assert.deepEqual(await c.read('tv-horatipo'),DATA['tv-horatipo']);
  const d=await device(390,{data:mine});await put(d);assert.equal((await d.read('tv-despensa')).edits.gel.hc,40);assert.equal(await d.read('tv-sudor-ml'),'high');
  for(const x of [a,b,c,d]){assert.deepEqual(x.errors,[]);await x.ctx.close()}
  console.log('Archivo: bien');
}
async function cloud(){
  // Sin el permiso nuevo no sale nada de comida ni sudoración.
  let ok=false;const a=await device(390,{data:DATA,answer:m=>ok||!/despensa/.test(m)});await a.login();await a.sync();
  assert.equal(rider.garage.rider.ftp,245);assert.equal(rider.garage.settings,undefined,'sin permiso no se envía');assert.ok(a.asked.some(m=>/despensa/.test(m)));
  ok=true;await a.sync();assert.equal(rider.garage.settings.pantry.own[0].id,'mio-a');
  const b=await device(320);await b.login();await b.sync();for(const k of ['tv-despensa','tv-horatipo','tv-sudor-ml','tv-equipo-base'])assert.deepEqual(await b.read(k),DATA[k],k);
  // Cada uno cambia una cosa distinta: se combinan sin preguntar.
  await a.set('tv-sudor','low');await a.sync();await b.set('tv-horatipo',null);await b.sync();await a.sync();
  assert.equal(await b.read('tv-sudor'),'low');assert.equal(await a.read('tv-horatipo'),null);
  // Una versión antigua reescribe el perfil sin los ajustes: no se pierden.
  {const {settings,...g}=rider.garage;rider={revision:crypto.randomUUID(),garage:{...g,rider:{...g.rider,ftp:260}}}}
  await a.sync();assert.equal((await a.read('tv-rider-garage-v1')).rider.ftp,260);assert.deepEqual(await a.read('tv-despensa'),DATA['tv-despensa']);assert.equal(rider.garage.settings.sweatMl,'high');
  // El mismo ajuste en los dos: se elige, y dice cuál es.
  await b.sync();await a.set('tv-sudor','high');await a.sync();await b.set('tv-sudor',null);const status=await b.sync();assert.match(status,/Sal del sudor/);assert.match(await b.p.locator('.cloud-conflict').innerText(),/Sal del sudor/);assert.equal(await b.read('tv-sudor'),null);
  await b.p.locator('[data-act="cloud-profile-remote"]').click();await b.p.waitForFunction(()=>localStorage.getItem('tv-sudor')==='"high"');
  for(const x of [a,b]){assert.deepEqual(x.errors,[]);await x.ctx.close()}
  console.log('Nube: bien');
}
try{await Promise.all([file(),cloud()])}finally{await browser.close()}
