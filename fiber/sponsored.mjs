import { createServer } from 'node:http';
import { mkdir, open, readFile, readdir, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { client, createOffer, recover } from './adapter.mjs';
import { hash } from '../site/core.mjs';
import { sampleProducts } from '../site/catalog.mjs';

const sample = sampleProducts.find(product => product.id === 'workflow');
const orderId = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const page = new URL('./sponsored.html', import.meta.url);

export async function sponsoredServer({ buyer, seller, directory, limit = 20, origin, readCkbTransaction }) {
 if (!Number.isSafeInteger(limit) || limit < 1 || limit > 100) throw Error('Invalid demo limit');
 const site = new URL(origin);
 if (site.origin !== origin || !(site.protocol === 'https:' || (site.protocol === 'http:' && site.hostname === '127.0.0.1'))) throw Error('Set the exact public HTTPS origin');
 await mkdir(directory, { recursive: true, mode: 0o700 });
 let active = false;

 return createServer(async (request, response) => {
  const reply = (status, data) => {
   response.writeHead(status, {'Content-Type':'application/json','Cache-Control':'no-store'});
   response.end(JSON.stringify(data));
  };
  try {
   if (request.method === 'GET' && (request.url === '/' || /^\/receipt\/[a-f0-9-]+$/.test(request.url))) {
    response.writeHead(200, {'Content-Type':'text/html; charset=utf-8'});
    response.end(await readFile(page));
    return;
   }
   const match = /^\/orders\/([a-f0-9-]+)$/.exec(request.url);
   if (!match || !orderId.test(match[1])) return reply(404, {error:'Order not found'});
   const path = join(directory, match[1] + '.json');
   if (request.method === 'POST') {
    if (request.headers.origin !== origin) return reply(403, {error:'Checkout origin mismatch'});
    if (active) return reply(429, {error:'Checkout busy. Check your order or try again shortly.'});
    active = true;
    try {
     const files = await readdir(directory);
     if (files.includes(match[1] + '.json')) return reply(202, {status:'Check existing order'});
     if (files.filter(file => file.endsWith('.json')).length >= limit) return reply(429, {error:'Testnet demo limit reached'});
     // Reserve before contacting Fiber. An ambiguous submission is never retried.
     const reservation = await open(path, 'wx', 0o600);
     try { await reservation.writeFile('null'); await reservation.sync(); } finally { await reservation.close(); }
     const offer = await createOffer(seller, new TextEncoder().encode(sample.data), sample.filename);
     const temporary = path + '.tmp';
     await writeFile(temporary, JSON.stringify(offer), {mode:0o600});
     await rename(temporary, path);
     await buyer('send_payment', {invoice:offer.invoice,max_fee_amount:'0x989680',timeout:'0x3c'});
     return reply(202, {status:'Submitted'});
    } finally { active = false; }
   }
   if (request.method !== 'GET') return reply(405,{error:'Method not allowed'});
   let stored;
   try { stored = JSON.parse(await readFile(path,'utf8')); }
   catch (error) { if (error.code === 'ENOENT') return reply(404,{error:'Order not found'}); throw error; }
   if (!stored) return reply(202,{status:'Preparing order or awaiting operator review'});
   let data;
   try { data = await recover(buyer, stored); }
   catch { return reply(202,{status:'Settlement not verified yet'}); }
   const evidence = {
    version:'paykey-proof-v1',
    network:'CKB Testnet',
    amountCKB:1,
    paymentHash:stored.order.manifest.paymentHash,
    ciphertextSHA256:stored.order.manifest.digest
   };
   const evidenceHash = await hash(new TextEncoder().encode(JSON.stringify(evidence)));
   let transactionHash;
   if (readCkbTransaction) {
    try {
     const tx = (await readFile(join(directory, match[1] + '.anchor'),'utf8')).trim();
     if (/^0x[a-f0-9]{64}$/.test(tx)) {
      const result = await readCkbTransaction(tx);
      const marker = '0x504b5931' + evidenceHash;
      if (result?.tx_status?.status === 'committed' && result.transaction?.outputs_data?.includes(marker)) transactionHash = tx;
     }
    } catch { /* A receipt remains available if its anchor is missing or the RPC is down. */ }
   }
   return reply(200,{status:'Verified',filename:sample.filename,...evidence,evidenceHash,transactionHash,file:new TextDecoder().decode(data)});
  } catch (error) {
   console.error('Sponsored checkout:',error.message);
   if (!response.headersSent) reply(503,{error:'Checkout unavailable. Check the existing order before trying again.'});
   else response.end();
  }
 });
}

if (process.argv[2] === '--serve') {
 const server = await sponsoredServer({
  buyer:client(process.env.PAYKEY_BUYER_RPC),
  seller:client(process.env.PAYKEY_SELLER_RPC),
  directory:process.env.PAYKEY_ORDER_DIR,
  limit:Number(process.env.PAYKEY_ORDER_LIMIT || 20),
  origin:process.env.PAYKEY_PUBLIC_ORIGIN,
  readCkbTransaction:async tx=>{
   const response=await fetch('https://testnet.ckbapp.dev',{
    method:'POST',headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(5000),
    body:JSON.stringify({jsonrpc:'2.0',id:1,method:'get_transaction',params:[tx,2]})
   });
   if(response.ok)return (await response.json()).result;
  }
 });
 server.listen(4180,'127.0.0.1',()=>console.log('Sponsored checkout on 127.0.0.1:4180'));
}


