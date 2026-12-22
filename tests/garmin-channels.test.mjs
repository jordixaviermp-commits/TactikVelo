import test from 'node:test';
import { GARMIN_STORE_ID } from '../config.js';
import { storeListing } from '../garmin-transfer.js';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
const path = new URL('../garmin/race-display/',import.meta.url);
test('Garmin mantiene identidades beta y pública verificadas',()=>{
 const channels=JSON.parse(readFileSync(new URL('release-channels.json',path),'utf8'));
 const manifest=readFileSync(new URL('manifest.xml',path),'utf8');
 assert.equal(channels.beta.id,'695a242852eb4ed2b639cc1770ce47ac');
 assert.equal(channels.publica.id,'cabd7dafb68046b9846413fcc0d7c790');
 assert.notEqual(channels.beta.id,channels.publica.id);
 assert.equal(storeListing(GARMIN_STORE_ID),'https://apps.garmin.com/es-ES/apps/f030a7ea-f528-4350-86db-d3f24d58a42a');
 // El UUID de la ficha web no cambia los IDs de compilación/firma.
 assert.notEqual(GARMIN_STORE_ID.replaceAll('-',''),channels.publica.id);
 assert.notEqual(GARMIN_STORE_ID.replaceAll('-',''),channels.beta.id);
 assert.equal(channels.beta.suffix,'BETA');
 assert.equal(channels.publica.suffix,'PUBLICA');
 assert.equal(channels.signingPublicKeySha256,'5CC404D7B06FA0D2F58B1BCF3688F8D59D899B9B44A311DE5AE48FD52982225E');
 assert.match(manifest,new RegExp('<iq:application[^>]*id="'+channels.publica.id+'"'));
});

test('Preparar ambos paquetes no modifica el manifest base',()=>{
 const root=resolve(tmpdir());
 const dir=mkdtempSync(join(root,'tactikvelo-channels-'));
 const base=new URL('manifest.xml',path);
 const original=readFileSync(base,'utf8');
 try{
  const result=execFileSync(process.execPath,[fileURLToPath(new URL('build-channels.mjs',path)),'--version','56','--channel','ambas','--prepare-only','--out',dir],{encoding:'utf8'});
  const channels=result.trim().split(/\r?\n/).map(line=>JSON.parse(line));
  assert.deepEqual(channels.map(c=>c.channel),['beta','publica']);
  for(const entry of channels){
   const manifest=readFileSync(entry.manifest,'utf8');
   assert.match(manifest,new RegExp('<iq:application[^>]*id="'+entry.appId+'"'));
   assert.ok(entry.package.endsWith(entry.channel==='beta'?'-BETA.iq':'-PUBLICA.iq'));
  }
  assert.equal(readFileSync(base,'utf8'),original);
 }finally{
  if(resolve(dir).startsWith(root+sep))rmSync(dir,{recursive:true,force:true});
 }
});
