import {summaries,totals} from './receipts.mjs';
import {sampleProducts, marketplacePriceCKB} from './catalog.mjs?v=16';
import {renderFiber} from './fiber.mjs?v=04';
import {renderTestnet} from './lab.mjs?v=12';
import {seal} from './core.mjs';
const $=id=>document.getElementById(id), view=$('view');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const products=[...sampleProducts];
const store=await new Promise((resolve,reject)=>{const r=indexedDB.open('paykey-demo',1);r.onupgradeneeded=()=>r.result.createObjectStore('products',{keyPath:'id'});r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
const db=(mode,fn)=>new Promise((resolve,reject)=>{const t=store.transaction('products',mode),r=fn(t.objectStore('products'));t.oncomplete=()=>resolve(r.result);t.onerror=()=>reject(t.error)});
for(const p of await db('readonly',s=>s.getAll())){products.push(p)}
function toast(msg){$('toast').textContent=msg;$('toast').style.display='block';setTimeout(()=>$('toast').style.display='none',3500)}
$('theme').onclick=()=>{document.body.classList.toggle('light');localStorage.setItem('paykey-theme',document.body.classList.contains('light')?'light':'dark')};document.body.classList.toggle('light',localStorage.getItem('paykey-theme')==='light');
function buyLink(product){
 if (product.asset?.cipher.length > 2097184) return '<p>Fiber checkout supports files up to 1 MiB.</p>';
 return '<a class="checkout-link" href="./wasm/?product='+encodeURIComponent(product.id)+'">Buy · ' + marketplacePriceCKB + ' Testnet CKB →</a>';
}
function card(product){
 return '<article class="card"><p class="tag">'+esc(product.category)+'</p><h3>'+esc(product.name)+'</h3><p>'+esc(product.description)+'</p>'+buyLink(product)+'</article>';
}
function market(){
 view.innerHTML='<section class="market-intro"><h1>Marketplace</h1><p>Buy digital files over Fiber on CKB Testnet.</p></section><section class="grid" id="catalog" aria-label="Available assets">'+products.map(card).join('')+'</section>';
}
function detail(id){
 const product=products.find(item=>item.id===id);
 if(!product){market();return}
 view.innerHTML='<p><a href="#market">← Marketplace</a></p><section class="panel"><h1>'+esc(product.name)+'</h1><p>'+esc(product.description)+'</p><p>'+esc(product.filename)+'</p>'+buyLink(product)+'</section>';
}
function seller(){view.innerHTML='<h1 style="font-size:48px">Seller Studio</h1><p>Seal a local file and publish a listing in this browser. Fiber price is ' + marketplacePriceCKB + ' Testnet CKB. Maximum 1 MiB.</p><form class="panel" id="publish"><label for="name">Product title</label><input id="name" required maxlength="80"><label for="desc">Description</label><textarea id="desc" required maxlength="240"></textarea><label for="file">Digital file</label><input id="file" type="file" required><p id="seller-error" role="alert"></p><button>Encrypt & publish</button></form>';$('publish').onsubmit=async e=>{e.preventDefault();const btn=e.target.querySelector('button');btn.disabled=true;try{const f=$('file').files[0];if(!f||f.size>1024*1024)throw Error('Choose a file up to 1 MiB');const asset=await seal(await f.arrayBuffer());const p={id:crypto.randomUUID(),name:$('name').value,description:$('desc').value,price:1,filename:f.name,category:'Local upload',icon:'◇',asset};await db('readwrite',s=>s.put(p));products.push(p);location.hash='product/'+p.id;toast('Local encrypted listing published')}catch(err){$('seller-error').textContent=err.message;btn.disabled=false}}}
function history(){
 const rows=summaries(localStorage);
 view.innerHTML='<h1>Transactions</h1><p>Fiber Testnet receipts saved in this browser.</p>'+ (rows.length?rows.map(row=>{
  const url=row.productId==='fiber-real'?'./wasm/':'./wasm/?product='+encodeURIComponent(row.productId);
  return '<article class="panel"><h2>'+esc(row.product||row.filename)+'</h2><p>'+esc(row.status)+' · ' + row.amountCKB + ' Testnet CKB</p><pre>'+esc(row.paymentHash)+'</pre><a class="market-link" href="'+url+'#transaction">Open transaction →</a></article>';
 }).join(''):'<p>No Fiber transactions yet.</p>');
}
function dashboard(){
 const total=totals(summaries(localStorage));
 view.innerHTML='<h1>Dashboard</h1><p>'+total.verified+' verified Fiber payments · '+total.paidCKB+' Testnet CKB</p><p><a class="market-link" href="#history">View transactions →</a></p>';
}
function render(){const h=location.hash.slice(1);if(h==='dashboard')dashboard();else if(h==='fiber')renderFiber();else if(h==='testnet')renderTestnet();else if(h==='seller')seller();else if(h==='history')history();else if(h.startsWith('product/'))detail(decodeURIComponent(h.slice(8)));else{market();if(h==='catalog')document.getElementById('catalog').scrollIntoView()}}
window.addEventListener('hashchange',render);render();

const more = document.querySelector('.site-more');
more.addEventListener('click', event => {
 if (event.target.closest('a')) more.open = false;
});
document.addEventListener('click', event => {
 if (more.open && !more.contains(event.target)) more.open = false;
});
more.addEventListener('keydown', event => {
 if (event.key === 'Escape') {
  more.open = false;
  more.querySelector('summary').focus();
 }
});

