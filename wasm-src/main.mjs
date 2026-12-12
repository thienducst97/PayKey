import {getBalance} from '../site/testnet.mjs';
import {sampleProducts, marketplacePriceCKB} from '../site/catalog.mjs';
import {Fiber,randomSecretKey} from '@nervosnetwork/fiber-js';
import {seal,offer,unlock,bytes,hex} from '../site/core.mjs';
import config from './testnet.yml?raw';
const $=id=>document.getElementById(id), peer={address:'/dns4/bottle.fiber.channel/tcp/443/wss/p2p/QmXen3eUHhywmutEzydCsW4hXBoeVmdET2FJvMX69XJ1Eo',pubkey:'0x02b6d4e3ab86a2ca2fad6fae0ecb2e1e559e0b911939872a90abdda6d20302be71'};
const states={buyer:{},seller:{}};
let order,asset,invoice,plaintext,filename='paykey-report.txt',submitted=false;
const productId=new URLSearchParams(location.search).get('product');
async function localProduct(id){
 if(!id)return null;
 const db=await new Promise((resolve,reject)=>{const r=indexedDB.open('paykey-demo',1);r.onupgradeneeded=()=>r.result.createObjectStore('products',{keyPath:'id'});r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
 try{return await new Promise((resolve,reject)=>{const r=db.transaction('products').objectStore('products').get(id);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}finally{db.close()}
}
const product=sampleProducts.find(p=>p.id===productId)||await localProduct(productId);
const invalidProduct=!!productId&&(!product||product.asset?.cipher.length>2097184);
if(invalidProduct)$('payment').textContent='Product unavailable in this browser or exceeds 1 MiB.';
let verified=false,fee=null;
const receiptKey='paykey-fiber-receipt-v1-'+(productId||'lab');
if(product){$('asset').hidden=true;$('asset-label').textContent=product.filename;$('checkout-title').textContent=product.name}
function persist(){localStorage.setItem(receiptKey,JSON.stringify({order,asset:{cipher:asset.cipher},invoice,filename,submitted,verified,fee,productName:product?.name||filename}))}
try{const r=JSON.parse(localStorage.getItem(receiptKey));if(r){({order,asset,invoice,filename,submitted,verified=false,fee=null}=r);$('offer').textContent=invoice+'\nPayment hash: '+order.manifest.paymentHash;$('payment').textContent='Saved invoice restored. Start both nodes to continue or recover.'}}catch(e){$('payment').textContent='Receipt could not be restored: '+e.message}
let busy=false, prepared=false, mayRetry=false, submissionError="";
const checkoutPrice=()=>order?.manifest.price??(product?marketplacePriceCKB:1);
function progress(){
 $('checkout-price').textContent=checkoutPrice()+' CKB Testnet';
 const ready=states.buyer.ready&&states.seller.ready;
 const button=$('primary');
 if(busy){button.disabled=true;return}
 let label, message, action;
 if(plaintext){
  label='Tải tệp đã mua';message='Thanh toán đã xác minh. Tệp đã được mở khóa.';action='download';
 }else if(mayRetry&&ready&&Date.now()<order.manifest.expires){
  label='Thử thanh toán lại';message='Seller báo hóa đơn vẫn mở. Bạn có thể xác nhận gửi lại cùng hóa đơn.';action='retry';
 }else if(submitted&&states.buyer.ready){
  label='Kiểm tra thanh toán';message='Kiểm tra đơn hiện tại để khôi phục tệp.';action='recover';
 }else if(Object.values(states).some(state=>state.inAnotherTab)){
  label='Thử kết nối lại';message='Một tab PayKey khác đang giữ node Fiber. Hãy quay về cửa hàng ở tab đó, rồi thử kết nối lại tại đây.';action='prepare';
 }else if(!ready){
  label=prepared?'Kiểm tra lại kênh':'Chuẩn bị thanh toán';
  message=prepared?'Kênh chưa sẵn sàng. Mở mục cài đặt bên dưới nếu cần nạp hoặc mở kênh.':'Kết nối hai node Fiber để kiểm tra kênh thanh toán.';
  action=prepared?'refresh-all':'prepare';
 }else if(invalidProduct){
  label='Sản phẩm không khả dụng';message='Tệp không có trong trình duyệt này hoặc vượt giới hạn.';action=null;
 }else{
  label='Thanh toán '+checkoutPrice()+' CKB Testnet';message='Kênh đã sẵn sàng. Bạn sẽ xác nhận trước khi gửi thanh toán.';action='buy';
 }
 $('progress').textContent=message;
 button.textContent=label;
 button.disabled=!action||!crossOriginIsolated;
 button.dataset.action=action||'';
}
$('primary').onclick=async()=>{
 if(busy)return;
 const action=$('primary').dataset.action;
 busy=true;
 progress();
 try{
  if(action==='retry'){
   await $('recover').onclick();
   if(mayRetry)await submitPayment(true);
  }else if(action==='buy'){
   if(!order)await $('invoice').onclick();
   if(order&&!$('pay').disabled)await $('pay').onclick();
   else if(order&&Date.now()>=order.manifest.expires)$('payment').textContent='Hóa đơn đã hết hạn.';
  }else if(action){
   await $(action).onclick();
   if(action==='prepare'){
    prepared=Object.values(states).every(state=>state.node);
    if(!states.buyer.ready||!states.seller.ready)$('technical').open=true;
   }
  }
 }finally{busy=false;progress()}
};
function capacity(value){try{const n=BigInt(value);return n<0n?'Unavailable':String(n/100000000n)+'.'+String(n%100000000n).padStart(8,'0').replace(/0+$/,'').padEnd(1,'0')+' CKB'}catch{return 'Unavailable'}}
function showMoneyFlow(price, rawFee){
 const amount=BigInt(price)*100000000n;
 let fee=null;
 try{
  if(typeof rawFee==='string'&&/^(0x[0-9a-f]+|[0-9]+)$/i.test(rawFee)||typeof rawFee==='bigint'||Number.isSafeInteger(rawFee)){
   const parsed=BigInt(rawFee);
   if(parsed>=0n)fee=parsed;
  }
 }catch{}
 const display=value=>value===null?'Chưa rõ':capacity(value)+' Testnet';
 $('buyer-paid').textContent=display(fee===null?null:amount+fee);
 $('seller-received').textContent=display(amount);
 $('fiber-fee').textContent=display(fee);
 $('money-flow').hidden=false;
}
function address(script){
 const b=[0,...bytes(script.code_hash.replace(/^0x/,'')),({data:0,type:1,data1:2,data2:4})[script.hash_type],...bytes(script.args.replace(/^0x/,''))];
 if(b.includes(undefined))throw Error('Unsupported lock script');
 let acc=0,bits=0,words=[];for(const x of b){acc=(acc<<8)|x;bits+=8;while(bits>=5){bits-=5;words.push((acc>>>bits)&31)}}if(bits)words.push((acc<<(5-bits))&31);
 let chk=1;for(const x of [3,3,3,0,3,11,20,...words,0,0,0,0,0,0]){const top=chk>>>25;chk=((chk&0x1ffffff)<<5)^x;[0x3b6a57b2,0x26508e6d,0x1ea119fa,0x3d4233dd,0x2a1462b3].forEach((g,j)=>{if((top>>>j)&1)chk^=g})}chk^=0x2bc830a3;for(let i=0;i<6;i++)words.push((chk>>>(5*(5-i)))&31);return 'ckt1'+words.map(x=>'qpzry9x8gf2tvdw0s3jn54khce6mua7l'[x]).join('');
}
function keys(role){const k='paykey-fiber-testnet-v1-'+role;const old=localStorage.getItem(k);if(old){const a=JSON.parse(old);if(!/^[a-f0-9]{64}$/.test(a.fiber)||!/^[a-f0-9]{64}$/.test(a.ckb))throw Error('Invalid saved identity; do not clear data if funded');return a}const a={fiber:hex(randomSecretKey()),ckb:hex(randomSecretKey())};localStorage.setItem(k,JSON.stringify(a));return a}
for(const role of Object.keys(states)){
 const e=document.createElement('article');e.className='panel route-node';e.innerHTML='<h2>'+role.toUpperCase()+'</h2><p id="'+role+'-status" role="status">Not started</p><p id="'+role+'-summary" role="status"></p><details><summary>Wallet address and node ID</summary><pre id="'+role+'-info"></pre></details><div class="actions"><button id="'+role+'-start" disabled>Start node</button><button id="'+role+'-refresh" disabled>Làm mới</button><button id="'+role+'-channel" disabled>Open 500 CKB channel</button></div><p><a href="https://faucet.nervos.org/" target="_blank" rel="noopener noreferrer">Testnet faucet ↗</a></p>'; $('nodes').append(e);
 const s=states[role],status=x=>$(role+'-status').textContent=x;
 async function refresh(){
  const info=await s.node.nodeInfo(), channels=await s.node.listChannels({});
  const addr=address(info.default_funding_lock_script);
  s.ready=(channels.channels||[]).some(c=>String(c.state?.state_name||c.state).replace(/_/g,'').toLowerCase()==='channelready');
  s.hasChannel=(channels.channels||[]).length>0;
  const balanceLabel=$(role+'-summary');
  const requestId=s.balanceRequest=(s.balanceRequest||0)+1;
  balanceLabel.textContent='Đang đọc số dư CKB trên chuỗi…';
  getBalance(addr).then(({balance})=>{
   if(s.balanceRequest===requestId)balanceLabel.textContent='Số dư trên chuỗi: '+balance+' CKB Testnet';
  }).catch(()=>{
   if(s.balanceRequest===requestId)balanceLabel.textContent='Số dư trên chuỗi: chưa lấy được. Hãy bấm Làm mới.';
  });
  progress();
  $(role+'-info').textContent='Pubkey: '+info.pubkey+'\nFunding address: '+addr;
  $(role+'-channel').disabled=s.hasChannel||s.opening;
  $('invoice').disabled=!states.buyer.ready||!states.seller.ready||!!order||invalidProduct;
  $('pay').disabled=!states.buyer.ready||!states.seller.ready||!order||submitted||Date.now()>=order.manifest.expires;
  $('recover').disabled=!states.buyer.ready||!submitted;
  if(submitted&&states.buyer.ready&&(role==='buyer'||role==='seller')&&!plaintext)await recover().catch(e=>$('payment').textContent=e.message);
  progress();
  status(s.ready?'Channel ready':s.hasChannel?'Channel funding: '+(channels.channels[0].state?.state_name||'Pending'):'Node running; fund the Testnet address before opening a channel');
 }
 $(role+'-start').onclick=async()=>{const b=$(role+'-start');if(b.disabled)return;b.disabled=true;s.inAnotherTab=false;try{if(!crossOriginIsolated)throw Error('Browser isolation unavailable');if(!navigator.locks)throw Error('Browser Web Locks unavailable');const active=await new Promise(resolve=>navigator.locks.request('paykey-fiber-'+role,{ifAvailable:true},async lock=>{resolve(!!lock);if(lock)await new Promise(done=>{s.release=done})}));if(!active){s.inAnotherTab=true;throw Error('Node Fiber đang chạy ở tab PayKey khác.');}const k=keys(role);s.node=new Fiber();await s.node.start(config,bytes(k.fiber),bytes(k.ckb),undefined,'info','paykey-testnet-'+role);status('Node started; connecting peer');await s.node.connectPeer({address:peer.address,save:true});$(role+'-refresh').disabled=false;await refresh()}catch(e){status(e.message);if(s.node){$(role+'-refresh').disabled=false}else{if(s.release)s.release();b.disabled=false}}};
 $(role+'-refresh').onclick=()=>refresh().catch(e=>status(e.message));
 $(role+'-channel').onclick=async()=>{if(s.hasChannel||s.opening)return;if(!confirm('Lock 500 Testnet CKB in a Fiber channel with Bottle? Additional Testnet fees may apply.'))return;s.opening=true;$(role+'-channel').disabled=true;try{await s.node.openChannel({pubkey:peer.pubkey,funding_amount:'0xba43b7400',public:true});await refresh()}catch(e){status('Opening outcome uncertain; refresh before retrying: '+e.message)}};
}
$('prepare').onclick=async()=>{const b=$('prepare');b.disabled=true;$('progress').textContent='Starting buyer and seller nodes…';try{for(const role of Object.keys(states)){if(!$(role+'-start').disabled)await $(role+'-start').onclick()}progress()}finally{b.disabled=false;$('refresh-all').disabled=false}};
$('refresh-all').onclick=async()=>{for(const role of Object.keys(states))if(!$(role+'-refresh').disabled)await $(role+'-refresh').onclick();progress()};
let polling=false;
async function pollSettlement(){
 if(polling)return;polling=true;
 try{for(let i=0;i<20;i++){try{const status=await recover();if(status==='Success'||status==='Failed'||status==='Missing')return}catch(e){$('payment').textContent='Waiting for settlement: '+e.message}await new Promise(r=>setTimeout(r,3000))}if(!verified)$('payment').textContent='Settlement not confirmed yet. Use Check settlement; do not pay again.'}finally{polling=false}
}
async function recover(){
 if(!order)return;
 const paymentHash='0x'+order.manifest.paymentHash;
 mayRetry=false;
 let r;
 try{
  r=await states.buyer.node.getPayment({payment_hash:paymentHash});
 }catch(error){
  if(!/payment session not found/i.test(String(error?.message??error)))throw error;
  let status;
  try{status=(await states.seller.node?.getInvoice({payment_hash:paymentHash}))?.status}catch{}
  mayRetry=status==='Open'&&Date.now()<order.manifest.expires;
  $('payment').textContent=mayRetry
   ?'Buyer chưa có phiên thanh toán. Hóa đơn trên Seller vẫn đang chờ thanh toán.'
   :status==='Paid'
    ?'Seller báo đã nhận tiền. Buyer chưa có dữ liệu để mở khóa tệp. Không thanh toán lại.'
    :'Buyer chưa tìm thấy giao dịch và PayKey chưa xác nhận được hóa đơn còn thanh toán được.';
  if(submissionError)$('payment').textContent+=' Lỗi khi gửi: '+submissionError;
  return 'Missing';
 }
 $('payment').textContent='Trạng thái Fiber: '+r.status;
 if(r.status!=='Success')return r.status;
 const p=String(r.payment_preimage||'').replace(/^0x/,'');
 plaintext=await unlock(asset,order,p);
 verified=true;fee=String(r.fee);try{persist();$('payment').textContent=''}catch(e){$('payment').textContent='Không lưu được biên lai: '+e.message;}
 showMoneyFlow(order.manifest.price,r.fee);
 $('download').disabled=false;
 return 'Success';
}
$('invoice').onclick=async()=>{const b=$('invoice');b.disabled=true;try{const f=$('asset').files[0];if(invalidProduct)throw Error('Product unavailable');if(f&&f.size>1048576)throw Error('File exceeds 1 MiB');filename=product?.filename||f?.name||'paykey-report.txt';asset=product?.asset||await seal(product?new TextEncoder().encode(product.data):f?await f.arrayBuffer():new TextEncoder().encode('PayKey real Fiber Testnet report.'));const secret=await offer(asset,{orderId:crypto.randomUUID(),productId:product?.id||'fiber-real',price:checkoutPrice(),fee:0,currency:'Fibt',expires:Date.now()+3600000,filename});const {preimage,...pub}=secret;const result=await states.seller.node.newInvoice({amount:'0x'+(BigInt(secret.manifest.price)*100000000n).toString(16),currency:'Fibt',payment_preimage:'0x'+preimage,hash_algorithm:'sha256',expiry:'0xe10',description:product?.name||'PayKey Testnet report',allow_trampoline_routing:true});invoice=result.invoice_address;if(!invoice.startsWith('fibt'))throw Error('Not a Testnet invoice');order=pub;persist();$('offer').textContent=invoice+'\nPayment hash: '+order.manifest.paymentHash;$('pay').disabled=false;$('payment').textContent='Đã tạo hóa đơn Testnet.'}catch(e){$('payment').textContent=e.message;b.disabled=false}};
async function submitPayment(retry=false){if(!order||(submitted&&!retry)||(retry&&!mayRetry)||Date.now()>=order.manifest.expires)return;if(!confirm('Thanh toán '+checkoutPrice()+' CKB Testnet? Phí tối đa 1 CKB Testnet.'))return;const wasSubmitted=submitted;submitted=true;try{persist()}catch(e){submitted=wasSubmitted;$('payment').textContent='Could not save receipt: '+e.message;return}$('pay').disabled=true;$('recover').disabled=false;submissionError='';$('payment').textContent='Đang gửi thanh toán…';try{await states.buyer.node.sendPayment({invoice,max_fee_amount:'0x5f5e100',timeout:'0x3c'});await pollSettlement()}catch(e){submissionError=String(e?.message??e);$('payment').textContent='Đang kiểm tra kết quả gửi: '+submissionError;await pollSettlement()}}
$('pay').onclick=()=>submitPayment();
$('recover').onclick=()=>recover().catch(e=>$('payment').textContent=e.message);
$('download').onclick=()=>{const u=URL.createObjectURL(new Blob([plaintext]));const a=document.createElement('a');a.href=u;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)};
if(crossOriginIsolated){$('isolation').textContent='Cross-origin isolation ready. Start each node.';$('prepare').disabled=false;for(const role of Object.keys(states))$(role+'-start').disabled=false}else if('serviceWorker' in navigator){$('isolation').textContent='Preparing isolated browser runtime...';try{await navigator.serviceWorker.register(new URL('./coi.js',location.href),{scope:'./'});await navigator.serviceWorker.ready;if(!sessionStorage.getItem('paykey-coi-reload')){sessionStorage.setItem('paykey-coi-reload','1');location.reload()}else $('isolation').textContent='Isolation unavailable; use a regular browser or native FNN.'}catch(e){$('isolation').textContent='Isolation failed: '+e.message}}else $('isolation').textContent='Service workers unsupported; use native FNN.';
progress();
if(!crossOriginIsolated)$('technical').open=true;

