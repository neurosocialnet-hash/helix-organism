import assert from 'node:assert/strict';
import {SuperInstanceAI} from '../src/organism/superInstanceAI.js';
const originalFetch=globalThis.fetch,originalStorage=globalThis.localStorage;
try{
 let requests=0,saved=[];
 globalThis.fetch=async()=>{requests++;throw Error('Offline: no network permitted in quick mode');};
 globalThis.localStorage={getItem:()=>null,setItem:(_key,value)=>{saved=JSON.parse(value);}};
 const engine=new SuperInstanceAI({snapshot:()=>({tick:5,executionMode:'PAPER',lab:{cash:80,equity:100,positions:{SPY:1}},bee:{bees:[],technical:{lastSignals:{}}}})},{quality:()=>({name:'HIGH'})});
 const start=performance.now();
 const reply=await engine.ask('Cómo está la cartera',{mode:'quick'});
 const elapsed=performance.now()-start;
 assert.equal(reply.quick,true);assert.equal(reply.provider,'local');
 assert.match(reply.answer,/EQUITY 100/);assert.match(reply.answer,/CASH 80/);
 assert.equal(requests,0);assert.equal(saved.length,2);assert.equal(saved[1].content,reply.answer);
 assert.equal((await engine.ask('  ',{mode:'quick'})).answer,'ESCRIBE UNA CONSULTA.');
 assert.equal(saved.length,2);
 console.log(JSON.stringify({result:'PASS',networkRequests:requests,historyEntries:saved.length,quickResponseMs:elapsed,scope:'isolated fixture, no production trading writes'}));
}finally{globalThis.fetch=originalFetch;globalThis.localStorage=originalStorage;}
