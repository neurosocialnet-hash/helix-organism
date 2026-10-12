// Native, bounded functional transcriptions. No upstream runtime is installed.
import {CANDLE_STRATEGIES,evaluateCandleStrategy} from './candleStrategies.js';
export const STRATEGY_PROJECTS=Object.freeze([
 {id:'project_01',name:'Freqtrade',version:'1.0.0-native-interface',license:'GPL-3.0',origin:'https://github.com/freqtrade/freqtrade',upstreamCommit:null,procedure:'TRANSCRIBIR',role:'Señales OHLCV existentes',strategies:CANDLE_STRATEGIES.filter(s=>s.source?.repo==='freqtrade/freqtrade-strategies').map(s=>s.id)},
 {id:'project_02',name:'Hummingbot',version:'1.0.0-native-planner',license:'Apache-2.0',origin:'https://github.com/hummingbot/hummingbot',upstreamCommit:'2bfaccc48dd49e71a5b6d9b3011808e127dd00cd',procedure:'TRANSCRIBIR',role:'Planificación de cotizaciones; sin fills',strategies:[]},
 {id:'project_03',name:'Backtrader',version:'1.0.0-native-evaluation',license:'GPL-3.0',origin:'https://github.com/mementum/backtrader',upstreamCommit:'b853d7c90b6721476eb5a5ea3135224e33db1f14',procedure:'TRANSCRIBIR',role:'Evaluación causal; ejecución en apertura siguiente',strategies:CANDLE_STRATEGIES.filter(s=>s.source?.repo==='freqtrade/freqtrade-strategies').map(s=>s.id)}
].map(p=>Object.freeze({...p,strategies:Object.freeze(p.strategies)})));
const fail=reason=>({ready:false,intent:'WAIT',reason,execution:'NONE',confidenceValidated:false});
export function freqtradeSignal({strategyId,packet,hasPosition=false,entryPrice=null,now=Date.now()}){
 if(!STRATEGY_PROJECTS[0].strategies.includes(strategyId))return fail('UNREGISTERED_STRATEGY');
 const signal=evaluateCandleStrategy(strategyId,packet,{hasPosition,entryPrice,now});
 return {...signal,intent:signal.ready?(hasPosition&&signal.exit?'EXIT_PROPOSAL':!hasPosition&&signal.entry?'ENTRY_PROPOSAL':'WAIT'):'WAIT',execution:'NONE',confidenceValidated:false,origin:'EXISTING_HELIX_FREQTRADE_STRATEGIES_TRANSCRIPTION'};
}

// Pure order lifecycle planner. All prices must come from an actual book.
export function hummingbotPlan({book,now,orders=[],parameters}){
 if(!parameters||!Number.isFinite(now)||!Number.isFinite(book?.time)||book.time>now||now-book.time>parameters.maxAgeMs)return fail('BOOK_UNAVAILABLE_OR_STALE');
 const {bid,ask}=book;
 if(![bid,ask].every(p=>Number.isFinite(p)&&p>0)||ask<=bid||!book.provider)return fail('INVALID_BOOK');
 if(![parameters.spreadBps,parameters.quantity,parameters.refreshMs,parameters.maxAgeMs].every(v=>Number.isFinite(v)&&v>0)||parameters.spreadBps>=10000)return fail('INVALID_PARAMETERS');
 if(!Array.isArray(orders)||orders.some(o=>!o.id||!Number.isFinite(o.createdAt)||o.createdAt>now))return fail('INVALID_PENDING_ORDERS');
 const active=orders.filter(o=>!['CANCELLED','FILLED','REJECTED'].includes(o.status));
 if(active.some(o=>now-o.createdAt<parameters.refreshMs))return {ready:true,intent:'WAIT',reason:'RESTING_ORDERS',quotes:[],cancel:[],execution:'NONE'};
 // Cancellation acknowledgement is mandatory before replacing orders.
 if(active.length)return {ready:true,intent:'CANCEL_PROPOSAL',reason:'REFRESH_PENDING_CANCEL',quotes:[],cancel:active.map(o=>o.id),execution:'NONE'};
 const mid=(bid+ask)/2,spread=parameters.spreadBps/10000;
 return {ready:true,intent:'QUOTE_PROPOSAL',reason:'BOOK_QUOTATION_PLAN',quotes:[{side:'BUY',price:Math.min(bid,mid*(1-spread)),quantity:parameters.quantity},{side:'SELL',price:Math.max(ask,mid*(1+spread)),quantity:parameters.quantity}],cancel:[],execution:'NONE',provider:book.provider,time:book.time,confidenceValidated:false};
}

