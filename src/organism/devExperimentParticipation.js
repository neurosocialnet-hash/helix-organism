// Participation percentages describe observed eligibility, never profitability.
export function devAnalysisReferences(state,now=Date.now()){
 if(!state?.config?.gameDevsEnabled)return [];
 return (state.projects||[]).filter(p=>p.asset&&p.projectId).map(p=>({asset:p.asset.toUpperCase(),projectId:p.projectId,stage:p.stage,contextSource:p.context?.source,resultSource:p.learningReport?.result?.source||p.result?.source||null,decisionReady:p.stage==='COMMIT'&&p.context?.source==='market'&&Number.isFinite(p.commit?.time)&&now-p.commit.time>=0&&now-p.commit.time<300000}));
}
export function summarizeDevParticipation(proposals,decision,references,population){
 const assets=new Set(references.map(r=>r.asset)),ids=new Set(proposals.filter(p=>assets.has(p.asset)).map(p=>p.beeId));
 const eligible=new Set((decision.entrepreneurEvaluations||decision.directives||[]).filter(d=>d.decision==='APPROVE'&&d.side!=='HOLD'&&assets.has(d.asset)).flatMap(d=>d.beeId?[d.beeId]:d.supporting_bees||[]));
 const allocated=new Set((decision.directives||[]).filter(d=>d.decision==='APPROVE'&&d.quantity>0&&assets.has(d.asset)).flatMap(d=>d.supporting_bees||[]));
 const pct=n=>population?Number((n/population*100).toFixed(2)):0;
 return {source:'DEV_EXPERIMENTS',population,assets:[...assets],projects:references.length,analyzing:ids.size,eligible:eligible.size,allocated:allocated.size,analysisPercentage:pct(ids.size),eligiblePercentage:pct(eligible.size),allocatedPercentage:pct(allocated.size),confidenceValidated:false,meaning:'POPULATION_PARTICIPATION_NOT_SUCCESS_PROBABILITY'};
}
