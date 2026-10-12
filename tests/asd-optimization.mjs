import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {performance} from 'node:perf_hooks';
import {EconomyCore,EconomyProjection} from '../plugins/economy/economy-core.js';
import {generateBeeProposals} from '../src/organism/beeProposals.js';
import {BeePolicy} from '../src/organism/beePolicy.js';

const now=Date.now(),realNow=Date.now;
const checkpoint=JSON.parse(fs.readFileSync('C:/Users/NETBOX/helix-memory-topology/ASD_CHECKPOINT.json','utf8'));
const priorCoreSource=fs.readFileSync(path.join(checkpoint.directory,'plugins/economy/economy-core.js'),'utf8');
const PriorEconomyCore=(await import('data:text/javascript;base64,'+Buffer.from(priorCoreSource).toString('base64'))).EconomyCore;
const observations=Array.from({length:6000},(_,i)=>({source:'BENCHMARK_FIXTURE',category:'news',region:'GLOBAL',metric:'headline',value:'Fixture '+i%750,referencePeriod:new Date(now-1000).toISOString(),timestamp:new Date(now-1000).toISOString(),retrievedAt:new Date(now+i).toISOString(),metadata:{url:'https://example.invalid/'+i%750},heat:null}));
// Fixture data stays in RAM; no writes to any operational memory or ledger.
const core=new PriorEconomyCore();core.observations=observations;
const projection=new EconomyProjection();
for(const time of [now,now+3*86400000])assert.deepEqual(projection.read(observations,time),core.rebuild(time));
assert.equal(projection.selectionBuilds,1);
assert.equal(projection.read(observations,now+3*86400000).coverage.stale,750,'cached selection must not freeze freshness');
const changed=[...observations,{...observations[0],value:'New fixture',metadata:{url:'https://example.invalid/new'}}];
projection.read(changed,now);assert.equal(projection.selectionBuilds,2,'new storage snapshot invalidates selection');
const bench=(fn,count=100)=>{for(let i=0;i<10;i++)fn();const cpu=process.cpuUsage(),start=performance.now();for(let i=0;i<count;i++)fn();return {wallMs:performance.now()-start,cpuUs:process.cpuUsage(cpu),iterations:count,rssBytes:process.memoryUsage().rss,heapBytes:process.memoryUsage().heapUsed};};
const economyBefore=bench(()=>core.rebuild(now));
projection.read(observations,now);
const economyAfter=bench(()=>projection.read(observations,now));

const assets=['SPY','QQQ','GLD','TLT','NEE','AVGO','FSLR','NVDA','ASML','TSM'];
const opportunities=new Map(assets.map((asset,i)=>[asset,{asset,confidence:.8-i*.01,risk:.1}]));

let original=fs.readFileSync(path.join(checkpoint.directory,'src/organism/beeProposals.js'),'utf8');
original=original.replace(/from\s+(['"])(\.\/[^'"]+)\1/g,(_,quote,relative)=>'from '+quote+new URL(relative,new URL('../src/organism/beeProposals.js',import.meta.url)).href+quote);
const beforeGenerate=(await import('data:text/javascript;base64,'+Buffer.from(original).toString('base64'))).generateBeeProposals;
const fixture={executionMode:'PAPER',state:{strategyOperationMode:'ADAPTIVE'},environment:{risk:.1},feeds:{divergence:.1},opportunities:[...opportunities.values()],market:{provider:'BENCHMARK_FIXTURE',assets:Object.fromEntries(assets.map((asset,i)=>[asset.toLowerCase(),{price:100+i,quoteTimestamp:now,preTrade:{volatility:.01,liquidityNotional:10000,spreadBps:1,slippageBps:1,exitFeasible:true}}]))}};
const makePolicy=()=>{const policy=new BeePolicy({population:1000});for(const bee of policy.bees){bee.sessionMode='OPERATING';bee.readiness=.8;}for(const asset of assets)policy.technical.history[asset]=Array.from({length:70},(_,i)=>({time:now-(71-i)*1000,close:100+i*.01}));return policy;};
try{
 Date.now=()=>now;
 const left=makePolicy(),right=makePolicy();right.bees=structuredClone(left.bees);
 beforeGenerate(left,structuredClone(fixture),{state:'HARVEST',quality:.8});
 generateBeeProposals(right,structuredClone(fixture),{state:'HARVEST',quality:.8});
 assert.deepEqual(right.proposals,left.proposals,'1000-bee outputs identical to checkpoint');
 assert.deepEqual(right.bees,left.bees,'bee behavior and targets identical to checkpoint');
 const oldPolicy=makePolicy(),newPolicy=makePolicy();newPolicy.bees=structuredClone(oldPolicy.bees);
 const proposalBefore=bench(()=>beforeGenerate(oldPolicy,fixture,{state:'HARVEST',quality:.8}),20);
 const proposalAfter=bench(()=>generateBeeProposals(newPolicy,fixture,{state:'HARVEST',quality:.8}),20);
 const metrics={fixtureOnly:true,economy:{before:economyBefore,after:economyAfter,selectionBuilds:projection.selectionBuilds},proposals:{before:proposalBefore,after:proposalAfter,bees:1000,identicalOutputs:true,selectionOptimizationRetained:false,decisionsGenerated:newPolicy.proposals.length,operationsExecuted:0},limitations:['In-memory benchmark, not end-to-end disk latency or profitability','RSS is a process snapshot; before/after share a process and GC, not a memory saving claim','No database I/O, real orders or persistent learning performed']};
 fs.mkdirSync('C:/Users/NETBOX/helix-memory-topology/asd-results',{recursive:true});
 fs.writeFileSync('C:/Users/NETBOX/helix-memory-topology/asd-results/benchmark.json',JSON.stringify(metrics,null,2));
 console.log(JSON.stringify(metrics));
}finally{Date.now=realNow;}
console.log('PASS checkpoint equivalence, fresh Economy aging and snapshot invalidation');
