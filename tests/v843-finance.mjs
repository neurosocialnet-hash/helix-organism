import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const script=path.join(root,'server','finance','finance_store.py');
const python=process.env.PYTHON||'python';
const dir=mkdtempSync(path.join(tmpdir(),'helix-finance-'));
const call=(db,command,payload)=>{
  const run=spawnSync(python,[script,db,command],{input:payload?JSON.stringify(payload):'',env:{...process.env,HELIX_ALLOW_TEST_MEMORY_CREATE:'1'},encoding:'utf8'});
  if(run.status!==0)throw new Error(run.stderr||run.stdout);
  return JSON.parse(run.stdout);
};
const trade=(db,key,side,price,fees=0,bees=['BEE-001'])=>call(db,'trade',{event_key:key,paper_or_live:'PAPER',initial_capital:100,asset:'SPY',side,quantity:1,price,fees,bee_ids:bees,source:'TEST'});

try{
  const db1=path.join(dir,'base.sqlite');
  let s=call(db1,'state');
  assert.equal(s.cash,100); console.log('TEST 1 PASS · initial cash 100');

  trade(db1,'p-buy','BUY',10,0);s=trade(db1,'p-sell','SELL',11,.1).state;
  assert.ok(Math.abs(s.realized_pnl-.9)<1e-9); console.log('TEST 2 PASS · gross +1 fees .10 net +.90');

  const db2=path.join(dir,'loss.sqlite');trade(db2,'l-buy','BUY',10,0);s=trade(db2,'l-sell','SELL',9,.1).state;
  assert.ok(Math.abs(s.realized_pnl+1.1)<1e-9); console.log('TEST 3 PASS · gross -1 fees .10 net -1.10');

  const db3=path.join(dir,'bees.sqlite');trade(db3,'b-buy','BUY',10,0,['BEE-001','BEE-002']);s=trade(db3,'b-sell','SELL',11,.1,['BEE-001','BEE-002']).state;
  const query=spawnSync(python,['-c',`import sqlite3; c=sqlite3.connect(r'${db3}'); print(c.execute("select sum(realized_pnl) from finance_bee_accounting").fetchone()[0])`],{env:{...process.env,HELIX_ALLOW_TEST_MEMORY_CREATE:'1'},encoding:'utf8'});
  assert.equal(query.status,0);assert.ok(Math.abs(Number(query.stdout)-s.realized_pnl)<1e-9);console.log('TEST 4 PASS · bee sum reconciles with Hive');

  const before=JSON.stringify(call(db3,'state'));const after=JSON.stringify(call(db3,'state'));
  assert.equal(after,before);console.log('TEST 5 PASS · restart persistence identical');

  const db4=path.join(dir,'flat.sqlite');trade(db4,'f-buy','BUY',10,0);s=trade(db4,'f-sell','SELL',10,.1).state;
  assert.ok(Math.abs(s.realized_pnl+.1)<1e-9&&s.gross_profit===0);console.log('TEST 6 PASS · flat quote produces net cost loss');

  const db5=path.join(dir,'closed.sqlite');const pristine=call(db5,'state');const again=call(db5,'state');
  assert.equal(again.trades,0);assert.equal(again.cash,pristine.cash);console.log('TEST 7 PASS · no decision creates no financial trade');

  const recon=call(db3,'reconcile');assert.equal(recon.ok,true);const bundle=call(db1,'bundle');assert.equal(bundle.state.account,'PAPER');assert.equal(bundle.reconcile.ok,true);assert(Number.isFinite(bundle.report.risk.periodLoss));assert.equal(bundle.state.cash,call(db1,'state').cash);console.log('RECONCILIATION AND ATOMIC READ BUNDLE PASS');
}finally{rmSync(dir,{recursive:true,force:true});}
