export const hex = b => [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
export const bytes = s => Uint8Array.from(s.match(/../g)||[], x=>parseInt(x,16));
const enc = new TextEncoder();
export const random = n => crypto.getRandomValues(new Uint8Array(n));
export const hash = async b => hex(await crypto.subtle.digest('SHA-256',b));
const key = b => crypto.subtle.importKey('raw',b,'AES-GCM',false,['encrypt','decrypt']);
const canonical = v => JSON.stringify(v, Object.keys(v).sort());
export async function seal(data) {
 const fek=random(32), iv=random(12);
 const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv},await key(fek),data);
 return {fek:hex(fek),iv:hex(iv),cipher:hex(cipher),digest:await hash(cipher)};
}
export async function offer(asset, terms) {
 const preimage=random(32), iv=random(12);
 const manifest={...terms,digest:asset.digest, fileIv:asset.iv,paymentHash:await hash(preimage)};
 const wrapped=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode(canonical(manifest))},await key(preimage),bytes(asset.fek));
 return {manifest,wrapped:hex(wrapped),iv:hex(iv),preimage:hex(preimage)};
}
export async function unlock(asset, order, preimage) {
 if(await hash(bytes(preimage))!==order.manifest.paymentHash) throw Error('Invalid payment preimage');
 if(await hash(bytes(asset.cipher))!==order.manifest.digest) throw Error('Ciphertext integrity failure');
 const fek=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(order.iv),additionalData:enc.encode(canonical(order.manifest))},await key(bytes(preimage)),bytes(order.wrapped));
 return crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(order.manifest.fileIv)},await key(fek),bytes(asset.cipher));
}
export class MockPayment {
 #pending=new Map();
 async create(asset,terms){const {preimage,...publicOrder}=await offer(asset,terms);this.#pending.set(terms.orderId,{preimage,publicOrder,status:'pending'});return publicOrder}
 settle(id,balance,scenario='success',now=Date.now()){
 const p=this.#pending.get(id); if(!p)throw Error('Unknown invoice');
 if(p.status!=='pending')throw Error('Invoice already processed');
 const m=p.publicOrder.manifest;
 if(now>=m.expires||scenario==='expired'){p.status='expired';throw Error('Invoice expired')}
 if(scenario!=='success'){p.status=scenario;throw Error(scenario==='cancelled'?'Payment cancelled':'Simulated routing failure')}
 const total=m.price+m.fee;if(balance<total)throw Error('Insufficient demo CKB');
 p.status='paid';return {preimage:p.preimage,balance:balance-total,tx:'demo_'+id};
 }
 cancel(id){const p=this.#pending.get(id);if(p?.status==='pending')p.status='cancelled'}
}

