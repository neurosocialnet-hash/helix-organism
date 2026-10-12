import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {MarketOrganism} from '../src/organism/marketOrganism.js';
const source=readFileSync(new URL('../src/organism/organismUI.js',import.meta.url),'utf8');
const method=source.slice(source.indexOf('  async restoreLearning('),source.indexOf('  async refreshLearning('));
const Dashboard=new Function(`return class Dashboard {${method}}`)();
const saved=globalThis.fetch;
try {
 const ui=new Dashboard();let restored=0,reads=0,writes=0;
 ui.organism={restorePersistentState:()=>{restored++;return true},snapshot:()=>({})};ui.render=()=>{};
 ui.memorySuperintendence={state:{},record:async()=>{writes++;throw Error('Temporary write failure')}};
 globalThis.fetch=async()=>{reads++;return {ok:true,json:async()=>({restored:true})}};
 await ui.restoreLearning();assert.equal(ui.learningRestored,true);assert.equal(ui.restoreLearningPending,false);
 for(let i=0;i<20;i++)await ui.restoreLearning();
 assert.equal(restored,1);assert.equal(reads,1);assert.equal(writes,1);assert.equal(ui.memorySuperintendence.state.lastError,'Temporary write failure');
 const retry=new Dashboard();retry.organism=ui.organism;retry.render=()=>{};retry.memorySuperintendence={state:{},record:async()=>{}};
 globalThis.fetch=async()=>{throw Error('Temporary read failure')};await retry.restoreLearning();assert(!retry.learningRestored);
 globalThis.fetch=async()=>({ok:true,json:async()=>({restored:true})});await retry.restoreLearning();assert.equal(retry.learningRestored,true);
 const organism=new MarketOrganism({population:7});organism.financeHydrated=true;organism.finance.available=false;
 organism.lab.cash=91;organism.lab.positions={BTC:.1};organism.lab.equity=101;
 organism.restorePersistentState({restored:true,lab:{cash:100,equity:100,positions:{},lastPrices:{}}});
 assert.equal(organism.lab.cash,91);assert.equal(organism.lab.positions.BTC,.1);assert.equal(organism.lab.equity,101);
 console.log('PASS failed migration write cannot repeatedly reset live learning; failed reads retry; historical memory cannot reset hydrated Finance account');
}finally{globalThis.fetch=saved;}
