import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
const base='http://127.0.0.1:8765';
const app=spawn('php',['artisan','serve','--host=127.0.0.1','--port=8765'],{env:{...process.env,DB_CONNECTION:'sqlite',DB_DATABASE:process.cwd()+'/database/database.sqlite',SESSION_DRIVER:'file',SCAN_EXTERNAL:'false'},stdio:'inherit'});
let browser;
try{
 for(let i=0;i<50;i++){try{if((await fetch(base+'/up')).ok)break;}catch{}await new Promise(r=>setTimeout(r,200));}
 browser=await chromium.launch({headless:true});
 const a=await browser.newContext(), b=await browser.newContext();
 const page=await a.newPage(), second=await b.newPage();
 const register=async(p,email)=>{
  await p.goto(base+'/register');
  await p.locator('#name').fill('QA User');await p.locator('#email').fill(email);
  await p.locator('#password').fill('Qa-test-password-123');await p.locator('#password_confirmation').fill('Qa-test-password-123');
  await Promise.all([p.waitForURL(base+'/dashboard'),p.locator('button[type=submit]').click()]);
 };
 const stamp=Date.now();
 const email='qa-a-'+stamp+'@example.com';
 await page.goto(base+'/');assert.equal(page.url(),base+'/');assert.ok(await page.getByRole('link',{name:'Log in',exact:true}).isVisible());
 await page.goto(base+'/dashboard');assert.match(page.url(),/\/login$/);
 assert.equal((await a.request.get(base+'/api/scans',{headers:{Accept:'application/json'}})).status(),401);
 await register(page,email);
 const token=()=>page.locator('meta[name=csrf-token]').getAttribute('content');
 const resp=await a.request.post(base+'/api/scan',{headers:{Accept:'application/json','X-CSRF-TOKEN':await token()},data:{variant:'broken'},timeout:100000});
 assert.equal(resp.status(),200,await resp.text());const scan=await resp.json();assert.ok(scan.issues.length);
 const history=async(ctx)=>(await (await ctx.request.get(base+'/api/scans',{headers:{Accept:'application/json'}})).json());
 assert.ok((await history(a)).some(x=>x.id===scan.id));
 await Promise.all([page.waitForURL(base+'/'),page.getByRole('button',{name:'Sign out'}).click()]);
 await page.getByRole('link',{name:'Log in',exact:true}).click();
 await page.locator('#email').fill(email);await page.locator('#password').fill('Qa-test-password-123');
 await Promise.all([page.waitForURL(base+'/dashboard'),page.getByRole('button',{name:'Sign in'}).click()]);
 assert.ok((await history(a)).some(x=>x.id===scan.id));
 const fixedResp=await a.request.post(base+'/api/scan',{headers:{Accept:'application/json','X-CSRF-TOKEN':await token()},data:{variant:'fixed'},timeout:100000});
 assert.equal(fixedResp.status(),200);const fixed=await fixedResp.json();
 assert.notEqual(scan.pages[0].screenshot,fixed.pages[0].screenshot);
 await page.goto(base+'/dashboard?scan='+scan.id);
 await page.getByRole('button',{name:/Vision simulator/}).click();
 await page.waitForSelector('#vision-capture');assert.equal(await page.locator('#vision-capture').getAttribute('src'),scan.pages[0].screenshot);
 await page.locator('#scan-select').selectOption(fixed.id);
 assert.equal(await page.locator('#vision-capture').getAttribute('src'),fixed.pages[0].screenshot);
 await page.reload();await page.waitForSelector('#vision-capture');assert.match(page.url(),/view=vision/);
 await page.waitForSelector('#vision-capture');assert.equal(await page.locator('#vision-capture').getAttribute('src'),fixed.pages[0].screenshot);
 await page.getByRole('button',{name:/Scanned pages/}).click();
 assert.ok(await page.getByRole('button',{name:'Scanned',exact:true}).isDisabled());
 await page.getByRole('button',{name:'View issues'}).click();
 assert.match(page.url(),/view=issues/);
 await page.reload();await page.waitForSelector('#severity');assert.match(page.url(),/view=issues/);
 await page.getByRole('button',{name:/Journey testing/}).click();
 await page.waitForSelector('.journey-progress');
 const next=page.getByRole('button',{name:'Next',exact:true});
 if(await next.isEnabled()){await next.click();assert.match(await page.locator('.journey-progress').textContent(),/Step 2/);await page.getByRole('button',{name:'Previous',exact:true}).click();}
 await register(second,'qa-b-'+stamp+'@example.com');
 assert.equal((await history(b)).length,0);
 const denied=await b.request.post(base+'/api/scan/ai',{headers:{Accept:'application/json','X-CSRF-TOKEN':await second.locator('meta[name=csrf-token]').getAttribute('content')},data:{scan_id:scan.id,issue:0}});
 assert.equal(denied.status(),404);
 console.log('Public landing, registration, login, logout, persisted scan history, correct vision capture selection, guest denial and cross-user isolation passed');
}finally{await browser?.close();app.kill();}
