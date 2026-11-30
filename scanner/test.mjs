import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {chromium} from 'playwright';
import axe from 'axe-core';
import {restrictedHeaders,restrictedAudit} from './restricted-audit.mjs';
import {previewExternal} from './preview.mjs';
import {groups,suggestion} from './fixes.mjs';
const run=variant=>{const p=spawnSync(process.execPath,['scanner/scan.mjs'],{input:JSON.stringify({id:variant,variant}),encoding:'utf8',maxBuffer:30*1024*1024,timeout:90000});assert.equal(p.status,0,p.stderr);return JSON.parse(p.stdout)};
const b=run('broken'),f=run('fixed');assert.ok(b.issues.length>f.issues.length);assert.ok(b.issues.some(i=>i.rule==='image-alt'));assert.ok(b.pages[0].steps.length);assert.ok(suggestion('label').includes('label'));assert.equal(groups([{rule:'a',selector:'b',page:'c'},{rule:'a',selector:'b',page:'d'}])[0].count,2);
assert.equal(b.pages[0].journey.passed,false);assert.equal(f.pages[0].journey.passed,true);assert.ok(b.pages[0].preview.before>b.pages[0].preview.after);
// Prove axe instrumentation works while website JavaScript stays disabled.
const browser=await chromium.launch({headless:true});
try {
 const ctx=await browser.newContext({serviceWorkers:'block'});
 const page=await ctx.newPage();
 await ctx.route('https://example.com/',r=>r.fulfill({status:200,headers:restrictedHeaders(),body:'<html lang="en"><head><title>Restricted QA</title></head><body><main><img src="data:,test"><button onclick="window.siteCodeRan=true">Next</button><script>window.siteCodeRan=true</script></main></body></html>'}));
 await page.goto('https://example.com/');
 assert.equal(await page.evaluate(()=>window.siteCodeRan),undefined);
 const audit=await restrictedAudit(page,axe.source);
 assert.ok(audit.violations.some(v=>v.id==='image-alt'));
 await page.keyboard.press('Tab');
 assert.equal(await page.evaluate(()=>document.activeElement.tagName),'BUTTON');
 await page.locator('button').click();
 assert.equal(await page.evaluate(()=>window.siteCodeRan),undefined);
 await page.evaluate(()=>{const p=document.createElement('p');p.textContent='Contrast example';p.style.color='#eeeeee';p.style.backgroundColor='#ffffff';p.id='contrast-test';document.querySelector('main').append(p);});
 const fresh=await restrictedAudit(page,axe.source);assert.ok(fresh.violations.some(v=>v.id==='color-contrast'));
 const preview=await previewExternal(page,()=>restrictedAudit(page,axe.source),b=>'data:image/png;base64,'+b.toString('base64'),[{rule:'color-contrast',selector:'#contrast-test'}]);assert.ok(preview.available);assert.ok(preview.before>preview.after);assert.ok(preview.afterImage.startsWith('data:image/png;base64,'));
 await page.evaluate(()=>{document.body.replaceChildren();const root=document.createElement('div');root.id='ai-test';document.body.append(root);});
 await page.evaluate(readFileSync('public/js/ai-format.js','utf8'));
 await page.evaluate(()=>renderAIText(document.querySelector('#ai-test'),['**Issue Summary**','A **clear** paragraph.','','- Useful guidance','- More guidance','','```html','<img src=x onerror=alert(1)>','```','','<script>bad</script>'].join('\n')));
 assert.equal(await page.locator('#ai-test h3').textContent(),'Issue Summary');
 assert.equal(await page.locator('#ai-test p strong').textContent(),'clear');
 assert.equal(await page.locator('#ai-test li').count(),2);
 assert.equal(await page.locator('#ai-test pre code').textContent(),'<img src=x onerror=alert(1)>');
 assert.equal(await page.locator('#ai-test img, #ai-test script').count(),0);
} finally {await browser.close();}
console.log('Fixture regression, grouping and restricted browser checks passed');
