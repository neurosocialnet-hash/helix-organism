// Semantic adaptation of visitor ride history: existing bee memory stays the owner.
export function readBeeAssetMemory(bee,asset){
 const records=new Map(),conflicts=new Set();
 for(const row of bee.memory||[]){
  if(String(row.ticker||row.asset||'').toUpperCase()!==String(asset).toUpperCase()||row.role!=='SUPPORT'||row.financialTrade!==true||!Number.isFinite(row.reward)||!row.evidenceId)continue;
  if(records.has(row.evidenceId)&&records.get(row.evidenceId).reward!==row.reward)conflicts.add(row.evidenceId);
  records.set(row.evidenceId,row);
 }
 const rows=[...records.values()].filter(r=>!conflicts.has(r.evidenceId));return {samples:rows.length,meanReward:rows.length?rows.reduce((s,r)=>s+r.reward,0)/rows.length:null,evidenceIds:rows.map(r=>r.evidenceId),source:'BEE_EXECUTED_RESULT_MEMORY',confidenceValidated:false};
}
export function chooseBeeAsset(bee,candidates=[],{positions={},pendingAssets=[]}={}){
 const ranked=candidates.filter(o=>o.asset&&Number.isFinite(o.confidence??o.score)&&Number.isFinite(o.risk)).map(o=>{
  const memory=readBeeAssetMemory(bee,o.asset),held=Number(positions[o.asset]||bee.positions?.[o.asset]||0)>0,pending=pendingAssets.includes(o.asset);
  const marketUtility=Number(o.confidence??o.score)-o.risk;
  // Return memory changes preference only; proposal confidence remains the market value.
  const experiencedUtility=memory.meanReward==null?0:Math.max(-1,Math.min(1,memory.meanReward));
  return {opportunity:o,memory,held,pending,selectionUtility:marketUtility+experiencedUtility};
 }).filter(x=>x.held||!x.pending).sort((a,b)=>Number(b.held)-Number(a.held)||b.selectionUtility-a.selectionUtility||String(a.opportunity.asset).localeCompare(String(b.opportunity.asset)));
 return ranked[0]||null;
}
