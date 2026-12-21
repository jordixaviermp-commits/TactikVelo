import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeGarage, decideGarageSync } from '../rider-profile.js';
const g=normalizeGarage({rider:{ftp:250,mass:70},bikes:[{id:'b-road',name:'Road',profile:'road_endurance',mass:8}]});
const empty=normalizeGarage(null);
const row={revision:'a',garage:g};
test('new install restores profile and garage; first device uploads legacy data',()=>{
 assert.equal(decideGarageSync(null,row,null).action,'download');
 assert.equal(decideGarageSync(g,null,null).action,'upload');
 assert.equal(decideGarageSync(empty,row,null).action,'download');
});
test('unchanged cloud accepts deliberate local edits and empty garage',()=>{
 assert.equal(decideGarageSync(empty,row,row).action,'upload');
 assert.equal(decideGarageSync(g,{revision:'b',garage:empty},row).action,'download');
});
test('conflicting edits need a deliberate selection; deleted cloud cannot silently reappear',()=>{
 const remote={revision:'b',garage:normalizeGarage({...g,rider:{ftp:280,mass:70}})};
 assert.equal(decideGarageSync(empty,remote,row).action,'conflict');
 assert.equal(decideGarageSync(empty,remote,row,'cloud').action,'download');
 assert.equal(decideGarageSync(empty,remote,row,'local').action,'upload');
 assert.equal(decideGarageSync(g,null,row).action,'conflict');
 assert.equal(decideGarageSync(g,null,row,'local').action,'upload');
});

import {createCloudClient,CloudChanged} from '../cloud-sync.js';
test('private garage REST uses owner and revision guards and supports deletion',async()=>{
 const id='12345678-1234-1234-1234-123456789abc';
 const config={url:'https://demo.supabase.co',publishableKey:'sb_publishable_fixture'};
 const mem=new Map(),storage={getItem:k=>mem.get(k),setItem:(k,v)=>mem.set(k,v),removeItem:k=>mem.delete(k)};
 let row=null;
 const res=(value,status=200)=>new Response(JSON.stringify(value),{status});
 const client=createCloudClient(config,{storage,now:()=>1000,fetcher:async(url,opts)=>{
   const u=new URL(url),body=opts.body?JSON.parse(opts.body):null;
   if(u.pathname.endsWith('/verify'))return res({user:{id},access_token:'access',refresh_token:'refresh',expires_in:3600});
   assert.equal(u.pathname,'/rest/v1/tactikvelo_rider_v1');
   assert.equal(opts.headers.Authorization,'Bearer access');
   if(opts.method==='POST'){
     assert.equal(body.owner,id);
     if(row)return res({},409);
     row=body;return res([{revision:row.revision}]);
   }
   assert.equal(u.searchParams.get('owner'),'eq.'+id);
   if(opts.method==='GET')return res(row?[{revision:row.revision,garage:row.garage}]:[]);
   if(!row||u.searchParams.get('revision')!=='eq.'+row.revision)return res([]);
   if(opts.method==='PATCH'){row={...row,...body};return res([{revision:row.revision}]);}
   if(opts.method==='DELETE'){const old=row;row=null;return res([{revision:old.revision}]);}
   throw Error('unexpected request');
 }});
 await client.verifyCode('a@example.test','123456');
 assert.equal(await client.readGarage(),null);
 const first=await client.writeGarage(null,g);
 assert.deepEqual((await client.readGarage()).garage,g);
 await assert.rejects(client.writeGarage(null,g),CloudChanged);
 const second=await client.writeGarage(first.revision,empty);
 await assert.rejects(client.writeGarage(first.revision,g),CloudChanged);
 await assert.rejects(client.eraseGarage(first.revision),CloudChanged);
 await client.eraseGarage(second.revision);
 assert.equal(await client.readGarage(),null);
});
