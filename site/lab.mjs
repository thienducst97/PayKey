import {rpc} from './testnet.mjs';
const view=document.getElementById('view');
let epoch=0;
export async function renderTestnet(){
 const generation=++epoch;
 view.innerHTML = `<h1>CKB Testnet status</h1>
  <div class="panel">
    <h2>Network status</h2>
    <p id="chain-status" role="status">Checking public nodes.</p>
    <a class="market-link" href="./wasm/?product=workflow">Open Fiber checkout →</a>
  </div>`;
 const active=()=>generation===epoch&&location.hash==='#testnet';
 rpc('get_tip_block_number').then(r=>{if(active())document.getElementById('chain-status').textContent='Connected • Tip block '+BigInt(r.value).toString()+' • '+r.url}).catch(e=>{if(active())document.getElementById('chain-status').textContent=e.message});
}

