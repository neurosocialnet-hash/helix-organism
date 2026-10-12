import {hummingbotPlan} from './strategyProjects.js';
import {canOperateAsset} from './assetOwnership.js';

// Independent evaluation ledger. Never calls Finance, memory or a real broker.
// Quotes are filled only at a later observed book, with visible opposite liquidity.
export function hummingbotPaperReplay({asset,owner='HELIX',mode,books,parameters,initialCash,initialInventory,costs,now=Date.now()}){
 const wait=reason=>({ready:false,intent:'WAIT',reason,execution:'NONE',scope:'PAPER_COMPARISON'});
 if(mode!=='PAPER')return wait('PAPER_ONLY');
 if(!['HELIX','SEVENBEE','OJO'].includes(owner)||typeof asset!=='string'||!asset.trim()||!canOperateAsset(owner,asset))return wait('ASSET_OWNER_MISMATCH');
 if(!Number.isFinite(now)||!Array.isArray(books)||books.length<2||books.length>700)return wait('OBSERVED_BOOK_SEQUENCE_REQUIRED');
 if(!Number.isFinite(initialCash)||initialCash<=0||!Number.isFinite(initialInventory)||initialInventory<0||![costs?.feeBps,costs?.slippageBps].every(v=>Number.isFinite(v)&&v>=0&&v<10000))return wait('EXPLICIT_BUDGET_INVENTORY_AND_COSTS_REQUIRED');
 for(let i=0;i<books.length;i++){
  const b=books[i];
  if(!b||b.asset!==asset||typeof b.provider!=='string'||!b.provider.trim()||!Number.isFinite(b.time)||b.time<=0||b.time>now||i&&b.time<=books[i-1].time||![b.bid,b.ask].every(v=>Number.isFinite(v)&&v>0)||!Number.isFinite(b.bid+b.ask)||b.ask<=b.bid||![b.bidSize,b.askSize].every(v=>Number.isFinite(v)&&v>=0))return wait('INVALID_BOOK_OR_LIQUIDITY');
 }
 if(!Number.isFinite(initialCash+initialInventory*Math.max(...books.map(b=>b.ask))))return wait('INVALID_EVALUATION_VALUE');
 if(!hummingbotPlan({book:books[0],now:books[0].time,parameters}).ready)return wait('INVALID_PARAMETERS');
 let cash=initialCash,inventory=initialInventory,sequence=0,totalFees=0,totalSlippage=0,peak=initialCash+initialInventory*(books[0].bid+books[0].ask)/2,maxDrawdown=0;
 const initialEquity=peak,orders=[],events=[],equity=[],errors=[];
 const feeRate=costs.feeBps/10000,slipRate=costs.slippageBps/10000;
 for(const book of books){
  let askRemaining=book.askSize,bidRemaining=book.bidSize;
  for(const order of orders.filter(o=>o.status==='OPEN'&&o.createdAt<book.time)){
   const buy=order.side==='BUY',price=(buy?book.ask:book.bid)*(1+(buy?1:-1)*slipRate);
   const crossed=buy?price<order.price:price>order.price;
   if(!crossed)continue; // strict trade-through; no fill inferred from touching a quote
   const quantity=Math.min(order.remaining,buy?askRemaining:bidRemaining,buy?cash/(price*(1+feeRate)):inventory);
   if(!(quantity>0))continue;
   const gross=quantity*price,fee=gross*feeRate,slippage=quantity*Math.abs(price-(buy?book.ask:book.bid));
   cash+=buy?-gross-fee:gross-fee;inventory+=buy?quantity:-quantity;
   if(buy)askRemaining-=quantity;else bidRemaining-=quantity;
   order.remaining-=quantity;order.status=order.remaining<1e-12?'FILLED':'OPEN';
   totalFees+=fee;totalSlippage+=slippage;
   events.push({type:'SIMULATED_LIMIT_FILL',id:order.id,side:order.side,time:book.time,createdAt:order.createdAt,quantity,price,fee,slippage,provider:book.provider});
  }
  const plan=hummingbotPlan({book,now:book.time,orders,parameters});
  if(plan.intent==='CANCEL_PROPOSAL'){
   for(const id of plan.cancel){const order=orders.find(o=>o.id===id);order.status='CANCELLED';events.push({type:'SIMULATED_CANCEL_ACK',id,time:book.time});}
  }else if(plan.intent==='QUOTE_PROPOSAL'){
   for(const quote of plan.quotes){
    const reservedCash=orders.filter(o=>o.status==='OPEN'&&o.side==='BUY').reduce((s,o)=>s+o.remaining*o.price*(1+feeRate),0);
    const reservedInventory=orders.filter(o=>o.status==='OPEN'&&o.side==='SELL').reduce((s,o)=>s+o.remaining,0);
    if(quote.side==='BUY'&&quote.quantity*quote.price*(1+feeRate)>cash-reservedCash||quote.side==='SELL'&&quote.quantity>inventory-reservedInventory){errors.push({time:book.time,reason:quote.side==='BUY'?'INSUFFICIENT_EVALUATION_CASH':'INSUFFICIENT_EVALUATION_INVENTORY'});continue;}
    const order={...quote,id:'MM-'+ ++sequence,remaining:quote.quantity,createdAt:book.time,status:'OPEN'};orders.push(order);
    events.push({type:'SIMULATED_LIMIT_OPEN',...order});
   }
  }
  const value=cash+inventory*(book.bid+book.ask)/2;peak=Math.max(peak,value);maxDrawdown=Math.max(maxDrawdown,(peak-value)/peak);equity.push({time:book.time,value,cash,inventory});
 }
 const finalEquity=equity.at(-1).value;
 return {ready:true,intent:'EVALUATION',reason:'OBSERVED_BOOK_PAPER_REPLAY',execution:'NONE',scope:'PAPER_COMPARISON',asset,owner,initialCash,initialInventory,initialEquity,finalEquity,netPnl:finalEquity-initialEquity,cash,inventory,totalFees,totalSlippage,totalCosts:totalFees+totalSlippage,maxDrawdown,events,orders,equity,errors,fillModel:'LATER_OBSERVED_BOOK_STRICT_TRADE_THROUGH_WITH_VISIBLE_DEPTH',spreadAccounting:'EMBEDDED_IN_OBSERVED_BID_ASK',queuePositionKnown:false,outOfSampleValidated:false};
}
