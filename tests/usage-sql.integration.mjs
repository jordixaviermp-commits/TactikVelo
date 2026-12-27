// Ejecutar con @electric-sql/pglite instalado solo para pruebas locales.
import assert from 'node:assert/strict';
import {PGlite} from '@electric-sql/pglite';
import {readFileSync} from 'node:fs';
const db=new PGlite();
const sql=text=>db.exec(text);
const read=async q=>(await db.query(q)).rows[0].value;
const rpc=(name,args='')=>read('select public.tactikvelo_usage_'+name+'_v1('+args+') as value');
const owner='10000000-0000-4000-8000-000000000001', other='10000000-0000-4000-8000-000000000002';
const sign=uid=>sql("reset role; set role authenticated; set request.jwt.claim.sub='"+uid+"';");
try{
  await sql(`create role anon; create role authenticated;
    create schema auth; create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz,
      is_anonymous boolean,deleted_at timestamptz,banned_until timestamptz);
    create function auth.uid() returns uuid language sql as $$ select current_setting('request.jwt.claim.sub',true)::uuid $$;
    create function auth.jwt() returns jsonb language sql as $$ select '{}'::jsonb $$;
    insert into auth.users values ('${owner}','owner@example.invalid',null,false),('${other}','b@example.invalid',now(),false);`);
  for(const name of ['20261227105420_tactikvelo_edge_sync_v1','20261227173904_tactikvelo_private_usage_v1']){
    await sql(readFileSync(new URL('../supabase/migrations/'+name+'.sql',import.meta.url),'utf8'));
  }
  await sql("update tactikvelo_usage.settings set owner_email='owner@example.invalid'; set role anon;");
  await assert.rejects(rpc('report','false'),/permission denied/);
  await assert.rejects(sql('select * from tactikvelo_usage.settings'),/permission denied/);
  await assert.rejects(rpc('event',"'garmin','demo'"));
  await sql(`set request.headers='{"origin":"https://tactikvelo.pages.dev"}'`);
  await assert.rejects(rpc('event',"'servicio','envio'"));
  await assert.rejects(rpc('event',"'garmin','gps'"));
  await rpc('event',"'garmin','visita'");
  await rpc('event',"'garmin','visita'");
  await sign(other);
  assert.equal(await rpc('report','true'),false);
  await assert.rejects(rpc('report','false'),/insufficient_privilege|permission denied/);
  await assert.rejects(sql('select * from tactikvelo_usage.daily'),/permission denied/);
  await assert.rejects(sql("update tactikvelo_usage.settings set owner_email='b@example.invalid'"));
  await sign(owner);
  assert.equal(await rpc('report','true'),false);
  await sql("reset role; update auth.users set email_confirmed_at=now() where id='"+owner+"';");
  await sign(owner);
  assert.equal(await rpc('report','true'),true);
  const token='abcd'.repeat(8);
  const edge=(action,rev='null',key='null',pair='null,null')=>read("select public.tactikvelo_edge_web_v1('"+action+"',"+rev+","+key+","+pair+") as value");
  const link=await edge('link','null',"'"+token+"'");
  const sent=await edge('send',"'"+link.version+"'",'null',"'TV1C0SAIO12SLS0000000000000000RS005K0000001JK00FA00000EBN','TD1EBN12D0J0000SZ1'");
  assert.equal(sent.state,'pending');
  assert.equal((await rpc('report','false')).pending,1);
  await sql('reset role;set role anon;');
  for(let i=0;i<2;i++)assert.equal((await read("select public.tactikvelo_edge_pull_v1('"+token+"','"+sent.version+"') as value")).state,'ok');
  await sign(owner);
  const report=await rpc('report','false');
  assert.equal(report.accounts,2);
  assert.equal(report.saved,1);
  assert.equal(report.pending,0);
  assert.deepEqual(Object.fromEntries(report.rows.map(r=>[r.metric,r.total])),{visita:2,alta:1,vinculo:1,envio:1,recibido:1});
  assert.doesNotMatch(JSON.stringify(report),/@|10000000-|abcd|TD1|TV1/);
  console.log('SQL OK · sesión anónima, origen, ACL, cuenta sin verificar, envío, doble ACK y recuentos');
}finally{await db.close();}
