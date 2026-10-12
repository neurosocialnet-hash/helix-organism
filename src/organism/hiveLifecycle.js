export class HiveLifecycle{
  constructor(){this.pending=[];this.counterfactuals=[];this.results=[];this.lastExecutionAt={};this.completed=new Set();}
  restore(saved={}){this.pending=saved.pending||[];this.counterfactuals=saved.counterfactuals||[];this.results=saved.results||[];this.lastExecutionAt=saved.lastExecutionAt||{};this.completed=new Set(saved.completed||[]);}
  snapshot(){return {pending:this.pending,counterfactuals:this.counterfactuals,results:this.results,lastExecutionAt:this.lastExecutionAt,completed:[...this.completed].slice(-2000)};}
  step(lab,decision,market,state,now=Date.now()){
    const prices={},times={},states={};
    for(const [key,value] of Object.entries(market.assets||{})){const asset=key.toUpperCase();prices[asset]=Number(value.price);times[asset]=Date.parse(value.quoteTime||market.quoteTime||'')||Number(value.quoteTimestamp||market.quoteTimestamp)||0;states[asset]=value.marketState||'UNKNOWN';}
    const evaluated=[];
    for(const pending of this.pending){
      if(pending.financeRecorded!==true)continue;
      lab.pendingAction=pending;
      const result=lab.settlePendingAction(prices,times,states);
      if(result.evaluated){evaluated.push(result.evaluated);this.completed.add(pending.executionId);}
    }
    this.pending=this.pending.filter(p=>!this.completed.has(p.executionId));
    const executed=[];
    for(const d of decision.directives){
      if(d.decision!=='APPROVE'){
        if(d.price>0&&d.side!=='HOLD'&&!this.counterfactuals.some(p=>p.id===d.id)&&!this.completed.has(d.id))this.counterfactuals.push({id:d.id,asset:d.asset,side:d.side,price:d.price,quoteTime:d.quoteTime,decision:d.decision,reasons:d.reasons,beeIds:d.supporting_bees,costRate:d.estimatedFeeRate+((d.estimatedSpreadBps||0)+(d.estimatedSlippageBps||0))/10000});
        continue;
      }
      if(!state.paperTradingEnabled||this.pending.some(p=>p.asset===d.asset)||this.completed.has(d.id)||Number(lab.lastDecisionQuoteTime[d.asset]||0)>=d.quoteTime){d.executionStatus='OBSERVED';continue;}
      const quantity=d.quantity,notional=quantity*d.price,fee=notional*d.estimatedFeeRate,spreadCost=notional*d.estimatedSpreadBps/10000,slippageCost=notional*d.estimatedSlippageBps/10000,costs=fee+spreadCost+slippageCost;
      if(![quantity,notional,costs].every(Number.isFinite)||quantity<=0||(d.side==='BUY'&&notional+costs>lab.cash+1e-9)||(d.side==='SELL'&&quantity>Number(lab.positions[d.asset]||0)+1e-9)){d.executionStatus='BLOCKED';d.reasons.push('PAPER_BALANCE_CHANGED');continue;}
      const baselineEquity=lab.portfolioEquity(prices);
      lab.cash+=d.side==='BUY'?-(notional+costs):notional-costs;
      lab.positions[d.asset]=Math.max(0,Number(lab.positions[d.asset]||0)+(d.side==='BUY'?quantity:-quantity));
      const action={id:++lab.actionSequence,executionId:d.id,beeOrderId:d.id,asset:d.asset,action:d.side,chord:d.chord||null,chordRole:d.chordRole||null,quantity,price:d.price,notional,fee,spreadCost,slippageCost,baselineEquity,quoteTime:d.quoteTime,marketState:states[d.asset],status:'PAPER_EXECUTED',monetaryPnl:null,financialResultSource:'FINANCE',confidence:d.effectiveConfidence??d.mean_confidence,populationConfidence:d.mean_confidence,directionalConfidence:d.directional_confidence,memoryApplications:d.memoryApplications||[],confidenceBasis:d.confidenceBasis,strategyOperationMode:d.strategyOperationMode||null,signalConfidenceBasis:d.signalConfidenceBasis||null,memoryRole:d.memoryRole||null,memoryDirective:d.memoryDirective||null,operationContexts:d.proposals.filter(p=>d.supporting_bees.includes(p.beeId)).map(p=>p.operationContext).filter(Boolean),confidenceValidated:d.confidenceValidated,memoryResources:d.memoryResources||[],risk:d.mean_risk,beeIds:d.supporting_bees,opposingBeeIds:d.opposing_bees,abstainingBeeIds:d.abstaining_bees,attributionWeights:d.attribution_weights,strategyId:d.strategy_families.join('+'),strategyAssignments:Object.fromEntries(d.proposals.map(p=>[p.beeId,p.strategyId])),projectAssignments:Object.fromEntries(d.proposals.filter(p=>p.projectId&&d.supporting_bees.includes(p.beeId)).map(p=>[p.beeId,p.projectId])),source:'paper',provenance:{execution:'paper',decisionSources:[...new Set(d.proposals.filter(p=>d.supporting_bees.includes(p.beeId)).map(p=>p.source||'rct'))]},decisionSource:d.decisionAuthority||'HIVE_COLLECTIVE',entrepreneurBeeId:d.entrepreneurBeeId||null,entryPricing:d.entryPricing||null,pricePath:[{time:d.quoteTime,price:d.price}]};
      this.pending.push(action);executed.push(action);this.lastExecutionAt[d.asset]=now;lab.lastDecisionQuoteTime[d.asset]=d.quoteTime;d.executionStatus='PAPER_EXECUTED';
    }
    for(const item of this.counterfactuals){
      if(!(prices[item.asset]>0)||times[item.asset]-item.quoteTime<300000||now-times[item.asset]>900000||this.completed.has(item.id))continue;
      const hypotheticalReturn=(item.side==='BUY'?1:-1)*(prices[item.asset]/item.price-1)-item.costRate;
      this.results.push({...item,status:'COUNTERFACTUAL_EVALUATED',hypotheticalReturn,outcome:hypotheticalReturn>0?'OPPORTUNITY_MISSED':'LOSS_AVOIDED',evaluatedQuoteTime:times[item.asset],financialTrade:false});this.completed.add(item.id);
    }
    this.counterfactuals=this.counterfactuals.filter(item=>!this.completed.has(item.id)).slice(-1000);this.results=this.results.slice(-1000);
    lab.pendingAction=this.pending[0]||null;lab.lastPrices={...lab.lastPrices,...prices};lab.equity=lab.portfolioEquity(prices);lab.peak=Math.max(lab.peak,lab.equity);
    return {executed,evaluated};
  }
}

