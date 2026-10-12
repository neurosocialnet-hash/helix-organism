import assert from 'node:assert/strict';
import {ReadCache} from '../server/readCache.js';
const originalNow=Date.now;let now=0;
try{
 Date.now=()=>now;
 const run=async ttl=>{const cache=new ReadCache(ttl);let reads=0;for(const time of [0,15000,30000,45000]){now=time;await cache.read(async()=>({generation:++reads}));}const beforeInvalidation=reads;cache.invalidate();assert.equal((await cache.read(async()=>({generation:++reads}))).generation,beforeInvalidation+1);return beforeInvalidation;};
 assert.equal(await run(15000),4);
 assert.equal(await run(60000),1);
 console.log('PASS Economy unchanged snapshot: 4 to 1 storage reads/minute; mutation invalidation remains immediate');
}finally{Date.now=originalNow;}
