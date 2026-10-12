export function preparePaperSessionRestore(memory, sessionId) {
  if (!sessionId || memory.lab?.paperSessionId === sessionId) return memory;
  const lab = {...memory.lab, paperSessionId:sessionId, initialCapital:100, cash:100,
    equity:100, previousEquity:100, peak:100, positions:{}, actions:[], pendingAction:null,
    pendingActions:[], executedActions:[], chosen:null, evaluatedAction:null,
    lastEvaluatedAction:null, lastCausalResult:null, lastDecisionQuoteTime:{},
    totalPnl:0, investedCapital:0, hiveLifecycle:{pending:[],counterfactuals:[],results:[],lastExecutionAt:{},completed:[]}};
  const bee = memory.bee && {...memory.bee, initialCapital:100, cash:100, positions:{},
    ledger:[], pending:[], realizedPnl:0, bees:(memory.bee.bees || []).map(b => ({...b,
      positions:{}, virtualCash:100, realizedPnl:0, transactionCount:0, finance:undefined}))};
  return {...memory, lab, ...(bee ? {bee} : {})};
}
