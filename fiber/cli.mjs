import {readFile,writeFile} from 'node:fs/promises';
import {basename} from 'node:path';
import {client,createOffer,recover,validateOffer} from './adapter.mjs';
const [cmd,endpoint,input,output]=process.argv.slice(2);
try{
 const rpc=client(endpoint);
 if(cmd==='offer'){const bytes=await readFile(input);if(bytes.length>1024*1024)throw Error('Limit 1 MiB');const o=await createOffer(rpc,bytes,basename(input));await writeFile(output,JSON.stringify(o,null,2),{flag:'wx'});console.log('Created Testnet offer: '+output)}
 else if(cmd==='recover'){const o=validateOffer(JSON.parse(await readFile(input,'utf8')));const data=await recover(rpc,o);await writeFile(output,new Uint8Array(data),{flag:'wx'});console.log('Verified settlement and decrypted file: '+output)}
 else if(cmd==='inspect'){const o=validateOffer(JSON.parse(await readFile(input,'utf8')));console.log(JSON.stringify(await rpc('parse_invoice',{invoice:o.invoice}),null,2))}
 else if(cmd==='status'){console.log(JSON.stringify(await rpc('node_info',{}),null,2))}
 else throw Error('Commands: status RPC | offer RPC input output.json | inspect RPC offer.json | recover RPC offer.json output');
}catch(e){console.error(e.message);process.exitCode=1}

