import test from 'node:test';
import assert from 'node:assert/strict';
import {addressScript,formatCKB,rpc} from '../site/testnet.mjs';
test('JoyID documented Testnet address decodes and invalid addresses rejected',()=>{const a='ckt1qrfrwcdnvssswdwpn3s9v8fp87emat306ctjwsm3nmlkjg8qyza2cqgqqx0r8ye9e2hqd7sc9wpxxvlul6ynzltyvqftele3';const s=addressScript(a);assert.equal(s.code_hash.length,66);assert.equal(s.hash_type,'type');assert.throws(()=>addressScript(a.slice(0,-1)+'q'));assert.throws(()=>addressScript(a.replace('ckt','ckb')))});
test('capacity precision',()=>assert.equal(formatCKB('0x5f5e101'),'1.00000001'));
test('RPC fallback and JSON-RPC errors',async()=>{let n=0;const r=await rpc('get_tip_block_number',[],async()=>{n++;return {ok:true,json:async()=>n===1?{error:{message:'failure'}}:{result:'0x123'}}});assert.equal(r.value,'0x123');assert.equal(n,2)});

