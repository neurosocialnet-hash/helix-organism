import {summarizeDevParticipation} from './devExperimentParticipation.js';
import {aggregateProposals,allocateResources} from './hiveIntelligence.js';
import {attributeOutcome} from './hiveLifecycle.js';

export function stepCollectivePaper(organism,market){
  const {bee,lab,hiveLifecycle:lifecycle}=organism,now=Date.now(),markets={},prices={...lab.lastPrices};
  for(const [key,quote] of Object.entries(market.assets||{})){
    const asset=key.toUpperCase(),price=Number(quote.price);
    if(price>0)prices[asset]=price;
    const risk=quote.preTrade||{},bid=Number(quote.bid),ask=Number(quote.ask);
    markets[asset]={...risk,price,quoteTime:Date.parse(quote.quoteTime||market.quoteTime||'')||Number(quote.quoteTimestamp||market.quoteTimestamp)||0,
      marketOpen:quote.marketState==='REGULAR'||quote.marketState==='24/7',
      spreadBps:ask>0&&bid>0&&ask>=bid?(ask-bid)/price*10000:risk.spreadBps};
  }
  const equity=lab.portfolioEquity(prices),exposure=Object.entries(lab.positions).reduce((s,[asset,q])=>s+q*Number(prices[asset]||0),0);
  // Unknown historical strategy/correlation attribution reserves capacity conservatively.
  const families=[...new Set((bee.proposals||[]).map(p=>p.strategyFamily))];
  const strategyExposure=Object.fromEntries(families.map(f=>[f,exposure]));
  const correlatedExposure=Object.fromEntries(Object.keys(markets).map(asset=>[markets[asset].correlationGroup||'UNVERIFIED_PORTFOLIO',exposure]));
  for(const m of Object.values(markets))m.correlationGroup=m.correlationGroup||'UNVERIFIED_PORTFOLIO';
  const collective=aggregateProposals(bee.proposals||[]);
  const decision=allocateResources(collective,{mode:'PAPER',executionOwner:'HELIX',strategyOperationMode:organism.state.strategyOperationMode,now,markets,portfolio:{equity,cash:lab.cash,exposure,positions:lab.positions,strategyExposure,correlatedExposure,
    positionStrategies:bee.positionStrategies||{},drawdown:Math.max(0,1-equity/Math.max(equity,lab.peak)),periodLoss:now-Number(organism.finance.riskReadAt||0)<900000?organism.finance.periodLoss:undefined},pendingAssets:lifecycle.pending.map(p=>p.asset),lastExecutionAt:lifecycle.lastExecutionAt},{confidenceCalibration:organism.confidenceCalibration||{status:'LOADING',source:'C_CONSOLIDATED_MEMORY',samples:0}});
  const financeReady=organism.financeHydrated&&!organism.finance.error&&!organism.financeOutbox?.queue.length;
  if(!financeReady)for(const d of decision.directives){if(d.decision==='APPROVE')d.decision='WAIT';d.reasons.push('FINANCE_NOT_READY');}
  decision.devParticipation=summarizeDevParticipation(bee.proposals||[],decision,bee.gameDevsReferences||[],bee.bees.length);
  organism.collectiveDecision=decision;
  const result=lifecycle.step(lab,decision,market,{...organism.state,paperTradingEnabled:organism.state.paperTradingEnabled&&financeReady},now);
  for(const outcome of result.evaluated)attributeOutcome(bee,outcome);
  for(const action of result.executed){
    bee.ledger.push({...action,id:action.beeOrderId,ticker:action.asset,paperConnected:true,labActionId:action.id,labStatus:action.status});
  }
  bee.ledger=bee.ledger.slice(-500);bee.cash=lab.cash;bee.positions={...lab.positions};bee.initialCapital=lab.initialCapital;
  organism.orderIntents=decision.directives.map(d=>({symbol:d.asset,side:d.side,confidence:d.effectiveConfidence??d.mean_confidence,status:d.executionStatus|| (d.decision==='APPROVE'?'ATTEMPTED':'BLOCKED'),reason:d.reasons.join(' / '),proposal:d}));
  const evaluated=result.evaluated.at(-1)||null;
  organism.labState={initialCapital:lab.initialCapital,currency:'GBP',creditAssignmentVersion:3,chosen:result.executed.at(-1)||null,executedActions:result.executed,
    pendingAction:lab.pendingAction,pendingActions:lifecycle.pending,evaluatedAction:evaluated,lastEvaluatedAction:lab.lastEvaluatedAction,lastCausalResult:lab.lastCausalResult,
    reward:evaluated?.reward||0,marketReward:evaluated?.marketReward||0,costPenalty:evaluated?.costPenalty||0,
    lastMarketReward:lab.lastCausalResult?.marketReward||0,lastNetReward:lab.lastCausalResult?.reward||0,lastCostPenalty:lab.lastCausalResult?.costPenalty||0,
    drawdown:Math.max(0,1-lab.equity/lab.peak),equity:lab.equity,cash:lab.cash,positions:{...lab.positions},investedCapital:lab.equity-lab.cash,totalPnl:lab.equity-lab.initialCapital,
    bias:lab.bias,costAversion:lab.costAversion,lastDecisionQuoteTime:lab.lastDecisionQuoteTime,benchmarks:lab.benchmarks,seed:lab.seed,peak:lab.peak,spyBase:lab.spyBase,
    actionSequence:lab.actionSequence,actions:lab.actions,lastPrices:lab.lastPrices,assetHistory:lab.assetHistory,learningReset:lab.learningReset,
    hiveLifecycle:lifecycle.snapshot(),collectiveDecision:{...decision,collective:decision.collective.map(({proposals,...group})=>group),directives:decision.directives.map(({proposals,...d})=>d)},marketOpen:Object.values(markets).some(m=>m.marketOpen),
    quoteTime:Math.max(0,...Object.values(markets).map(m=>m.quoteTime)),waitReason:organism.state.paperTradingEnabled===false?'AUTO PAPER PAUSED':decision.directives.flatMap(d=>d.reasons).filter((x,i,a)=>a.indexOf(x)===i).join(' / ')||'COLLECTIVE PAPER',
    hiveConnection:{connected:result.executed.length>0,decisionSource:'HIVE_COLLECTIVE'}};
  for(const action of result.executed)organism.persistPaperFinance(null,action);
  if(!result.executed.length)organism.persistPaperFinance(null,null);
  return result;
}
