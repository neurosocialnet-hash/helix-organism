const timeOf=item=>Number(item?.evaluatedQuoteTime||item?.quoteTime||item?.at||item?.tick||0);

export function beeOrderAsPaperRow(order={}){
  return {
    ...order,
    id:`bee-${order.id}`,
    beeOrderId:order.id,
    asset:String(order.ticker||order.asset||'').toUpperCase(),
    action:order.action==='ABANDON'?'SELL':order.action,
    quoteTime:Number(order.quoteTime||order.at||0),
    displayStatus:order.status==='EVALUATED'&&order.paperConnected===true?'EVALUATED':order.status==='PAPER_EXECUTED'&&order.paperConnected===true?'PAPER EXECUTED':order.status==='BLOCKED'?`BLOCKED: ${order.reason||'UNAUTHORIZED'}`:order.status==='ATTEMPTED'?'ATTEMPTED':'OBSERVED - NO EXECUTION',
    source:'BEE_LEDGER'
  };
}

export function financeTradeAsPaperRow(trade={}){
 let beeIds=[];try{beeIds=JSON.parse(trade.bee_ids_json||'[]')}catch{};
 const closed=trade.event_type==='SELL';
 return {id:'finance-'+trade.id,financeEventKey:trade.event_key,asset:trade.asset,action:trade.event_type,quantity:trade.quantity,price:closed?trade.exit_price:trade.entry_price,evaluatedPrice:closed?trade.exit_price:null,quoteTime:Date.parse(trade.timestamp)||0,fee:trade.fees,spreadCost:trade.spread_cost,slippageCost:trade.slippage_cost,otherCost:trade.other_cost,monetaryPnl:closed?trade.realized_pnl:null,financeRecorded:true,financialTrade:true,status:closed?'PAPER_CLOSED':'PAPER_EXECUTED',displayStatus:closed?'PAPER CLOSED · FINANCE':'PAPER EXECUTED · FINANCE',beeIds,strategyId:trade.strategy_id,source:'FINANCE_LEDGER',account:trade.paper_or_live};
}
export function composePaperOperationRows(lab={},bee={},limit=120,finance={}){
 const actions=Array.isArray(lab.actions)?lab.actions:[],pending=[...(lab.pendingActions||[]),...(lab.hiveLifecycle?.pending||[]),...(lab.pendingAction?[lab.pendingAction]:[])];
 const executionKey=item=>item.financeEventKey||(item.executionId?'PAPER:'+item.executionId:null)||(item.beeOrderId?'BEE:'+item.beeOrderId:null)||'ROW:'+String(item.id);
 const byExecution=new Map();
 for(const item of [...actions,...pending,...(finance.executions||[]),...(Array.isArray(finance.ledgerTrades)?finance.ledgerTrades:Array.isArray(finance.trades)?finance.trades:[]).filter(t=>t.paper_or_live==='PAPER'&&['BUY','SELL'].includes(t.event_type)&&t.quantity>0).map(financeTradeAsPaperRow)]){
  const key=executionKey(item),old=byExecution.get(key);
  if(!old)byExecution.set(key,item);
  else if(item.financeRecorded===true&&item.action==='SELL'&&Number.isFinite(item.monetaryPnl))byExecution.set(key,{...old,monetaryPnl:item.monetaryPnl,financeRecorded:true,displayStatus:item.displayStatus||old.displayStatus});
 }
 const labRows=[...byExecution.values()];
 const linked=new Set(labRows.map(item=>String(item.beeOrderId||'')).filter(Boolean));
 const beeRows=(bee.ledger||[]).filter(order=>!linked.has(String(order.id))).map(beeOrderAsPaperRow);
 const executed=item=>item.financeRecorded===true||item.paperConnected===true||item.source!=='BEE_LEDGER'&&item.quantity>0&&['PAPER_EXECUTED','PAPER_CLOSED','EVALUATED'].includes(item.status);
 return [...labRows,...beeRows].sort((a,b)=>Number(executed(b))-Number(executed(a))||timeOf(b)-timeOf(a)||String(b.id).localeCompare(String(a.id),undefined,{numeric:true})).slice(0,limit);
}

export function paperMonetaryResult(item={}){
  if(item.action==='SELL'&&item.financeRecorded===true&&Number.isFinite(item.monetaryPnl))return {evaluated:true,net:item.monetaryPnl,outcome:item.monetaryPnl>0?'WIN':item.monetaryPnl<0?'LOSS':'FLAT'};
  const action=String(item.action||'').toUpperCase(),direction=action==='BUY'?1:action==='SELL'?-1:0;
  const entry=Number(item.price||0),exit=Number(item.evaluatedPrice||0),quantity=Number(item.quantity||0);
  const fee=Number(item.fee||0)+Number(item.spreadCost||0)+Number(item.slippageCost||0)+Number(item.otherCost||0),evaluated=String(item.status||'').toUpperCase()==='EVALUATED'||exit>0;
  if(!evaluated||!direction||!entry||!exit||!quantity)return{evaluated,net:null,outcome:'—'};
  if(Object.prototype.hasOwnProperty.call(item,'monetaryPnl')&&item.monetaryPnl===null)return {evaluated,net:null,outcome:'FINANCE PENDING'};
  const supplied=Object.prototype.hasOwnProperty.call(item,'monetaryPnl')?Number(item.monetaryPnl):NaN;
  const net=Number.isFinite(supplied)?supplied:direction*(exit-entry)*quantity-fee;
  return{evaluated:true,net,outcome:net>0?'WIN':net<0?'LOSS':'FLAT'};
}
