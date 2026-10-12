import assert from 'node:assert/strict';
import fs from 'node:fs';
import {BeePolicy} from '../src/organism/beePolicy.js';
import {generateBeeProposals} from '../src/organism/beeProposals.js';
import {StrategyProjectRegistry} from '../src/organism/strategyProjectRegistry.js';
import {STRATEGY_PROJECTS} from '../src/organism/strategyProjects.js';
const source=fs.readFileSync('checkpoints/consolidation-20261008/src/organism/beeProposals.js','utf8').replace(/from '(.\/[^']+)'/g,(_,p)=>'from '+JSON.stringify(new URL('../src/organism/'+p.slice(2),import.meta.url).href));
const previous=(await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))).generateBeeProposals;
const now=Date.now();
const snapshot={executionMode:'PAPER',market:{provider:'FIXTURE',assets:{spy:{price:100,quoteTimestamp:now},qqq:{price:200,quoteTimestamp:now}}},opportunities:[{asset:'SPY',confidence:.9,risk:.1},{asset:'QQQ',confidence:.8,risk:.2}],feeds:{}};
const savedNow=Date.now;Date.now=()=>now;
try{
 for(const routed of [false,true])for(const holding of [false,true]){
  const first=new BeePolicy({population:48}),second=new BeePolicy({population:48});
  for(const policy of [first,second]){
   const registry=new StrategyProjectRegistry();registry.enable('project_01',true);registry.setPaperRouting(routed);
   registry.assign(policy.bees[0].id,'project_01',STRATEGY_PROJECTS[0].strategies[0]);policy.projectRegistry=registry;
   if(holding)policy.positions={SPY:1,QQQ:1};
  }
  const input=structuredClone(snapshot);
  if(holding)input.finance={state:{executions:['SPY','QQQ'].map((asset,i)=>({id:i+1,asset,action:'BUY',quantity:1,beeIds:[first.bees[0].id],strategyAssignments:{[first.bees[0].id]:first.bees[0].strategyProfile.activeStrategyId}}))}};
  const before=previous(first,structuredClone(input),{}),after=generateBeeProposals(second,structuredClone(input),{});
  assert.deepEqual(after,before);
  assert.deepEqual(second.bees,first.bees);
  assert.deepEqual(second.superInstanceState,first.superInstanceState);
  assert.equal(second.cash,first.cash);assert.deepEqual(second.positions,first.positions);
 }
}finally{Date.now=savedNow;}
console.log('PASS checkpoint proposal equivalence: LEGACY/project routing, held/unheld, overlapping owners, bee state and Finance balances');
