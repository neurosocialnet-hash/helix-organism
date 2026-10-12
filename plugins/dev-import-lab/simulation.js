import {createHash} from 'node:crypto';
import {StrategyTechnicalEngine} from '../../src/organism/strategyTechnicalEngine.js';
const mean=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0;
export function githubSignals(rows){const out=[];let gain=0,loss=0,segment=0;
 for(let i=0;i<rows.length;i++){
  if(i&&rows[i].time-rows[i-1].time>5400000){gain=0;loss=0;segment=i}
  const local=i-segment;
  if(local){const change=rows[i].close-rows[i-1].close;if(local<=14){gain+=Math.max(0,change)/14;loss+=Math.max(0,-change)/14}else{gain=(gain*13+Math.max(0,change))/14;loss=(loss*13+Math.max(0,-change))/14}}
  if(local<19){out.push({ready:false});continue}
  const rsi=gain+loss?100*gain/(gain+loss):0,v=rows.slice(i-19,i+1).map(r=>(r.high+r.low+r.close)/3),basis=mean(v),sigma=Math.sqrt(v.reduce((s,x)=>s+(x-basis)**2,0)/19),lower=basis-2*sigma;
  out.push({ready:true,entry:rsi<30&&rows[i].close<lower,exit:rsi>70,confidence:1-rsi/100,rsi,lower})
 }return out}
export function simulate(rows,signals,{id,symbol,fee=.001,slippageBps=5,stopLoss=.25,takeProfit=.1}={}){
 const trades=[],excluded=[];let held=null;
 for(let i=1;i<rows.length;i++){
  const bar=rows[i],prior=rows[i-1],signal=signals[i-1];
  if(bar.time-prior.time>5400000){if(held)excluded.push({entryTime:held.time,reason:'OHLC_GAP'});held=null;continue}
  if(held){let price=null,reason=null;
   if(signal.exit){price=bar.open;reason='STRATEGY_EXIT'}
   else if(bar.low<=held.stop){price=Math.min(bar.open,held.stop);reason='STOP_LOSS'}
   else if(bar.high>=held.target){price=Math.max(bar.open,held.target);reason='TAKE_PROFIT'}
   if(price!==null){const exit=price*(1-slippageBps/10000),reward=(exit*(1-fee)-held.price*(1+fee))/(held.price*(1+fee)),key=[id,symbol,held.time,bar.time].join(':');
    trades.push({id:createHash('sha256').update(key).digest('hex'),asset:symbol,confidence:held.confidence,reward,entryTime:held.time,exitTime:bar.time,entryPrice:held.price,exitPrice:exit,reason,kind:'BACKTEST_SIMULATION',financialTrade:false});held=null;continue}
  }
  if(!held&&signal.ready&&signal.entry){const price=bar.open*(1+slippageBps/10000);held={time:bar.time,price,confidence:signal.confidence,stop:price*(1-stopLoss),target:price*(1+fee)*(1+takeProfit)/(1-fee)}}
 }
 if(held)excluded.push({entryTime:held.time,reason:'OPEN_AT_END'});
 return {id,symbol,trades,excluded,feeRate:fee,slippageBps,execution:'NEXT_BAR_OPEN',intrabarPolicy:'ADVERSE_STOP_FIRST',financialTrade:false};
}
export function compareStrategies(data,strategy){
 const rows=data.rows.filter(r=>[r.time,r.open,r.high,r.low,r.close,r.volume].every(Number.isFinite));
 if(rows.length<300||data.interval!=='1h'||data.currency!=='USD')throw Error('Verified 1h USD OHLC required');
 for(let i=1;i<rows.length;i++)if(rows[i].time<=rows[i-1].time)throw Error('Unordered or duplicate candle');
 const github=simulate(rows,githubSignals(rows),{id:'GITHUB_BBAND_RSI',symbol:data.symbol}),engine=new StrategyTechnicalEngine(),signals=[];
 for(const [i,r] of rows.entries()){if(i&&r.time-rows[i-1].time>5400000)engine.history={};engine.observe({market:{assets:{BTC:{price:r.close,quoteTimestamp:r.time}}}});signals.push(engine.evaluate({...strategy,assets:['BTC']},'BTC',{hasPosition:true}))}
 const baseline=simulate(rows,signals,{id:strategy.id,symbol:data.symbol,stopLoss:.035,takeProfit:.07}),split=rows[Math.floor(rows.length*.7)].time;
 const summarize=run=>{const training=run.trades.filter(t=>t.exitTime<split),validation=run.trades.filter(t=>t.entryTime>=split);return {...run,training,validation,metrics:{trainingTrades:training.length,validationTrades:validation.length,meanValidationNetReturn:mean(validation.map(t=>t.reward)),validationWins:validation.filter(t=>t.reward>0).length,excluded:run.excluded.length}}};
 return {symbol:data.symbol,provider:data.provider,timeframe:'1h',rows:rows.length,splitTime:split,sourceRange:{start:rows[0].time,end:rows.at(-1).time},github:summarize(github),supermemory:summarize(baseline),knowledgeClass:'VALIDATED_BACKTEST_COMPARISON',financialTrade:false};
}
