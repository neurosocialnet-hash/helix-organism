import {MICRO_STRATEGY_ID} from './microInvestment.js';
import {EAGLE_ACTION_ID,EAGLE_ACTION_DIRECTIVE} from './eagleActionLogic.js';
import {applyTheLineBehavior,RCT_THE_LINE_DIRECTIVE} from './rctTheLineDirective.js';
import {proposalConfidence} from './proposalConfidence.js';
import {canOperateAsset} from './assetOwnership.js';
import {strategyModeActive,strategyOperationContext} from './strategyOperationMode.js';
import {strategyForScenario,strategyById} from './strategyRepository.js';
import {positionStrategies,positionOwners} from './positionStrategy.js';
import {projectAuthorization} from './strategyProjectOrchestrator.js';

// Intelligence only: this module never changes cash, positions or trade counts.
export function generateBeeProposals(policy,snapshot,cluster){
  const strategyMode=strategyModeActive(snapshot);
  const prices=policy.priceMap(snapshot);
  const tradable=asset=>{const q=snapshot.market?.assets?.[asset.toLowerCase()],r=q?.preTrade;return r&&[r.volatility,r.liquidityNotional,r.spreadBps,r.slippageBps].every(Number.isFinite)&&r.liquidityNotional>0&&r.exitFeasible===true;};
  policy.technical.observe(snapshot);
  policy.temporalEvidence.observe(prices,{risk:snapshot.environment?.risk??snapshot.market?.risk,informationQuality:1-Math.min(1,Number(snapshot.feeds?.divergence||0))});
  Object.assign(policy.lastPrices,prices);
  const rhythm=policy.rhythm.sense(snapshot),scenario=rhythm.scenario;
  const opportunities=new Map((snapshot.opportunities||[]).map(o=>[o.asset,o]));
  const assets=[...opportunities.keys()].filter(asset=>prices[asset]>0&&canOperateAsset('HELIX',asset)),cache=new Map();
  const priorityAssets=(policy.gameDevsAnalysisAssets||[]).filter(asset=>assets.includes(asset));
  const proposals=[];
  policy.positionStrategies=positionStrategies(snapshot.finance?.state?.executions||[],policy.positions);
  const owners=positionOwners(policy.positionStrategies);
  const chordCounts={};
  for(let index=0;index<policy.bees.length;index++){
    const bee=policy.bees[index],ownedAsset=owners.get(bee.id)?.asset;
    const requestedAssignment=policy.projectRegistry?.routeFor(bee.id);
    // Existing positions keep their confirmed entry strategy when an assignment changes.
    const projectAssignment=ownedAsset&&(!policy.projectRegistry?.state.enabled[requestedAssignment?.projectId]||requestedAssignment?.strategyId!==policy.positionStrategies[ownedAsset].strategyByBee[bee.id])?null:requestedAssignment;
    const scenarioStrategy=projectAssignment&&!ownedAsset?(strategyById(projectAssignment.strategyId)||strategyForScenario(bee,scenario)):strategyForScenario(bee,scenario);
    const strategy=ownedAsset&&scenarioStrategy.id!=='DEFENSIVE_VOLATILITY'?(strategyById(policy.positionStrategies[ownedAsset].strategyByBee[bee.id]||policy.positionStrategies[ownedAsset].strategies[0])||scenarioStrategy):scenarioStrategy;
    if(strategy.scope==='PAPER_ONLY'&&snapshot.executionMode!=='PAPER')continue;
    const allowedAssets=assets.filter(asset=>strategy.assets.includes(asset)&&(!strategyMode||[EAGLE_ACTION_ID,MICRO_STRATEGY_ID].includes(strategy.id)||priorityAssets.includes(asset)||Number(policy.positions[asset]||0)>0));
    const compatiblePriority=priorityAssets.filter(asset=>allowedAssets.includes(asset));
    const managed=assets.includes(ownedAsset)?ownedAsset:!projectAssignment&&assets.includes(bee.rctBehavior?.target)&&Number(policy.positions[bee.rctBehavior.target]||0)>0?bee.rctBehavior.target:null;
    const devTarget=allowedAssets.includes(policy.gameDevsTargets?.[bee.id])?policy.gameDevsTargets[bee.id]:null;
    const target=managed||devTarget||compatiblePriority[index%Math.max(1,compatiblePriority.length)]||(projectAssignment?null:bee.rctBehavior?.target);
    let asset=managed|| (allowedAssets.includes(target)?target:allowedAssets[index%Math.max(1,allowedAssets.length)]);
    if(!asset)continue;
    let opportunity=opportunities.get(asset);const held=Number(policy.positions[asset]||0)>0;
    const key=`${strategy.id}:${asset}`,cached=cache.get(key);
    let technical=cached||policy.technical.evaluate(strategy,asset,{hasPosition:held,entryPrice:policy.lab?.averageEntry?.[asset]??snapshot.finance?.state?.positions?.find(p=>p.asset===asset)?.average_entry,volatility:rhythm.signals.volatility});
    if(!cached)cache.set(key,technical);
    // An unconfirmed target must not hide a confirmed entry on another compatible asset.
    // This only selects a proposal: memory, market, account and execution checks still apply.
    if(!held&&(!(technical.ready&&technical.entry)||[EAGLE_ACTION_ID,MICRO_STRATEGY_ID].includes(strategy.id)&&!tradable(asset))&&strategy.family!=='ABSTENTION'){
      const alternatives=allowedAssets.filter(candidate=>candidate!==asset&&!(Number(policy.positions[candidate]||0)>0))
        .sort((a,b)=>Number(opportunities.get(b).confidence)-Number(opportunities.get(b).risk)-(Number(opportunities.get(a).confidence)-Number(opportunities.get(a).risk)));
      for(const candidate of alternatives){
        const candidateKey=`${strategy.id}:${candidate}`,existing=cache.get(candidateKey);
        const signal=existing||policy.technical.evaluate(strategy,candidate,{hasPosition:false,volatility:rhythm.signals.volatility});
        if(!existing)cache.set(candidateKey,signal);
        const candidateOpportunity=opportunities.get(candidate);
        if(signal.ready&&signal.entry&&(snapshot.executionMode==='PAPER'||([EAGLE_ACTION_ID,MICRO_STRATEGY_ID].includes(strategy.id)?tradable(candidate):proposalConfidence(candidateOpportunity,signal,snapshot).confidence>Number(candidateOpportunity.risk)))){
          asset=candidate;technical=signal;opportunity=candidateOpportunity;
          if(!projectAssignment&&snapshot.executionMode!=='PAPER'&&bee.rctBehavior){bee.rctBehavior.target=asset;bee.rctBehavior.selectionReason='CONFIRMED_COMPATIBLE_TECHNICAL_ENTRY';}
          break;
        }
      }
    }
    const confidenceDetails=proposalConfidence(opportunity,technical,snapshot);
    let operationContext=strategyMode?strategyOperationContext(snapshot,policy.gameDevsReferences||[],asset,Date.now(),strategy.id):null;
    if(strategy.id===EAGLE_ACTION_ID)operationContext={mode:'OJO_ACTION_LOGIC',scope:'PAPER_ONLY',memoryDirective:EAGLE_ACTION_DIRECTIVE,memoryRequired:false,ready:true,confidenceValidated:false};
    const confidence=confidenceDetails.confidence,risk=Math.max(0,Math.min(1,Number(opportunity.risk)||0));
    const operating=bee.active!==false&&bee.sessionMode==='OPERATING'&&bee.readiness>.32;
    const managing=bee.active!==false&&['OPERATING','MANAGE_ONLY'].includes(bee.sessionMode);
    let rctAuthorized=['COMMIT','EXPERIENCE','APPROACH','WAIT','WITHDRAW'].includes(bee.rctBehavior?.state);
    const rhythmAuthorized=rhythm.opportunity>.32&&rhythm.threat<.78;
    const fiver=['DISCOVERING','CANDIDATE','HARVEST'].includes(cluster.state)&&cluster.quality>.44;
    const century=strategy.id==='TIME_SERIES_MOMENTUM'&&rhythm.opportunity>.42;
    let intent='WAIT',reason='WAITING_FOR_SIGNAL';
    if(strategy.family==='ABSTENTION')reason='STRATEGY_ABSTENTION';
    else if(confidence<=risk)reason='CONFIDENCE_RISK_GATE';
    else if(held&&technical.ready&&technical.exit&&managing&&rctAuthorized){intent='EXIT_PROPOSAL';reason='TECHNICAL_EXIT';}
    else if(operating&&rctAuthorized&&rhythmAuthorized&&(fiver||century)&&technical.ready&&technical.entry){intent='ENTRY_PROPOSAL';reason=century?'CENTURY_EVIDENCE':'FIVER_RHYTHM_RCT';}
    else if(bee.rctBehavior?.state==='RECONSIDER'){intent='RECONSIDER';reason='RCT_RECONSIDER';}
    else reason=!operating?'BEE_NOT_OPERATING':!rctAuthorized?'RCT_NOT_AUTHORIZED':!technical.ready?'TECHNICAL_WARMUP':!technical.entry?'TECHNICAL_NOT_CONFIRMED':'RHYTHM_AUTHORIZATION';
    if(strategyMode&&strategy.family!=='ABSTENTION'){
      const enabled=bee.active!==false&&['OPERATING','MANAGE_ONLY'].includes(bee.sessionMode);
      rctAuthorized=enabled&&technical.ready===true&&(held&&technical.exit===true||!held&&bee.sessionMode==='OPERATING'&&technical.entry===true&&operationContext.ready);
      intent=rctAuthorized?(held?'EXIT_PROPOSAL':'ENTRY_PROPOSAL'):'WAIT';
      reason=rctAuthorized?'STRATEGY_OPERATION':!enabled?'BEE_NOT_OPERATING':!technical.ready?'TECHNICAL_WARMUP':!held&&!operationContext.ready?operationContext.reason:'TECHNICAL_NOT_CONFIRMED';
      if(!projectAssignment&&snapshot.executionMode!=='PAPER')applyTheLineBehavior(bee,{state:rctAuthorized?(held?'WITHDRAW':'APPROACH'):held?'EXPERIENCE':'WAIT',intent,reason,authorized:rctAuthorized,directive:'STRATEGY_DEVS_ECONOMY',memoryBasis:'SUPERMEMORY_CONTEXT_NOT_CONFIDENCE_VETO'},policy.tick);
    }
    if(!projectAssignment&&[EAGLE_ACTION_ID,MICRO_STRATEGY_ID].includes(strategy.id)&&snapshot.executionMode==='PAPER'){
      const enabled=bee.active!==false&&['OPERATING','MANAGE_ONLY'].includes(bee.sessionMode);
      rctAuthorized=enabled&&technical.ready===true&&(held&&technical.exit===true||!held&&bee.sessionMode==='OPERATING'&&technical.entry===true);
      intent=rctAuthorized?(held?'EXIT_PROPOSAL':'ENTRY_PROPOSAL'):'WAIT';
      reason=rctAuthorized?technical.reason:!enabled?'BEE_NOT_OPERATING':technical.reason;
      if(snapshot.executionMode!=='PAPER')applyTheLineBehavior(bee,{state:rctAuthorized?(held?'WITHDRAW':'APPROACH'):held?'EXPERIENCE':'WAIT',intent,reason,authorized:rctAuthorized,directive:EAGLE_ACTION_DIRECTIVE,memoryBasis:'OJO_ACTION_RESOURCE_CONTEXT'},policy.tick);
    }
    // PAPER policy follows the selected strategy, independently of legacy cognition.
    if(snapshot.executionMode==='PAPER'&&strategy.family!=='ABSTENTION'){
      const enabled=bee.active!==false&&['OPERATING','MANAGE_ONLY'].includes(bee.sessionMode);
      const authorized=enabled&&technical.ready===true&&(held&&technical.exit===true||!held&&bee.sessionMode==='OPERATING'&&technical.entry===true);
      rctAuthorized=authorized;
      intent=authorized?(held?'EXIT_PROPOSAL':'ENTRY_PROPOSAL'):'WAIT';
      reason=authorized?'PAPER_STRATEGY_SIGNAL':!enabled?'BEE_NOT_OPERATING':!technical.ready?'TECHNICAL_WARMUP':'TECHNICAL_NOT_CONFIRMED';
      operationContext={...operationContext,ready:true,requiredForDecision:false,conditioning:'CONTEXT_ONLY',confidenceValidated:false};
    }
    const projectDecision=projectAuthorization({registry:policy.projectRegistry,assignment:projectAssignment,bee,strategy,technical,mode:snapshot.executionMode,asset,held,operationContext});
    if(projectDecision){intent=projectDecision.intent;reason=projectDecision.reason;rctAuthorized=projectDecision.policyAuthorized;}
    const samples=(bee.memory||[]).filter(m=>m.role==='SUPPORT'&&Number.isFinite(m.reward));
    const rhythmic=projectAssignment?{chord:null,action:null}:policy.rhythm.choose?.(rhythm,{hasPosition:held,candidateQuality:confidence,confidence})||{chord:null,action:null};
    if(rhythmic.chord)chordCounts[rhythmic.chord]=(chordCounts[rhythmic.chord]||0)+1;
    const proposal={operationContext,...confidenceDetails,strategySource:strategy.source,scope:strategy.scope||null,chord:rhythmic.chord,rhythmContext:rhythmic,source:strategy.id===EAGLE_ACTION_ID?'ojo-action':'rct',actionLogic:technical.actionLogic||null,devExperimentReferences:(policy.gameDevsReferences||[]).filter(r=>r.asset===asset),analysisPriority:priorityAssets.includes(asset)?'DEV_EXPERIMENT_ASSET':'GENERAL_MARKET',supermemoryResearchSnapshotId:policy.supermemoryResearch?.snapshotId||null,provenance:{decision:'rct',context:'market',directive:snapshot.executionMode==='PAPER'?RCT_THE_LINE_DIRECTIVE.name:null,parametersOrigin:'HELIX_ADAPTATION',parkSha256:RCT_THE_LINE_DIRECTIVE.sourceSha256},beeId:bee.id,asset,intent,reason,confidence,risk,strategyId:strategy.id,strategyFamily:strategy.family,
      signalFamily:(strategy.indicators||[]).map(i=>i.type).sort().join('+')||'ABSTENTION',timeHorizon:strategy.timeHorizon||'QUOTE_SERIES',
      dataSource:snapshot.market?.provider||'UNKNOWN',marketRegime:scenario,
      // Same quote stream is not proven independent just because rules differ.
      correlationGroup:`${snapshot.market?.provider||'UNKNOWN'}:${asset}:QUOTE_SERIES`,independenceVerified:false,
      historicalReliability:samples.length?samples.filter(m=>m.reward>0).length/samples.length:null,historySamples:samples.length,
      rctAuthorized,assetMemory:bee.rctBehavior?.assetMemory||null,selectionReason:bee.rctBehavior?.selectionReason||null,technicalEntryConfirmed:technical.ready===true&&technical.entry===true,technicalExitConfirmed:technical.ready===true&&technical.exit===true,technicalConfirmed:technical.ready===true&&(intent==='EXIT_PROPOSAL'?technical.exit===true:technical.entry===true),
      riskParameters:strategy.risk,technicalMetrics:technical.metrics||null,technicalReason:technical.reason,historySamples:technical.historySamples,requiredHistory:technical.requiredHistory,candleTime:technical.candleTime??null,signalExpiresAt:technical.signalExpiresAt??null,memoryDirective:strategy.memoryDirective||null};
    if(projectDecision)Object.assign(proposal,{projectId:projectDecision.projectId,policyAuthorized:projectDecision.policyAuthorized,source:projectDecision.source,decisionAuthority:projectDecision.decisionAuthority,provenance:{...proposal.provenance,decision:'strategy-project',directive:'PROJECT_PAPER_SIGNAL_V1',parkSha256:null}});
    if(snapshot.executionMode==='PAPER'){proposal.scope='PAPER_ONLY';proposal.policyAuthorized=rctAuthorized;proposal.conditioning='CONTEXT_ONLY';proposal.confidenceValidated=false;if(!projectDecision&&strategy.id!==EAGLE_ACTION_ID){proposal.source='strategy-signal';proposal.provenance={...proposal.provenance,decision:'strategy-signal',directive:'PAPER_SIGNAL_NO_LEGACY_VETO',parkSha256:null};}}
    bee.lastProposal=proposal;bee.confidence=confidence;bee.risk=risk;proposals.push(proposal);
  }
  policy.proposals=proposals;
  const contextual=proposals.filter(p=>p.intent.endsWith('_PROPOSAL')).sort((a,b)=>b.confidence-a.confidence)[0]||null;
  policy.superInstanceState={...policy.superInstanceState,mode:'COLLECTIVE_PROPOSALS',directive:RCT_THE_LINE_DIRECTIVE.name,decisionAuthority:RCT_THE_LINE_DIRECTIVE.decisionAuthority,thresholdOwner:RCT_THE_LINE_DIRECTIVE.thresholdOwner,collectiveVeto:false,scenario,rhythm,catalogStrategyId:contextual?.strategyId||null,technical:contextual?{reason:contextual.technicalReason,entry:contextual.technicalEntryConfirmed,exit:contextual.technicalExitConfirmed}:null,chord:Object.entries(chordCounts).sort((a,b)=>b[1]-a[1])[0]?.[0]||null,chordCounts,chordAuthority:'CONTEXT_ONLY_NO_EXECUTION_VETO',eligible:proposals.filter(p=>p.rctAuthorized).length,participants:proposals.filter(p=>p.intent.endsWith('_PROPOSAL')).length};
  policy.decisionAccelerator={...policy.decisionAccelerator,technicalEvaluations:cache.size,proposals:proposals.length};
  return proposals;
}
