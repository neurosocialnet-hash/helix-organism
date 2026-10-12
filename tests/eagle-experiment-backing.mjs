import assert from 'node:assert/strict';
import {normalizeEagleBacking,eagleContext} from '../src/organism/eagleExperimentBacking.js';
const now=Date.now(),e={id:'actual-signal',at:new Date(now).toISOString(),symbol:'BTC-USD',scope:'OJO_ONLY',executionMode:'PAPER',directive:{interval:'1d',helix:[{strategyId:'TREND',ready:true,entry:true,exit:false}]}};
const b=normalizeEagleBacking({experiments:[e,e,{...e,id:'stale',at:new Date(now-1000000).toISOString()}],performance:{closedTrades:0}},now);
assert.equal(b.resources.length,1);assert.equal(b.closedTrades,0);assert.equal(b.confidenceValidated,false);
assert.equal(eagleContext(b,'BTC',['TREND'],{instrument:'BTC_USDT'},now).length,0);
const matched=eagleContext(b,'BTC',['TREND'],{instrument:'BTC_USD',interval:'1m'},now);assert.equal(matched.length,1);assert.equal(matched[0].horizonMatched,false);assert.equal(matched[0].independentVote,false);
assert.equal(eagleContext(b,'BTC',['OTHER'],{instrument:'BTC_USD'},now).length,0);
assert.equal(eagleContext(b,'BTC',['TREND'],{instrument:'BTC_USD'},now+1000000).length,0);
console.log('PASS eagle backing: freshness, deduplication, currency, strategy, horizon and no confidence inflation');

assert.equal(eagleContext({...b,checkedAt:now+1000},'BTC',['TREND'],{instrument:'BTC_USD'},now).length,0);
assert.equal(eagleContext({...b,checkedAt:NaN},'BTC',['TREND'],{instrument:'BTC_USD'},now).length,0);
