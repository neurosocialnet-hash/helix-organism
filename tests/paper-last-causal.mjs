import assert from 'node:assert/strict';
import { EmergentLab } from '../src/organism/emergentLab.js';
import { BeeExecutionCoordinator } from '../src/organism/beeExecutionCoordinator.js';
import { MarketOrganism } from '../src/organism/marketOrganism.js';

const feeLab=new EmergentLab();
const draws=[0,0,0.99];
feeLab.random=()=>draws.shift()??0.5;
const now=Date.now();
const feeStep=feeLab.step(
  {assets:{BTC:{price:100,quoteTimestamp:now,marketState:'REGULAR'}}},
  [{asset:'BTC',shortScore:.8,confidence:.8,risk:.1}],
  {paperTradingEnabled:true,hunger:1,plasticity:1,stress:0}
);
assert.equal(feeStep.chosen.action,'BUY');
assert.equal(feeStep.chosen.notional,0.5);
assert.equal(feeStep.chosen.fee,0.00025,'paper fee must remain proportional for small virtual orders');
assert.equal(feeStep.initialCapital,100);assert.equal(feeStep.investedCapital,feeStep.equity-feeStep.cash);assert.equal(feeStep.totalPnl,feeStep.equity-feeStep.initialCapital);assert(Math.abs(feeStep.cash+feeStep.investedCapital-feeStep.equity)<1e-10,'cash plus invested capital must equal paper equity');

const connectedLab=new EmergentLab(),connectedNow=Date.now(),directive={id:'B77',ticker:'BTC',action:'BUY',confidence:.91,risk:.12,beeIds:['BEE-004','BEE-010'],strategyId:'STR-77',catalogStrategyId:'TREND_EMA_12_26',scenario:'TREND',chord:'ATTACK',technicalReason:'EMA12_CROSS_ABOVE'};
const connected=connectedLab.step({assets:{BTC:{price:100,quoteTimestamp:connectedNow,marketState:'REGULAR'}}},[{asset:'BTC',shortScore:.2,confidence:.2,risk:.8}],{paperTradingEnabled:true,hunger:0,plasticity:0,stress:0},directive);
assert.equal(connected.chosen.action,'BUY','paper action must follow the hive directive');assert.equal(connected.chosen.beeOrderId,'B77');assert.deepEqual(connected.chosen.beeIds,directive.beeIds);assert.equal(connected.chosen.decisionSource,'HIVE_MARKET_RHYTHM');assert.equal(connected.chosen.catalogStrategyId,'TREND_EMA_12_26');

const coordinator=new BeeExecutionCoordinator({});
const syncOrg=new MarketOrganism(),syncIds=['BEE-001','BEE-002'],syncBees=syncIds.map(id=>syncOrg.bee.bees.find(bee=>bee.id===id));
for(const bee of syncBees){bee.virtualCash=100;bee.positions={};bee.transactionCount=0;bee.lastTransaction=null;}
const syncBefore=new Map(syncBees.map(bee=>[bee.id,{virtualCash:bee.virtualCash,positions:{},transactionCount:0,lastTransaction:null}]));
const syncOrder={id:'SYNC-B1',beeIds:syncIds,ticker:'BTC',action:'BUY',quantity:.5,notional:50,fee:.025,status:'PSEUDO_EXECUTED'};
syncOrg.bee.ledger.push(syncOrder);syncOrg.bee.pending.push(syncOrder);syncOrg.lab.cash=98;syncOrg.lab.positions={BTC:.02};
syncOrg.lab.pendingAction={id:44,beeOrderId:syncOrder.id,beeIds:syncIds,asset:'BTC',action:'BUY',quantity:.02,notional:2,fee:.001,price:100,status:'PAPER_EXECUTED'};
syncOrg.labState={chosen:{...syncOrg.lab.pendingAction}};syncOrg.connectHivePaper(syncOrder,syncBefore);
assert.equal(syncOrg.bee.cash,syncOrg.lab.cash);assert.equal(syncOrg.bee.positions.BTC,syncOrg.lab.positions.BTC);
assert.equal(syncBees.reduce((sum,bee)=>sum+Number(bee.positions.BTC||0),0),0,'bees do not own or mutate the Paper account');
assert(syncBees.every(bee=>bee.lastTransaction===null));assert.equal(syncOrder.quantity,.02);assert.equal(syncOrder.labActionId,44);
const paperBee={sessionMode:'OPERATING',virtualCash:100,positions:{},transactionCount:0};
const beeExecution=coordinator.execute(paperBee,{ticker:'BTC',action:'BUY',price:100,budget:.25});
assert.equal(beeExecution.fee,0,'a bee proposal cannot incur an execution fee');assert.equal(paperBee.virtualCash,100);assert.deepEqual(paperBee.positions,{});

const lab=new EmergentLab();
lab.pendingAction={id:9,asset:'BTC',action:'BUY',quantity:.001,price:100,notional:.1,fee:.001,baselineEquity:100,quoteTime:1000};
const ev=lab.settlePendingAction({BTC:102},{BTC:1000+5*60*1000},{BTC:'REGULAR'});
// Date freshness is checked against real epoch; direct method would defer with synthetic time. Use real timestamps.
if(!ev.evaluated){const now=Date.now(); lab.pendingAction={id:9,asset:'BTC',action:'BUY',quantity:.001,price:100,notional:.1,fee:.001,baselineEquity:100,quoteTime:now-6*60*1000}; lab.settlePendingAction({BTC:102},{BTC:now},{BTC:'REGULAR'});}
assert.equal(lab.lastEvaluatedAction.id,9); const saved={equity:lab.equity,cash:lab.cash,creditAssignmentVersion:3,actions:lab.actions,lastEvaluatedAction:lab.lastEvaluatedAction,lastCausalResult:lab.lastCausalResult}; const r=new EmergentLab(); assert.equal(r.restore(saved),true); assert.equal(r.lastEvaluatedAction.id,9); assert.equal(r.lastCausalResult.id,9);
console.log('PASS persistent last causal result');
