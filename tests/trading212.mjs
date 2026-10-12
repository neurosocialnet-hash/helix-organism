import assert from "node:assert/strict";

process.env.TRADING_MODE="demo";
process.env.MAX_ORDER_VALUE="10";
process.env.MIN_EXECUTION_CONFIDENCE="0.65";
const {ExecutionEngine}=await import("../server/execution/executionEngine.js");

const submitted=[];
const broker={environment:"demo",ordersEnabled:()=>true,status:()=>({configured:true}),placeMarketOrder:async order=>{submitted.push(order);return{id:"demo-order-1"}}};
const engine=new ExecutionEngine();
const intent={symbol:"SPY",ticker:"SPY_US_EQ",side:"BUY",sizeFraction:.005,confidence:.8,estimatedPrice:500,quantity:.001,quoteTimestamp:new Date().toISOString(),periodKey:"candle-1"};
const accepted=await engine.accept(intent,broker);
assert.equal(accepted.status,"SUBMITTED");
assert.deepEqual(submitted,[{ticker:"SPY_US_EQ",quantity:.001}]);
assert.equal((await engine.accept(intent,broker)).reason,"duplicate-asset-period");
await assert.rejects(()=>engine.accept({...intent,periodKey:"candle-2",estimatedPrice:500,quantity:.1},broker),/order-value-cap-exceeded/);

process.env.T212_ENV="demo";
process.env.T212_API_KEY="key";
process.env.T212_API_SECRET="secret";
process.env.T212_ALLOW_ORDERS="true";
process.env.T212_SYMBOL_MAP='{"SPY":"SPY_US_EQ"}';
const calls=[];
const {Trading212Adapter}=await import("../server/brokers/trading212Adapter.js");
const adapter=new Trading212Adapter({fetchImpl:async(url,options)=>{calls.push({url,options});return{ok:true,status:200,json:async()=>({id:"order"})}}});
assert.equal(adapter.resolveTicker("SPY"),"SPY_US_EQ");
await adapter.placeMarketOrder({ticker:"SPY_US_EQ",quantity:.001});
assert.equal(calls[0].url,"https://demo.trading212.com/api/v0/equity/orders/market");
assert.equal(calls[0].options.method,"POST");
assert.deepEqual(JSON.parse(calls[0].options.body),{ticker:"SPY_US_EQ",quantity:.001});
console.log("PASS trading212 gated execution");
