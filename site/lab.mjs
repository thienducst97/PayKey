import {rpc} from './testnet.mjs';
const view=document.getElementById('view');
let epoch=0;
export async function renderTestnet(){
 const generation=++epoch;
 view.innerHTML='<h1 style="font-size:48px">CKB Testnet Lab</h1><p>Live Nervos L1 data and JoyID wallet connection. This lab reads wallet and chain data.</p><div class="panel"><span class="tag">LIVE TESTNET RPC</span><h2>Network status</h2><p id="chain-status" role="status">Checking public nodes…</p></div><div class="panel"><h2>JoyID wallet</h2><button id="open-joy-wallet">Open JoyID wallet</button><p>Only public address and on-chain capacity are read. Capacity is not necessarily spendable balance.</p></div><div class="panel"><h2>Fiber payment</h2><span class="tag">SEPARATE CHECKOUT</span><p>Fiber checkout uses separate buyer and seller nodes with funded channels.</p><a href="#market">Return to demo marketplace →</a></div>';
 const active=()=>generation===epoch&&location.hash==='#testnet';
 document.getElementById('open-joy-wallet').onclick=()=>{
  document.getElementById('joy-wallet').open=true;
  document.getElementById('joy-label').focus();
 };
 rpc('get_tip_block_number').then(r=>{if(active())document.getElementById('chain-status').textContent='Connected • Tip block '+BigInt(r.value).toString()+' • '+r.url}).catch(e=>{if(active())document.getElementById('chain-status').textContent=e.message});
}

