import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {EconomyCore,normalizeObservation} from '../plugins/economy/economy-core.js';
import {makeConnectors} from '../plugins/economy/connectors.js';
import {EconomyService} from '../server/plugins/economyRoutes.js';
import {GameDevsService} from '../server/plugins/gameDevsRoutes.js';
const home=fs.mkdtempSync(path.join(os.tmpdir(),'helix-economy-')),date=new Date().toISOString().slice(0,10);
const observation={source:'ECB',category:'fx',region:'EU',metric:'EUR/USD',value:1.1,referencePeriod:date,timestamp:new Date().toISOString(),heat:0,metadata:{unit:'USD per EUR',fixture:true}};
assert.equal(normalizeObservation(observation).heat,null);
assert.throws(()=>normalizeObservation({...observation,source:'DEMO'}),/Synthetic/);
assert.throws(()=>normalizeObservation({...observation,value:null}),/Numeric/);
assert.throws(()=>normalizeObservation({...observation,value:0}),/Positive/);
assert.throws(()=>normalizeObservation({...observation,referencePeriod:'unknown'}),/period/);
assert.equal(new EconomyCore().worldState.regime,'INSUFFICIENT_DATA');assert.equal(new EconomyCore().ingest([normalizeObservation(observation)]).temperature,null);
const ancient=normalizeObservation({...observation,referencePeriod:'2001-01-01'});assert.equal(new EconomyCore().ingest([ancient]).observations[0].stale,true);
const connectors=[{id:'ecb',collect:async()=>[observation]},{id:'unavailable',collect:async()=>{throw Error('Provider unavailable');}}];
let economy=new EconomyService({dataHome:home,python:'py',connectors,autoSchedule:false});await economy.ready;
const game=new GameDevsService({dataHome:home,python:'py',getMarket:()=>({assets:{btc:{price:100,quoteTimestamp:Date.now()}}}),getEconomyContext:()=>economy.context()});
const originalGame=await game.read();assert.equal(originalGame.config.gameDevsEnabled,false);
await assert.rejects(economy.collect(),/OFF/);
await economy.configure({enabled:true,intervalSeconds:900});const first=await economy.collect();assert.equal(first.counts.observations,1);assert.equal(first.counts.worldStates,1);assert.equal(first.lastRun.status,'PARTIAL');assert.equal(first.world.temperature,null);assert.equal((await game.read()).config.gameDevsEnabled,false,'ECONOMY may run alone');
await economy.collect();assert.equal((await economy.read()).counts.runs,1,'Cooldown prevents repeated provider requests');
await game.config({...originalGame.config,gameDevsEnabled:true,useEconomy:true});const p=await game.create({projectId:'combined',beeId:'BEE-001',asset:'BTC',genre:'Action',context:{source:'market'}});assert.ok(p.context.economy.snapshotId);assert.equal(p.provenance.economySnapshotId,first.lastRun.id);assert.equal(p.context.source,'market');assert.equal(p.context.economy.source,'economy');
const ref=JSON.parse(fs.readFileSync(new URL('../plugins/game-devs/data/gdt_reference_data.json',import.meta.url),'utf8'));let project=p;
project=await game.update(p.projectId,{expectedRevision:project.revision,thesis:'Fixture integration of two isolated plugins.'});project=await game.update(p.projectId,{expectedRevision:project.revision,action:'WATCH',risk:.8});
for(let phase=0;phase<3;phase++)project=await game.update(p.projectId,{expectedRevision:project.revision,dimensions:Object.fromEntries(ref.dimensions.slice(phase*3,phase*3+3).map(d=>[d.id,65]))});
project=await game.update(p.projectId,{expectedRevision:project.revision});project=await game.update(p.projectId,{expectedRevision:project.revision});
await new Promise(r=>setTimeout(r,5));project=await game.update(p.projectId,{expectedRevision:project.revision,beeId:p.beeId,source:'market'},true);project=await game.update(p.projectId,{expectedRevision:project.revision});project=await game.update(p.projectId,{expectedRevision:project.revision});assert.equal(project.learningReport.economyContext.snapshotId,first.lastRun.id);assert.equal(project.learningReport.result.executed,false);
const seven=Array.from({length:7},(_,i)=>`BEE-${String(i+1).padStart(3,'0')}`);await game.config({...originalGame.config,gameDevsEnabled:true,useEconomy:true,beeIds:seven});
for(const beeId of seven){
 let q=await game.create({projectId:'combined-seven-'+beeId,beeId,asset:'BTC',genre:'Action',context:{source:'market'}});
 q=await game.update(q.projectId,{expectedRevision:q.revision,thesis:'Seven-bee combined fixture with separate economy context.'});q=await game.update(q.projectId,{expectedRevision:q.revision,action:'WATCH',risk:.8});
 for(let phase=0;phase<3;phase++)q=await game.update(q.projectId,{expectedRevision:q.revision,dimensions:Object.fromEntries(ref.dimensions.slice(phase*3,phase*3+3).map(d=>[d.id,65]))});
 q=await game.update(q.projectId,{expectedRevision:q.revision});q=await game.update(q.projectId,{expectedRevision:q.revision});await new Promise(r=>setTimeout(r,2));q=await game.update(q.projectId,{expectedRevision:q.revision,beeId,source:'market'},true);q=await game.update(q.projectId,{expectedRevision:q.revision});q=await game.update(q.projectId,{expectedRevision:q.revision});assert.equal(q.learningReport.beeId,beeId);assert.equal(q.learningReport.economyContext.snapshotId,first.lastRun.id);
}
await economy.configure({enabled:false,intervalSeconds:900});assert.equal((await game.read()).config.gameDevsEnabled,true);await assert.rejects(game.create({projectId:'blocked-context',beeId:'BEE-001',asset:'BTC',genre:'Action',context:{source:'market'}}),/OFF/);
await game.config({...originalGame.config,gameDevsEnabled:true,useEconomy:false});const independent=await game.create({projectId:'independent',beeId:'BEE-001',asset:'BTC',genre:'Action',context:{source:'synthetic',price:100}});assert.equal(independent.context.economy,undefined);
economy.close();economy=new EconomyService({dataHome:home,python:'py',connectors,autoSchedule:false});const restored=await economy.read();assert.equal(restored.config.enabled,false);assert.equal(restored.counts.observations,1);assert.equal(restored.counts.worldStates,1);economy.close();
// OFF while a provider is in flight must not persist that response.
let release,startedResolve;const started=new Promise(r=>startedResolve=r);const blocked=new EconomyService({dataHome:path.join(home,'cancel'),python:'py',autoSchedule:false,connectors:[{id:'slow',collect:()=>{startedResolve();return new Promise(r=>release=r);}}]});await blocked.configure({enabled:true,intervalSeconds:900});const collecting=blocked.collect();const rejected=assert.rejects(collecting,/cancelled/);await started;await blocked.configure({enabled:false,intervalSeconds:900});release([observation]);await rejected;assert.equal((await blocked.read()).counts.observations,0);blocked.close();
// Parsers use provider dates rather than the fetch time as data dates.
const parsed=makeConnectors({fetchImpl:async url=>new Response(url.includes('frankfurter')?JSON.stringify([{base:'USD',quote:'EUR',rate:.9,date}]):url.includes('ecb.europa')?`<Cube time='${date}'><Cube currency='USD' rate='1.1'/></Cube>`:url.includes('worldbank')?JSON.stringify([{},[{value:10,date:'2024',country:{value:'World'}}]]):JSON.stringify({articles:[{title:'Fixture headline',seendate:date.replaceAll('-','')+'T120000Z',url:'https://example.com/fixture',sourcecountry:'US'}]}))});
for(const c of parsed.filter(c=>c.id!=='v8-market')){const items=await c.collect(new AbortController().signal);assert.ok(items.length);assert.ok(items.every(o=>o.referencePeriod&&o.metadata));}
console.log(JSON.stringify({passed:true,home,independentSwitches:true,combinedLearning:true,combinedPopulationTests:[1,7],restart:true,offCancelsInFlight:true,syntheticRejected:true,missingHeatNotNormal:true},null,2));
