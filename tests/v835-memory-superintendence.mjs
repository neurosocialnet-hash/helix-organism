import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BeePolicy } from '../src/organism/beePolicy.js';

const root=fileURLToPath(new URL('../',import.meta.url));
const script=join(root,'server','learning','memory_store.py');
const dir=mkdtempSync(join(tmpdir(),'dna-memory-superintendence-'));
const db=join(dir,'memory.sqlite');
const policy=new BeePolicy();
policy.learningTrace.push({cycle:1,orderId:'TEST-1',ticker:'SPY',action:'BUY',predicted:.01,observed:.02,reward:.01,predictionError:.01,dopamineDelta:.01,synapsesUpdated:17,weightDelta:.00004,timing:'ON_TIME',strategyId:'TREND_EMA_12_26',beeIds:['BEE-001'],memorySaved:true,monetaryPnl:.25});
const payload={tick:1,state:{operatingMode:'PAPER TRADING',regime:'FORAGING',energy:.8,reserves:.9,health:.9,stress:.1},opportunities:[],market:{},environment:{},brain:{},feeds:{},lab:{},bee:policy.snapshot()};
const run=(command,input)=>spawnSync(process.env.PYTHON||'python3',[script,db,command],{input:input?JSON.stringify(input):undefined,env:{...process.env,HELIX_ALLOW_TEST_MEMORY_CREATE:'1'},encoding:'utf8',maxBuffer:16*1024*1024});
try{
  const written=run('record',payload);assert.equal(written.status,0,written.stderr);
  const receipt=JSON.parse(written.stdout);assert.equal(receipt.verified,true);assert.equal(receipt.beeCount,1000);assert.equal(receipt.strategyProfileCount,1000);assert.equal(receipt.learningTraceCount,1);
  const throttled=JSON.parse(run('record',payload).stdout);assert.equal(throttled.throttled,true);
  const status=JSON.parse(run('status').stdout);assert.equal(status.integrity,'ok');assert.equal(status.lastWriteOk,true);assert.equal(status.latestBeeCount,1000);assert.equal(status.strategyProfileCount,1000);assert.equal(status.strategicExperiences,1);assert.equal(status.samples,1);assert.equal(status.universalMemoryEntries>0,true);assert.equal(status.universalMemoryMaxEntries,4096);assert.equal(status.universalMemoryMaxBytes,64*1024*1024);
  const recent=JSON.parse(run('recent').stdout);assert.equal(recent.restored,true);assert.equal(recent.bee.bees.length,1000);assert.equal(recent.bee.bees[0].strategyProfile.baseStrategyId.length>0,true);
  console.log('V8.35 memory superintendence: PASS');
} finally { rmSync(dir,{recursive:true,force:true}); }
