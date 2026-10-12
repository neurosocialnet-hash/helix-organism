// Independent read-only refresh: no account writes and no historical completion gate.
export function refreshConsolidatedLearning(organism,fetcher=fetch){
 if(organism.memoryConfidencePending)return organism.memoryConfidencePending;
 organism.memoryConfidencePending=(async()=>{
  try{
   const response=await fetcher('http://127.0.0.1:3001/hive/confidence',{signal:AbortSignal.timeout(50000)});
   if(!response.ok)throw Error('Supermemory learning unavailable');
   const value=await response.json();
   if(value.source!=='C_CONSOLIDATED_MEMORY'||value.access!=='READ_ONLY'||value.sourceWrites!==0)throw Error('Invalid Supermemory provenance');
   organism.confidenceCalibration=value;organism.memoryConfidenceReadAt=Date.now();
   return value;
  }catch(error){organism.confidenceCalibration={status:'UNAVAILABLE',source:'C_CONSOLIDATED_MEMORY',access:'READ_ONLY',sourceWrites:0,samples:0,error:String(error.message)};return organism.confidenceCalibration;}
  finally{organism.memoryConfidencePending=null;}
 })();
 return organism.memoryConfidencePending;
}
