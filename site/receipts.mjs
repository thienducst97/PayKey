export const prefix='paykey-fiber-receipt-v1-';
export function receiptSummary(r){
 const m=r?.order?.manifest;
 if(!m||m.currency!=='Fibt'||![1,2].includes(m.price)||!(/^[a-f0-9]{64}$/.test(m.paymentHash)))return null;
 return {network:'Fiber Testnet',orderId:m.orderId,productId:m.productId,product:r.productName||r.filename,filename:r.filename,amountCKB:m.price,paymentHash:m.paymentHash,ciphertextSHA256:m.digest,status:r.verified&&r.submitted?'locally-verified':r.submitted?'submitted':'invoice-created',feeShannons:r.verified?String(r.fee??'unknown'):null,expires:m.expires,notice:'Local receipt; not an independent on-chain proof. Fiber payments are off-chain.'};
}
export function summaries(storage){
 const rows=[];
 for(let i=0;i<storage.length;i++){const k=storage.key(i);if(!k?.startsWith(prefix))continue;try{const r=receiptSummary(JSON.parse(storage.getItem(k)));if(r)rows.push(r)}catch{}}
 return rows;
}
export function totals(rows){return {invoices:rows.length,verified:rows.filter(r=>r.status==='locally-verified').length,submitted:rows.filter(r=>r.status==='submitted').length,paidCKB:rows.filter(r=>r.status==='locally-verified').reduce((n,r)=>n+r.amountCKB,0)}}

