import test from 'node:test';
import assert from 'node:assert/strict';
import {seal,offer,unlock,MockPayment} from '../site/core.mjs';
const data=new TextEncoder().encode('PayKey demo file');
const terms=id=>({orderId:id,productId:'sample',price:500,fee:1,currency:'DEMO_CKB',expires:Date.now()+60000});
test('two buyers, distinct envelopes, same original file',async()=>{const a=await seal(data),x=await offer(a,terms('a')),y=await offer(a,terms('b'));assert.notEqual(x.preimage,y.preimage);assert.deepEqual(new Uint8Array(await unlock(a,x,x.preimage)),data);assert.deepEqual(new Uint8Array(await unlock(a,y,y.preimage)),data);await assert.rejects(unlock(a,x,y.preimage))});
test('tampering is rejected',async()=>{const a=await seal(data),o=await offer(a,terms('a'));await assert.rejects(unlock({...a,cipher:'00'+a.cipher},o,o.preimage));await assert.rejects(unlock(a,{...o,manifest:{...o.manifest,price:1}},o.preimage))});
test('settlement debits once and releases preimage',async()=>{const a=await seal(data),p=new MockPayment(),o=await p.create(a,terms('a'));assert.equal(o.preimage,undefined);const r=p.settle('a',1000);assert.equal(r.balance,499);assert.deepEqual(new Uint8Array(await unlock(a,o,r.preimage)),data);assert.throws(()=>p.settle('a',499))});
test('failure, cancel, expiry and insufficient balance',async()=>{const a=await seal(data),p=new MockPayment();for(const scenario of ['failed','cancelled','expired']){await p.create(a,terms(scenario));assert.throws(()=>p.settle(scenario,1000,scenario));assert.throws(()=>p.settle(scenario,1000))}await p.create(a,terms('poor'));assert.throws(()=>p.settle('poor',100));await p.create(a,terms('late'));assert.throws(()=>p.settle('late',1000,'success',Date.now()+70000))});

