export function newAccounting(){return {realizedPnl:0,totalFees:0,trades:0,closedTrades:0,wins:0,costs:{},quantities:{},complete:true}}
export function applyAccounting(a,order){
 const qty=order.quantity,value=qty*order.price,fee=order.fee||0,held=a.quantities[order.symbol]||0,cost=a.costs[order.symbol]||0;
 if(order.side==='BUY'){a.costs[order.symbol]=cost+value+fee;a.quantities[order.symbol]=held+qty}
 else{if(qty>held+1e-8){a.complete=false;return}const released=held>0?cost*qty/held:0,pnl=value-fee-released;a.realizedPnl+=pnl;a.closedTrades++;a.wins+=pnl>0?1:0;a.costs[order.symbol]=Math.max(0,cost-released);a.quantities[order.symbol]=Math.max(0,held-qty)}
 a.totalFees+=fee;a.trades++;
}
export function paperPerformance(paper,a,quotes={},now=Date.now()){
 let marketValue=0,costBasis=0,ready=true;const positions=[];
 for(const [symbol,quantity] of Object.entries(paper.positions)){if(quantity<=0)continue;const q=quotes[symbol],fresh=!!q&&q.currency==='USD'&&q.price>0&&Number.isFinite(q.timestamp)&&now-q.timestamp<=900000&&q.timestamp<=now+300000;
  const cost=a.costs[symbol],known=a.complete&&Number.isFinite(cost)&&Math.abs((a.quantities[symbol]||0)-quantity)<1e-8;
  if(!fresh)ready=false;else marketValue+=quantity*q.price;if(known)costBasis+=cost;
  positions.push({symbol,quantity,price:q?.price||null,quoteTime:q?.timestamp||null,status:fresh?'FRESH':q?'STALE':'UNPRICED',costBasis:known?cost:null,unrealizedPnl:fresh&&known?quantity*q.price-cost:null});
 }
 const equity=ready?paper.cash+marketValue:null,totalPnl=equity===null?null:equity-paper.initialCash;
 return {currency:'USD',status:ready?'FRESH':'WAITING_FRESH_QUOTES',equity,totalPnl,returnPercent:totalPnl===null?null:totalPnl/paper.initialCash*100,realizedPnl:a.complete?a.realizedPnl:null,unrealizedPnl:ready&&a.complete?marketValue-costBasis:null,totalFees:a.totalFees,trades:a.trades,closedTrades:a.closedTrades,winRate:a.closedTrades?a.wins/a.closedTrades:null,positions,accountingComplete:a.complete};
}
