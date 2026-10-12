import assert from 'node:assert/strict';
import {acceptsMemoryGeneration} from '../server/learning/memoryGeneration.js';
import {MemorySuperintendence} from '../src/organism/memorySuperintendence.js';
assert.equal(acceptsMemoryGeneration(undefined,{}),true);
assert.equal(acceptsMemoryGeneration('new',{}),false);
assert.equal(acceptsMemoryGeneration('new',{persistence:{memoryGeneration:'old'}}),false);
assert.equal(acceptsMemoryGeneration('new',{persistence:{memoryGeneration:'new'}}),true);
const original=globalThis.fetch;let body;
try{
 globalThis.fetch=async(_,options)=>{body=JSON.parse(options.body);return {ok:true,json:async()=>({stored:true,verified:true,recordedAt:'fixture',beeCount:0})};};
 const memory=new MemorySuperintendence();memory.memoryGeneration='new';
 await memory.record({bee:{bees:[]}});
 assert.equal(body.persistence.memoryGeneration,'new');
 assert.equal(acceptsMemoryGeneration('new',body),true);
}finally{globalThis.fetch=original;}
console.log('PASS empty-memory generation: old/missing writers blocked, current writer accepted, existing installations compatible');
