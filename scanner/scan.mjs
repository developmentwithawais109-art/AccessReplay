import { createProxy, fetchDocument, fetchAsset } from './proxy.mjs';
import { approvedTarget } from './network.mjs';
import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import axe from 'axe-core';
import { restrictedHeaders, restrictedAudit } from './restricted-audit.mjs';
import { admissionJourney,previewFixes,previewExternal } from './preview.mjs';
import { fixture } from './fixtures.mjs';
import { suggestion,groups } from './fixes.mjs';
let input='';for await(const chunk of process.stdin)input+=chunk;
const cfg=JSON.parse(input);
const local=['broken','fixed'].includes(cfg.variant);
if(!local && process.env.SCAN_EXTERNAL!=='1')throw Error('External scanner disabled');
let origin=null, documentResource=null;
const publicMode=process.env.SCAN_PUBLIC_DOMAINS==='1';
if(!local){const u=approvedTarget(cfg.url,process.env.SCAN_ALLOWED_HOSTS,publicMode);documentResource=await fetchDocument(u.href,process.env.SCAN_ALLOWED_HOSTS,publicMode);origin=new URL(documentResource.url).origin;}
const proxy=!local?await createProxy(origin):null;
// Avoid passing application secrets to Chromium. This is defense in depth, not OS isolation.
const browserEnv=Object.fromEntries(['PATH','HOME','LANG','LC_ALL','TMPDIR','PLAYWRIGHT_BROWSERS_PATH','XDG_RUNTIME_DIR','DISPLAY'].filter(k=>process.env[k]!==undefined).map(k=>[k,process.env[k]]));
let browser;try{browser=await chromium.launch({headless:true,env:browserEnv,...(!local?{proxy:{server:proxy.url},args:['--proxy-bypass-list=<-loopback>','--disable-quic','--force-webrtc-ip-handling-policy=disable_non_proxied_udp','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1']}: {})});}catch(e){proxy?.close();throw e;}
const image=b=>'data:image/png;base64,'+b.toString('base64');
const result={id:cfg.id,target:local?'Local admissions fixture':cfg.url,variant:local?cfg.variant:null,time:new Date().toISOString(),source:'live',discovered:[],pages:[],issues:[],incomplete:[],errors:[]};
try{
 const ctx=await browser.newContext({viewport:{width:1000,height:720},serviceWorkers:'block',acceptDownloads:false,ignoreHTTPSErrors:false,javaScriptEnabled:true});
 await ctx.routeWebSocket('**/*',ws=>ws.close());
 let mainDocumentServed=false, assetCount=0, assetBytes=0;
 await ctx.route('**/*',async route=>{
  const u=new URL(route.request().url());
  if(u.protocol==='data:'||u.protocol==='about:')return route.abort();
  if(!local&&route.request().resourceType()==='document'){
   if(mainDocumentServed||u.href!==documentResource.url||route.request().method()!=='GET'||!route.request().isNavigationRequest())return route.abort();
   mainDocumentServed=true;
   return route.fulfill({status:200,body:documentResource.body,headers:restrictedHeaders(documentResource.contentType)});
  }
  if(!local&&u.origin===origin&&route.request().method()==='GET'&&['stylesheet','image','font'].includes(route.request().resourceType())&&assetCount++<30&&assetBytes<6*1024*1024){
   try{const asset=await fetchAsset(u.href,origin,route.request().resourceType(),512*1024);assetBytes+=asset.body.length;if(assetBytes>6*1024*1024)return route.abort();return await route.fulfill({status:200,body:asset.body,contentType:asset.contentType});}catch{return route.abort();}
  }
  return route.abort();
 });
 const queue=[local?'/admission':documentResource.url],seen=new Set();
 const limit=1;
 while(queue.length&&seen.size<limit){
  const url=queue.shift();if(seen.has(url))continue;seen.add(url);
  const page=await ctx.newPage();page.setDefaultTimeout(4000);
  const issueStart=result.issues.length, incompleteStart=result.incomplete.length;
  try {
   if(local)await page.setContent(fixture(cfg.variant==='fixed'));
   else {const response=await page.goto(url,{waitUntil:'domcontentloaded',timeout:10000});if(!response||response.status()>=400||new URL(page.url()).origin!==origin)throw Error('Target unavailable or redirected');}
   const entry={url,title:await page.title(),status:'Checked',steps:[],screenshot:image(await page.screenshot({timeout:4000,animations:'disabled'}))};
   const audit=local?await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa','best-practice']).analyze():await restrictedAudit(page,axe.source);
   for(const v of audit.violations){for(const n of v.nodes.slice(0,15)){
    if(result.issues.length>=100)break;
    const selector=typeof n.target[0]==='string'?n.target[0]:JSON.stringify(n.target);
    let evidence=null;try{const el=page.locator(selector).first();if(result.issues.length<15&&await el.isVisible())evidence=image(await el.screenshot({timeout:1500,animations:'disabled'}))}catch{}
    result.issues.push({rule:v.id,title:v.help,severity:n.impact||v.impact||'moderate',page:url,selector,snippet:n.html.slice(0,2000),fix:suggestion(v.id,v.description),impact:(n.failureSummary||v.description).slice(0,2000),helpUrl:v.helpUrl,evidence});
   }}
   for(const v of audit.incomplete)result.incomplete.push({page:url,rule:v.id,title:v.help,count:v.nodes.length});
   const extra=await page.evaluate(()=>Array.from(document.querySelectorAll('fieldset, [role="button"]')).flatMap(el=>{
    if(el.tagName==='FIELDSET'&&!el.querySelector(':scope > legend')&&!el.hasAttribute('aria-label')&&!el.hasAttribute('aria-labelledby'))return [{rule:'fieldset-legend',snippet:el.outerHTML.slice(0,800),selector:'fieldset',title:'Review form group naming'}];
    if(el.getAttribute('role')==='button'&&el.tabIndex<0&&!el.closest('[inert]')&&el.getClientRects().length)return [{rule:'keyboard-reachability',snippet:el.outerHTML.slice(0,800),selector:'[role="button"]',title:'Custom button not in sequential focus order'}];return [];
   }));
   for(const x of extra)result.issues.push({...x,page:url,severity:'moderate',fix:suggestion(x.rule),impact:'Potential accessibility barrier; verify intended interaction manually.'});
   const focusSeen=new Set();
   for(let i=0;i<15;i++){
    await page.keyboard.press('Tab');
    const f=await page.evaluate(()=>{const e=document.activeElement;if(!e||e===document.body)return null;return {name:(e.getAttribute('aria-label')||e.innerText||e.getAttribute('placeholder')||e.tagName).slice(0,200),role:e.getAttribute('role')||e.tagName.toLowerCase(),selector:e.id?'#'+e.id:e.tagName.toLowerCase(),key:Array.from(document.querySelectorAll('*')).indexOf(e)}});
    if(!f||focusSeen.has(f.key))break;focusSeen.add(f.key);
    entry.steps.push({...f,image:image(await page.screenshot({timeout:4000,animations:'disabled'}))});
   }
   if(!local){const links=await page.locator('a[href]').evaluateAll(els=>els.slice(0,2000).map(e=>e.href));const found=new Set([url]);for(const href of links){try{const u=approvedTarget(href,process.env.SCAN_ALLOWED_HOSTS,publicMode);if(u.origin!==origin||u.search||u.href.length>2048||/logout|log-out|delete|remove|signout|sign-out|unsubscribe|checkout|cart|oauth/i.test(u.pathname)||/\.(?:pdf|zip|png|jpe?g|svg|mp4|css|js|woff2?)$/i.test(u.pathname))continue;found.add(u.href);if(found.size>=25)break;}catch{}}result.discovered=[...found];}
   if(!local) {
    entry.journey={name:'Observed keyboard navigation',passed:null,steps:entry.steps.map(s=>({name:s.name,status:'observed',image:s.image})),note:'Observed Tab focus order only; no form submission or task-completion verdict.'};
   }
   if(local){
    result.discovered=[url];
    await page.setContent(fixture(cfg.variant==='fixed'));
    entry.journey=await admissionJourney(page,image);
    await page.setContent(fixture(cfg.variant==='fixed'));
    if(cfg.variant==='broken')entry.preview=await previewFixes(page,image);
   }
   if(!local){try{await page.evaluate(()=>{document.activeElement?.blur?.();window.scrollTo(0,0);});entry.preview=await previewExternal(page,()=>restrictedAudit(page,axe.source),image,result.issues.filter(i=>i.page===url));}catch{entry.preview={available:false,note:'Temporary retest could not be completed; original scan remains available.'};}}
   result.pages.push(entry);
  }catch(e){result.issues.splice(issueStart);result.incomplete.splice(incompleteStart);result.errors.push({page:url,message:'Page could not be completely scanned'});console.error('Page scan failed:',e?.name||'Error');}finally{await page.close();}
 }
 if(!result.pages.length)throw Error('No completed pages');
 result.groups=groups(result.issues);
 result.coverage=(local?'':'Restricted external scan: website JavaScript disabled; dynamic content and interactions are not evaluated. ')+'Automated axe rules and bounded focus trace; incomplete findings require manual review. Bounded same-origin resources only; redirects restricted to the same hostname or its www alias. Findings capped at 15 nodes per rule per page and 100 total; element evidence limited to the first 15 findings.';
 console.log(JSON.stringify(result));
}finally{try{await browser.close()}finally{proxy?.close()}}
