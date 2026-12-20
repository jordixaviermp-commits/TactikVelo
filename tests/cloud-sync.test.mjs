import test from 'node:test';
import assert from 'node:assert/strict';
import {cloudReady,emptyBackup,checkedBackup,makeManifest,mergeCloud,manifestEqual,createCloudClient,CloudChanged} from '../cloud-sync.js';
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
 assert.throws(()=>checkedBackup({...emptyBackup(),extra:'ab'.repeat(4*1024*1024)}),/6 MB/);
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
   if(opts.method==='POST'){if(row)return res({},409);row={...body,generation:crypto.randomUUID()};return res([version(row)],201);}
   if(opts.method==='PATCH'){if(!row||(u.searchParams.get('revision')!=='eq.'+row.revision||u.searchParams.get('generation')!=='eq.'+row.generation))return res([]);row={...row,...body};return res([version(row)]);}
   if(opts.method==='DELETE'){if(!row||(u.searchParams.get('revision')!=='eq.'+row.revision||u.searchParams.get('generation')!=='eq.'+row.generation))return res([]);const rev=version(row);row=null;return res([rev]);}
   throw Error('unexpected');
 }});
 assert.equal(client.who(),null);
 await client.sendCode('a@example.test');assert.equal(requests[0][2].Authorization,undefined);
 await client.verifyCode('a@example.test','123456');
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

test('La configuración de producción apunta exclusivamente al proyecto independiente y sigue desactivada',async()=>{
 const {SUPABASE_SYNC}=await import('../config.js');
 assert.equal(SUPABASE_SYNC.url,'https://tmubzjoozqrkszrailbc.supabase.co');
 assert.match(SUPABASE_SYNC.publishableKey,/^sb_publishable_/);
 assert.equal(cloudReady(SUPABASE_SYNC),false);
});
