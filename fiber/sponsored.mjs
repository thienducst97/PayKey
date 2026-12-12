import { createServer } from 'node:http';
import { mkdir, open, readFile, readdir, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { client, createOffer, recover } from './adapter.mjs';
import { sampleProducts } from '../site/catalog.mjs';

const sample = sampleProducts.find(product => product.id === 'workflow');
const orderId = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const page = new URL('./sponsored.html', import.meta.url);

export async function sponsoredServer({ buyer, seller, directory, limit = 20, origin }) {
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
   if (request.method === 'GET' && request.url === '/') {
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
   return reply(200,{status:'Verified',filename:sample.filename,paymentHash:stored.order.manifest.paymentHash,file:new TextDecoder().decode(data)});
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
  origin:process.env.PAYKEY_PUBLIC_ORIGIN
 });
 server.listen(4180,'127.0.0.1',()=>console.log('Sponsored checkout on 127.0.0.1:4180'));
}


