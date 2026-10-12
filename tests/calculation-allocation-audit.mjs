import assert from 'node:assert/strict';
import {aggregateProposals,allocateResources} from '../src/organism/hiveIntelligence.js';
import {microInvestmentSize} from '../src/organism/microInvestment.js';
const now=Date.now(),proposal={beeId:'BEE-003',asset:'AAPL',intent:'ENTRY_PROPOSAL',confidence:.9,risk:.1,strategyId:'TEST',strategyFamily:'MOMENTUM',rctAuthorized:true,technicalConfirmed:true};
const quote={price:100,quoteTime:now,marketOpen:true,volatility:.01,liquidityNotional:10000,spreadBps:2,slippageBps:1,rewardRisk:2,exitFeasible:true};
const context={now,executionOwner:'HELIX',portfolio:{equity:100,cash:100,exposure:0,positions:{},drawdown:0,periodLoss:0},markets:{AAPL:quote}};
const collective=aggregateProposals([proposal]);
let failures=0;
function check(name,fn){try{fn();console.log('PASS '+name)}catch(error){failures++;console.error('FAIL '+name+': '+error.message)}}
check('invalid quantities and exposure cannot be assigned',()=>{
 for(const field of ['positions','strategyExposure','correlatedExposure'])for(const invalid of [NaN,Infinity,-1,'invalid',null]){
  assert.throws(()=>allocateResources(collective,{...context,portfolio:{...context.portfolio,[field]:{AAPL:invalid,MOMENTUM:invalid}}}),/Invalid/);
 }
 for(const invalid of [NaN,Infinity,-1])assert.throws(()=>allocateResources(collective,{...context,portfolio:{...context.portfolio,drawdown:invalid}}),/Invalid/);
});
check('micro stake reserves spread as well as fees and slippage',()=>{
 const size=microInvestmentSize({equity:100000,cash:1,price:100,stopDistance:1,spreadBps:100});
 assert(size.ready);assert(size.notional*1.01<=1+1e-12);
});
check('micro invalid caps cannot produce NaN or negative orders',()=>{
 for(const maximumNotional of [NaN,-1,-Infinity,'invalid'])assert.equal(microInvestmentSize({equity:100,cash:100,price:100,stopDistance:1,maximumNotional}).ready,false);
 assert.equal(microInvestmentSize({equity:100,cash:0,price:100,stopDistance:1,minimumNotional:0}).ready,false);
});
check('valid allocation remains within capital and attribution bounds',()=>{
 const result=allocateResources(collective,context),d=result.directives[0];
 assert.equal(d.decision,'APPROVE');assert(d.quantity>0&&Number.isFinite(d.quantity));assert(d.reservedCash<=context.portfolio.cash);
 assert(Math.abs(Object.values(d.attribution_weights).reduce((s,v)=>s+v,0)-1)<1e-12);
});
check('extreme arithmetic cannot approve a non-finite or zero quantity',()=>{
 for(const market of [{...quote,rewardRisk:1.7e308},{...quote,price:Number.MAX_VALUE}]){
  const result=allocateResources(collective,{...context,markets:{AAPL:market}});
  for(const d of result.directives)if(d.decision==='APPROVE')assert(Number.isFinite(d.quantity)&&d.quantity>0&&Number.isFinite(d.reservedCash));
 }
});
process.exitCode=failures?1:0;
