import {evaluateGithubSignal} from './githubSignalStrategies.js';
import {analyzeEagleMarket,decideEagleAction,EAGLE_ACTION_ID,EAGLE_ACTION_DIRECTIVE,EAGLE_RESOURCE_STRATEGIES} from './eagleActionLogic.js';
import {STRATEGY_CATALOG} from './strategyRepository.js';
import {candleStrategy,evaluateCandleStrategy,normalizeCandles} from './candleStrategies.js';
const clamp=(value,min=0,max=1)=>Math.max(min,Math.min(max,Number(value)||0));
const mean=values=>values.reduce((sum,value)=>sum+value,0)/Math.max(1,values.length);
const stdev=values=>{const avg=mean(values);return Math.sqrt(mean(values.map(value=>(value-avg)**2)))};
const ema=(values,period)=>{const alpha=2/(period+1);return values.reduce((value,next,index)=>index?next*alpha+value*(1-alpha):next,0)};
const emaSeries=(values,period)=>{const alpha=2/(period+1);let prior=values[0];return values.map((value,index)=>(prior=index?value*alpha+prior*(1-alpha):value));};
const atr=values=>mean(values.slice(1).map((value,index)=>Math.abs(value-values[index])));
const rsi=values=>{const changes=values.slice(1).map((value,index)=>value-values[index]);const gain=mean(changes.map(value=>Math.max(0,value))),loss=mean(changes.map(value=>Math.max(0,-value)));return loss===0?100:100-(100/(1+gain/loss))};
const requiredHistory={TREND_EMA_12_26:27,TIME_SERIES_MOMENTUM:21,BOLLINGER_MEAN_REVERSION:22,BREAKOUT_ATR:21,PAIRS_DISTANCE:60,DEFENSIVE_VOLATILITY:20,CASH_ABSTENTION:0,RSI_TREND_CONFIRMATION:51,MACD_RHYTHM_ALIGNMENT:35,VOLATILITY_BREAKOUT_FILTERED:21,FAST_BUY_DIP_SELL_RALLY:21,FAST_RSI_REVERSAL:16,FAST_EMA_MOMENTUM:22,FAST_DONCHIAN_BREAKOUT:21};

