import {isBitcoinAsset} from './assetOwnership.js';
export function memoryOwner(asset,source){
 if(isBitcoinAsset(asset))return source==='sevenbee'||source==='BTC_STRATEGY_GRAFT'?'SEVENBEE':'HISTORICAL_HOST_BTC';
 return 'HELIX';
}
export function partitionConfidenceEvidence(evidence={},owner='HELIX'){
 if(!['HELIX','SEVENBEE'].includes(owner))throw Error('Unknown memory decision owner');
 const samples=(evidence.samples||[]).filter(s=>memoryOwner(s.asset,s.originSource)===owner);
 const resources=(evidence.experimentalPaper?.resources||[]).filter(r=>(isBitcoinAsset(r.asset)?'SEVENBEE':'HELIX')===owner);
 return {...evidence,samples,counts:{...evidence.counts,partitionIncluded:samples.length,partitionExcluded:(evidence.samples||[]).length-samples.length},decisionOwner:owner,memoryPartition:{name:owner==='SEVENBEE'?'SEVENBEE_BTC':'HELIX_NON_BTC',logical:true,historyPreserved:true,sourceWrites:0},experimentalPaper:{...evidence.experimentalPaper,enabled:evidence.experimentalPaper?.enabled===true&&resources.length>0,resources}};
}
