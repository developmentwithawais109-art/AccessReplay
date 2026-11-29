import dns from 'node:dns/promises';
import ipaddr from 'ipaddr.js';
export function publicAddress(value){
 try {const a=ipaddr.parse(value); if(a.kind()!=='ipv4')return false; return a.range()==='unicast' && !value.startsWith('192.0.0.') && !value.startsWith('192.88.99.');}catch{return false}
}
export async function resolvePublic(host){
 if(!host||host.length>253||!host.includes('.')||/[^a-z0-9.-]/i.test(host)||host.endsWith('.local')||host.endsWith('.localhost'))throw Error('Public hostname required');
 const records=await dns.lookup(host,{all:true,family:4});
 if(!records.length||records.some(r=>!publicAddress(r.address)))throw Error('Non-public destination');
 return records[0].address;
}
