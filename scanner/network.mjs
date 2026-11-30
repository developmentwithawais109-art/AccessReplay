import dns from 'node:dns/promises';
import net from 'node:net';
import ipaddr from 'ipaddr.js';
export function publicAddress(value){
 try {const a=ipaddr.parse(value); if(a.kind()!=='ipv4')return false; return a.range()==='unicast' && !value.startsWith('192.0.0.') && !value.startsWith('192.88.99.');}catch{return false}
}
export function publicHostname(host){
 return typeof host==='string'&&host.length<=253&&host.includes('.')&&!net.isIP(host)&&!host.endsWith('.')&&host.split('.').every(label=>/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(label))&&!/\.(?:local|localhost|internal|lan|home|test|invalid|example|onion|arpa)$/i.test(host);
}
export async function resolvePublic(host){
 if(!publicHostname(host))throw Error('Public hostname required');
 const records=await dns.lookup(host,{all:true,family:4});
 if(!records.length||records.some(r=>!publicAddress(r.address)))throw Error('Non-public destination');
 return records[0].address;
}
export function approvedTarget(value,allowlist,publicMode=false){
 const u=new URL(value);
 const allowed=new Set(String(allowlist||'').split(',').map(x=>x.trim().toLowerCase()).filter(Boolean));
 if(!['http:','https:'].includes(u.protocol)||u.username||u.password||u.port||!publicHostname(u.hostname)||(!publicMode&&!allowed.has(u.hostname.toLowerCase())))throw Error('Target is not an eligible public website');
 u.hash='';
 return u;
}
export function approvedRedirect(from,location,allowlist,publicMode){
 const u=approvedTarget(new URL(location,from).href,allowlist,publicMode);
 const previous=new URL(from);
 const canonical=h=>h.replace(/^www\./i,'');
 if(canonical(previous.hostname)!==canonical(u.hostname)||previous.protocol==='https:'&&u.protocol!=='https:')throw Error('Redirect requires a new authorized target');
 return u;
}
