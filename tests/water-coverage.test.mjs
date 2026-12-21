import test from 'node:test';
import assert from 'node:assert/strict';
import { waterCoverage } from '../logic.js';

const h=3600000;
const opts={mlh:500,bottles:[{ml0:500,hc:0,na:0}],holders:1};
test('No refill needed: an unrelated unknown source produces no coverage warning',()=>{
  const v=waterCoverage(h/2,opts,[{ms:h/4,confirmed:false}]);assert.equal(v.state,'covered');
});
test('A provisional refill is not counted in confirmed coverage',()=>{
  const v=waterCoverage(1.5*h,opts,[{ms:.75*h,confirmed:false}]);assert.equal(v.state,'pending');assert.equal(v.runOut,null);assert.equal(v.confirmedRunOut,h);
});
test('Verified refill covers the same simulated route',()=>{
  const v=waterCoverage(1.5*h,opts,[{ms:.75*h,confirmed:true}]);assert.equal(v.state,'covered');
});
test('Known dry refill and missing refill leave the deficit visible',()=>{
  assert.equal(waterCoverage(1.5*h,opts,[{ms:.75*h,confirmed:false,unavailable:true}]).state,'deficit');
  assert.equal(waterCoverage(1.5*h,opts).state,'deficit');
});
test('Replacement supplies also require confirmation',()=>{
  const o={...opts,bottles:[...opts.bottles,{ml0:500,hc:0,na:0,pickMs:.75*h}]};
  assert.equal(waterCoverage(1.5*h,o,[],[{ms:.75*h,confirmed:false}]).state,'pending');
  assert.equal(waterCoverage(1.5*h,o,[],[{ms:.75*h,confirmed:true}]).state,'covered');
  assert.equal(waterCoverage(1.5*h,o,[],[{ms:.75*h,unavailable:true}]).state,'deficit');
});
test('Carrying over configured capacity remains a deficit',()=>{
  assert.equal(waterCoverage(h/2,{...opts,bottles:[...opts.bottles,...opts.bottles]}).state,'deficit');
});
