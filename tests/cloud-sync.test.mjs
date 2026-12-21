import test from 'node:test';
import assert from 'node:assert/strict';
import {CLOUD_MAX_BYTES,cloudReady,emptyBackup,checkedBackup,makeManifest,mergeCloud,manifestEqual,createCloudClient,CloudChanged} from '../cloud-sync.js';
const route=(id,name=id)=>({id,name,at:1,pts:[[41,1,100],[41.01,1,105]]});
const snap=(routes=[],strategies=[])=>({...emptyBackup(),routes,strategies});
const strategy=id=>({id,stage:'plan',start:1,pace:{profile:'road_endurance'},wps:[]});
test('Nube optativa: no admite claves secretas ni dominios arbitrarios',()=>{
 assert.equal(cloudReady(null),false);
 assert.equal(cloudReady({url:'https://demo.supabase.co',publishableKey:'sb_publishable_x',enabled:false}),false);
 assert.equal(cloudReady({url:'https://demo.supabase.co',publishableKey:'sb_secret_x'}),false);
 assert.equal(cloudReady({url:'https://demo.supabase.co.evil.example',publishableKey:'sb_publishable_x'}),false);
 assert.equal(cloudReady({url:'https://demo.supabase.co',publishableKey:'sb_publishable_x'}),true);
});
test('Primera sincronización combina rutas de ambos dispositivos y mantiene su estrategia',async()=>{
 const a=snap([route('a')],[strategy('a')]),b=snap([route('b')],[strategy('b')]);
 const m=await mergeCloud({},a,b);
 assert.deepEqual(m.snapshot.routes.map(r=>r.id).sort(),['a','b']);
 assert.equal(m.snapshot.strategies.length,2);
 assert.equal(m.conflicts.length,0);
});
test('Cambios independientes se combinan y un borrado conocido se propaga',async()=>{
 const base=snap([route('a'),route('b'),route('c')],[strategy('a'),strategy('b'),strategy('c')]);
 const m=await mergeCloud(await makeManifest(base),snap([route('a','Nueva A'),route('b')],[strategy('a'),strategy('b')]),snap([route('a'),route('b','Nueva B'),route('c')],[strategy('a'),strategy('b'),strategy('c')]));
 assert.deepEqual(m.snapshot.routes.map(r=>r.name).sort(),['Nueva A','Nueva B']);
 assert.deepEqual(m.snapshot.strategies.map(p=>p.id).sort(),['a','b']);
});
test('Ediciones incompatibles o eliminación frente a edición no sustituyen datos automáticamente',async()=>{
 const base=snap([route('a'),route('b')],[strategy('a'),strategy('b')]), hashes=await makeManifest(base);
 const a=snap([route('a','Local'),route('b'),route('c')],[strategy('a'),strategy('b')]);
 const b=snap([route('a','Nube'),route('b','nueva b')],[strategy('a'),strategy('b')]);
 const conflict=await mergeCloud(hashes,a,b);
 assert.equal(conflict.snapshot,undefined);assert.equal(conflict.conflicts.length,1);
 const result=await mergeCloud(hashes,a,b,{prefer:'local'});
 assert.deepEqual(result.snapshot.routes.map(r=>r.name).sort(),['Local','c','nueva b']);
 const deletion=await mergeCloud(hashes,snap([route('b')],[strategy('b')]),b);
 assert.equal(deletion.conflicts[0].deletedLocal,true);
});
test('Reapertura de una ruta y cálculos derivados no provocan conflicto',async()=>{
 const a=snap([route('a')],[strategy('a')]),b=structuredClone(a);
 b.routes[0].at=25;b.strategies[0].summary={total:100};b.strategies[0].open={mapa:true};
 assert.ok(manifestEqual(await makeManifest(a),await makeManifest(b)));
});
test('Se rechazan copias inválidas o fuera del límite',()=>{
 assert.throws(()=>checkedBackup({...emptyBackup(),routes:[{id:'a',name:'x',at:1,pts:[]}]}));
 assert.throws(()=>checkedBackup({...emptyBackup(),extra:'x'.repeat(CLOUD_MAX_BYTES)}),/48 MB/);
});
test('Auth por OTP, sesión, revisión optimista, revocación y separación de credenciales',async()=>{
 const id='12345678-1234-1234-1234-123456789abc',config={url:'https://demo.supabase.co',publishableKey:'sb_publishable_fixture'};
 const mem=new Map(),storage={getItem:k=>mem.get(k),setItem:(k,v)=>mem.set(k,v),removeItem:k=>mem.delete(k)};
 let row=null,at=1000,requests=[];
 const version=r=>({revision:r.revision,generation:r.generation});
 const client=createCloudClient(config,{storage,now:()=>at,fetcher:async(url,opts)=>{
   const u=new URL(url),body=opts.body?JSON.parse(opts.body):null;requests.push([u.pathname,opts.method,opts.headers,body]);
   assert.equal(opts.headers.apikey,config.publishableKey);assert.equal(opts.redirect,'error');
   const res=(b,status=200)=>new Response(b===null?null:JSON.stringify(b),{status,headers:{'Content-Type':'application/json'}});
   if(u.pathname.endsWith('/otp'))return res({});
   if(u.pathname.endsWith('/verify'))return res({user:{id,email:'a@example.test'},access_token:'access',refresh_token:'refresh',expires_in:100});
   if(u.pathname.endsWith('/token'))return res({user:{id},access_token:'access2',refresh_token:'refresh2',expires_in:3600});
   if(u.pathname.endsWith('/logout'))return res(null,204);
   assert.match(opts.headers.Authorization,/^Bearer access/);
   if(opts.method==='GET')return res(row?[row]:[]);
   if(u.pathname.endsWith('/rpc/tactikvelo_sync_write_v2')){
     assert.equal(opts.method,'POST');
     if(body.expected_revision===null&&body.expected_generation===null){
       if(row)return res([]);row={owner:id,revision:1,generation:crypto.randomUUID(),snapshot:body.new_snapshot};return res([version(row)]);
     }
     if(!row||row.revision!==body.expected_revision||row.generation!==body.expected_generation)return res([]);
     row={...row,revision:row.revision+1,snapshot:body.new_snapshot};return res([version(row)]);
   }
   if(opts.method==='DELETE'){if(!row||(u.searchParams.get('revision')!=='eq.'+row.revision||u.searchParams.get('generation')!=='eq.'+row.generation))return res([]);const rev=version(row);row=null;return res([rev]);}
   throw Error('unexpected');
 }});
 assert.equal(client.who(),null);
 await client.sendCode('a@example.test');assert.equal(requests[0][2].Authorization,undefined);
 await client.verifyCode('a@example.test','123456');
 assert.equal(requests.at(-1)[3].token,'123456');
 await client.verifyCode('a@example.test','01234567');
 assert.equal(requests.at(-1)[3].token,'01234567','El código de ocho cifras conserva el cero inicial');
 const n=requests.length;
 for(const invalid of ['12345','01234567890','1234abcd'])await assert.rejects(client.verifyCode('a@example.test',invalid),/código numérico completo/);
 assert.equal(requests.length,n,'Los formatos inválidos se rechazan localmente');
 assert.equal(client.who().id,id);assert.equal(await client.peek(),null);
 const data=snap([route('a')]), first=await client.write(null,data);assert.equal(first.revision,1);
 assert.equal((await client.read()).snapshot.routes.length,1);
 await assert.rejects(client.write(null,data),CloudChanged);
 const second=await client.write(first,data);assert.equal(second.revision,2);
 await assert.rejects(client.write(first,data),CloudChanged);
 at+=100000;assert.deepEqual(await client.peek(),second);assert.ok(requests.some(r=>r[0].endsWith('/token')));
 await client.erase(second);assert.equal(await client.read(),null);
 const recreated=await client.write(null,data);assert.equal(recreated.revision,first.revision);assert.notEqual(recreated.generation,first.generation);
 await assert.rejects(client.write(first,data),CloudChanged);await assert.rejects(client.erase(first),CloudChanged);await client.erase(recreated);
 await client.logout();assert.equal(client.who(),null);assert.equal(mem.size,0);
 const sent=requests.filter(r=>r[0].startsWith('/rest')).map(r=>r[3]).filter(Boolean);
 assert.ok(sent.every(b=>!JSON.stringify(b).includes('refresh')));
});

