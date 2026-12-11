import {prepareJoyID,connectJoyID,getBalance,rpc} from './testnet.mjs';
const view=document.getElementById('view');
let walletAddress='',epoch=0;
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export async function renderTestnet(){
 const generation=++epoch;
 view.innerHTML='<h1 style="font-size:48px">CKB Testnet Lab</h1><p>Live Nervos L1 data and JoyID wallet connection. No real funds. This lab does not send transactions; marketplace checkout remains simulated.</p><div class="panel"><span class="tag">LIVE TESTNET RPC</span><h2>Network status</h2><p id="chain-status" role="status">Checking public nodes…</p></div><div class="panel"><h2>JoyID wallet</h2><p id="wallet-status" role="status">Loading wallet SDK…</p><div class="actions"><button id="joy-connect" disabled>Connect JoyID Testnet</button><button id="joy-refresh" class="ghost" disabled>Refresh balance</button><button id="joy-disconnect" class="ghost">Disconnect</button></div><div id="wallet-details"></div><p>Only public address and on-chain capacity are read. Capacity is not necessarily spendable balance.</p></div><div class="panel"><h2>Fiber payment</h2><span class="tag">NOT CONNECTED</span><p>Real Fiber settlement requires a separate seller node, funded channels and verified preimage recovery. Demo checkout is independent.</p><a href="#market">Return to demo marketplace →</a></div>';
 const active=()=>generation===epoch&&location.hash==='#testnet';
 const status=()=>document.getElementById('wallet-status');
 const details=()=>document.getElementById('wallet-details');
 const connect=document.getElementById('joy-connect'),refresh=document.getElementById('joy-refresh');
 async function balance(){
  const address=walletAddress;if(!address||!active())return;
  details().innerHTML='<p>Testnet address</p><pre>'+escape(address)+'</pre><p>Reading capacity…</p>';
  try{const r=await getBalance(address);if(active()&&walletAddress===address){details().innerHTML='<p>Testnet address</p><pre>'+escape(address)+'</pre><p>Total live-cell capacity</p><h2>'+escape(r.balance)+' CKB</h2><p>Indexer block '+escape(r.block)+'</p><a target="_blank" rel="noopener noreferrer" href="https://pudge.explorer.nervos.org/address/'+encodeURIComponent(address)+'">View on Testnet Explorer ↗</a>'}}catch(e){if(active()&&walletAddress===address)details().innerHTML='<pre>'+escape(address)+'</pre><p role="alert">'+escape(e.message)+'</p>'}
 }
 connect.onclick=async()=>{connect.disabled=true;status().textContent='Waiting for JoyID approval…';try{const a=await connectJoyID();if(!active())return;walletAddress=a;status().textContent='Connected to JoyID Testnet';refresh.disabled=false;await balance()}catch(e){if(active())status().textContent='Connection failed: '+e.message}finally{if(active())connect.disabled=false}};
 refresh.onclick=balance;
 document.getElementById('joy-disconnect').onclick=()=>{walletAddress='';details().innerHTML='';refresh.disabled=true;status().textContent='Disconnected from PayKey';};
 if(walletAddress){refresh.disabled=false;balance()}
 rpc('get_tip_block_number').then(r=>{if(active())document.getElementById('chain-status').textContent='Connected • Tip block '+BigInt(r.value).toString()+' • '+r.url}).catch(e=>{if(active())document.getElementById('chain-status').textContent=e.message});
 try{await prepareJoyID();if(active()){connect.disabled=false;status().textContent=walletAddress?'Connected to JoyID Testnet':'Ready to connect'}}catch(e){if(active())status().textContent='Wallet SDK unavailable: '+e.message}
}

