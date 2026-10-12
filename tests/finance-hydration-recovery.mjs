import assert from 'node:assert/strict';
import {MarketOrganism} from '../src/organism/marketOrganism.js';

const organism=new MarketOrganism({population:7});
organism.financeHydrated=false;
organism.refreshFinancialRisk=async()=>{};
const savedFetch=globalThis.fetch,savedError=console.error;
let reads=0,release;
console.error=()=>{};
try{
  globalThis.fetch=()=>{reads++;return new Promise(resolve=>{release=resolve})};
  const pending=organism.restoreFinanceState();
  await new Promise(resolve=>setImmediate(resolve));
  await organism.restoreFinanceState();
  assert.equal(reads,1);
  release({ok:false,json:async()=>({error:'Temporary device unavailable'})});
  await pending;
  assert.equal(organism.financeHydrated,false);assert.equal(organism.financeRestorePending,false);
  assert.match(organism.finance.error,/Temporary device/);
  globalThis.fetch=async()=>({ok:true,json:async()=>({cash:91,initial_capital:100,portfolio_value:101,positions:[{asset:'BTC',quantity:.1,mark_price:100}],executions:[]})});
  await organism.restoreFinanceState();
  assert.equal(organism.financeHydrated,true);assert.equal(organism.finance.available,true);
  assert.equal(organism.lab.cash,91);assert.equal(organism.lab.positions.BTC,.1);
  assert.equal(organism.finance.error,null);
  organism.financeHydrated=false;organism.financeRestoreAt=0;organism.state.paperTradingEnabled=false;
  let retries=0;organism.restoreFinanceState=()=>{retries++;organism.financeRestoreAt=Date.now()};
  organism.refreshMarketPretrade=()=>{};organism.refreshVfbFusion=()=>{};
  organism.gameDevsLastRefresh=Date.now();organism.persistPaperFinance=()=>{};
  globalThis.window={};
  organism.step({});organism.step({});
  assert.equal(retries,1);
  organism.financeRestoreAt=Date.now()-16000;organism.step({});
  assert.equal(retries,2);
  console.log('PASS finance hydration recovery: no concurrent restore, transient failure retains lock, actual account restored, periodic retry without reload');
}finally{globalThis.fetch=savedFetch;console.error=savedError;delete globalThis.window}
