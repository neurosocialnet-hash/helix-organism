import assert from 'node:assert/strict';
import {aiStatus,answerSuperinstance} from '../server/ai/superinstanceAI.js';
const keys=['HELIX_AI_PROVIDER','HELIX_LOCAL_AI_URL','HELIX_LOCAL_AI_MODEL'];
const before=Object.fromEntries(keys.map(key=>[key,process.env[key]]));
const originalFetch=globalThis.fetch;
try{
 process.env.HELIX_AI_PROVIDER='local';process.env.HELIX_LOCAL_AI_URL='http://127.0.0.1:8087/v1';process.env.HELIX_LOCAL_AI_MODEL='helix-usb-qwen3';
 assert.equal(aiStatus().provider,'llamafile');assert.equal(aiStatus().keyConfigured,false);
 let calls=0;
 globalThis.fetch=async(url,options)=>{
  calls++;assert.equal(url,'http://127.0.0.1:8087/v1/chat/completions');assert.equal(options.headers.Authorization,undefined);
  const body=JSON.parse(options.body);assert.equal(body.model,'helix-usb-qwen3');assert.equal(body.stream,false);
  assert.match(body.messages[0].content,/No puedes ejecutar operaciones/);assert.match(body.messages.at(-1).content,/PAPER/);
  assert.match(body.messages.at(-1).content,/CONTEXTO TRUNCADO/);assert.equal(body.messages.length,4);
  return{ok:true,json:async()=>({model:'helix-usb-qwen3',choices:[{message:{content:'<think>reasoning</think>Saldo PAPER: 123.'}}]})};
 };
 const answer=await answerSuperinstance({message:'Analiza PAPER',history:Array.from({length:8},()=>({role:'user',content:'a'.repeat(2000)})),context:{mode:'PAPER',cash:123,padding:'x'.repeat(9000)}});
 assert.equal(answer.answer,'Saldo PAPER: 123.');assert.equal(answer.provider,'llamafile');assert.equal(calls,1);
 globalThis.fetch=async()=>{throw new Error('USB offline')};
 await assert.rejects(()=>answerSuperinstance({message:'status'}),/USB offline/);
 process.env.HELIX_LOCAL_AI_URL='https://example.com/v1';assert.throws(()=>aiStatus(),/loopback/);
 process.env.HELIX_LOCAL_AI_URL='http://127.0.0.1:8087/v1';await assert.rejects(()=>answerSuperinstance({message:''}),/message-required/);
 process.env.HELIX_AI_PROVIDER='openai';assert.notEqual(aiStatus().provider,'llamafile');
 console.log('PASS local USB provider, bounded context, read-only instructions, failure isolation and cloud compatibility');
}finally{
 globalThis.fetch=originalFetch;
 for(const key of keys){if(before[key]===undefined)delete process.env[key];else process.env[key]=before[key]}
}
