import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
const base='http://127.0.0.1:8766';
const app=spawn('php',['artisan','serve','--host=127.0.0.1','--port=8766'],{env:{...process.env,DB_CONNECTION:'sqlite',DB_DATABASE:process.cwd()+'/database/database.sqlite',SESSION_DRIVER:'file',CACHE_STORE:'array',SCAN_EXTERNAL:'true',SCAN_PUBLIC_DOMAINS:'true',ACCESSREPLAY_AI:'false'},stdio:'inherit'});
let browser;
try{
 let ready=false;for(let i=0;i<50;i++){try{if((await fetch(base+'/up')).ok){ready=true;break}}catch{}await new Promise(r=>setTimeout(r,200));}assert.ok(ready);
 browser=await chromium.launch({headless:true});const ctx=await browser.newContext();const page=await ctx.newPage();
 await page.goto(base+'/register');await page.locator('#name').fill('Site QA');await page.locator('#email').fill('site-'+Date.now()+'@example.com');await page.locator('#password').fill('Qa-test-password-123');await page.locator('#password_confirmation').fill('Qa-test-password-123');
 await page.locator('button[type=submit]').click();await page.waitForLoadState('load');assert.equal(new URL(page.url()).pathname,'/dashboard',(await page.locator('body').innerText()).slice(0,500));
 const headers={Accept:'application/json','X-CSRF-TOKEN':await page.locator('meta[name=csrf-token]').getAttribute('content')};
 const request=async(data)=>{const r=await ctx.request.post(base+'/api/scan',{headers,data,timeout:100000});assert.equal(r.status(),200,(await r.text()).slice(0,400));return r.json();};
 const root='https://www.w3.org/WAI/demos/bad/';
 const first=await request({url:root,authorized:true});
 assert.equal(first.pages.length,1);
 const pending=first.inventory.find(p=>p.url==='https://www.w3.org/WAI/demos/bad/before/home.html'&&p.status==='pending');assert.ok(pending,'W3C demo must discover its linked before page');
 const second=await request({url:pending.url,authorized:true,parent_scan_id:first.id});
 assert.equal(second.id,first.id);assert.equal(second.pages.length,2);assert.ok(second.issues.some(i=>i.page===pending.url));assert.ok(second.inventory.some(p=>p.url===pending.url&&p.status==='complete'));
 await page.goto(base+'/dashboard?view=pages&scan='+first.id);await page.waitForSelector('#scan-select');
 const row=page.locator('tr').filter({hasText:pending.url}).first();assert.ok(await row.getByRole('button',{name:'Scanned',exact:true}).isDisabled());await row.getByRole('button',{name:'View issues'}).click();assert.match(page.url(),/view=issues/);
 await page.reload();await page.waitForSelector('#severity');assert.match(page.url(),/view=issues/);assert.ok((await page.locator('tbody tr').allTextContents()).every(s=>s.includes(pending.url)));
 const persisted=await (await ctx.request.get(base+'/api/scans',{headers:{Accept:'application/json'}})).json();
 assert.ok(persisted.some(s=>s.id===first.id&&s.pages.length===2&&s.inventory.some(p=>p.url===pending.url&&p.status==='complete')));
 console.log('W3C public demo discovery, individual page audit, merged findings, persisted inventory and page-specific UI passed');
}finally{await browser?.close();app.kill();}
