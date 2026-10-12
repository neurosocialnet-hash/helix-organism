import assert from 'node:assert/strict';
import { composePaperOperationRows, paperMonetaryResult } from '../src/organism/paperOperationRows.js';

const bee={ledger:[
  {id:'B1',at:100,ticker:'SPY',action:'HOLD',status:'OBSERVED',beeIds:['BEE-1']},
  {id:'B2',at:200,ticker:'QQQ',action:'BUY',quantity:.1,status:'PSEUDO_EXECUTED',beeIds:['BEE-2']},
  {id:'B3',at:300,ticker:'BTC',action:'ABANDON',quantity:.01,status:'PSEUDO_EXECUTED',beeIds:['BEE-3']}
]};
const lab={actions:[{id:9,beeOrderId:'B2',asset:'QQQ',action:'BUY',quantity:.1,status:'EVALUATED',evaluatedQuoteTime:250,reward:.01,beeIds:['BEE-2']}]};
const rows=composePaperOperationRows(lab,bee,20);
assert.equal(rows.length,3);
assert.equal(rows.filter(row=>row.beeOrderId==='B2').length,1);
assert.equal(rows.find(row=>row.beeOrderId==='B3').action,'SELL');
assert.deepEqual(rows.map(row=>row.beeOrderId),['B2','B3','B1']);
assert.deepEqual(paperMonetaryResult({action:'BUY',status:'EVALUATED',price:100,evaluatedPrice:110,quantity:2,fee:1}),{evaluated:true,net:19,outcome:'WIN'});
assert.deepEqual(paperMonetaryResult({action:'SELL',status:'EVALUATED',price:100,evaluatedPrice:90,quantity:2,fee:1}),{evaluated:true,net:19,outcome:'WIN'});
assert.deepEqual(paperMonetaryResult({action:'BUY',status:'EVALUATED',price:100,evaluatedPrice:90,quantity:2,fee:1}),{evaluated:true,net:-21,outcome:'LOSS'});
assert.deepEqual(paperMonetaryResult({action:'BUY',status:'EVALUATED',price:100,evaluatedPrice:110,quantity:2,fee:1,monetaryPnl:7.5}),{evaluated:true,net:7.5,outcome:'WIN'});
console.log('PASS bee population ledger reflected in paper and hive operations');

const legacy={id:1,event_key:'OLD:1',paper_or_live:'PAPER',asset:'BTC',event_type:'BUY',quantity:.01,entry_price:100,timestamp:'2026-09-27T12:00:00Z',fees:.001};
assert.equal(composePaperOperationRows({}, {}, 20, {trades:4,ledgerTrades:[legacy]}).length,1);
const pending={id:10,executionId:'HIVE:BTC:1:BUY',financeEventKey:'PAPER:HIVE:BTC:1:BUY',asset:'BTC',action:'BUY',quantity:.01,status:'PAPER_EXECUTED'};
const concurrent={...pending,id:11,executionId:'HIVE:ETH:1:BUY',financeEventKey:'PAPER:HIVE:ETH:1:BUY',asset:'ETH'};
const merged=composePaperOperationRows({pendingActions:[pending,concurrent],hiveLifecycle:{pending:[pending,concurrent]},pendingAction:pending},{},20,{executions:[{...pending,financeRecorded:true}],ledgerTrades:[{...legacy,event_key:pending.financeEventKey}]});
assert.equal(merged.length,2);assert.equal(merged.filter(r=>r.asset==='BTC').length,1);
const noisy={ledger:Array.from({length:100},(_,i)=>({id:i,ticker:'SPY',action:'HOLD',at:100000+i,status:'OBSERVED'}))};assert.equal(composePaperOperationRows({},noisy,1,{ledgerTrades:[legacy]})[0].source,'FINANCE_LEDGER');
assert.deepEqual(paperMonetaryResult({action:'SELL',financeRecorded:true,monetaryPnl:-2}),{evaluated:true,net:-2,outcome:'LOSS'});
console.log('PASS persistent historical trades, concurrent pending orders, deduplication and filled trades remain visible');
