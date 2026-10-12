// Bounded public status for the existing PAPER account endpoint.
export function sevenBeeResearchState(s){
 return {mode:s.mode,running:s.running,paperAccount:s.mode==='PAPER'?s.paperAccount:null,market:{price:s.market?.price,ts:s.market?.ts},blockingReasons:s.collective?.directives?.flatMap(d=>d.reasons||[])||[],error:s.error||null,bees:(s.bees||[]).slice(0,7).map(b=>({id:b.id,strategy:b.strategy,action:b.action,reason:b.reason})),cycleBusy:s.cycleBusy,cycleStage:s.cycleStage,lastCycleDurationSeconds:s.lastCycleDurationSeconds};
}
