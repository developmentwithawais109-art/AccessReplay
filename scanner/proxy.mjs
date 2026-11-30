import http from 'node:http';
import https from 'node:https';
import net from 'node:net';
import {resolvePublic} from './network.mjs';
// Per-scan proxy, restricted to a single authorized origin's hostname and port.
// DNS is resolved and checked on each connection, then pinned to the numeric IP.
export async function createProxy(origin){
 const target=new URL(origin), host=target.hostname, port=Number(target.port)||(target.protocol==='https:'?443:80);
 await resolvePublic(host);
 const sockets=new Set();let connections=0;
 const server=http.createServer(async(req,res)=>{
  try{
   const u=new URL(req.url);
   if(u.origin!==origin||!['GET','HEAD'].includes(req.method)||u.username||u.password||++connections>200)throw Error('Denied');
   const ip=await resolvePublic(host);
   const upstream=http.request({hostname:ip,port,path:u.pathname+u.search,method:req.method,headers:{host:target.host,'user-agent':'AccessReplay accessibility audit','accept':'*/*'},timeout:12000},r=>{
    const headers={...r.headers};delete headers['set-cookie'];delete headers['transfer-encoding'];res.writeHead(r.statusCode,headers);r.pipe(res);
   });
   upstream.on('error',()=>{if(!res.headersSent)res.writeHead(502);res.end()});upstream.on('timeout',()=>upstream.destroy());upstream.end();res.on('close',()=>upstream.destroy());
  }catch{res.writeHead(403);res.end('Denied');}
 });
 server.on('connect',async(req,client,head)=>{
  client.on('error',()=>{});client.pause();
  try{
   if(target.protocol!=='https:'||req.url.toLowerCase()!==host.toLowerCase()+':'+port||++connections>200)throw Error('Denied');
   const ip=await resolvePublic(host);
   if(client.destroyed)return;
   const upstream=net.connect({host:ip,port});sockets.add(upstream);upstream.on('close',()=>sockets.delete(upstream));upstream.on('error',()=>client.destroy());client.on('close',()=>upstream.destroy());
   upstream.setTimeout(20000,()=>upstream.destroy());
   upstream.once('connect',()=>{client.write('HTTP/1.1 200 Connection Established\r\n\r\n');if(head.length)upstream.write(head);upstream.pipe(client);client.pipe(upstream);client.resume()});
  }catch{client.end('HTTP/1.1 403 Forbidden\r\n\r\n');}
 });
 server.on('connection',s=>{sockets.add(s);s.setTimeout(25000,()=>s.destroy());s.on('close',()=>sockets.delete(s))});
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});
 return {url:'http://127.0.0.1:'+server.address().port,close:()=>{for(const s of sockets)s.destroy();server.close()}};
}

// Read the initial HTML document via a DNS-checked, IP-pinned connection.
// Never forward credentials, follow redirects, or accept unbounded responses.
export async function fetchDocument(value){
 const u=new URL(value), ip=await resolvePublic(u.hostname);
 const transport=u.protocol==='https:'?https:http;
 return new Promise((resolve,reject)=>{
  const request=transport.request({hostname:ip,port:Number(u.port)||(u.protocol==='https:'?443:80),...(u.protocol==='https:'?{servername:u.hostname}:{}),path:u.pathname+u.search,method:'GET',headers:{host:u.host,'user-agent':'AccessReplay accessibility audit','accept':'text/html,application/xhtml+xml','accept-encoding':'identity'},signal:AbortSignal.timeout(12000)},response=>{
   const type=response.headers['content-type']||'';
   if(response.statusCode!==200||!/^text\/html(?:;|$)/i.test(type)||response.headers['content-encoding']&&!/^identity$/i.test(response.headers['content-encoding'])){response.destroy();reject(Error('Target must return a direct HTML page'));return;}
   let size=0;const chunks=[];
   response.on('data',chunk=>{size+=chunk.length;if(size>2*1024*1024){response.destroy(Error('HTML document exceeds size limit'));return;}chunks.push(chunk)});
   response.on('error',reject);
   response.on('end',()=>resolve({body:Buffer.concat(chunks),contentType:type}));
  });
  request.on('error',reject);request.end();
 });
}
