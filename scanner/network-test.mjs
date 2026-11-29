import assert from 'node:assert/strict';
import {publicAddress,resolvePublic} from './network.mjs';
for(const ip of ['127.0.0.1','10.0.0.1','172.16.0.1','192.168.1.1','169.254.169.254','100.64.0.1','0.0.0.0','192.0.2.1','198.18.0.1','224.0.0.1','::1','::ffff:127.0.0.1'])assert.equal(publicAddress(ip),false,ip);
assert.equal(publicAddress('8.8.8.8'),true);
await assert.rejects(resolvePublic('localhost'));
await assert.rejects(resolvePublic('127.0.0.1'));
console.log('Network address policy checks passed');
