import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {decideWithMemory} from '../src/organism/memoryDecision.js';
import {aggregateProposals,allocateResources} from '../src/organism/hiveIntelligence.js';
const proposals=[{beeId:'BEE-03',asset:'BTC',intent:'ENTRY_PROPOSAL',strategyId:'SYN_BTC_MACD_EMA',confidence:.75,risk:.01,rctAuthorized:true,technicalConfirmed:true},...Array.from({length:999},(_,i)=>({beeId:'OBSERVER-'+i,asset:'BTC',intent:'WAIT',strategyId:'NONE',confidence:0,risk:1}))];
const risk={scope:'PAPER_ONLY',confidenceValidated:false,samples:39,wins:24,losses:15,rewardRisk:.70,minimumRewardRisk:.625,meanNetReward:.001};
const resource={asset:'BTC-USD',strategyId:'GITHUB_BBAND_RSI',samples:39,minimumConfidence:.716,memoryId:'TRAINING',scope:'PAPER_ONLY',rewardRiskEvidence:risk};
const calibration={status:'INSUFFICIENT_EVIDENCE',source:'C_CONSOLIDATED_MEMORY',samples:0,checkedAt:1001,experimentalPaper:{enabled:true,scope:'PAPER_ONLY',confidenceValidated:false,maxOrderFraction:.00105,resources:[resource],bootstrapTransfer:{scope:'PAPER_ONLY',confidenceValidated:false,asset:'BTC',quoteCurrency:'USD',sourceStrategyId:resource.strategyId,targetStrategyIds:['SYN_BTC_MACD_EMA']}}};
const context={mode:'PAPER',now:1000,portfolio:{equity:100,cash:100,exposure:0,positions:{},periodLoss:0},markets:{BTC:{instrument:'BTC_USD',price:100,quoteTime:1000,marketOpen:true,volatility:.01,liquidityNotional:100000,spreadBps:1,slippageBps:1,rewardRisk:null,exitFeasible:true}}};
const before=JSON.stringify({proposals,context,calibration});
const old=allocateResources(aggregateProposals(proposals),context,{confidenceCalibration:calibration}).directives[0];assert(old.reasons.includes('MEMORY_CONFIDENCE_UNCALIBRATED'));
const result=await decideWithMemory(proposals,context,{},async()=>calibration,()=>1002),d=result.directives[0];assert.equal(result.execution,false);assert.equal(d.decision,'APPROVE');assert.equal(d.rewardRiskBasis,'SUPERMEMORY_EXPERIMENTAL_NET_PAYOFF');assert.equal(d.rewardRiskUsed,.70);assert.equal(d.minimumRewardRiskUsed,.625);assert.equal(d.confidenceValidated,false);assert.equal(d.riskMemoryApplications[0].transfer,true);assert.equal(d.entrepreneurBeeId,'BEE-03');assert(d.allocatedNotional<=.105);assert.equal(JSON.stringify({proposals,context,calibration}),before);
for(const riskPatch of [{meanNetReward:-.1},{samples:29},{losses:0},{rewardRisk:NaN},{scope:'LIVE'},{confidenceValidated:true}]){const invalid={...calibration,experimentalPaper:{...calibration.experimentalPaper,resources:[{...resource,rewardRiskEvidence:{...risk,...riskPatch}}]}};const r=await decideWithMemory(proposals,context,{},async()=>invalid,()=>1002);assert.equal(r.directives[0].decision,'WAIT');assert(r.directives[0].reasons.includes('MISSING_REWARDRISK'));}
for(const patch of [{mode:'LIVE'},{mode:'PAPER',markets:{BTC:{...context.markets.BTC,instrument:'BTC_USDT'}}}])assert.notEqual((await decideWithMemory(proposals,{...context,...patch},{},async()=>calibration,()=>1002)).directives[0].decision,'APPROVE');
assert.equal((await decideWithMemory(proposals,context,{},async()=>({...calibration,checkedAt:1003}),()=>1002)).directives[0].decision,'WAIT');
console.log('PASS decision clock after memory read, PAPER net payoff prior, independent entrepreneur, budget, no mutation, malformed/stale/negative evidence and LIVE exclusion');

const payoffUnit=spawnSync(process.env.PYTHON||(process.platform==='win32'?'py':'python3'),[fileURLToPath(new URL('./test_memory_payoff.py',import.meta.url))],{encoding:'utf8'});assert.equal(payoffUnit.status,0,payoffUnit.stderr);
