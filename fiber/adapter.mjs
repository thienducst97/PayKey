import {seal,offer,unlock,hash,bytes} from '../site/core.mjs';
export function client(endpoint, fetcher=fetch){
 const u=new URL(endpoint);
 if(u.protocol!=='http:'||!['127.0.0.1','localhost','[::1]'].includes(u.hostname)||u.username||u.password)throw Error('Use a local Fiber RPC endpoint only');
 return async(method,params={})=>{
 const r=await fetcher(u,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params:[params]}),signal:AbortSignal.timeout(15000)});
 if(!r.ok)throw Error('Fiber HTTP '+r.status);const j=await r.json();if(j.error||j.result==null)throw Error(j.error?.message||'Missing RPC result');return j.result;
 };
}
export const amount=100000000n;
export function validateOffer(o){
 if(o?.version!=='paykey-fiber-v1'||typeof o.invoice!=='string'||!o.invoice.startsWith('fibt')||o.invoice.length>8192)throw Error('Expected Fiber Testnet offer');
 if(o.order?.manifest?.currency!=='Fibt'||o.order.manifest.price!==1||o.order.manifest.fee!==0||!/^([a-f0-9]{64})$/.test(o.order.manifest.paymentHash))throw Error('Invalid offer terms');
 if(!o.asset||typeof o.asset.cipher!=='string'||o.asset.cipher.length>2*1024*1024+32)throw Error('Invalid ciphertext');
 return o;
}
export async function createOffer(rpc,data,filename){
 const asset=await seal(data),terms={orderId:crypto.randomUUID(),productId:'fiber-demo',price:1,fee:0,currency:'Fibt',expires:Date.now()+3600000,filename};
 const {preimage,...order}=await offer(asset,terms);
 const result=await rpc('new_invoice',{amount:'0x5f5e100',currency:'Fibt',payment_preimage:'0x'+preimage,hash_algorithm:'sha256',expiry:'0xe10',description:'PayKey testnet file'});
 const {fek,...publicAsset}=asset;
 return validateOffer({version:'paykey-fiber-v1',invoice:result.invoice_address,order,asset:publicAsset});
}
export async function recover(rpc,o){
 validateOffer(o);const p=await rpc('get_payment',{payment_hash:'0x'+o.order.manifest.paymentHash});
 if(String(p.status).toLowerCase()!=='success')throw Error('Payment not successful: '+p.status);
 const preimage=String(p.payment_preimage||'').replace(/^0x/,'');
 if(!/^[a-f0-9]{64}$/i.test(preimage)||await hash(bytes(preimage))!==o.order.manifest.paymentHash)throw Error('Invalid or missing payment preimage');
 return unlock(o.asset,o.order,preimage);
}

