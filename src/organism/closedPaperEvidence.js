import invalidated from './invalidatedPaperLearning.json' with {type:'json'};
const excluded=new Set(invalidated.excludedIdentifiers);
export function closedPaperEvidence(action){
 if(excluded.has(action?.executionId)||excluded.has(action?.financeEventKey)||excluded.has(action?.beeOrderId))return null;
 if(action?.action!=='SELL'||action.financeRecorded!==true||!action.financeEventKey||!(action.quantity>0)||!Number.isFinite(action.monetaryPnl)||!Number.isFinite(action.closedNetProceeds))return null;
 const basis=action.closedNetProceeds-action.monetaryPnl;if(!(basis>0))return null;
 return {evidenceId:'CLOSED:'+action.financeEventKey,orderId:'CLOSED:'+action.financeEventKey,ticker:action.asset,action:'SELL',source:'paper',cycle:null,confidence:null,closeDecisionConfidence:action.confidence??null,monetaryPnl:action.monetaryPnl,reward:action.monetaryPnl/basis,observed:action.monetaryPnl/basis,costBasis:basis,timing:'FINANCE_CONFIRMED_POSITION_CLOSURE',strategyId:action.strategyId,beeIds:action.beeIds||[],memorySaved:true,financialTrade:true,provenance:{execution:'paper',result:'closed_position',financeEventKey:action.financeEventKey},evidence:{kind:'CLOSED_PAPER_RESULT',fees:action.fee,spreadCost:action.spreadCost,slippageCost:action.slippageCost,closureTimestamp:action.closureTimestamp,confidenceBasis:action.confidenceBasis||null,memoryResources:action.memoryResources||[]}};
}
