import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {groups,suggestion} from './fixes.mjs';
const run=variant=>{const p=spawnSync(process.execPath,['scanner/scan.mjs'],{input:JSON.stringify({id:variant,variant}),encoding:'utf8',maxBuffer:30*1024*1024,timeout:90000});assert.equal(p.status,0,p.stderr);return JSON.parse(p.stdout)};
const b=run('broken'),f=run('fixed');assert.ok(b.issues.length>f.issues.length);assert.ok(b.issues.some(i=>i.rule==='image-alt'));assert.ok(b.pages[0].steps.length);assert.ok(suggestion('label').includes('label'));assert.equal(groups([{rule:'a',selector:'b',page:'c'},{rule:'a',selector:'b',page:'d'}])[0].count,2);
assert.equal(b.pages[0].journey.passed,false);assert.equal(f.pages[0].journey.passed,true);assert.ok(b.pages[0].preview.before>b.pages[0].preview.after);
console.log('Fixture regression and grouping checks passed');
