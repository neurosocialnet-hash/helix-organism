export function calibrateMemoryConfidence(evidence={}){
 const base={source:'C_CONSOLIDATED_MEMORY',path:evidence.path||null,access:'READ_ONLY',sourceWrites:0,checkedAt:evidence.checkedAt||Date.now(),counts:evidence.counts||{},minimumSamples:30,experimentalPaper:evidence.experimentalPaper||null,decisionOwner:evidence.decisionOwner||null,memoryPartition:evidence.memoryPartition||null};
 const samples=(evidence.samples||[]).filter(s=>Number.isFinite(s.confidence)&&s.confidence>=0&&s.confidence<=1&&Number.isFinite(s.reward));
 const ids=new Map();for(const s of samples){const key=String(s.asset)+':'+String(s.id);if(!ids.has(key))ids.set(key,s);else if(ids.get(key).reward!==s.reward||ids.get(key).confidence!==s.confidence)ids.set(key,{invalid:true})}
 const unique=[...ids.values()].filter(s=>!s.invalid);base.samples=unique.length;
 if(evidence.available!==true||unique.length<30)return {...base,status:'INSUFFICIENT_EVIDENCE',minimumConfidence:null};
 const candidates=[...new Set(unique.map(s=>s.confidence))].sort((a,b)=>a-b);
 for(const threshold of candidates){const group=unique.filter(s=>s.confidence>=threshold),n=group.length;if(n<30)continue;
  const mean=group.reduce((a,s)=>a+s.reward,0)/n,variance=group.reduce((a,s)=>a+(s.reward-mean)**2,0)/(n-1),lowerReturn=mean-1.96*Math.sqrt(variance/n);
  const wins=group.filter(s=>s.reward>0).length,p=wins/n,z=1.96,lowerWin=(p+z*z/(2*n)-z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n)))/(1+z*z/n);
  if(lowerReturn>0&&lowerWin>.5)return {...base,status:'CALIBRATED',minimumConfidence:threshold,selectedSamples:n,meanNetReward:mean,lowerNetReward:lowerReturn,lowerWinRate:lowerWin,method:'OBSERVED_CONFIDENCE_POSITIVE_NET_RETURN_95_PERCENT'};
 }
 return {...base,status:'NO_VALIDATED_THRESHOLD',minimumConfidence:null};
}
