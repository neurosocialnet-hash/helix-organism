import {microInvestmentSize,MICRO_STRATEGY_ID} from './microInvestment.js';
import {canManagePosition} from './positionStrategy.js';
import {EAGLE_ACTION_ID,EAGLE_ACTION_DIRECTIVE} from './eagleActionLogic.js';
import {eagleContext} from './eagleExperimentBacking.js';
import {canOperateAsset} from './assetOwnership.js';
import {CANDLE_MEMORY_DIRECTIVE,candleStrategy} from './candleStrategies.js';
const avg=xs=>xs.length?xs.reduce((a,b)=>a+b,0)/xs.length:0;
const distribution=xs=>({min:xs.length?Math.min(...xs):null,max:xs.length?Math.max(...xs):null,mean:xs.length?avg(xs):null,values:xs});
const finite=v=>typeof v==='number'&&Number.isFinite(v);
const intents=new Set(['ENTRY_PROPOSAL','EXIT_PROPOSAL','WAIT','RECONSIDER']);

export function aggregateProposals(proposals=[]){
  const assets=new Map(),seen=new Set();
  for(const p of proposals){
    if(!p?.beeId||!p.asset||!intents.has(p.intent)||!finite(p.confidence)||!finite(p.risk)||p.confidence<0||p.confidence>1||p.risk<0||p.risk>1)throw new Error('Invalid bee proposal');
    const unique=`${p.beeId}:${p.asset}`;if(seen.has(unique))throw new Error('Duplicate bee/asset proposal');seen.add(unique);
    const list=assets.get(p.asset)||[];list.push(p);assets.set(p.asset,list);
  }
  return [...assets].sort(([a],[b])=>a.localeCompare(b)).map(([asset,members])=>{
    // Each correlated evidence cluster contributes one vote, regardless of clone count.
    const groups=new Map();
    for(const p of members){
      const key=p.correlationGroup?JSON.stringify([asset,'CORRELATED',p.correlationGroup,p.timeHorizon,p.marketRegime]):JSON.stringify([asset,p.strategyFamily||'UNKNOWN',p.signalFamily||'UNKNOWN',p.timeHorizon||'UNKNOWN',p.dataSource||'UNKNOWN',p.marketRegime||'UNKNOWN']);
      const group=groups.get(key)||[];group.push(p);groups.set(key,group);
    }
    const evidence=[...groups].map(([key,items])=>{
      const entries=items.filter(p=>p.intent==='ENTRY_PROPOSAL'),exits=items.filter(p=>p.intent==='EXIT_PROPOSAL');
      const entryWeight=entries.reduce((s,p)=>s+p.confidence,0)/items.length,exitWeight=exits.reduce((s,p)=>s+Math.max(.000001,p.confidence),0)/items.length;
      return {key,members:items.map(p=>p.beeId),entryWeight,exitWeight,confidence:avg(items.map(p=>p.confidence)),risk:avg(items.map(p=>p.risk)),reliability:items.some(p=>finite(p.historicalReliability)&&p.historySamples>0)?avg(items.filter(p=>finite(p.historicalReliability)&&p.historySamples>0).map(p=>p.historicalReliability)):null};
    });
    const entry=avg(evidence.map(g=>g.entryWeight)),exit=avg(evidence.map(g=>g.exitWeight));
    const intent=Math.abs(entry-exit)<1e-12?'WAIT':entry>exit?'ENTRY_PROPOSAL':'EXIT_PROPOSAL';
    const supporters=members.filter(p=>intent!=='WAIT'&&p.intent===intent),opponents=members.filter(p=>['ENTRY_PROPOSAL','EXIT_PROPOSAL'].includes(p.intent)&&p.intent!==intent),abstainers=members.filter(p=>['WAIT','RECONSIDER'].includes(p.intent));
    const confidence=avg(evidence.map(g=>g.confidence)),risk=avg(evidence.map(g=>g.risk));
    const total=entry+exit,agreement=total?Math.max(entry,exit)/total:0;
    const supporterIds=new Set(supporters.map(p=>p.beeId));
    const supportGroups=evidence.filter(g=>g.members.some(id=>supporterIds.has(id)));
    const weights={};for(const g of supportGroups){const ids=g.members.filter(id=>supporterIds.has(id));for(const id of ids)weights[id]=1/supportGroups.length/ids.length;}
    return {asset,intent,supporting_bees:supporters.map(p=>p.beeId),opposing_bees:opponents.map(p=>p.beeId),abstaining_bees:abstainers.map(p=>p.beeId),
      strategy_diversity:new Set(members.map(p=>p.strategyId)).size,strategy_families:[...new Set(supporters.map(p=>p.strategyFamily||'UNKNOWN'))],
      directional_confidence:avg(supportGroups.map(g=>avg(supporters.filter(p=>g.members.includes(p.beeId)).map(p=>p.confidence)))),mean_confidence:confidence,confidence_distribution:distribution(members.map(p=>p.confidence)),mean_risk:risk,risk_distribution:distribution(members.map(p=>p.risk)),
      agreement,disagreement:1-agreement,historical_reliability:distribution(evidence.filter(g=>g.reliability!==null).map(g=>g.reliability)),
      independent_evidence:members.every(p=>p.independenceVerified===true)?evidence.length:0,distinct_evidence_groups:evidence.length,correlated_evidence:members.length-evidence.length,evidence_groups:evidence,
      evidence_classification:members.length>evidence.length?'DUPLICATED_SIGNAL':'DISTINCT_SIGNAL_GROUPS',independence_verified:members.every(p=>p.independenceVerified===true),
      attribution_weights:weights,proposals:members};
  });
}

