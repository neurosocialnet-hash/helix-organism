import crypto from 'node:crypto';
export const SOURCES=['UNIVERSAL MEMORY'];
const clamp=x=>Math.max(0,Math.min(1,Number(x)||0));
export function normalizeRecord(source,domain,payload,{observedAt=Date.now(),confidence=0,evidence={}}={}){
 if(!SOURCES.includes(source)) throw Error(`Unsupported supermemory source: ${source}`);
 const canonical=JSON.stringify({source,domain,payload,observedAt});
 return {id:crypto.createHash('sha256').update(canonical).digest('hex'),source,domain,observedAt,payload,confidence:clamp(confidence),evidence};
}
export function fusionContext(records=[]){
 const bySource=Object.fromEntries(SOURCES.map(s=>[s,records.filter(r=>r.source===s)]));
 const represented=SOURCES.filter(s=>bySource[s].length);
 const confidence=records.length?records.reduce((a,r)=>a+clamp(r.confidence),0)/records.length:0;
 return {architecture:'AEROSPACE TOTAL MEMORY / SUPERMEMORY',representedSources:represented,missingSources:SOURCES.filter(s=>!represented.includes(s)),records:records.length,meanConfidence:confidence,bySource};
}
export function aiEnvelope(context,purpose='system-analysis'){
 return {system:'AEROSPACE TOTAL MEMORY',purpose,rule:'AI analyzes fused memory; it cannot bypass SuperInstance, RCT, risk or host execution authority.',context};
}
