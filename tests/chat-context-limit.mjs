import assert from 'node:assert/strict';
import {chatRequestContext} from '../src/organism/chatRequestContext.js';
import {SuperInstanceAI} from '../src/organism/superInstanceAI.js';
const context={market:{state:'OPEN'},portfolio:{cash:100},rescue:{rows:Array.from({length:1000},()=>({text:'x'.repeat(4000)}))},huge:'a'.repeat(70000)};
assert.ok(JSON.stringify(context).length>30000);
const bounded=chatRequestContext(context);
assert.ok(JSON.stringify(bounded).length<12000);
assert.equal(bounded.portfolio.cash,100);assert.equal(bounded.market.state,'OPEN');assert.equal(bounded.transport.truncated,true);
assert.equal(context.huge.length,70000);
globalThis.localStorage={getItem:()=>null,setItem:()=>{}};
const engine=new SuperInstanceAI({},{});engine.context=()=>context;engine.refreshExternalKnowledge=async()=>{};
const original=globalThis.fetch;
try{
 globalThis.fetch=async(url,options)=>{const request=JSON.parse(options.body);assert.ok(JSON.stringify(request.context).length<12000);assert.equal(request.stream,true);return new Response(JSON.stringify({answer:'Disponible',provider:'llamafile'}),{headers:{'content-type':'application/json'}})};
 assert.equal((await engine.ask('memoria')).answer,'Disponible');
}finally{globalThis.fetch=original}
console.log('PASS oversized live context is bounded before transport; full local context preserved');
