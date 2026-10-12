import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createRequire} from 'node:module';
import {mountGameDevs} from '../server/plugins/gameDevsRoutes.js';
import {GameDevsBridge} from '../src/organism/gameDevsBridge.js';
import {BeePolicy} from '../src/organism/beePolicy.js';
import {DEFAULT_CONFIG} from '../plugins/game-devs/engine.js';
const require=createRequire(new URL('../server/package.json',import.meta.url)),express=require('express');
const home=fs.mkdtempSync(path.join(os.tmpdir(),'helix-gamedevs-'));
let server,base;let market=null;
async function start(){const app=express();app.use(express.json());mountGameDevs(app,{dataHome:home,python:process.env.PYTHON||'py',getMarket:()=>market});server=app.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));base=`http://127.0.0.1:${server.address().port}`;}
async function stop(){server.closeAllConnections();await new Promise(r=>server.close(r));}
const outcomes=[];
try{
 await start();
 for(const population of [1,7]){
  const policy=new BeePolicy({population}),bridge=new GameDevsBridge(policy,{base});let deliveries=0;bridge.addEventListener('helix:gamedevs:learning',()=>deliveries++);
  await bridge.refresh();if(population===1)assert.deepEqual(bridge.state.config,DEFAULT_CONFIG);
  await assert.rejects(bridge.project({projectId:'off',beeId:'BEE-001',asset:'BTC',genre:'Action',context:{source:'synthetic',price:100}}),/off/);
  await bridge.configure({rctEnabled:true,gameDevsEnabled:true,engine:'A/B',beeIds:policy.bees.map(b=>b.id)});
  const before=JSON.stringify({cash:policy.cash,positions:policy.positions,learning:policy.learningCycles,ledger:policy.ledger});
  const results=[];
  for(const [j,bee] of policy.bees.entries()){
   let p=await bridge.project({projectId:`test-${population}-${j}`,beeId:bee.id,asset:'BTC',genre:'Action',context:{source:'synthetic',price:100,observedAt:Date.now()}});
   await assert.rejects(bridge.result(p,{source:'synthetic',price:101,observedAt:Date.now()}),/COMMIT/);
   p=await bridge.advance(p,{thesis:'Synthetic fixture: independent thesis and observed return.'});
   const stale=p;
   p=await bridge.advance(p,{action:['BUY','SELL','WATCH','HOLD','ABSTAIN'][j%5],risk:.2});
   await assert.rejects(bridge.advance(stale,{action:'BUY',risk:.2}),/revision conflict/);
   const ref=await bridge.request('reference');
   for(let phase=0;phase<3;phase++)p=await bridge.advance(p,{dimensions:Object.fromEntries(ref.dimensions.slice(phase*3,phase*3+3).map(d=>[d.id,75]))});
   p=await bridge.advance(p);assert.equal(Object.keys(p.development.dimensions).length,9);assert.equal(p.development.phases.length,3);
   p=await bridge.advance(p);assert.equal(p.stage,'COMMIT');assert.equal(p.commit.executed,false);assert.equal(p.result,undefined);
   await assert.rejects(bridge.advance(p),/independent result/);
   await assert.rejects(bridge.request(`projects/${p.projectId}/result`,'POST',{expectedRevision:p.revision,beeId:'BEE-999',source:'synthetic',price:101,observedAt:Date.now()+1}),/another bee/);
   await assert.rejects(bridge.result(p,{source:'broker',price:101,observedAt:Date.now()+1}),/relabel|unavailable/);
   await assert.rejects(bridge.result(p,{source:'market'}),/quote unavailable/);
   p=await bridge.result(p,{source:'synthetic',price:101,observedAt:Date.now()+1});
   assert.equal(p.result.monetaryPnl,null);assert.equal(p.result.executed,false);
   p=await bridge.advance(p);p=await bridge.advance(p);
   assert.equal(p.learningReport.beeId,bee.id);assert.equal(p.learningReport.provenance.result,'synthetic');assert.equal(bee.pluginLearning.gamedevs[p.learningReport.id].projectId,p.projectId);assert.equal(bridge.deliver(p.learningReport),false);results.push(p.projectId);
  }
  assert.equal(JSON.stringify({cash:policy.cash,positions:policy.positions,learning:policy.learningCycles,ledger:policy.ledger}),before);
  // Synthetic COMMITs must never become executable collective proposals.
  policy.proposals=[{beeId:'BEE-001',asset:'BTC',intent:'ENTRY_PROPOSAL',rctAuthorized:true,technicalConfirmed:true}];
  await bridge.configure({rctEnabled:false,gameDevsEnabled:true,engine:'GAME-DEVS',beeIds:policy.bees.map(b=>b.id)});await bridge.refresh();bridge.applyProposals();assert.equal(policy.proposals[0].intent,'WAIT');assert.equal(policy.rctCognitionEnabled,false);
  await assert.rejects(bridge.request('config','PUT',{...DEFAULT_CONFIG,beeIds:Array.from({length:1000},(_,i)=>`BEE-${String(i+1).padStart(4,'0')}`)}),/1..7/);
  assert.equal(deliveries,population+(population===7?1:0));
  await bridge.configure(DEFAULT_CONFIG);
  await stop();await start();const restoredPolicy=new BeePolicy({population}),restored=new GameDevsBridge(restoredPolicy,{base});await restored.refresh();for(const id of results)assert.equal(restored.state.projects.find(p=>p.projectId===id).stage,'LEARN');assert.deepEqual(restored.state.config,DEFAULT_CONFIG);
  outcomes.push({population,passed:true,projects:results,restart:true,financialStateUnchanged:true});
 }
 // Backend-attested market context ignores a client price and refuses stale results.
 const policy=new BeePolicy({population:1}),bridge=new GameDevsBridge(policy,{base});await bridge.configure({...DEFAULT_CONFIG,gameDevsEnabled:true});market={provider:'TEST_HOST',assets:{btc:{price:200,quoteTimestamp:Date.now(),marketState:'24/7'}}};const p=await bridge.project({projectId:'market-attestation',beeId:'BEE-001',asset:'BTC',genre:'Action',context:{source:'market',price:1}});assert.equal(p.context.price,200);assert.equal(p.context.source,'market');
 market.assets.btc.quoteTimestamp=Date.now()-600000;await assert.rejects(bridge.project({projectId:'market-stale',beeId:'BEE-001',asset:'ETH',genre:'Action',context:{source:'market'}}),/active project|quote unavailable/);
 console.log(JSON.stringify({passed:true,home,outcomes},null,2));
}catch(e){console.error(e);process.exitCode=1;}finally{if(server?.listening)await stop();}
