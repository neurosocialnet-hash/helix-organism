import assert from 'node:assert/strict';
import {aggregateProposals,allocateResources} from '../src/organism/hiveIntelligence.js';
const now=Date.now();
const proposal=(id,intent='WAIT',extra={})=>({beeId:id,asset:'BTC',intent,confidence:intent==='WAIT'?.5:.75,risk:.02,strategyId:'SYN_BTC_MACD_EMA',strategyFamily:'TREND',correlationGroup:'ONE_FEED',rctAuthorized:true,technicalConfirmed:true,...extra});
const proposals=[proposal('BEE-03','ENTRY_PROPOSAL'),...Array.from({length:6},(_,i)=>proposal(`WAIT-${i}`))];
const calibration={status:'INSUFFICIENT_EVIDENCE',samples:0,checkedAt:now,experimentalPaper:{enabled:true,maxOrderFraction:.00105,bootstrapTransfer:{scope:'PAPER_ONLY',sourceStrategyId:'GITHUB_BBAND_RSI',targetStrategyIds:['SYN_BTC_MACD_EMA'],asset:'BTC',quoteCurrency:'USD',confidenceValidated:false},resources:[{asset:'BTC-USD',strategyId:'GITHUB_BBAND_RSI',scope:'PAPER_ONLY',samples:39,minimumConfidence:.7161394740649561,memoryId:'FIXTURE-GRAFT'}]}};
const context={mode:'PAPER',now,portfolio:{equity:100,cash:100,exposure:0,positions:{},drawdown:0,periodLoss:0},markets:{BTC:{instrument:'BTC_USD',price:100,quoteTime:now,marketOpen:true,volatility:.01,liquidityNotional:10000,spreadBps:2,slippageBps:1,rewardRisk:2,exitFeasible:true}}};
const run=(c=context,policy=calibration,bees=proposals)=>allocateResources(aggregateProposals(bees),c,{confidenceCalibration:policy}).directives[0];
const d=run();assert.equal(d.decision,'APPROVE');assert.equal(d.effectiveConfidence,.75);assert.ok(Math.abs(d.population_mean_confidence-.5357142857142857)<1e-12);assert.equal(d.confidenceValidated,false);assert.equal(d.bootstrapTransfer,true);assert.equal(d.independent_evidence,0);assert.equal(d.distinct_evidence_groups,1);assert.ok(d.allocatedNotional<=.105000001);
const missing=run({...context,markets:{BTC:{...context.markets.BTC,rewardRisk:null}}});assert.equal(missing.decision,'WAIT');assert.ok(missing.reasons.includes('MISSING_REWARDRISK'));
for(const instrument of ['BTC_USDT',undefined]){assert.ok(run({...context,markets:{BTC:{...context.markets.BTC,instrument}}}).reasons.includes('MEMORY_CONFIDENCE_UNCALIBRATED'));}
assert.ok(run({...context,mode:'LIVE'}).reasons.includes('MEMORY_CONFIDENCE_UNCALIBRATED'));
assert.ok(run(context,{...calibration,experimentalPaper:{...calibration.experimentalPaper,bootstrapTransfer:null}}).reasons.includes('MEMORY_CONFIDENCE_UNCALIBRATED'));
assert.ok(run(context,calibration,proposals.map(p=>({...p,strategyId:'OTHER'}))).reasons.includes('MEMORY_CONFIDENCE_UNCALIBRATED'));
const validated=run(context,{...calibration,status:'CALIBRATED',samples:30,minimumConfidence:.8});assert.equal(validated.bootstrapTransfer,false);assert.equal(validated.confidenceValidated,true);assert.ok(validated.reasons.includes('CONFIDENCE_RISK_GATE'));
const clone=run(context,calibration,[...proposals,proposal('CLONE','ENTRY_PROPOSAL')]);assert.equal(clone.effectiveConfidence,.75);assert.equal(clone.distinct_evidence_groups,1);
console.log('PASS paper bootstrap: abstentions, provenance, USD matching, scope, risk gates, clone deweighting and calibrated-policy replacement');
