import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { sponsoredServer } from '../fiber/sponsored.mjs';

test('sponsored checkout sends once, verifies settlement and enforces the persistent cap', async () => {
 const directory = await mkdtemp(join(tmpdir(),'paykey-sponsored-'));
 let preimage, sends = 0, settled = false;
 const seller = async (_, params) => {
  preimage = params.payment_preimage;
  return {invoice_address:'fibt-fixture'};
 };
 const buyer = async (method, params) => {
  if (method === 'send_payment') {
   sends++;
   assert.equal(params.max_fee_amount,'0x989680');
   return {};
  }
  return settled ? {status:'Success',payment_preimage:preimage} : {status:'Inflight'};
 };
 const origin = 'https://demo.example';
 const server = await sponsoredServer({buyer,seller,directory,origin,limit:1});
 server.listen(0,'127.0.0.1');
 await once(server,'listening');
 try {
  const root = 'http://127.0.0.1:' + server.address().port;
  const order = root + '/orders/' + crypto.randomUUID();
  const post = url => fetch(url,{method:'POST',headers:{origin}});
  assert.equal((await fetch(order,{method:'POST'})).status,403);
  assert.equal((await post(order)).status,202);
  assert.equal((await fetch(order)).status,202);
  assert.equal((await post(order)).status,202);
  assert.equal(sends,1);
  settled=true;
  const receipt = await (await fetch(order)).json();
  assert.equal(receipt.status,'Verified');
  assert.equal(JSON.parse(receipt.file).name,'Research assistant demo');
  assert.equal((await post(root+'/orders/'+crypto.randomUUID())).status,429);
 } finally {
  await new Promise(resolve=>server.close(resolve));
  await rm(directory,{recursive:true,force:true});
 }
});