test('La configuración de producción apunta exclusivamente al proyecto independiente y limita la beta a las cuentas autorizadas',async()=>{
 const {SUPABASE_SYNC}=await import('../config.js');
 assert.equal(SUPABASE_SYNC.url,'https://tmubzjoozqrkszrailbc.supabase.co');
 assert.match(SUPABASE_SYNC.publishableKey,/^sb_publishable_/);
 assert.equal(cloudReady(SUPABASE_SYNC),true);
 assert.equal(SUPABASE_SYNC.beta,true);
 assert.notEqual(SUPABASE_SYNC.pilot,true);
});

test('piloto bloquea cuentas nuevas y copias ajenas antes de modificar la nube',async()=>{
 const id='12345678-1234-1234-1234-123456789abc',config={url:'https://demo.supabase.co',publishableKey:'sb_publishable_fixture',pilot:true};
 const requests=[];
 const c=createCloudClient(config,{storage:null,fetcher:async(url,opts)=>{
   const path=new URL(url).pathname,body=opts.body?JSON.parse(opts.body):null;requests.push({path,body});
   if(path.endsWith('/otp'))return new Response('{}');
   if(path.endsWith('/verify')||path.endsWith('/token'))return new Response(JSON.stringify({user:{id,email:'fixture@example.test'},access_token:'access',refresh_token:'refresh',expires_in:3600}));
   return new Response(JSON.stringify([{revision:1,generation:id,snapshot:snap([route('personal')])}]));
 }});
 await c.sendCode('fixture@example.test');assert.equal(requests.at(-1).body.create_user,false);
 await c.verifyCode('fixture@example.test','01234567');await c.renewSession();
 assert.equal(requests.at(-1).path,'/auth/v1/token');
 const count=requests.length;
 await assert.rejects(c.write(null,snap([route('personal')])),/no es del piloto/);
 assert.equal(requests.length,count);
 await assert.rejects(c.read(),/no es del piloto/);
 await assert.rejects(c.erase({revision:1,generation:id}),/no es del piloto/);
});


