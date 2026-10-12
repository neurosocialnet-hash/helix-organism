export function executionOwnerForProposals(proposals=[]){
 return proposals.length>0&&proposals.length<=7&&proposals.every(p=>/^BEE-?0[1-7]$/.test(p.beeId))?'SEVENBEE':'HELIX';
}
