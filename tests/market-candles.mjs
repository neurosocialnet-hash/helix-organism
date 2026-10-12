import assert from 'node:assert/strict';
import {mountMarketCandles} from '../server/marketCandles.js';
import {CandleMarketBridge} from '../src/organism/candleMarketBridge.js';
let route,calls=0;mountMarketCandles({get:(path,handler)=>{route=handler;}},{chart:async()=>{calls++;return {meta:{currency:'USD'},quotes:[{date:new Date(Date.now()-7200000),open:10,high:12,low:9,close:11,volume:100},{date:new Date(),open:10,high:12,low:9,close:11,volume:100}]};}});
const read=async(asset='SPY',interval='60m')=>{const response={code:200,status(code){this.code=code;return this;},json(data){this.data=data;return this;}};await route({params:{asset},query:{interval}},response);return response;};
const result=await read();assert.equal(result.data.candles.length,1);assert.equal(result.data.provider,'YAHOO_FINANCE');await read();assert.equal(calls,1);assert.equal((await read('BTC')).code,400);assert.equal((await read('SPY','1m')).code,400);
const technical={candles:{}};const bridge=new CandleMarketBridge(technical,{fetcher:async url=>{const [asset,interval]=url.split('/').at(-1).split('?interval=');return {ok:true,json:async()=>({asset,interval,provider:'YAHOO_FINANCE',candles:result.data.candles})};}});await bridge.refresh();assert.equal(Object.keys(technical.candles).length,18);assert.equal(bridge.pending,false);
bridge.fetcher=async()=>{throw new Error('NETWORK');};await bridge.refresh();assert(Object.values(bridge.status).every(s=>!s.ready));assert.equal(Object.keys(technical.candles).length,18,'old bars retained, evaluator enforces freshness');
console.log('PASS candle route allowlist, real closed bars, cache and bridge recovery without invented candles');
