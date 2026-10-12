import assert from 'node:assert/strict';import {aggregateProposals,allocateResources} from '../src/organism/hiveIntelligence.js';
const now=Date.now(),p={beeId:'B',asset:'BTC',intent:'EXIT_PROPOSAL',confidence:.01,risk:1,strategyId:'TEST',rctAuthorized:true,technicalConfirmed:true};
const m={price:100,quoteTime:now,marketOpen:true,volatility:.01,liquidityNotional:10000,spreadBps:2,slippageBps:1,rewardRisk:null,exitFeasible:true};
const c={mode:'PAPER',now,portfolio:{equity:100,cash:90,exposure:10,positions:{BTC:.1}},markets:{BTC:m},lastExecutionAt:{BTC:now-1000}};
const opts={confidenceCalibration:{status:'INSUFFICIENT_EVIDENCE',samples:0,checkedAt:now}};
const result=allocateResources(aggregateProposals([p]),c,opts).directives[0];assert.equal(result.decision,'APPROVE');assert.ok(result.quantity>0);
const closed=allocateResources(aggregateProposals([p]),{...c,markets:{BTC:{...m,marketOpen:false}}},opts).directives[0];assert.equal(closed.decision,'WAIT');assert.ok(closed.reasons.includes('MARKET_CLOSED'));
const buy=allocateResources(aggregateProposals([{...p,intent:'ENTRY_PROPOSAL',confidence:.9,risk:.1}]),c,opts).directives[0];assert.notEqual(buy.decision,'APPROVE');assert.ok(buy.reasons.includes('MEMORY_CONFIDENCE_UNCALIBRATED'));assert.ok(buy.reasons.includes('MISSING_REWARDRISK'));assert.ok(buy.reasons.includes('COOLDOWN'));
console.log('PASS exit gates: valid PAPER exit is not blocked by entry calibration, reward/risk or entry cooldown; closed market and BUY gates retained');
