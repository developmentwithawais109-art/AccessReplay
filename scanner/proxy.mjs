import http from 'node:http';
import https from 'node:https';
import {createGunzip,createBrotliDecompress,createInflate} from 'node:zlib';
import {resolvePublic,approvedTarget,approvedRedirect} from './network.mjs';
// Chromium has no direct upstream proxy access. All allowed responses are fetched
// by Node with validated and pinned IPs and fulfilled through Playwright routing.
export async function createProxy(){
 const sockets=new Set();
 const server=http.createServer((req,res)=>{res.writeHead(403);res.end('Denied');});
 server.on('connect',(_req,s)=>s.end('HTTP/1.1 403 Forbidden\r\n\r\n'));
 server.on('connection',s=>{sockets.add(s);s.setTimeout(5000,()=>s.destroy());s.on('close',()=>sockets.delete(s));s.on('error',()=>{});});
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});
 return {url:'http://127.0.0.1:'+server.address().port,close:()=>{for(const s of sockets)s.destroy();server.close()}};
}
const accepted=(type,kind)=>kind==='document'?/^text\/html(?:;|$)/i.test(type):kind==='stylesheet'?/^text\/css(?:;|$)/i.test(type):kind==='image'?/^image\/(?:png|jpe?g|gif|webp|avif|svg\+xml|x-icon|vnd.microsoft.icon)(?:;|$)/i.test(type):kind==='font'?/^(?:font\/(?:woff2?|ttf|otf)|application\/(?:font-woff|font-sfnt|octet-stream))(?:;|$)/i.test(type):false;
async function requestResource(u,kind,maxBytes,timeout){
 const ip=await resolvePublic(u.hostname), transport=u.protocol==='https:'?https:http;
 return new Promise((resolve,reject)=>{
  const request=transport.request({hostname:ip,port:u.protocol==='https:'?443:80,...(u.protocol==='https:'?{servername:u.hostname}:{}),path:u.pathname+u.search,method:'GET',agent:false,headers:{host:u.host,'user-agent':'AccessReplay accessibility audit','accept':kind==='document'?'text/html':'*/*','accept-encoding':'identity'},signal:AbortSignal.timeout(timeout)},response=>{
   if([301,302,303,307,308].includes(response.statusCode)&&kind==='document'&&typeof response.headers.location==='string'){response.destroy();resolve({redirect:response.headers.location});return;}
   const type=response.headers['content-type']||'';
   if(response.statusCode!==200||!accepted(type,kind)||Number(response.headers['content-length']||0)>maxBytes){response.destroy();reject(Error('Target did not return an eligible bounded resource'));return;}
   const encoding=String(response.headers['content-encoding']||'identity').toLowerCase();
   const decoder=encoding==='gzip'?createGunzip():encoding==='br'?createBrotliDecompress():encoding==='deflate'?createInflate():null;
   if(encoding!=='identity'&&!decoder){response.destroy();reject(Error('Unsupported content encoding'));return;}
   let wire=0,size=0;const chunks=[];
   response.on('error',reject);
   response.on('data',chunk=>{wire+=chunk.length;if(wire>maxBytes){response.destroy(Error('Resource exceeds size limit'));decoder?.destroy(Error('Resource exceeds size limit'));}});
   const stream=decoder?response.pipe(decoder):response;
   stream.on('error',e=>{response.destroy();reject(e);});
   stream.on('data',chunk=>{size+=chunk.length;if(size>maxBytes){response.destroy(Error('Resource exceeds size limit'));decoder?.destroy(Error('Resource exceeds size limit'));return;}chunks.push(chunk);});
   stream.on('end',()=>resolve({body:Buffer.concat(chunks),contentType:type}));
  });
  request.on('error',reject);request.end();
 });
}
export async function fetchDocument(value,allowlist,publicMode){
 let u=approvedTarget(value,allowlist,publicMode);
 for(let hop=0;hop<=3;hop++){
  const result=await requestResource(u,'document',2*1024*1024,10000);
  if(!result.redirect)return {...result,url:u.href};
  u=approvedRedirect(u,result.redirect,allowlist,publicMode);
 }
 throw Error('Too many redirects');
}
export async function fetchAsset(value,origin,kind,maxBytes){
 const u=approvedTarget(value,'',true);
 if(u.origin!==origin||!['stylesheet','image','font'].includes(kind))throw Error('Resource blocked');
 return requestResource(u,kind,maxBytes,3500);
}
