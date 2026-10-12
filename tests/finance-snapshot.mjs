import assert from 'node:assert/strict';
import {fetchFinanceSnapshot} from '../src/organism/financeSnapshot.js';
const data={state:{account:'PAPER',cash:99,positions:[]},report:{categories:{}},reconcile:{ok:true}};let requests=0;
const result=await fetchFinanceSnapshot(async(url,options)=>{requests++;assert.equal(url,'http://127.0.0.1:3001/finance/bundle');assert.equal(options.method,undefined,'read must not mutate finance');return {ok:true,json:async()=>data};});
assert.equal(requests,1);assert.equal(result.state,data.state);assert.equal(result.report,data.report);assert.equal(result.reconcile,data.reconcile);
for(const invalid of [{...data,state:{account:'LIVE'}},{...data,reconcile:{ok:false}},{state:data.state}])await assert.rejects(fetchFinanceSnapshot(async()=>({ok:true,json:async()=>invalid})),/snapshot|reconciliation/);
await assert.rejects(fetchFinanceSnapshot(async()=>({ok:false,status:503,json:async()=>({error:'offline'})})),/offline/);
console.log('PASS single readonly finance snapshot, unchanged projections, reconciliation and account isolation');
