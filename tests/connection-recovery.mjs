import assert from 'node:assert/strict';
import {makeConnectors} from '../plugins/economy/connectors.js';
import {deriveStatus} from '../src/systemStatus.js';
let at=1700000000000,calls=0;
const gdelt=makeConnectors({now:()=>at,fetchImpl:async()=>{calls++;return calls===1?{ok:false,status:429,headers:{get:()=> '120'}}:{ok:true,text:async()=>JSON.stringify({articles:[]})};}}).find(x=>x.id==='gdelt');
await assert.rejects(gdelt.collect(new AbortController().signal),/HTTP 429/);
await assert.rejects(gdelt.collect(new AbortController().signal),/PROVIDER_RATE_LIMITED/);assert.equal(calls,1);
at+=120001;assert.deepEqual(await gdelt.collect(new AbortController().signal),[]);assert.equal(calls,2);
assert.equal(deriveStatus({economy:{config:{enabled:true},error:'subprocess-timeout',world:{observations:[{stale:false}]}}}).economy.state,'error');
console.log('PASS: provider cooldown avoids repeat requests and retries after delay; storage failure remains visible');