export function attributeOutcome(policy,outcome){
  const evidenceId=outcome.executionId||`${outcome.asset}:${outcome.quoteTime}:${outcome.id}`;
  if(policy.learningTrace.some(trace=>trace.evidenceId===evidenceId))return null;
  const supporters=new Set(outcome.beeIds||[]),opponents=new Set(outcome.opposingBeeIds||[]),abstainers=new Set(outcome.abstainingBeeIds||[]);
  const trace={source:'paper',provenance:{...outcome.provenance,execution:'paper',result:'market'},projectAssignments:outcome.projectAssignments||{},cycle:++policy.learningCycles,evidenceId,orderId:outcome.beeOrderId,ticker:outcome.asset,action:outcome.action,confidence:outcome.confidence,observed:outcome.marketReward,reward:outcome.reward,predictionError:null,synapsesUpdated:null,weightDelta:null,memorySaved:true,timing:'CAUSAL_MARKET_EVALUATION',strategyId:outcome.strategyId,beeIds:[...supporters],attributions:[],evaluatedQuoteTime:outcome.evaluatedQuoteTime};
  for(const bee of policy.bees){
    const role=supporters.has(bee.id)?'SUPPORT':opponents.has(bee.id)?'OPPOSE':abstainers.has(bee.id)?'ABSTAIN':null;
    if(!role)continue;
    const strategyId=outcome.strategyAssignments?.[bee.id]||outcome.strategyId;
    const feedback={source:'paper',provenance:trace.provenance,projectId:outcome.projectAssignments?.[bee.id]||null,evidenceId,role,strategyId,ticker:outcome.asset,observedReturn:outcome.priceReturn,financialTrade:role==='SUPPORT'};
    if(role==='SUPPORT'){
      const weight=Number(outcome.attributionWeights?.[bee.id]??1/Math.max(1,supporters.size));
      feedback.reward=outcome.reward*weight;bee.learningCycles=(bee.learningCycles||0)+1;bee.directLearningCycles=(bee.directLearningCycles||0)+1;
      if(bee.strategyProfile){bee.strategyProfile.paperTrades=(bee.strategyProfile.paperTrades||0)+1;bee.strategyProfile.learningReward=(bee.strategyProfile.learningReward||0)+feedback.reward;bee.strategyProfile.lastEvaluation={...feedback};}
      bee.strategyLearning=bee.strategyLearning||{};
      const learned=bee.strategyLearning[strategyId]||{samples:0,reward:0,wins:0};learned.samples++;learned.reward+=feedback.reward;learned.wins+=feedback.reward>0?1:0;bee.strategyLearning[strategyId]=learned;
      policy.strategyLearning=policy.strategyLearning||{};const shared=policy.strategyLearning[strategyId]||{creditedWeight:0,reward:0};shared.creditedWeight+=weight;shared.reward+=feedback.reward;policy.strategyLearning[strategyId]=shared;
      trace.attributions.push({beeId:bee.id,strategyId,weight,reward:feedback.reward});
    }
    bee.memory=[...(bee.memory||[]),feedback].slice(-160);
  }
  const prior=policy.memory.get(outcome.asset)||{};policy.memory.set(outcome.asset,{...prior,lastExecutionReward:outcome.reward,executedResults:Number(prior.executedResults||0)+1,reinforcement:Math.max(-1,Math.min(1,Number(prior.reinforcement||0)+outcome.reward*.05))});
  policy.learningTrace=[...policy.learningTrace,trace].slice(-500);
  policy.collectiveMemory=[...(policy.collectiveMemory||[]),{...trace,id:`CM:${evidenceId}`,sourceBeeIds:[...supporters],recipients:supporters.size,kind:'EXECUTED_RESULT'}].slice(-500);
  const order=policy.ledger.find(row=>row.id===outcome.beeOrderId);if(order){order.status='EVALUATED';order.learningCycle=trace.cycle;order.reward=outcome.reward;}
  return trace;
}
