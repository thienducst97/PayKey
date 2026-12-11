import {test} from 'node:test';
import assert from 'node:assert/strict';
import {receiptSummary,totals} from '../site/receipts.mjs';
const order={manifest:{currency:'Fibt',price:1,paymentHash:'a'.repeat(64),digest:'b'.repeat(64)}};
test('receipt excludes secrets and counts verified payments only',()=>{const a=receiptSummary({order,submitted:true,verified:true,fee:'0x12',preimage:'secret',asset:{fek:'secret'}});const b=receiptSummary({order,submitted:true});assert.equal(a.status,'locally-verified');assert.equal(b.status,'submitted');assert.equal(JSON.stringify(a).includes('secret'),false);assert.deepEqual(totals([a,b]),{invoices:2,verified:1,submitted:1,paidCKB:1});assert.equal(receiptSummary({order:{manifest:{currency:'CKB'}}}),null)});

