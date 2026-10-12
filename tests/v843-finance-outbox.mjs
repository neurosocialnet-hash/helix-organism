import assert from 'node:assert/strict';
import {FinanceOutbox} from '../src/organism/financeOutbox.js';
import {resolveHelixMemory} from '../server/learning/memoryLocation.js';
import {ExecutionEngine} from '../server/execution/executionEngine.js';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';

const data=new Map(),storage={getItem:key=>data.get(key),setItem:(key,value)=>data.set(key,value)};
let fail=true;const calls=[];
const send=async p=>{calls.push(p.event_key);if(fail)throw new Error('offline');return {ok:true,json:async()=>({stored:true,state:{cash:99},ledgerId:1})};};
const box=new FinanceOutbox({storage,send});
await assert.rejects(box.enqueue({event_key:'one'}),/offline/);
assert.equal(JSON.parse(data.get(box.key)).length,1);
fail=false;const restored=new FinanceOutbox({storage,send});await restored.enqueue({event_key:'two'});
assert.deepEqual(calls,['one','one','two']);assert.equal(restored.queue.length,0);
assert.throws(()=>resolveHelixMemory({HELIX_MEMORY_DB:'E:/organism_memory.sqlite'},'.',()=> 'HELIXMEMO'),/OWNER_CONFLICT/);
assert.equal(resolveHelixMemory({HELIX_MEMORY_DB:'C:/existing.sqlite'},'.',()=> '').label,'HELIX LOCAL');
const dir=mkdtempSync(path.join(tmpdir(),'execution-audit-'));
try{
 process.env.TRADING_MODE='demo';
 const journalPath=path.join(dir,'journal.jsonl');
 const engine=new ExecutionEngine({journalPath});let submits=0;
 const broker={environment:'demo',ordersEnabled:()=>true,status:()=>({configured:true}),placeMarketOrder:async()=>{submits++;throw new Error('timeout after submission')}};
 const intent={symbol:'TEST',ticker:'Test_US_EQ',side:'BUY',sizeFraction:.005,confidence:.9,estimatedPrice:10,quantity:.01,quoteTimestamp:new Date().toISOString(),periodKey:'one'};
 assert.equal((await engine.accept(intent,broker)).status,'UNKNOWN');
 const reboot=new ExecutionEngine({journalPath});assert.equal((await reboot.accept(intent,broker)).reason,'duplicate-asset-period');assert.equal(submits,1);
 await assert.rejects(()=>reboot.accept({...intent,quantity:-1},broker),/quantity/);
}finally{rmSync(dir,{recursive:true,force:true})}
console.log('PASS durable finance outbox, USB ownership and restart-safe execution deduplication');
