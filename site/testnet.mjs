const alphabet='qpzry9x8gf2tvdw0s3jn54khce6mua7l';
const generators=[0x3b6a57b2,0x26508e6d,0x1ea119fa,0x3d4233dd,0x2a1462b3];
export function addressScript(addr){
 if(typeof addr!=='string'||addr!==addr.toLowerCase()||!addr.startsWith('ckt1'))throw Error('Expected a CKB Testnet address');
 const words=[...addr.slice(4)].map(c=>alphabet.indexOf(c));
 if(words.length<7||words.includes(-1))throw Error('Invalid address encoding');
 let chk=1;for(const v of [3,3,3,0,3,11,20,...words]){const top=chk>>>25;chk=((chk&0x1ffffff)<<5)^v;for(let j=0;j<5;j++)if((top>>>j)&1)chk^=generators[j]}
 if((chk>>>0)!==0x2bc830a3)throw Error('Invalid Testnet address checksum');
 let acc=0,bits=0;const b=[];for(const v of words.slice(0,-6)){acc=(acc<<5)|v;bits+=5;if(bits>=8){bits-=8;b.push((acc>>>bits)&255)}}
 if(bits>=5||(acc&((1<<bits)-1)))throw Error('Invalid address padding');
 if(b[0]!==0||b.length<34)throw Error('Unsupported address format');
 const hex=a=>'0x'+a.map(x=>x.toString(16).padStart(2,'0')).join('');
 const hash_type=({0:'data',1:'type',2:'data1',4:'data2'})[b[33]];if(!hash_type)throw Error('Unsupported hash type');
 return {code_hash:hex(b.slice(1,33)),hash_type,args:hex(b.slice(34))};
}
export function formatCKB(v){const n=BigInt(v);if(n<0n)throw Error('Invalid capacity');return (n/100000000n).toString()+'.'+(n%100000000n).toString().padStart(8,'0')}
export const RPCS=['https://testnet.ckbapp.dev','https://testnet.ckb.dev'];
export async function rpc(method,params=[],fetcher=fetch){
 let last;for(const url of RPCS){try{const r=await fetcher(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params}),signal:AbortSignal.timeout(8000)});if(!r.ok)throw Error('HTTP '+r.status);const j=await r.json();if(j.error||j.result==null)throw Error(j.error?.message||'Empty result');return {value:j.result,url}}catch(e){last=e}}
 throw Error('Testnet RPC unavailable: '+last?.message)
}
export async function getBalance(address){const script=addressScript(address);const r=await rpc('get_cells_capacity',[{script,script_type:'lock',script_search_mode:'exact'}]);return {balance:formatCKB(r.value.capacity),block:BigInt(r.value.block_number).toString(),url:r.url}}
let sdk;
export async function prepareJoyID(){if(!sdk){sdk=await import('https://cdn.jsdelivr.net/npm/@joyid/ckb@1.1.4/+esm');sdk.initConfig({name:'PayKey Testnet',logo:new URL('./logo.svg',import.meta.url).href,joyidAppURL:'https://testnet.joyid.dev'})}return sdk}
export async function connectJoyID(){if(!sdk)throw Error('Wallet SDK not ready');const auth=await sdk.connect();addressScript(auth.address);return auth.address}

