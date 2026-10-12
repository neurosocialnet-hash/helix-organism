import assert from 'node:assert/strict';
import {MarketOrganism} from '../src/organism/marketOrganism.js';
import {FinanceOutbox} from '../src/organism/financeOutbox.js';
const originalFetch=globalThis.fetch,originalTimeout=AbortSignal.timeout,originalError=console.error;
const keepAlive=setTimeout(()=>{},5000);
console.error=()=>{};
try {
 AbortSignal.timeout=()=>originalTimeout(5);
 globalThis.fetch=(_url,{signal}={})=>new Promise((_resolve,reject)=>{
   assert(signal,'Network request must have a deadline');
   signal.addEventListener('abort',()=>reject(signal.reason),{once:true});
 });
 const organism=new MarketOrganism({population:7});organism.financeHydrated=false;
 await organism.restoreFinanceState();
 assert.equal(organism.financeHydrated,false);assert.equal(organism.financeRestorePending,false);assert(organism.finance.error);
 await organism.refreshMarketPretrade();
 assert.equal(organism.pretradePending,false);assert.equal(organism.publicPretrade.available,false);
 const outbox=new FinanceOutbox();
 await assert.rejects(outbox.enqueue({event_key:'TIMEOUT_TEST'}));
 assert.equal(outbox.queue.length,1);assert.equal(outbox.running,null);
 globalThis.fetch=async()=>({ok:true,json:async()=>({stored:true,cash:100,initial_capital:100,portfolio_value:100,positions:[],executions:[]})});
 organism.refreshFinancialRisk=async()=>{};
 await organism.restoreFinanceState();assert.equal(organism.financeHydrated,true);
 await outbox.drain();assert.equal(outbox.queue.length,0);
 console.log('PASS hung finance/public-risk requests release locks; unconfirmed execution stays queued and retries; hydration recovers');
}finally{globalThis.fetch=originalFetch;AbortSignal.timeout=originalTimeout;console.error=originalError;clearTimeout(keepAlive);}
