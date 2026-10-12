import {EAGLE_ACTION_ID} from '../src/organism/eagleActionLogic.js';
import assert from 'node:assert/strict';
import {StrategyTechnicalEngine} from '../src/organism/strategyTechnicalEngine.js';
import {STRATEGY_CATALOG} from '../src/organism/strategyRepository.js';
import {candleStrategy} from '../src/organism/candleStrategies.js';
const engine=new StrategyTechnicalEngine();
for(let i=0;i<100;i++)engine.observe({market:{assets:{spy:{price:100+i*.1+Math.sin(i)*.2,quoteTimestamp:1000+i},qqq:{price:110+i*.08,quoteTimestamp:1000+i},gld:{price:90+i*.05,quoteTimestamp:1000+i},tlt:{price:80+i*.03,quoteTimestamp:1000+i}}}});
for(const strategy of STRATEGY_CATALOG){const signal=engine.evaluate(strategy,'SPY',{hasPosition:false,volatility:.1});assert.notEqual(signal.reason,'UNSUPPORTED_STRATEGY',strategy.id);assert.equal(signal.ready,!candleStrategy(strategy.id)&&strategy.id!==EAGLE_ACTION_ID,strategy.id);if(candleStrategy(strategy.id))assert.equal(signal.reason,'REAL_OHLCV_UNAVAILABLE','quotes cannot substitute real OHLCV');assert.equal(typeof signal.entry,'boolean');assert.equal(Number.isFinite(signal.confidence),true);}
const fast=STRATEGY_CATALOG.find(s=>s.id==='FAST_EMA_MOMENTUM');
assert.equal(engine.evaluate(fast,'QQQ').entry,true);
const warm=new StrategyTechnicalEngine();warm.observe({market:{assets:{spy:{price:100,quoteTimestamp:1000}}}});
assert.equal(warm.evaluate(fast,'SPY').ready,false);
console.log('PASS every catalog strategy has an evaluator; real history required, positive EMA signal and finite metrics');
