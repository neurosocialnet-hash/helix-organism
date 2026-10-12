import assert from 'node:assert/strict';
import {applyPaperDirective} from '../server/learning/paperDirective.js';
import {aggregateProposals,allocateResources} from '../src/organism/hiveIntelligence.js';
const now=Date.now();
const evidence={scope:'PAPER_ONLY',confidenceValidated:false,samples:39,wins:24,losses:15,rewardRisk:.70,minimumRewardRisk:.625,meanNetReward:.001};
const memory=applyPaperDirective({source:'C_CONSOLIDATED_MEMORY',status:'NO_VALIDATED_THRESHOLD',samples:0,checkedAt:now,experimentalPaper:{enabled:true,scope:'PAPER_ONLY',resources:[{asset:'BTC-USD',strategyId:'GITHUB_BBAND_RSI',minimumConfidence:.716,samples:39,memoryId:'TEST_PRIOR',scope:'PAPER_ONLY',rewardRiskEvidence:evidence}]}});
const context={mode:'PAPER',now,portfolio:{equity:100,cash:100,exposure:0,positions:{},periodLoss:0},markets:{BTC:{instrument:'BTC_USD',price:100,quoteTime:now,marketOpen:true,volatility:.01,liquidityNotional:100000,spreadBps:1,slippageBps:1,exitFeasible:true}}};
for(const strategyId of ['MACD_RHYTHM_ALIGNMENT','TREND_EMA_12_26']){
 const proposal={beeId:'TEST_BEE',asset:'BTC',intent:'ENTRY_PROPOSAL',strategyId,confidence:.75,risk:.01,rctAuthorized:true,technicalConfirmed:true};
 const decide=(m=memory,c=context,p=proposal)=>allocateResources(aggregateProposals([p]),c,{confidenceCalibration:m}).directives[0];
 const d=decide();assert.equal(d.decision,'APPROVE');assert.equal(d.confidenceValidated,false);assert.equal(d.bootstrapTransfer,true);assert(d.allocatedNotional<=100*memory.experimentalPaper.maxOrderFraction);
 assert.equal(d.memoryApplications[0].sourceStrategyId,'GITHUB_BBAND_RSI');assert.equal(d.memoryApplications[0].appliedStrategyId,strategyId);
 assert.notEqual(decide(memory,{...context,mode:'LIVE'}).decision,'APPROVE');
 assert.notEqual(decide(memory,context,{...proposal,technicalConfirmed:false}).decision,'APPROVE');
 assert.notEqual(decide(memory,context,{...proposal,confidence:.70}).decision,'APPROVE');
 const negative={...memory,experimentalPaper:{...memory.experimentalPaper,resources:memory.experimentalPaper.resources.map(r=>({...r,rewardRiskEvidence:{...evidence,meanNetReward:-.01}}))}};
 assert.notEqual(decide(negative).decision,'APPROVE');
 const disabled={...memory,experimentalPaper:{...memory.experimentalPaper,bootstrapTransfer:null}};
 assert.notEqual(decide(disabled).decision,'APPROVE');
}
console.log('PASS Helix native EMA/MACD use explicitly experimental PAPER bootstrap; signal, confidence, budget, positive payoff and LIVE boundaries enforced');