test('Beta privada: no registra usuarios y no autentica la sesión local sin membresía',async()=>{
 const id='12345678-1234-1234-1234-123456789abc',config={url:'https://demo.supabase.co',publishableKey:'sb_publishable_fixture',beta:true};
 const requests=[];let allowed=false;
 const c=createCloudClient(config,{storage:null,fetcher:async(url,opts)=>{
   const path=new URL(url).pathname,body=opts.body?JSON.parse(opts.body):null;requests.push({path,body});
   if(path.endsWith('/otp'))return new Response('{}');
   if(path.endsWith('/verify'))return new Response(JSON.stringify({user:{id,email:'fixture@example.test'},access_token:'access',refresh_token:'refresh',expires_in:3600}));
   if(path.endsWith('/tactikvelo_beta_members'))return new Response(JSON.stringify(allowed?[{owner:id}]:[]));
   if(path.endsWith('/tactikvelo_sync_v1'))return new Response('[]');
   throw Error('unexpected');
 }});
 await c.sendCode('fixture@example.test');assert.equal(requests.at(-1).body.create_user,false);
 await assert.rejects(c.verifyCode('fixture@example.test','01234567'),/no está autorizada/);
 assert.equal(c.who(),null);
 allowed=true;await c.verifyCode('fixture@example.test','01234567');assert.equal(c.who().id,id);
 assert.equal(await c.peek(),null);
 allowed=false;await assert.rejects(c.peek(),/no está autorizada/);
 assert.ok(requests.filter(r=>r.path.endsWith('/tactikvelo_sync_v1')).length===1);
});

// Diez rutas de fondo con 30.000 puntos por track y una referencia congelada cada una.
test('Capacidad v54 conserva diez rutas extensas, estrategias y referencias',()=>{
 const snapshot=emptyBackup(), n=30000;
 for(let r=0;r<10;r++){
   const id='fondo-'+r,start=Date.UTC(2026,11,21+r),pts=Array.from({length:n},(_,i)=>[+(41+r*.012+Math.sin(i/810)*.12).toFixed(7),+(1+i*.00006+Math.cos(i/504)*.03).toFixed(7),+(400+Math.sin(i/150)*320).toFixed(1)]);
   const points=pts.map(([lat,lon,es],i)=>({lat,lon,es,d:i*6.123456789}));
   const moving=points.map((_,i)=>i*1212.3456789);
   snapshot.routes.push({id,name:'Fondo '+r,at:start,pts});
   snapshot.strategies.push({...strategy(id),start,wps:[{name:'Fuente',d:60000,type:'water'}]});
   snapshot.plans.push({id:'ref-'+id,routeId:id,name:'Fondo '+r,start,points,moving,base:moving,total:moving.at(-1),pace:{profile:'road_endurance'},stops:[],surfaces:[],climbs:[],watts:points.slice(1).map((_,i)=>200+i%75)});
 }
 const bytes=new TextEncoder().encode(JSON.stringify(snapshot)).length;
 assert.ok(bytes>6*1024*1024&&bytes<CLOUD_MAX_BYTES,bytes+' bytes');
 const validated=checkedBackup(snapshot);
 assert.equal(validated.routes.length,10);assert.equal(validated.strategies.length,10);assert.equal(validated.plans.length,10);
 assert.equal(validated.routes.reduce((sum,r)=>sum+r.pts.length,0),300000);
 assert.deepEqual(validated.routes[9],snapshot.routes[9]);
 console.log('Diez rutas completas: '+(bytes/1024/1024).toFixed(2)+' MiB');
});

 test('Timeout de escritura no confirma ni reintenta una operación ambigua',async()=>{
 const id='12345678-1234-1234-1234-123456789abc',config={url:'https://demo.supabase.co',publishableKey:'sb_publishable_fixture'};
 let writes=0;
 const c=createCloudClient(config,{storage:null,fetcher:async(url,opts)=>{
 const path=new URL(url).pathname;
 if(path.endsWith('/verify'))return new Response(JSON.stringify({user:{id},access_token:'access',refresh_token:'refresh',expires_in:3600}));
 if(path.endsWith('/rpc/tactikvelo_sync_write_v2')){writes++;const body=JSON.parse(opts.body);assert.equal(body.expected_revision,null);assert.equal(body.expected_generation,null);assert.equal(body.new_snapshot.routes[0].id,'a');return new Response(JSON.stringify({code:'57014'}),{status:500});}
 throw Error('unexpected');
 }});
 await c.verifyCode('fixture@example.test','01234567');
 const snapshot=snap([route('a')]);const before=structuredClone(snapshot);
 await assert.rejects(c.write(null,snapshot),/agotó el tiempo de guardado/);
 assert.equal(writes,1);assert.deepEqual(snapshot,before);
 });
