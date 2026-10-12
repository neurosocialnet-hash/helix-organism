import assert from 'node:assert/strict';
import {eaglePaperQuote} from '../src/organism/eaglePaperMarket.js';
const now=Date.now(),q={currency:'USD',regularMarketPrice:100,regularMarketTime:Math.floor(now/1000),bid:99.99,ask:100.01,bidSize:10,askSize:5},bars=Array.from({length:21},(_,i)=>({close:100+i}));
const r=eaglePaperQuote('SPY',q,bars,now);assert.equal(r.preTrade.liquidityNotional,500.05);assert(r.preTrade.volatility>0);assert(r.preTrade.spreadBps>0);assert.equal(eaglePaperQuote('SPY',{...q,bidSize:undefined},bars,now).preTrade.liquidityNotional,null);assert.equal(eaglePaperQuote('SPY',{...q,bid:undefined},bars,now).preTrade.spreadBps,null);assert.equal(eaglePaperQuote('SPY',{...q,regularMarketTime:(now-1000000)/1000},bars,now),null);assert.equal(eaglePaperQuote('SPY',{...q,currency:'EUR'},bars,now),null);
console.log('PASS measured paper pretrade, no invented spreads/liquidity, stale and currency rejection');
