// Offline, synthetic-only scenario. No credentials, fetch or production traffic.
import { checkedBackup, cloudUsage, emptyBackup, makeManifest, makeCloudDelta } from '../cloud-sync.js';
import { pathToFileURL } from 'node:url';
const generation='00000000-0000-4000-8000-000000000001';
const number=(n,min,max,label)=>{if(!Number.isSafeInteger(n)||n<min||n>max)throw new Error(`${label}: entero entre ${min} y ${max}`);return n;};
export async function estimate({routes=10,points=10000,users=100,edits=8}={}){
  number(routes,1,100,'routes');number(points,2,30000,'points');number(users,1,1000000,'users');number(edits,0,1000,'edits');
  if(routes*points>1000000)throw new Error('Máximo de un millón de puntos por ensayo local.');
  const base=checkedBackup({...emptyBackup(),created:1,routes:Array.from({length:routes},(_,r)=>({id:`route-${r}`,name:`Ruta sintética ${r}`,at:1,pts:Array.from({length:points},(_,i)=>[+(41+r*.001+i*.00001).toFixed(6),+(1+i*.000003).toFixed(6),100+i%300])}))});
  const next=structuredClone(base);next.created=2;next.routes[0].name='Ruta sintética editada';
  const delta=makeCloudDelta({snapshot:next,remoteManifest:await makeManifest(base),manifest:await makeManifest(next)});
  const body={expected_revision:1,expected_generation:generation};
  const bytes=x=>cloudUsage(x).bytes;
  const initial=bytes({...body,expected_revision:null,expected_generation:null,new_snapshot:base});
  const full=bytes({...body,new_snapshot:next});
  const incremental=delta?bytes({...body,delta}):full;
  return {routes,points,users,edits,libraryBytes:bytes(base),initialUploadBytes:initial,fullEditBytes:full,incrementalEditBytes:incremental,usesDelta:!!delta,editSavingPercent:Math.round((1-incremental/full)*10000)/100,scenarioFullUploadBytes:users*(initial+edits*full),scenarioIncrementalUploadBytes:users*(initial+edits*incremental),scenarioRawLibraryBytes:users*bytes(base)};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const args=Object.fromEntries(process.argv.slice(2).map(s=>{const m=/^--(routes|points|users|edits)=(\d+)$/.exec(s);if(!m)throw Error('Usa --routes=N --points=N --users=N --edits=N');return [m[1],Number(m[2])];}));
  console.log(JSON.stringify(await estimate(args),null,2));
}