export const DEFAULT_DIRECTIVES=Object.freeze({reserveFraction:.2,maxExposureFraction:.5,maxAssetFraction:.1,maxStrategyFraction:.2,maxCorrelatedFraction:.25,maxOrderFraction:.005,
  minimumConfidence:.65,minimumAgreement:.6,maxVolatility:.1,maxSpreadBps:30,maxSlippageBps:20,maxDrawdown:.1,maxPeriodLossFraction:.03,minRewardRisk:1.5,cooldownMs:300000,maxQuoteAgeMs:900000,liquidityFraction:.001,feeRate:.0005});

export function allocateResources(collective,context={},options={}){
  const {confidenceCalibration,...overrides}=options;
  const now=context.now??Date.now();
  const calibrationFresh=finite(confidenceCalibration?.checkedAt)&&now-confidenceCalibration.checkedAt>=0&&now-confidenceCalibration.checkedAt<900000;
  const memoryManaged=!!confidenceCalibration;
  const calibrated=memoryManaged&&confidenceCalibration.status==='CALIBRATED'&&confidenceCalibration.samples>=30&&Number.isFinite(confidenceCalibration.minimumConfidence)&&confidenceCalibration.minimumConfidence>=0&&confidenceCalibration.minimumConfidence<=1&&calibrationFresh;
  const rules={...DEFAULT_DIRECTIVES,...overrides,...(memoryManaged?{minimumConfidence:calibrated?confidenceCalibration.minimumConfidence:0}:{})};
  for(const [key,value] of Object.entries(rules))if(!finite(value)||value<0||((key.includes("Fraction")||key.startsWith("minimum")||key==="feeRate")&&value>1))throw new Error(`Invalid directive limit: ${key}`);
  const portfolio=context.portfolio||{},markets=context.markets||{};
  if(!finite(now))throw new Error('Invalid evaluation time');
  for(const field of ['positions','strategyExposure','correlatedExposure']){
    const values=portfolio[field]??{};
    if(typeof values!=='object'||Array.isArray(values))throw new Error(`Invalid portfolio ${field}`);
    for(const value of Object.values(values))if(value==null||typeof value==='boolean'||typeof value==='string'&&!value.trim()||!Number.isFinite(Number(value))||Number(value)<0)throw new Error(`Invalid portfolio ${field}`);
  }
  for(const field of ['drawdown','periodLoss'])if(portfolio[field]!==undefined&&(!finite(portfolio[field])||portfolio[field]<0||field==='drawdown'&&portfolio[field]>1))throw new Error(`Invalid portfolio ${field}`);
  const equity=Number(portfolio.equity),cash=Number(portfolio.cash),exposure=Number(portfolio.exposure??0);
  if(![equity,cash,exposure].every(Number.isFinite)||equity<=0||cash<0||exposure<0)throw new Error('Invalid hive resource economy');
  let available=Math.max(0,Math.min(cash-equity*rules.reserveFraction,equity*rules.maxExposureFraction-exposure));
  const entrepreneurMode=context.mode==='PAPER'||context.mode==='LIVE'&&calibrated&&confidenceCalibration?.liveReadiness?.ready===true;
  const evaluationGroups=entrepreneurMode?collective.flatMap(group=>{
    const active=group.proposals.filter(p=>['ENTRY_PROPOSAL','EXIT_PROPOSAL'].includes(p.intent));
    return active.length?active.map(p=>({...aggregateProposals([p])[0],population_mean_confidence:group.mean_confidence,population_mean_risk:group.mean_risk,observer_bees:group.proposals.filter(other=>other.beeId!==p.beeId).map(other=>other.beeId),allProposals:group.proposals})): [group];
  }):collective;
  let directives=evaluationGroups.map(group=>{
    let m={...markets[group.asset]};const reasons=[],wait=[];let effectiveMinRewardRisk=rules.minRewardRisk,rewardRiskBasis='MARKET_PRETRADE';
    const side=group.intent==='ENTRY_PROPOSAL'?'BUY':group.intent==='EXIT_PROPOSAL'?'SELL':'HOLD';
    const held=Number(portfolio.positions?.[group.asset]||0);
    if(context.executionOwner==='HELIX'&&!canOperateAsset('HELIX',group.asset))reasons.push('BTC_EXCLUSIVE_SEVENBEE');
    if(side==='HOLD')wait.push('NO_COLLECTIVE_DIRECTION');
    if(context.mode==='LIVE'&&side==='BUY'&&!entrepreneurMode)wait.push('LIVE_SUPERMEMORY_NOT_READY');
    const supportingStrategies=[...new Set(group.proposals.filter(p=>group.supporting_bees.includes(p.beeId)).map(p=>p.strategyId))];
    if(context.mode!=='PAPER'&&supportingStrategies.some(id=>!!candleStrategy(id)||id===EAGLE_ACTION_ID))reasons.push('PAPER_ONLY_STRATEGY');
    if(group.proposals.some(p=>group.supporting_bees.includes(p.beeId)&&candleStrategy(p.strategyId)&&(!finite(p.candleTime)||!finite(p.signalExpiresAt)||p.candleTime>now||p.signalExpiresAt<now)))wait.push('OHLCV_SIGNAL_STALE');
    const experimentSupport=context.mode==='PAPER'?eagleContext(confidenceCalibration?.experimentBacking,group.asset,supportingStrategies,m,now):[];
    const resources=confidenceCalibration?.experimentalPaper?.resources||[];
    // Currency aliases require explicit market metadata; BTC_USDT is not BTC-USD.
    const usdMarket=m.quoteCurrency==='USD'||m.instrument===`${group.asset}_USD`||m.instrument===`${group.asset}-USD`;
    const sameAsset=r=>r.asset===group.asset||(usdMarket&&r.asset===`${group.asset}-USD`);
    const transfer=confidenceCalibration?.experimentalPaper?.bootstrapTransfer;
    const eligible=r=>sameAsset(r)&&r.scope==='PAPER_ONLY'&&r.samples>=30&&finite(r.minimumConfidence)&&r.minimumConfidence>=0&&r.minimumConfidence<=1;
    const experimentalMatches=supportingStrategies.map(id=>{
      const exact=resources.find(r=>r.strategyId===id&&eligible(r));if(exact)return {...exact,appliedStrategyId:id,transfer:false};
      if(transfer?.scope!=='PAPER_ONLY'||transfer.confidenceValidated!==false||transfer.asset!==group.asset||transfer.quoteCurrency!=='USD'||!usdMarket||!transfer.targetStrategyIds?.includes(id))return null;
      const prior=resources.find(r=>r.strategyId===transfer.sourceStrategyId&&eligible(r));
      return prior?{...prior,appliedStrategyId:id,transfer:true}:null;
    });
    const experimental=!calibrated&&context.mode==='PAPER'&&confidenceCalibration?.experimentalPaper?.enabled===true&&calibrationFresh&&supportingStrategies.length>0&&experimentalMatches.every(Boolean);
    const candlePilot=context.mode==='PAPER'&&context.strategyOperationMode==='STRATEGY_DEVS_ECONOMY'&&supportingStrategies.length>0&&supportingStrategies.every(id=>!!candleStrategy(id))&&group.proposals.filter(p=>group.supporting_bees.includes(p.beeId)).every(p=>p.memoryDirective===CANDLE_MEMORY_DIRECTIVE&&p.operationContext?.memoryDirective===CANDLE_MEMORY_DIRECTIVE&&p.operationContext?.ready===true&&finite(p.candleTime)&&finite(p.signalExpiresAt)&&p.candleTime<=now&&p.signalExpiresAt>=now);
    const eaglePilot=context.mode==='PAPER'&&supportingStrategies.length>0&&supportingStrategies.every(id=>id===EAGLE_ACTION_ID)&&group.proposals.filter(p=>group.supporting_bees.includes(p.beeId)).every(p=>p.memoryDirective===EAGLE_ACTION_DIRECTIVE&&p.technicalConfirmed===true&&finite(p.candleTime)&&finite(p.signalExpiresAt)&&p.candleTime<=now&&p.signalExpiresAt>=now);
    const signalPilot=context.mode==='PAPER'&&group.proposals.filter(p=>group.supporting_bees.includes(p.beeId)).length>0&&group.proposals.filter(p=>group.supporting_bees.includes(p.beeId)).every(p=>p.conditioning==='CONTEXT_ONLY'&&p.policyAuthorized===true&&p.technicalConfirmed===true);
    const strategyPilot=signalPilot||eaglePilot||candlePilot||context.mode==='PAPER'&&context.strategyOperationMode==='STRATEGY_DEVS_ECONOMY'&&calibrationFresh&&confidenceCalibration?.source==='C_CONSOLIDATED_MEMORY'&&confidenceCalibration.access==='READ_ONLY'&&confidenceCalibration.sourceWrites===0&&(confidenceCalibration.paperDirective?.enabled===true||confidenceCalibration.experimentalPaper?.enabled===true);
    if(side==='BUY'&&context.strategyOperationMode==='STRATEGY_DEVS_ECONOMY'&&!eaglePilot&&(!strategyPilot||!group.proposals.filter(p=>group.supporting_bees.includes(p.beeId)).every(p=>p.operationContext?.ready===true)))wait.push('STRATEGY_CONTEXT_UNAVAILABLE');
    const effectiveMinimumConfidence=experimental?Math.max(...experimentalMatches.map(r=>r.minimumConfidence)):rules.minimumConfidence;
    // Only the explicit PAPER graft may supply an experimental payoff prior.
    // Positive net expectancy is evaluated with its own empirical win/loss balance.
    const riskPriors=experimental?experimentalMatches.map(r=>r.rewardRiskEvidence):[];
    const validRiskPrior=e=>e?.scope==='PAPER_ONLY'&&e.confidenceValidated===false&&e.samples>=30&&e.wins>0&&e.losses>0&&finite(e.rewardRisk)&&e.rewardRisk>0&&finite(e.minimumRewardRisk)&&e.minimumRewardRisk>=0&&finite(e.meanNetReward)&&e.meanNetReward>0;
    if(side==='BUY'&&riskPriors.length&&riskPriors.every(validRiskPrior)){
      m.rewardRisk=Math.min(...riskPriors.map(e=>e.rewardRisk));effectiveMinRewardRisk=Math.max(...riskPriors.map(e=>e.minimumRewardRisk));rewardRiskBasis='SUPERMEMORY_EXPERIMENTAL_NET_PAYOFF';
    }

    if(side==='BUY'&&memoryManaged&&!calibrated&&!experimental&&!strategyPilot)wait.push('MEMORY_CONFIDENCE_UNCALIBRATED');
    const effectiveConfidence=experimental?group.directional_confidence:group.mean_confidence;
    if(side==='BUY'&&!strategyPilot&&(effectiveConfidence<effectiveMinimumConfidence||effectiveConfidence<=group.mean_risk))reasons.push('CONFIDENCE_RISK_GATE');
    if(!signalPilot&&!entrepreneurMode&&group.agreement<rules.minimumAgreement)wait.push('COLLECTIVE_DISAGREEMENT');
    const supporters=new Set(group.supporting_bees);
    const active=group.proposals.filter(p=>supporters.has(p.beeId));
    if(active.some(p=>p.candleTime!=null&&(!finite(p.candleTime)||p.candleTime>now)||p.signalExpiresAt!=null&&(!finite(p.signalExpiresAt)||p.signalExpiresAt<now)))wait.push('STRATEGY_SIGNAL_STALE');
    if(side==='SELL'&&context.executionOwner==='HELIX'&&!active.every(p=>canManagePosition(portfolio.positionStrategies?.[group.asset],p)))wait.push('POSITION_ENTRY_STRATEGY_MISMATCH');
    if(!active.length||!active.every(p=>(p.policyAuthorized??p.rctAuthorized)===true))wait.push(active.some(p=>p.projectId)?'PROJECT_NOT_AUTHORIZED':'RCT_NOT_AUTHORIZED');
    if(!active.length||!active.every(p=>p.technicalConfirmed===true))wait.push('TECHNICAL_NOT_CONFIRMED');
    if(context.mode!=='PAPER'&&active.some(p=>p.scope==='PAPER_ONLY'))reasons.push('PAPER_ONLY_STRATEGY');
    if(!finite(m.price)||m.price<=0||!finite(m.quoteTime)||now-m.quoteTime>rules.maxQuoteAgeMs||m.quoteTime>now+60000)wait.push('INVALID_OR_STALE_QUOTE');
    if(m.marketOpen!==true)wait.push('MARKET_CLOSED');
    for(const field of ['volatility','liquidityNotional','spreadBps','slippageBps','exitFeasible',...(side==='BUY'&&!strategyPilot?['rewardRisk']:[])])if(m[field]===undefined||m[field]===null)wait.push(`MISSING_${field.toUpperCase()}`);
    for(const field of ['volatility','liquidityNotional','spreadBps','slippageBps','rewardRisk'])if(m[field]!=null&&(!finite(m[field])||m[field]<0))reasons.push(`INVALID_${field.toUpperCase()}`);
    if(m.volatility>rules.maxVolatility)reasons.push('VOLATILITY_LIMIT');
    if(m.spreadBps>rules.maxSpreadBps)reasons.push('SPREAD_LIMIT');
    if(m.slippageBps>rules.maxSlippageBps)reasons.push('SLIPPAGE_LIMIT');
    if(m.exitFeasible===false)reasons.push('EXIT_NOT_FEASIBLE');
    if(side==='BUY'&&!strategyPilot&&finite(m.rewardRisk)&&(m.rewardRisk<effectiveMinRewardRisk||rewardRiskBasis==='SUPERMEMORY_EXPERIMENTAL_NET_PAYOFF'&&m.rewardRisk===effectiveMinRewardRisk))reasons.push('REWARD_RISK_LIMIT');
    if(side==='BUY'&&Number(portfolio.drawdown||0)>=rules.maxDrawdown)reasons.push('DRAWDOWN_LIMIT');
    if(side==='BUY'&&!finite(portfolio.periodLoss))wait.push('MISSING_PERIOD_LOSS');
    if(side==='BUY'&&Number(portfolio.periodLoss||0)>=equity*rules.maxPeriodLossFraction)reasons.push('PERIOD_LOSS_LIMIT');
    if(context.pendingAssets?.includes(group.asset))wait.push('DUPLICATE_EXPOSURE_PENDING');
    const effectiveCooldownMs=context.mode==='PAPER'?Math.min(rules.cooldownMs,30000):rules.cooldownMs;
    if((context.mode!=='PAPER'||side==='BUY')&&now-Number(context.lastExecutionAt?.[group.asset]??-Infinity)<effectiveCooldownMs)wait.push('COOLDOWN');
    if(side==='SELL'&&held<=0)reasons.push('NO_OPEN_POSITION');
    let capacity=Math.max(0,Math.min(equity*(strategyPilot?Math.min(rules.maxOrderFraction,.001):experimental?Math.min(rules.maxOrderFraction,finite(confidenceCalibration.experimentalPaper.maxOrderFraction)&&confidenceCalibration.experimentalPaper.maxOrderFraction>0?Math.min(.005,confidenceCalibration.experimentalPaper.maxOrderFraction):.001):rules.maxOrderFraction),equity*rules.maxAssetFraction-held*(m.price||0),Number(m.liquidityNotional||0)*rules.liquidityFraction));
    if(side==='BUY'&&context.mode==='PAPER'&&supportingStrategies.length&&supportingStrategies.every(id=>id===MICRO_STRATEGY_ID)){const stops=active.map(p=>p.technicalMetrics?.stopDistance).filter(v=>finite(v)&&v>0);const sizing=microInvestmentSize({equity,cash:available,price:m.price,stopDistance:Math.max(...stops),feeRate:rules.feeRate,spreadBps:m.spreadBps,slippageBps:m.slippageBps,maximumNotional:capacity});if(!sizing.ready)wait.push(sizing.reason);const targets=active.map(p=>p.technicalMetrics?.targetDistance).filter(v=>finite(v)&&v>0);if(targets.length!==active.length||Math.min(...targets)/m.price<=sizing.costFraction)wait.push('MICRO_TARGET_BELOW_COSTS');capacity=Math.min(capacity,sizing.notional);}
    for(const family of group.strategy_families)capacity=Math.min(capacity,Math.max(0,equity*rules.maxStrategyFraction-Number(portfolio.strategyExposure?.[family]||0)));
    const correlationKey=m.correlationGroup||group.asset;
    capacity=Math.min(capacity,Math.max(0,equity*rules.maxCorrelatedFraction-Number(portfolio.correlatedExposure?.[correlationKey]||0)));
    if(side==='BUY'&&(capacity<=0||available<=0))wait.push('RCT_RESOURCES_RESERVED');
    const all=[...reasons,...wait],decision=reasons.length?'REJECT':wait.length?'WAIT':'APPROVE';
    return {...group,rewardRiskBasis,rewardRiskUsed:m.rewardRisk??null,minimumRewardRiskUsed:effectiveMinRewardRisk,riskMemoryApplications:rewardRiskBasis==='SUPERMEMORY_EXPERIMENTAL_NET_PAYOFF'?experimentalMatches.map(r=>({memoryId:r.memoryId,sourceStrategyId:r.strategyId,appliedStrategyId:r.appliedStrategyId,transfer:r.transfer,evidence:r.rewardRiskEvidence,scope:'PAPER_ONLY',confidenceValidated:false})):[],chord:group.proposals.filter(p=>group.supporting_bees.includes(p.beeId)).sort((a,b)=>b.confidence-a.confidence)[0]?.chord||null,chordRole:'CONTEXT_ONLY_NO_EXECUTION_VETO',side,decision,effectiveCooldownMs,experimentSupport,effectiveConfidence,bootstrapTransfer:experimental&&experimentalMatches.some(r=>r.transfer),memoryApplications:experimental?experimentalMatches.map(r=>({memoryId:r.memoryId,sourceStrategyId:r.strategyId,appliedStrategyId:r.appliedStrategyId,transfer:r.transfer,scope:'PAPER_ONLY',confidenceValidated:false})):[],confidenceBasis:strategyPilot?'STRATEGY_PAPER_PILOT_NOT_PROBABILITY':experimental?'SIMULATED_PAPER_EXPERIMENTAL':calibrated?'VALIDATED_MEMORY':'UNAVAILABLE',confidenceValidated:strategyPilot?false:calibrated,effectiveMinimumConfidence:strategyPilot?null:calibrated||experimental?effectiveMinimumConfidence:null,memoryResources:experimental?experimentalMatches.map(r=>r.memoryId):[],reasons:all,price:m.price,quoteTime:m.quoteTime,capacity,correlationKey,allocatedNotional:0,quantity:0,
      estimatedFeeRate:rules.feeRate,estimatedSpreadBps:m.spreadBps,estimatedSlippageBps:m.slippageBps,
      score:strategyPilot?Math.max(.000001,group.directional_confidence):Math.max(0,effectiveConfidence-group.mean_risk)*group.agreement*Math.max(0,m.rewardRisk||0)*(1+(experimentSupport.some(r=>r.horizonMatched&&r.entry&&!r.exit)?.05:0)),
      strategyOperationMode:eaglePilot?'OJO_ACTION_LOGIC':strategyPilot?'STRATEGY_DEVS_ECONOMY':null,signalConfidenceBasis:strategyPilot?'TECHNICAL_SIGNAL_STRENGTH_NOT_PROBABILITY':null,memoryRole:eaglePilot?'OJO_OPTIONAL_CONTEXT_RESULTS_ONLY':candlePilot?'OPTIONAL_CONTEXT_RESULTS_ONLY':strategyPilot?'CONSULTED_CONTEXT_NOT_ENTRY_CONFIDENCE_VETO':null,memoryDirective:eaglePilot?EAGLE_ACTION_DIRECTIVE:candlePilot?CANDLE_MEMORY_DIRECTIVE:null,
      decisionAuthority:active.length&&active.every(p=>p.source==='strategy-project')?'PROJECT_SIGNAL_EXISTING_FINANCE_RISK':entrepreneurMode?'QUALIFIED_ENTREPRENEUR':'HIVE_COLLECTIVE',parkAccess:active.length&&active.every(p=>p.source==='strategy-project')?null:entrepreneurMode?'OPEN_ATTRACTIONS':null,entryPricing:entrepreneurMode?'ONE_EXECUTION_COST_NOT_PER_BEE':null,
      id:`HIVE:${group.asset}:${m.quoteTime}:${side}${entrepreneurMode?':'+encodeURIComponent(group.supporting_bees[0]||'WAIT'):''}`};
  });
  const entrepreneurEvaluations=entrepreneurMode?directives.map(d=>({asset:d.asset,beeId:d.supporting_bees[0]||null,side:d.side,decision:d.decision,reasons:[...d.reasons],confidence:d.effectiveConfidence,risk:d.mean_risk})):null;
  if(entrepreneurMode){
    // Evaluate each entrepreneur independently, then reserve one actual order per asset/quote.
    // Observers and contrary proposals never veto a qualified leader.
    const assets=new Map();for(const d of directives){const list=assets.get(d.asset)||[];list.push(d);assets.set(d.asset,list);}
    directives=[...assets].map(([,list])=>{
      const ready=list.filter(d=>d.decision==='APPROVE').sort((a,b)=>(a.side==='SELL'?0:1)-(b.side==='SELL'?0:1)||b.score-a.score||b.effectiveConfidence-a.effectiveConfidence||String(a.supporting_bees[0]||'').localeCompare(String(b.supporting_bees[0]||'')));
      const selected=ready[0]||list.find(d=>d.side!=='HOLD')||list[0];
      selected.entrepreneurBeeId=selected.supporting_bees[0]||null;
      if(selected.allProposals){selected.proposals=selected.allProposals;selected.abstaining_bees=selected.observer_bees;selected.opposing_bees=[];delete selected.allProposals;}
      return selected;
    });
  }
  const candidates=directives.filter(d=>d.decision==='APPROVE'&&d.side==='BUY').sort((a,b)=>b.score-a.score||a.asset.localeCompare(b.asset));
  const totalScore=candidates.reduce((s,d)=>s+d.score,0),pool=available,strategyUse={...(portfolio.strategyExposure||{})},correlatedUse={...(portfolio.correlatedExposure||{})};
  for(const d of candidates){
    let limit=d.capacity;
    for(const family of d.strategy_families)limit=Math.min(limit,Math.max(0,equity*rules.maxStrategyFraction-Number(strategyUse[family]||0)));
    limit=Math.min(limit,Math.max(0,equity*rules.maxCorrelatedFraction-Number(correlatedUse[d.correlationKey]||0)));
    const costFactor=1+rules.feeRate+(d.estimatedSpreadBps+d.estimatedSlippageBps)/10000;
    d.allocatedNotional=Math.max(0,Math.min(limit,available/costFactor,(totalScore?pool*d.score/totalScore:0)/costFactor));
    d.quantity=d.allocatedNotional/d.price;d.reservedCash=d.allocatedNotional*costFactor;
    if(!finite(d.allocatedNotional)||!finite(d.quantity)||!finite(d.reservedCash)||d.allocatedNotional<=0||d.quantity<=0){d.decision='WAIT';d.reasons.push('RCT_ALLOCATION_EXHAUSTED');d.allocatedNotional=0;d.quantity=0;d.reservedCash=0;continue;}
    available-=d.reservedCash;
    for(const family of d.strategy_families)strategyUse[family]=Number(strategyUse[family]||0)+d.allocatedNotional;
    correlatedUse[d.correlationKey]=Number(correlatedUse[d.correlationKey]||0)+d.allocatedNotional;
  }
  for(const d of directives.filter(d=>d.decision==='APPROVE'&&d.side==='SELL')){d.quantity=Math.min(Number(portfolio.positions[d.asset]),Number(markets[d.asset].liquidityNotional)*rules.liquidityFraction/d.price);if(!(d.quantity>0)){d.decision='WAIT';d.reasons.push('EXIT_LIQUIDITY_INSUFFICIENT');}d.allocatedNotional=d.quantity*d.price;d.reservedCash=0;}
  return {decisionAuthority:entrepreneurMode?'QUALIFIED_ENTREPRENEUR':'HIVE_COLLECTIVE',entrepreneurEvaluations,population:new Set(collective.flatMap(g=>g.proposals.map(p=>p.beeId))).size,collective,directives,
    resources:{equity,cash,exposure,reserve:equity*rules.reserveFraction,availableBefore:pool,allocated:pool-available,availableAfter:available},rules:memoryManaged?{...rules,minimumConfidence:calibrated?rules.minimumConfidence:null}:rules,confidenceCalibration:confidenceCalibration||null};
}
