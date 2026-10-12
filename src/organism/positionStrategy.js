// Derive attribution from confirmed executions; never rewrite the finance ledger.
export function positionStrategies(executions=[],positions={}) {
  const plans={},seen=new Set();
  for(const action of [...executions].sort((a,b)=>Number(a.quoteTime)-Number(b.quoteTime)||Number(a.id)-Number(b.id))){
    const key=action.executionId||action.beeOrderId||action.id;
    if(key!=null&&seen.has(key))continue;
    if(key!=null)seen.add(key);
    if(!(action.quantity>0))continue;
    const asset=action.asset;
    if(action.action==='BUY'){
      const plan=plans[asset]||{quantity:0,strategies:[],beeIds:[],strategyByBee:{}};
      const owners=action.beeIds||[];
      const strategies=owners.map(id=>action.strategyAssignments?.[id]).filter(Boolean);
      plan.strategies=[...new Set([...plan.strategies,...strategies])];
      plan.beeIds=[...new Set([...plan.beeIds,...owners])];
      for(const id of owners)if(action.strategyAssignments?.[id])plan.strategyByBee[id]=action.strategyAssignments[id];
      plan.quantity+=action.quantity;plans[asset]=plan;
    }else if(action.action==='SELL'&&plans[asset]){
      plans[asset].quantity-=action.quantity;
      if(plans[asset].quantity<=1e-12)delete plans[asset];
    }
  }
  return Object.fromEntries(Object.entries(plans).filter(([asset,plan])=>Number(positions[asset])>0&&plan.strategies.length));
}

// Transient index: preserve the first attributed asset in ledger order.
// Build afresh for each consumer; never persist or reuse across position changes.
export function positionOwners(plans={}) {
  const owners=new Map();
  for(const [asset,plan] of Object.entries(plans))
    for(const id of plan.beeIds)if(!owners.has(id))owners.set(id,{asset,plan});
  return owners;
}

export function canManagePosition(plan,proposal) {
  if(!plan?.strategies?.length)return true; // Historical unknown attribution stays explicit.
  if(proposal.strategyId==='DEFENSIVE_VOLATILITY'&&proposal.technicalReason==='VOLATILITY_REDUCTION'&&proposal.technicalConfirmed===true)return true;
  return plan.strategies.includes(proposal.strategyId);
}
