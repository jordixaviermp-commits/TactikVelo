import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash,randomUUID} from 'node:crypto';
import {edgeRequest,edgeFingerprint,edgeKey,removeEdgeLink} from '../edge-sync.js';
import {createCloudClient,CloudAuth} from '../cloud-sync.js';
import {SUPABASE_SYNC} from '../config.js';
import {encodeTerrainDisplay} from '../display-studio.js';
import {buildRacePlan} from '../race-plan.js';

const tv='TV1C0SAIO12SLS0000000000000000RS005K0000001JK00FA00000EBN';
const td='TD1EBN12D0J0000SZ1';
const digest=(a,b)=>createHash('sha256').update(a+'.'+b).digest('hex');
const owner=randomUUID(),version=randomUUID(),plan={tv,td};
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');

test('El alta genera una clave de 128 bits y conserva solo la revisión pública en la respuesta',async()=>{
  const keys=new Set(Array.from({length:64},edgeKey));
  assert.equal(keys.size,64);
  for(const key of keys)assert.match(key,/^[a-f0-9]{32}$/);
  const token=edgeKey();
  const client={edge:async(id,body)=>{
    assert.equal(id,owner);
    assert.deepEqual(body,{p_action:'link',p_token:token,p_tv:null,p_td:null,p_expected:null});
    return {state:'linked',version,fingerprint:null,token};
  }};
  const result=await edgeRequest(client,owner,'link',null,{token,...plan});
  assert.deepEqual(result,{state:'linked',version,fingerprint:null});
});

test('El envío valida íntegramente el par antes de contactar con Supabase',async()=>{
  const client={edge:async()=>assert.fail('Un par inválido no debe salir')};
  for(const pair of [{tv,td:td.slice(0,-1)},{tv:tv+'X',td},{tv,td:'TD1X7780D06YJ'}]){
    await assert.rejects(edgeRequest(client,owner,'send',version,pair),err=>err.name!=='AssertionError');
  }
  assert.equal(await edgeFingerprint(tv,td),digest(tv,td));
  const demo=read('garmin/race-display/source/RaceReplay.mc');
  const tv2=demo.match(/demoPlan.*?return "(\w+)"/)[1],td2=demo.match(/demo63.*?return "(\w+)"/)[1];
  assert.equal(await edgeFingerprint(tv2,td2),digest(tv2,td2));
  await assert.rejects(edgeFingerprint(tv,td2));
  const sql=read('supabase/tests/tactikvelo_edge_sync_v1.sql');
  assert.ok(sql.includes(tv)&&sql.includes(td));
});

test('La RPC comprueba el contenido enviado, una nueva revisión y el estado pendiente',async()=>{
  const baseline={state:'pending',version:randomUUID(),fingerprint:digest(tv,td)};
  let response=baseline;
  const client={edge:async(id,body)=>{
    assert.deepEqual(body,{p_action:'send',p_expected:version,p_token:null,p_tv:tv,p_td:td});
    return response;
  }};
  const send=()=>edgeRequest(client,owner,'send',version,{...plan,token:'extra',fit:'extra',route:'extra'});
  assert.deepEqual(await send(),baseline);
  for(const changes of [{state:'saved'},{state:'conflict'},{version},{fingerprint:'0'.repeat(64)},{version:null}]){
    response={...baseline,...changes};
    await assert.rejects(send());
  }
});

test('La máxima longitud de TV1 y el TD se transportan juntos',async()=>{
  const points=Array.from({length:73},(_,i)=>({d:i*1000,lat:42+i*.009,lon:1}));
  const t=Float64Array.from(points,(_,i)=>i*200000+(i%2)*90000);
  const full=buildRacePlan(points,{t,total:t.at(-1)});
  assert.equal(full.code.length,967);
  const profile=Array.from({length:192},(_,i)=>i%36);
  const cues=Array.from({length:122},(_,i)=>({type:i%2?'Q':'H',d:(i+1)*500}));
  const screen=encodeTerrainDisplay(full,{edge63:{relief:200,fitAlerts:true}},profile,cues,
    {gain:500,summits:[12000],samples:[{d:12000,gain:450}]},null,[],[],[]);
  assert.equal(screen.length,837);
  assert.equal(await edgeFingerprint(full.code,screen),digest(full.code,screen));
});

test('El estado y la baja solo usan la sesión correcta, sin clave, ruta ni biblioteca',async()=>{
  const config={url:'https://demo.supabase.co',publishableKey:'sb_publishable_test'};
  const session={id:owner,access:'access-test',refresh:'refresh-test',expiresAt:Date.now()+3600000};
  const calls=[];
  const storage={getItem:()=>JSON.stringify(session),removeItem(){}};
  const client=createCloudClient(config,{storage,fetcher:async(url,opts)=>{
    const params=JSON.parse(opts.body);
    assert.equal(url,config.url+'/rest/v1/rpc/tactikvelo_edge_web_v1');
    assert.equal(opts.headers.Authorization,'Bearer access-test');
    assert.equal(opts.method,'POST');
    assert.equal(opts.cache,'no-store');
    assert.equal(opts.redirect,'error');
    calls.push(params);
    return Response.json(params.p_action==='status'?{state:'linked',version,fingerprint:null}:
      {state:'unlinked',version:null,fingerprint:null});
  }});
  await assert.rejects(removeEdgeLink(client,randomUUID()),CloudAuth);
  assert.equal(calls.length,0);
  await removeEdgeLink(client,owner);
  assert.deepEqual(calls,['status','unlink'].map(action=>({p_action:action,p_expected:action==='status'?null:version,p_token:null,p_tv:null,p_td:null})));
});

test('El dispositivo usa la RPC de lectura y la misma configuración pública que el Planner',()=>{
  const mc=read('garmin/race-display/source/EdgeSync.mc');
  assert.ok(mc.includes(SUPABASE_SYNC.url+'/rest/v1/rpc/tactikvelo_edge_pull_v1'));
  assert.ok(mc.includes(SUPABASE_SYNC.publishableKey));
  assert.ok(mc.includes('"p_token"=>key,"p_ack"=>revision'));
  assert.ok(!/Authorization|service_role|sb_secret_/i.test(mc));
  assert.match(read('garmin/race-display/manifest.xml'),/iq:uses-permission id="Communications"/);
  assert.ok(read('sw.js').includes("'edge-sync.js'"));
});
