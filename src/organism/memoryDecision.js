import {aggregateProposals,allocateResources} from './hiveIntelligence.js';
// Read first, then timestamp the decision: newly read evidence is not future evidence.
export async function decideWithMemory(proposals,context,options,readCalibration,clock=Date.now){
 const calibration=await readCalibration();
 return {...allocateResources(aggregateProposals(proposals),{...context,now:clock()},{...options,confidenceCalibration:calibration}),execution:false,architecture:'HELIX_COLLECTIVE_V1'};
}
