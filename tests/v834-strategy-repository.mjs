import assert from 'node:assert/strict';
import { BeePolicy } from '../src/organism/beePolicy.js';
import { STRATEGY_CATALOG, applyStrategyToBee, strategyForScenario } from '../src/organism/strategyRepository.js';
import { StrategyTechnicalEngine } from '../src/organism/strategyTechnicalEngine.js';

assert.ok(STRATEGY_CATALOG.length >= 7, 'catalog must contain the agreed strategy families');
for (const strategy of STRATEGY_CATALOG) {
  assert.ok(strategy.id && strategy.version && strategy.entry && strategy.exit, `incomplete strategy ${strategy.id}`);
  assert.ok(strategy.source?.project && strategy.source?.url, `missing source metadata ${strategy.id}`);
  assert.ok(strategy.risk && Number.isFinite(strategy.risk.maxPositionPct), `missing risk policy ${strategy.id}`);
}

const policy = new BeePolicy();
assert.equal(policy.bees.length, 1000);
assert.ok(policy.bees.every(bee => bee.strategyProfile?.baseStrategyId), 'every bee needs an embedded base strategy');
assert.ok(policy.bees.every(bee => bee.strategyProfile?.defensiveStrategyId && bee.strategyProfile?.abstentionStrategyId), 'every bee needs defensive and abstention strategies');
const bee = policy.bees[0];
const immutableBase = bee.strategyProfile.baseStrategyId;
assert.equal(applyStrategyToBee(bee, 'TREND_EMA_12_26'), true);
assert.equal(bee.strategyProfile.baseStrategyId, immutableBase, 'manual assignment must not overwrite the base strategy');
assert.equal(bee.strategyProfile.activeStrategyId, 'TREND_EMA_12_26');
assert.equal(strategyForScenario(bee, 'SHOCK').id, 'DEFENSIVE_VOLATILITY');
assert.equal(policy.snapshot().strategyRepository.length, STRATEGY_CATALOG.length);

const technical=new StrategyTechnicalEngine();
for(let index=0;index<26;index++)technical.observe({market:{assets:{SPY:{price:100,quoteTimestamp:index+1}}}});
technical.observe({market:{assets:{SPY:{price:110,quoteTimestamp:27}}}});
const emaStrategy=STRATEGY_CATALOG.find(strategy=>strategy.id==='TREND_EMA_12_26');
const confirmation=technical.evaluate(emaStrategy,'SPY');
assert.equal(confirmation.ready,true);
assert.equal(confirmation.entry,true,'rising EMA history must confirm the trend entry');
assert.ok(confirmation.confidence>.55,'technical confirmation must provide a confidence contribution');
assert.equal(technical.evaluate(emaStrategy,'DAX').reason,'ASSET_NOT_ALLOWED');
const restoredTechnical=new StrategyTechnicalEngine();restoredTechnical.restore(technical.snapshot());
assert.equal(restoredTechnical.closes('SPY').length,27,'technical history must survive policy restore');

console.log('V8.34 embedded bee strategy repository: PASS');