export class StrategyTechnicalEngine{
 constructor(){this.history={};this.candles={};this.sequence=0;this.lastSignals={}}
 restore(saved={}){this.history=saved.history&&typeof saved.history==='object'?saved.history:{};this.sequence=Number(saved.sequence)||0;this.lastSignals=saved.lastSignals&&typeof saved.lastSignals==='object'?saved.lastSignals:{}}
 observe(snapshot={}){this.sequence++;for(const[raw,item]of Object.entries(snapshot.market?.assets||{})){const ticker=raw.toUpperCase(),close=Number(item?.price);if(!(close>0))continue;const time=Number(item?.quoteTimestamp)||Date.parse(item?.quoteTime||snapshot.market?.quoteTime||'')||this.sequence,points=this.history[ticker]||(this.history[ticker]=[]),last=points.at(-1);if(last?.time===time)last.close=close;else points.push({time,close});if(points.length>240)points.splice(0,points.length-240)}}
 closes(ticker){return(this.history[ticker]||[]).map(point=>Number(point.close)).filter(value=>value>0)}
 result(strategy,ticker,data={}){const result={strategyId:strategy?.id||'CASH_ABSTENTION',ticker,ready:false,entry:false,exit:false,confidence:0,reason:'INSUFFICIENT_HISTORY',historySamples:this.closes(ticker).length,requiredHistory:requiredHistory[strategy?.id]??null,...data};this.lastSignals[ticker]=result;return result}
 evaluate(strategy,ticker,{hasPosition=false,entryPrice=null,volatility=0}={}){
  if(!strategy)return this.result(strategy,ticker,{reason:'NO_STRATEGY'});
  if(!strategy.assets?.includes(ticker))return this.result(strategy,ticker,{ready:true,exit:hasPosition,reason:'ASSET_NOT_ALLOWED'});
  if(strategy.id==='CASH_ABSTENTION')return this.result(strategy,ticker,{ready:true,reason:'ABSTENTION'});
  if(strategy.id===EAGLE_ACTION_ID){
   const packet=this.candles[`${ticker}:1d`];
   if(packet?.provider!=='YAHOO_FINANCE'||packet.asset!==ticker||packet.interval!=='1d')return this.result(strategy,ticker,{reason:'OJO_REAL_DAILY_HISTORY_UNAVAILABLE'});
   try{
    const rows=normalizeCandles(packet.candles,86400000),analysis=analyzeEagleMarket(ticker,rows),resources=new StrategyTechnicalEngine();
    resources.history[ticker]=rows.map(r=>({time:r.time,close:r.close}));
    const helix=STRATEGY_CATALOG.filter(s=>EAGLE_RESOURCE_STRATEGIES.has(s.id)&&s.assets.includes(ticker)).map(s=>({...resources.evaluate(s,ticker,{hasPosition,volatility:analysis.metrics.volatility/100}),risk:s.risk}));
    const evidence=(this.eagleMemoryEvidence||[]).filter(r=>[ticker,`${ticker}-USD`].includes(r.fields?.asset||r.fields?.ticker));
    const action=decideEagleAction({analysis,helix,heldQuantity:hasPosition?1:0,evidence});
    return this.result(strategy,ticker,{ready:true,entry:!hasPosition&&action.side==='BUY',exit:hasPosition&&action.side==='SELL',confidence:Math.max(0,Math.min(1,analysis.score/20)),confidenceBasis:'OJO_RULE_SCORE_NOT_PROBABILITY',confidenceValidated:false,reason:action.side==='WATCH'?action.waitReason:action.reason,historySamples:rows.length,requiredHistory:20,candleTime:rows.at(-1).time,signalExpiresAt:rows.at(-1).time+6*86400000,memoryDirective:EAGLE_ACTION_DIRECTIVE,metrics:analysis.metrics,actionLogic:action});
   }catch(error){return this.result(strategy,ticker,{reason:String(error.message),requiredHistory:20});}
  }
  const candle=candleStrategy(strategy.id);
  if(candle)return this.result(strategy,ticker,evaluateCandleStrategy(strategy.id,this.candles[`${ticker}:${candle.interval}`],{hasPosition,entryPrice}));
  const values=this.closes(ticker),price=values.at(-1);
  const github=evaluateGithubSignal(strategy.id,values,hasPosition);
  if(github)return this.result(strategy,ticker,github);
  if(['RSI_TREND_CONFIRMATION','MACD_RHYTHM_ALIGNMENT','VOLATILITY_BREAKOUT_FILTERED','FAST_BUY_DIP_SELL_RALLY','FAST_RSI_REVERSAL','FAST_EMA_MOMENTUM','FAST_DONCHIAN_BREAKOUT'].includes(strategy.id)){
   if(values.length<requiredHistory[strategy.id])return this.result(strategy,ticker);
   const previousPrice=values.at(-2),return1=price/previousPrice-1,atr14=atr(values.slice(-15));
   if(strategy.id==='RSI_TREND_CONFIRMATION'){
    const currentRsi=rsi(values.slice(-15)),previousRsi=rsi(values.slice(-16,-1)),ema50=ema(values,50),entry=previousRsi<=50&&currentRsi>50&&price>ema50,exit=hasPosition&&currentRsi<45;
    return this.result(strategy,ticker,{ready:true,entry,exit,confidence:clamp(.5+Math.abs(currentRsi-50)/100),reason:entry?'RSI50_TREND_RECOVERY':exit?'RSI45_TREND_EXIT':'NO_RSI_TREND_ENTRY',metrics:{rsi14:currentRsi,previousRsi14:previousRsi,ema50,atr14}});
   }
   if(strategy.id==='MACD_RHYTHM_ALIGNMENT'){
    const fast=emaSeries(values,12),slow=emaSeries(values,26),macd=fast.map((value,index)=>value-slow[index]),signal=emaSeries(macd,9),histogram=macd.at(-1)-signal.at(-1),previousHistogram=macd.at(-2)-signal.at(-2),entry=previousHistogram<=0&&histogram>0,exit=hasPosition&&previousHistogram>=0&&histogram<0;
    return this.result(strategy,ticker,{ready:true,entry,exit,confidence:clamp(.5+Math.abs(histogram)/price*80),reason:entry?'MACD_CROSS_ABOVE':exit?'MACD_CROSS_BELOW':'NO_MACD_CROSS',metrics:{macd:macd.at(-1),signal9:signal.at(-1),histogram,previousHistogram,atr14}});
   }
   if(['VOLATILITY_BREAKOUT_FILTERED','FAST_DONCHIAN_BREAKOUT'].includes(strategy.id)){
    const prior=values.slice(-21,-1),high=Math.max(...prior),low=Math.min(...prior),filtered=strategy.id==='VOLATILITY_BREAKOUT_FILTERED',riskAllowed=!filtered||(Number.isFinite(volatility)&&volatility<.68),entry=price>high&&riskAllowed,exit=hasPosition&&(price<low||(filtered&&!riskAllowed));
    return this.result(strategy,ticker,{ready:true,entry,exit,confidence:clamp(.5+Math.abs(price-high)/Math.max(atr14*4,Number.EPSILON)),reason:entry?'BREAKOUT_20_HIGH':exit?'BREAKOUT_RISK_EXIT':!riskAllowed?'VOLATILITY_FILTER':'INSIDE_20_RANGE',metrics:{high20:high,low20:low,volatility,atr14}});
   }
   if(strategy.id==='FAST_EMA_MOMENTUM'){
    const fast=ema(values,8),slow=ema(values,21),entry=fast>slow&&return1>0,exit=hasPosition&&(fast<slow||return1<0);
    return this.result(strategy,ticker,{ready:true,entry,exit,confidence:clamp(.5+Math.abs(fast-slow)/price*80),reason:entry?'EMA8_21_POSITIVE_RETURN':exit?'FAST_MOMENTUM_REVERSAL':'NO_FAST_MOMENTUM',metrics:{ema8:fast,ema21:slow,return1,atr14}});
   }
   if(strategy.id==='FAST_RSI_REVERSAL'){
    const currentRsi=rsi(values.slice(-15)),previousRsi=rsi(values.slice(-16,-1)),entry=previousRsi<=30&&currentRsi>30,exit=hasPosition&&currentRsi>=50;
    return this.result(strategy,ticker,{ready:true,entry,exit,confidence:clamp(.5+Math.abs(currentRsi-50)/100),reason:entry?'FAST_RSI_OVERSOLD_RECOVERY':exit?'FAST_RSI_NORMALIZED':'NO_FAST_RSI_RECOVERY',metrics:{rsi14:currentRsi,previousRsi14:previousRsi,atr14}});
   }
   const prior=values.slice(-21,-1),basis=mean(prior),sigma=stdev(prior),z=sigma?(price-basis)/sigma:0,entry=z<=-2,exit=hasPosition&&z>=0;
   return this.result(strategy,ticker,{ready:true,entry,exit,confidence:clamp(.5+Math.abs(z)/6),reason:entry?'FAST_DOWNSIDE_DEVIATION':exit?'FAST_RALLY_NORMALIZATION':'NO_FAST_DOWNSIDE_DEVIATION',metrics:{zscore20:z,basis20:basis,return1,atr14}});
  }
  if(strategy.id==='TREND_EMA_12_26'){if(values.length<27)return this.result(strategy,ticker);const current=values.slice(-26),previous=values.slice(-27,-1),fast=ema(current,12),slow=ema(current,26),previousFast=ema(previous,12),previousSlow=ema(previous,26),crossUp=previousFast<=previousSlow&&fast>slow,crossDown=previousFast>=previousSlow&&fast<slow,spread=(fast-slow)/price;return this.result(strategy,ticker,{ready:true,entry:crossUp,exit:hasPosition&&crossDown,confidence:clamp(.55+Math.abs(spread)*80),reason:crossUp?'EMA12_CROSS_ABOVE':crossDown?'EMA12_CROSS_BELOW':'NO_EMA_CROSS',metrics:{ema12:fast,ema26:slow,previousEma12:previousFast,previousEma26:previousSlow,atr14:atr(values.slice(-15))}})}
  if(strategy.id==='TIME_SERIES_MOMENTUM'){if(values.length<21)return this.result(strategy,ticker);const momentum=price/values.at(-21)-1;return this.result(strategy,ticker,{ready:true,entry:momentum>0,exit:hasPosition&&momentum<0,confidence:clamp(.5+Math.abs(momentum)*20),reason:momentum>0?'POSITIVE_20_RETURN':'MOMENTUM_REVERSAL',metrics:{return20:momentum,atr14:atr(values.slice(-15))}})}
  if(strategy.id==='BOLLINGER_MEAN_REVERSION'){if(values.length<22)return this.result(strategy,ticker);const window=values.slice(-20),priorWindow=values.slice(-21,-1),basis=mean(window),sigma=stdev(window),lower=basis-2*sigma,upper=basis+2*sigma,priorBasis=mean(priorWindow),priorLower=priorBasis-2*stdev(priorWindow),previousPrice=values.at(-2),currentRsi=rsi(values.slice(-15)),entry=previousPrice<=priorLower&&price>lower&&currentRsi<50;return this.result(strategy,ticker,{ready:true,entry,exit:hasPosition&&(price>=basis||currentRsi>65),confidence:clamp(.5+Math.abs(price-basis)/Math.max(sigma*4,Number.EPSILON)),reason:entry?'LOWER_BAND_RSI_RECOVERY':price>=basis?'BASIS_EXIT':'NO_BOLLINGER_ENTRY',metrics:{basis,lower,upper,rsi14:currentRsi,atr14:atr(values.slice(-15))}})}
  if(strategy.id==='BREAKOUT_ATR'){if(values.length<21)return this.result(strategy,ticker);const prior=values.slice(-21,-1),high=Math.max(...prior),low=Math.min(...prior),rangeAtr=atr(values.slice(-15));return this.result(strategy,ticker,{ready:true,entry:price>high,exit:hasPosition&&price<low,confidence:clamp(.5+Math.abs(price-(price>high?high:low))/Math.max(rangeAtr*4,Number.EPSILON)),reason:price>high?'BREAKOUT_20_HIGH':price<low?'BREAKDOWN_20_LOW':'INSIDE_20_RANGE',metrics:{high20:high,low20:low,atr14:rangeAtr}})}
  if(strategy.id==='PAIRS_DISTANCE'){const pair=ticker==='SPY'?'QQQ':ticker==='QQQ'?'SPY':ticker==='GLD'?'TLT':ticker==='TLT'?'GLD':null,other=pair?this.closes(pair):[];if(!pair||values.length<60||other.length<60)return this.result(strategy,ticker);const size=60,left=values.slice(-size),right=other.slice(-size),ratios=left.map((value,index)=>value/right[index]),recent=ratios.slice(-20),avg=mean(recent),sigma=stdev(recent),z=sigma?(ratios.at(-1)-avg)/sigma:0;return this.result(strategy,ticker,{ready:true,entry:z<=-2,exit:hasPosition&&(z>=0||Math.abs(z)>=3),confidence:clamp(.5+Math.abs(z)/6),reason:z<=-2?'PAIR_DIVERGENCE':z>=0?'PAIR_CONVERGENCE':'PAIR_WAIT',metrics:{pair,zscore:z,distanceWindow:60,zscoreWindow:20}})}
  if(strategy.id==='DEFENSIVE_VOLATILITY'){if(values.length<20)return this.result(strategy,ticker,{ready:true,exit:hasPosition&&volatility>.68,confidence:clamp(volatility),reason:volatility>.68?'VOLATILITY_REDUCTION':'DEFENSIVE_WAIT'});const window=values.slice(-20),returns=window.slice(1).map((value,index)=>value/window[index]-1),realized=stdev(returns)*Math.sqrt(252),exit=hasPosition&&(volatility>.68||realized>.45);return this.result(strategy,ticker,{ready:true,exit,confidence:clamp(Math.max(volatility,realized)),reason:exit?'VOLATILITY_REDUCTION':'DEFENSIVE_WAIT',metrics:{realizedVolatility:realized}})}
  return this.result(strategy,ticker,{reason:'UNSUPPORTED_STRATEGY'});
 }
 snapshot(){return{history:this.history,sequence:this.sequence,lastSignals:this.lastSignals}}
}
