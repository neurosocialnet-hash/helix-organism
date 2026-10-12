import assert from 'node:assert/strict';
import {aggregateProposals,allocateResources} from '../src/organism/hiveIntelligence.js';
import {HiveLifecycle,attributeOutcome} from '../src/organism/hiveLifecycle.js';
import {EmergentLab} from '../src/organism/emergentLab.js';
import {BeePolicy} from '../src/organism/beePolicy.js';
import {beeOrderAsPaperRow} from '../src/organism/paperOperationRows.js';

const now=Date.now()-300001,proposal=(id,asset='BTC',extra={})=>({beeId:id,asset,intent:'ENTRY_PROPOSAL',confidence:.9,risk:.1,strategyId:'TEST',strategyFamily:'MOMENTUM',signalFamily:'RETURN',timeHorizon:'5M',dataSource:'TEST',marketRegime:'TREND',rctAuthorized:true,technicalConfirmed:true,...extra});
const quote={price:100,quoteTime:now,marketOpen:true,volatility:.01,liquidityNotional:10000,spreadBps:2,slippageBps:1,rewardRisk:2,exitFeasible:true};
const context={now,portfolio:{equity:100,cash:100,exposure:0,positions:{},drawdown:0,periodLoss:0},markets:{BTC:quote,ETH:quote}};
for(const population of [1,7,1000]){
  const bees=Array.from({length:population},(_,i)=>proposal(`B${i}`));
  const collective=aggregateProposals(bees),decision=allocateResources(collective,context);
  assert.equal(collective.length,1);assert.equal(collective[0].evidence_groups.length,1);assert.equal(decision.directives.filter(d=>d.decision==='APPROVE').length,1);
  assert.equal(decision.population,population);assert.ok(decision.resources.allocated<=.501);
  const policy=new BeePolicy({population});assert.equal(policy.bees.length,population);policy.restore(policy.snapshot());assert.equal(policy.bees.length,population);
}
const minority=[...Array.from({length:100},(_,i)=>proposal(`CLONE${i}`)),proposal('INDEPENDENT','BTC',{intent:'EXIT_PROPOSAL',strategyFamily:'REVERSAL'})];
const g=aggregateProposals(minority)[0];assert.equal(g.intent,'WAIT','100 identical signals cannot overwhelm a distinct equally confident contrary group');assert.equal(g.correlated_evidence,99);
const proposals=[proposal('B1'),proposal('B2','ETH')];
const forward=allocateResources(aggregateProposals(proposals),context),reverse=allocateResources(aggregateProposals([...proposals].reverse()),context);
assert.deepEqual(forward.directives,reverse.directives,'allocation must not depend on arrival order');
assert.ok(forward.directives.every(d=>d.quantity>0));
const missing=allocateResources(aggregateProposals(proposals),{...context,markets:{BTC:{price:100,quoteTime:now},ETH:quote}});assert.equal(missing.directives[0].decision,'WAIT');assert.ok(missing.directives[0].reasons.includes('MISSING_LIQUIDITYNOTIONAL'));
const drawdown=allocateResources(aggregateProposals(proposals),{...context,portfolio:{...context.portfolio,drawdown:.2}});assert.ok(drawdown.directives.every(d=>d.decision==='REJECT'));
const lifecycle=new HiveLifecycle(),lab=new EmergentLab(),market={assets:{btc:{price:100,quoteTimestamp:now,marketState:'REGULAR'},eth:{price:100,quoteTimestamp:now,marketState:'REGULAR'}}};
const first=lifecycle.step(lab,forward,market,{paperTradingEnabled:true},now);assert.equal(first.executed.length,2);assert.ok(lab.cash<100);
assert.equal(lifecycle.step(lab,forward,market,{paperTradingEnabled:true},now).executed.length,0,'duplicate quote cannot execute twice');
const future={assets:{btc:{price:110,quoteTimestamp:now+300001,marketState:'REGULAR'},eth:{price:100,quoteTimestamp:now+300001,marketState:'REGULAR'}}};
assert.equal(lifecycle.step(lab,{directives:[]},future,{paperTradingEnabled:true},now+300001).evaluated.length,0,'Finance must acknowledge before learning');
for(const action of lifecycle.pending)action.financeRecorded=true;
const settled=lifecycle.step(lab,{directives:[]},future,{paperTradingEnabled:true},now+300001);assert.equal(settled.evaluated.length,2);assert.ok(settled.evaluated.find(x=>x.asset==='ETH').reward<0,'flat market loses fees, spread and slippage');
const policy=new BeePolicy({population:7}),outcome={...settled.evaluated[0],beeIds:[policy.bees[0].id],opposingBeeIds:[policy.bees[1].id],abstainingBeeIds:[policy.bees[2].id],attributionWeights:{[policy.bees[0].id]:1}};
attributeOutcome(policy,outcome);attributeOutcome(policy,outcome);assert.equal(policy.learningCycles,1);assert.equal(policy.bees.filter(b=>b.directLearningCycles>0).length,1);assert.equal(policy.bees[1].memory.at(-1).role,'OPPOSE');assert.equal(policy.bees[2].memory.at(-1).role,'ABSTAIN');assert.equal(policy.bees[3].learningCycles,0);
const rejected={...forward.directives[0],id:'REJECTED-1',decision:'REJECT',reasons:['TEST']},cash=lab.cash;
lifecycle.step(lab,{directives:[rejected]},market,{paperTradingEnabled:true},now);lifecycle.step(lab,{directives:[]},future,{paperTradingEnabled:true},now+300001);assert.equal(lab.cash,cash);assert.equal(lifecycle.results.at(-1).financialTrade,false);assert.equal(lifecycle.results.at(-1).outcome,'OPPORTUNITY_MISSED');
assert.equal(beeOrderAsPaperRow({status:'PSEUDO_EXECUTED',quantity:1}).displayStatus,'OBSERVED - NO EXECUTION');
console.log('PASS variable population, clone deweighting, simultaneous allocation, pretrade gates, Paper/Finance sequencing, attribution and counterfactuals');