// Next-bar-open long-only evaluator, deliberately narrower than Backtrader.
// Costs are REQUIRED inputs. No default free execution and no future bars in signals.
export function backtraderEvaluate({strategyId,packet,costs,initialCash,notional,now=Date.now(),tradeStartTime=null,signal=freqtradeSignal}){
 const rows=packet?.candles,interval=packet?.interval==='5m'?300000:packet?.interval==='60m'?3600000:null;
 if(!interval||packet?.provider!=='YAHOO_FINANCE'||!packet.asset||!Array.isArray(rows)||rows.length<2)return fail('VALIDATED_OHLCV_REQUIRED');
 if(!Number.isFinite(now))return fail('INVALID_EVALUATION_TIME');
 if(![costs?.feeBps,costs?.spreadBps,costs?.slippageBps].every(n=>Number.isFinite(n)&&n>=0)||!Number.isFinite(initialCash)||initialCash<=0||!Number.isFinite(notional)||notional<=0||notional>initialCash)return fail('EXPLICIT_COSTS_AND_BUDGET_REQUIRED');
 if(rows.length>700)return fail('DATASET_TOO_LARGE');
 for(let i=0;i<rows.length;i++){
  const r=rows[i];
  if(!Number.isFinite(r.time)||r.time<=0||r.time+interval>now||i&&r.time<rows[i-1].time+interval||!['open','high','low','close','volume'].every(k=>Number.isFinite(r[k]))||Math.min(r.open,r.high,r.low,r.close)<=0||r.volume<0||r.high<Math.max(r.open,r.close,r.low)||r.low>Math.min(r.open,r.close))return fail('INVALID_OR_UNSORTED_BARS');
 }
 let cash=initialCash,quantity=0,entryPrice=null,pending=null,peak=initialCash,maxDrawdown=0,totalCosts=0,marketPnl=0,validSignals=0;
 const events=[],equity=[],errors=[];
 for(let i=0;i<rows.length;i++){
  const bar=rows[i];
  if(pending){
   const side=pending.side,feeRate=costs.feeBps/10000,spreadRate=costs.spreadBps/10000,slipRate=costs.slippageBps/10000,rate=feeRate+spreadRate+slipRate;
   const q=side==='BUY'?Math.min(notional,cash/(1+rate))/bar.open:quantity;
   if(q>0){
    const gross=q*bar.open,fee=gross*feeRate,spread=gross*spreadRate,slippage=gross*slipRate,cost=fee+spread+slippage;
    if(side==='BUY'){cash-=gross+cost;quantity=q;entryPrice=bar.open;}
    else {marketPnl+=q*(bar.open-entryPrice);cash+=gross-cost;quantity=0;entryPrice=null;}
    totalCosts+=cost;events.push({side,time:bar.time,signalTime:pending.time,price:bar.open,quantity:q,fee,spread,slippage,scope:'SIMULATED_PAPER',fillModel:'NEXT_BAR_OPEN_NOT_MARKET_EXECUTION'});
   }
   pending=null;
  }
  const value=cash+quantity*bar.close;peak=Math.max(peak,value);maxDrawdown=Math.max(maxDrawdown,(peak-value)/peak);equity.push({time:bar.time,value});
  try{
   const s=signal({strategyId,packet:{...packet,candles:rows.slice(0,i+1)},hasPosition:quantity>0,entryPrice,now:bar.time+interval});
   const eligible=tradeStartTime===null||bar.time>=tradeStartTime;
   if(s.ready&&eligible)validSignals++;
   if(eligible&&s.ready&&s.intent==='ENTRY_PROPOSAL'&&!quantity)pending={side:'BUY',time:bar.time+interval};
   else if(eligible&&s.ready&&s.intent==='EXIT_PROPOSAL'&&quantity)pending={side:'SELL',time:bar.time+interval};
   if(!s.ready)errors.push({time:bar.time,reason:s.reason||'NOT_READY'});
  }catch(error){errors.push({time:bar.time,reason:String(error.message||error)});}
 }
 const unrealized=quantity*(rows.at(-1).close-(entryPrice||0)),finalEquity=equity.at(-1).value;
 return {ready:validSignals>0,intent:'EVALUATION',reason:validSignals?'EVALUATION_COMPLETE':'NO_VALID_SIGNALS',execution:'NONE',strategyId,initialCash,finalEquity,netPnl:finalEquity-initialCash,marketPnl,unrealized,totalCosts,maxDrawdown,events,equity,errors,pending,openQuantity:quantity,costs:{...costs},outOfSampleValidated:false,confidenceValidated:false,fillModel:'NEXT_BAR_OPEN',bars:rows.length};
}
