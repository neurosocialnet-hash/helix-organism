import {readEagleBacking} from './eagleExperimentBackingService.js';
import {applyPaperDirective} from './paperDirective.js';
import {runJsonProcess} from '../runJsonProcess.js';
import {calibrateMemoryConfidence} from '../../src/organism/memoryConfidence.js';
import {partitionConfidenceEvidence} from '../../src/organism/memoryOwnership.js';
import {isBitcoinAsset} from '../../src/organism/assetOwnership.js';
import {fileURLToPath} from 'node:url';
export class MemoryConfidenceService{
 constructor(path,{consolidation=()=>null}={}){this.consolidation=consolidation;this.path=path;this.cached=null;this.inflight=null}
 decorate(value){const study=this.consolidation(),historicalConsolidated=study?.status==='PASS'&&study?.legacyArchives?.phase==='COMPLETE'&&Number(study.legacyArchives.failed||0)===0,validated=value.status==='CALIBRATED'&&value.samples>=30;return {...value,liveReadiness:{ready:historicalConsolidated&&validated,historicalConsolidated,validated,reason:!historicalConsolidated?'HISTORICAL_CONSOLIDATION_PENDING':!validated?'CLOSED_TRADE_CONFIDENCE_NOT_CALIBRATED':'VALIDATED_SUPERMEMORY_READY'}};}
 async read(owner='HELIX'){
  const backing=await readEagleBacking();
  if(!this.cached||Date.now()-this.cached.checkedAt>=60000){
   if(!this.inflight)this.inflight=runJsonProcess(process.env.PYTHON||'py',[fileURLToPath(new URL('./confidence_memory.py',import.meta.url)),this.path],{timeoutMs:45000}).then(e=>this.cached=e).catch(error=>({available:false,path:this.path,error:String(error.message)})).finally(()=>this.inflight=null);
   const value=await this.inflight;
   if(!value.available)return this.decorate({...calibrateMemoryConfidence(partitionConfidenceEvidence(value,owner)),error:value.error});
  }
  const partition=partitionConfidenceEvidence(this.cached,owner);
  const value=applyPaperDirective(calibrateMemoryConfidence(partition));
  if(owner==='HELIX')value.experimentalPaper.bootstrapTransfer=null;
  const experimentBacking={...backing,resources:(backing.resources||[]).filter(r=>owner==='SEVENBEE'?false:!isBitcoinAsset(r.asset))};
  return this.decorate({...value,experimentBacking});
 }
}
