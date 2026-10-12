import {canOperateAsset} from './assetOwnership.js';
export function completedDevResearch(state,now=Date.now()){
 const assets=new Set(state.config?.assetUniverse||[]),latest=new Map();
 for(const project of state.projects||[]){
  const report=project.learningReport,result=project.result;
  if(project.stage!=='LEARN'||!report||report.projectId!==project.projectId||report.asset!==project.asset||!assets.has(project.asset)||!canOperateAsset('OJO_DE_AGUILA',project.asset))continue;
  if(project.context?.source!=='market'||!['market','paper'].includes(result?.source)||report.provenance?.result!==result.source||!Number.isFinite(result.reward)||!Number.isFinite(report.time)||report.time>now)continue;
  const item={asset:project.asset,projectId:project.projectId,reportId:report.id,completedAt:report.time,revision:project.revision,thesis:project.research?.thesis||null,action:project.commit?.action||null,resultSource:result.source,reward:result.reward,executed:result.executed===true,confidenceValidated:false};
  if(!latest.has(item.asset)||latest.get(item.asset).completedAt<item.completedAt)latest.set(item.asset,item);
 }
 return {source:'COMPLETED_DEV_EXPERIMENTS',access:'READ_ONLY',sourceWrites:0,checkedAt:now,entries:[...latest.values()],role:'LONG_TERM_RESEARCH_CONTEXT',confidenceValidated:false};
}
