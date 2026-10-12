import assert from 'node:assert/strict';
import {microInvestmentSize,MICRO_STRATEGY_ID} from '../src/organism/microInvestment.js';
import {evaluateCandleStrategy,candleStrategy} from '../src/organism/candleStrategies.js';
import {executionOwnerForProposals} from '../server/executionOwner.js';
assert.equal(executionOwnerForProposals([{beeId:'BEE-03'}]),'SEVENBEE');assert.equal(executionOwnerForProposals([{beeId:'BEE03'}]),'SEVENBEE');assert.equal(executionOwnerForProposals([{beeId:'BEE-003'}]),'HELIX');
const size=microInvestmentSize({equity:100,cash:100,price:600,stopDistance:6,feeRate:.001,spreadBps:1,slippageBps:1});assert(size.ready);assert(size.notional<=.1);assert(size.quantity<1);assert(size.notional*size.riskFraction<=size.maxLossBudget);assert.equal(microInvestmentSize({equity:100,cash:0,price:600,stopDistance:6}).ready,false);
const now=Date.now(),candles=Array.from({length:40},(_,i)=>({time:now-(41-i)*300000,open:100+i*.1,close:100.05+i*.1,high:100.1+i*.1,low:99.95+i*.1,volume:100})),packet={provider:'YAHOO_FINANCE',interval:'5m',candles};
assert(candleStrategy(MICRO_STRATEGY_ID));const entry=evaluateCandleStrategy(MICRO_STRATEGY_ID,packet,{now});assert(entry.ready&&entry.entry);assert(entry.metrics.stopDistance>0);const exit=evaluateCandleStrategy(MICRO_STRATEGY_ID,packet,{now,hasPosition:true,entryPrice:90});assert(exit.exit);assert(!evaluateCandleStrategy(MICRO_STRATEGY_ID,{...packet,candles:candles.slice(0,3)},{now}).ready);
console.log('PASS fractional micro sizing, loss/capital bounds, OHLCV entry and exit, warmup, 7Bee ownership identifiers');
