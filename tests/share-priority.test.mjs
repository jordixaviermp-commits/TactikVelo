import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
const source=readFileSync(new URL('../app.js',import.meta.url),'utf8');
const slice=(start,end)=>source.slice(source.indexOf(start),source.indexOf(end,source.indexOf(start)));
test('Compartir muestra los códigos antes de los detalles de planificación',()=>{
 const html=slice('function openRace(','async function copyRacePlan');
 assert.ok(html.indexOf('data-act="race-copy"')<html.indexOf('raceShareDetailsHtml(raceSnapshot)'));
 assert.ok(html.indexOf('data-act="rd-share-codes"')<html.indexOf('raceShareDetailsHtml(raceSnapshot)'));
 assert.doesNotMatch(html,/raceWaterHtml\(|workTransferHtml\(|plan\.maxError>15/);
 assert.match(html,/class="race-update warn"/);
});
test('Avisos agrupados y cerrados, con alerta crítica identificada',()=>{
 const ctx={raceWaterHtml:()=>'<p>Agua</p>',workTransferHtml:()=>'<p>Trabajo</p>',ic:()=>''};
 runInNewContext(slice('function raceShareDetailsHtml','function courseNotice'),ctx);
 const snap={plan:{maxError:25},displayData:{waterSummary:{state:'covered',points:[]}},strategyReview:{state:'ready'}};
 const html=ctx.raceShareDetailsHtml(snap);
 assert.match(html,/<details class="race-install rd-share-details tv-ui">/);
 for(const text of ['Agua','Trabajo','25 s'])assert.ok(html.includes(text));
 assert.match(ctx.raceShareDetailsHtml({...snap,strategyReview:{state:'conflict'}}),/tv-state is-error.*Avisos críticos/);
 assert.match(ctx.raceShareDetailsHtml({...snap,displayData:{waterSummary:{state:'deficit',points:[]}}}),/Avisos críticos/);
 assert.match(ctx.raceShareDetailsHtml({...snap,displayData:{}}),/Avisos y detalles · revisar/);
});
