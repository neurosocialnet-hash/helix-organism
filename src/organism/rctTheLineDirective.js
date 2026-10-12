// Helix adaptation; the park is a verified reference, not trading evidence.
export const RCT_THE_LINE_DIRECTIVE=Object.freeze({name:'RCT_OPEN_PARK_V2',enabled:true,scope:'PAPER_AND_VALIDATED_LIVE',sourceFile:'TheLine3.park',sourceSha256:'e460ed02138a9da63ec6305b5b4ba023db87213e2ca9197b055dbcce313f925b',repository:'https://github.com/OpenRCT2/OpenRCT2',repositoryCommit:'2b2ae307fbe46e9d13d0229717610930c322f2ba',sourceRules:['GuestFindBestRideToGoOn','Guest::hasRidden','Guest::shouldGoOnRide'],parametersOrigin:'HELIX_ADAPTATION',mapping:{guest:'BEE',ride:'ASSET',queue:'COLLECTIVE_REVIEW',experience:'CONFIRMED_POSITION',cash:'PAPER_CAPITAL',thought:'DECISION_REASON'},confidenceSource:'SUPERMEMORY',thresholdOwner:'SUPERMEMORY',decisionAuthority:'QUALIFIED_ENTREPRENEUR',attractions:'OPEN_FREE_ACCESS',pricing:'ONE_EXECUTION_COST_NOT_PER_BEE',observers:'LEARN_FROM_CONFIRMED_ENTREPRENEUR_OUTCOMES',collectiveVeto:false,fixedReadinessGate:false,fixedRhythmGate:false});
export function evaluateTheLineBehavior({bee,technical,held,confidence,risk,memory,mode,now=Date.now()}){
 const base={directive:RCT_THE_LINE_DIRECTIVE.name,scope:mode==='LIVE'?'VALIDATED_LIVE':'PAPER_ONLY',authorized:false,intent:'WAIT',state:held?'EXPERIENCE':'WAIT',reason:'WAITING_FOR_SIGNAL',memoryBasis:null};
 if(!['PAPER','LIVE'].includes(mode))return {...base,reason:'DIRECTIVE_MODE_UNAVAILABLE'};
 if(mode==='LIVE'&&!(memory?.liveReadiness?.ready===true&&memory.status==='CALIBRATED'&&memory.samples>=30))return {...base,reason:'LIVE_SUPERMEMORY_NOT_READY'};
 if(bee.active===false||!['OPERATING','MANAGE_ONLY'].includes(bee.sessionMode))return {...base,reason:'BEE_NOT_OPERATING'};
 if(!technical?.ready){
  const unavailable=['UNSUPPORTED_STRATEGY','NO_STRATEGY'].includes(technical?.reason);
  return {...base,state:held?'EXPERIENCE':unavailable?'WAIT':'EXPLORE',reason:unavailable?'TECHNICAL_UNAVAILABLE':'TECHNICAL_WARMUP'};
 }
 // A confirmed technical exit manages an existing position; no entry-confidence veto.
 if(held&&technical.exit===true)return {...base,authorized:true,intent:'EXIT_PROPOSAL',state:'WITHDRAW',reason:'TECHNICAL_EXIT'};
 if(held)return {...base,state:'EXPERIENCE',reason:'POSITION_UNDER_OBSERVATION'};
 if(bee.sessionMode!=='OPERATING')return {...base,reason:'MANAGE_ONLY'};
 if(technical.reason==='ASSET_NOT_ALLOWED')return {...base,state:'RECONSIDER',reason:'ASSET_NOT_ALLOWED'};
 if(technical.entry!==true)return {...base,state:'WAIT',reason:'TECHNICAL_NOT_CONFIRMED'};
 if(!Number.isFinite(confidence)||!Number.isFinite(risk)||confidence<=risk)return {...base,state:'RECONSIDER',reason:'CONFIDENCE_RISK_GATE'};
 const fresh=memory?.source==='C_CONSOLIDATED_MEMORY'&&memory.access==='READ_ONLY'&&memory.sourceWrites===0&&Number.isFinite(memory.checkedAt)&&now-memory.checkedAt>=-60000&&now-memory.checkedAt<900000;
 const calibrated=fresh&&memory.status==='CALIBRATED'&&memory.samples>=30&&Number.isFinite(memory.minimumConfidence);
 const experimental=mode==='PAPER'&&fresh&&memory.experimentalPaper?.enabled===true&&memory.experimentalPaper.scope==='PAPER_ONLY'&&memory.experimentalPaper.resources?.some(r=>r.scope==='PAPER_ONLY'&&r.samples>=30&&Number.isFinite(r.minimumConfidence));
 if(!calibrated&&!experimental)return {...base,state:'WAIT',reason:'SUPERMEMORY_NOT_READY'};
 // This is individual permission to propose. Observers cannot veto it; execution checks compatibility,
 // confidence, prices, liquidity, risk, costs and capacity before any paper execution.
 return {...base,authorized:true,intent:'ENTRY_PROPOSAL',state:'APPROACH',reason:'RCT_THE_LINE_MEMORY_PROPOSAL',memoryBasis:calibrated?'VALIDATED_MEMORY':'SIMULATED_PAPER_EXPERIMENTAL'};
}
export function applyTheLineBehavior(bee,decision,tick){
 const behavior=bee.rctBehavior||(bee.rctBehavior={});if(behavior.state!==decision.state)behavior.sinceTick=tick;
 Object.assign(behavior,{state:decision.state,intention:decision.intent==='ENTRY_PROPOSAL'?'INVESTIGATE':decision.intent==='EXIT_PROPOSAL'?'EXIT':decision.state==='EXPERIENCE'?'MANAGE':'WAIT',thought:decision.reason,directive:decision.directive,decisionReason:decision.reason,memoryBasis:decision.memoryBasis,proposalAuthorized:decision.authorized});
}
