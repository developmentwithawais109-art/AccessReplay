import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
// Public example domain for repeatable, read-only external smoke testing.
for(const url of ['https://example.com/','https://example.org/']){
const p=spawnSync(process.execPath,['scanner/scan.mjs'],{
 input:JSON.stringify({id:'qa-external',url,pages:1}),
 env:{...process.env,SCAN_EXTERNAL:'1',SCAN_ALLOWED_HOSTS:'',SCAN_PUBLIC_DOMAINS:'1'},
 encoding:'utf8',maxBuffer:30*1024*1024,timeout:90000
});
assert.equal(p.status,0,p.stderr||String(p.error||'External scan failed'));
const r=JSON.parse(p.stdout);
assert.equal(r.source,'live');
assert.equal(r.target,url);
assert.equal(r.pages.length,1);
assert.equal(r.pages[0].status,'Checked');
assert.ok(r.pages[0].screenshot?.startsWith('data:image/png;base64,'));
assert.ok(Array.isArray(r.issues));
assert.ok(Array.isArray(r.pages[0].steps));
assert.ok(Array.isArray(r.groups));
assert.match(r.coverage,/website JavaScript disabled/);
console.log(JSON.stringify({target:r.target,pages:r.pages.map(x=>({url:x.url,title:x.title,focusSteps:x.steps.length})),findings:r.issues.map(i=>({rule:i.rule,severity:i.severity,selector:i.selector})),manualReview:r.incomplete,errors:r.errors},null,2));

}
