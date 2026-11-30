import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {chromium} from 'playwright';
import axe from 'axe-core';
import {restrictedHeaders,restrictedAudit} from './restricted-audit.mjs';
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
 await page.locator('button').click();
 assert.equal(await page.evaluate(()=>window.siteCodeRan),undefined);
 const audit=await restrictedAudit(page,axe.source);
 assert.ok(audit.violations.some(v=>v.id==='image-alt'));
 await page.evaluate(()=>document.activeElement.blur());
 await page.keyboard.press('Tab');
 assert.equal(await page.evaluate(()=>document.activeElement.tagName),'BUTTON');
 assert.equal(await page.evaluate(()=>window.siteCodeRan),undefined);
} finally {await browser.close();}
console.log('Fixture regression, grouping and restricted browser checks passed');
