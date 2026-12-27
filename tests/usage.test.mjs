import test from 'node:test';
import assert from 'node:assert/strict';
import {createUsage,usageChannel} from '../usage.js';

test('La atribución acepta solo los tres orígenes, sin copiar parámetros',()=>{
  assert.equal(usageChannel('?origen=garmin&usuario=123'),'garmin');
  assert.equal(usageChannel('?origen=anterior'),'anterior');
  assert.equal(usageChannel('?origen=servicio'),'directo');
  assert.equal(usageChannel('?origen=x'),'directo');
});

test('Permiso opcional y regreso en el día civil de Madrid, sin identificador',()=>{
  let value='',date=new Date('2026-07-12T21:59:00Z');
  const sent=[];
  const opts={config:{enabled:true,url:'https://example.invalid',publishableKey:'public'},
    now:()=>date,search:'?origen=garmin&email=test@example.invalid',
    getStorage:()=>({getItem:()=>value,setItem:(k,v)=>{value=v;}}),
    send:async (url,options)=>{
      assert.equal(options.credentials,'omit');
      assert.equal(options.referrerPolicy,'no-referrer');
      assert.equal(options.headers.Authorization,undefined);
      const body=JSON.parse(options.body);
      sent.push(body);
    }};
  const u=createUsage(opts);
  u.visit();u.event('demo');
  assert.equal(sent.length,0);
  assert.ok(u.choose(true));u.visit();
  u.event('demo');u.event('envio');
  assert.deepEqual(sent,[{p_channel:'garmin',p_metric:'visita'},{p_channel:'garmin',p_metric:'demo'}]);
  assert.equal(value,'2026-07-12');
  date=new Date('2026-07-12T22:01:00Z');
  const next=createUsage(opts);next.visit();next.visit();
  assert.deepEqual(sent.slice(-2).map(x=>x.p_metric),['visita','vuelta']);
  next.choose(false);
  u.event('ruta');next.event('demo');createUsage(opts).visit();
  assert.equal(sent.length,4);
  assert.equal(value,'off');
});

test('Sin almacenamiento o en una beta no se transmite nada',()=>{
  let n=0;
  const u=createUsage({config:{enabled:true},getStorage:()=>{throw Error('disabled');},send:()=>n++});
  assert.equal(u.choose(true),false);u.visit();u.event('demo');
  const pilot=createUsage({config:{enabled:true,pilot:true},getStorage:()=>({getItem:()=>'2026-12-27'}),send:()=>n++});
  pilot.visit();pilot.event('ruta');
  assert.equal(n,0);
});
