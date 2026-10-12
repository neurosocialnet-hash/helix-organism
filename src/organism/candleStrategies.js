import {MICRO_STRATEGY_ID,MICRO_SOURCES} from './microInvestment.js';
import {GITHUB_STRATEGY_SOURCES} from './githubStrategySources.js';
export const CANDLE_MEMORY_DIRECTIVE='CANDLE_PAPER_CONTEXT_ONLY_V1';
const common={version:'1.0.0',roles:['SCOUT','ANALYST','HARVESTER','WARRIOR'],scenarios:['TREND','RANGE','REVERSAL'],assets:['SPY','QQQ','GLD','TLT'],scope:'PAPER_ONLY',validation:'EXPERIMENTAL_OHLCV_ADAPTATION',confidenceValidated:false,memoryDirective:CANDLE_MEMORY_DIRECTIVE,risk:{maxPositionPct:.001,maxDrawdownPct:.035}};
const source=id=>({...GITHUB_STRATEGY_SOURCES.find(s=>s.id===id),project:'Freqtrade strategies'});
export const CANDLE_STRATEGIES=Object.freeze([
 {...common,id:'GITHUB_TRIPLE_SUPERTREND_OHLCV',name:'TRIPLE SUPERTREND · OHLCV',family:'TREND',timeHorizon:'CLOSED_1H',interval:'60m',requiredHistory:199,indicators:[{type:'SUPERTREND',period:8,multiplier:4},{type:'SUPERTREND',period:9,multiplier:7},{type:'SUPERTREND',period:8,multiplier:1}],entry:'THREE BUY SUPERTRENDS UP AND POSITIVE VOLUME',exit:'THREE SELL SUPERTRENDS DOWN; LONG ONLY',source:source('triple-supertrend')},
 {...common,id:'GITHUB_EMA_HEIKIN_ASHI_OHLCV',name:'EMA + HEIKIN-ASHI · OHLCV',family:'TREND',timeHorizon:'CLOSED_5M',interval:'5m',requiredHistory:101,indicators:[{type:'EMA',period:20},{type:'EMA',period:50},{type:'EMA',period:100},{type:'HEIKIN_ASHI'}],entry:'EMA20 CROSS ABOVE EMA50 WITH BULLISH HEIKIN-ASHI ABOVE EMA20',exit:'SOURCE EMA50 CROSS ABOVE EMA100 WITH BEARISH HEIKIN-ASHI BELOW EMA20; LONG ONLY',source:source('ema-heikin-ashi')},
 {...common,id:'GITHUB_VOLATILITY_SYSTEM_OHLCV',name:'VOLATILITY SYSTEM · OHLCV',family:'BREAKOUT',timeHorizon:'CLOSED_3H',interval:'60m',requiredHistory:16,indicators:[{type:'WILDER_ATR',period:14,multiplier:2},{type:'RESAMPLED_CLOSE_CHANGE',minutes:180}],entry:'3H CLOSE CHANGE ABOVE PREVIOUS 2 ATR',exit:'3H CLOSE CHANGE BELOW NEGATIVE PREVIOUS 2 ATR; LONG ONLY WITHOUT LEVERAGE OR PYRAMIDING',source:source('volatility-system')},
 {...common,id:MICRO_STRATEGY_ID,name:'MICRO EMA / FRACTIONAL',family:'MICRO_TREND',timeHorizon:'CLOSED_5M',interval:'5m',requiredHistory:22,indicators:[{type:'EMA',period:8},{type:'EMA',period:21},{type:'WILDER_ATR',period:14}],entry:'EMA8 ABOVE EMA21 AND POSITIVE CLOSED BAR; FRACTIONAL PAPER',exit:'EMA REVERSAL OR ENTRY STOP 1.5 ATR / TARGET 3 ATR',source:{...GITHUB_STRATEGY_SOURCES.find(s=>s.id==='sma-cross'),project:'Helix fractional micro adaptation',adaptation:'NATIVE_MICRO_EMA_WITH_FRACTIONAL_SIZING'},references:MICRO_SOURCES}
]);
export const CANDLE_STRATEGY_IDS=Object.freeze(CANDLE_STRATEGIES.map(s=>s.id));
export const candleStrategy=id=>CANDLE_STRATEGIES.find(s=>s.id===id);
export function normalizeCandles(rows,intervalMs,now=Date.now()){
 const unique=new Map();
 for(const row of rows||[]){
  const time=Number(row.time)||Date.parse(row.date||'');
  const values=['open','high','low','close','volume'].map(k=>row[k]);
  if(!Number.isFinite(time)||time<=0||time+intervalMs>now||!values.every(v=>typeof v==='number'&&Number.isFinite(v))||values.slice(0,4).some(v=>v<=0)||row.volume<0||row.high<Math.max(row.open,row.close,row.low)||row.low>Math.min(row.open,row.close))continue;
  unique.set(time,{time,open:row.open,high:row.high,low:row.low,close:row.close,volume:row.volume});
 }
 return [...unique.values()].sort((a,b)=>a.time-b.time).slice(-700);
}
export function resampleThreeHours(rows){
 const buckets=new Map();
 for(const r of rows){const t=Math.floor(r.time/10800000)*10800000;const b=buckets.get(t)||[];b.push(r);buckets.set(t,b);}
 return [...buckets].flatMap(([,b])=>b.length===3&&b[2].time-b[0].time===7200000?[{time:b[0].time,open:b[0].open,high:Math.max(...b.map(r=>r.high)),low:Math.min(...b.map(r=>r.low)),close:b[2].close,volume:b.reduce((s,r)=>s+r.volume,0)}]:[]);
}
const mean=a=>a.reduce((s,v)=>s+v,0)/a.length;
const tr=rows=>rows.map((r,i)=>i?Math.max(r.high-r.low,Math.abs(r.high-rows[i-1].close),Math.abs(r.low-rows[i-1].close)):null);
export function wilderAtr(rows,period=14){
 const ranges=tr(rows),out=Array(rows.length).fill(null);
 for(let i=period;i<rows.length;i++)out[i]=i===period?mean(ranges.slice(1,period+1)):(out[i-1]*(period-1)+ranges[i])/period;
 return out;
}
export function supertrend(rows,period,multiplier){
 const ranges=tr(rows),upper=Array(rows.length).fill(0),lower=[...upper],st=[...upper];
 for(let i=period;i<rows.length;i++){
  const atr=mean(ranges.slice(i-period+1,i+1)),mid=(rows[i].high+rows[i].low)/2,ub=mid+multiplier*atr,lb=mid-multiplier*atr;
  upper[i]=ub<upper[i-1]||rows[i-1].close>upper[i-1]?ub:upper[i-1];
  lower[i]=lb>lower[i-1]||rows[i-1].close<lower[i-1]?lb:lower[i-1];
  if(st[i-1]===upper[i-1])st[i]=rows[i].close<=upper[i]?upper[i]:lower[i];
  else if(st[i-1]===lower[i-1])st[i]=rows[i].close>=lower[i]?lower[i]:upper[i];
 }
 return st.map((v,i)=>({value:v,direction:v>0?(rows[i].close<v?'down':'up'):null}));
}
export function seededEma(values,period){
 const out=Array(values.length).fill(null),alpha=2/(period+1);
 for(let i=period-1;i<values.length;i++)out[i]=i===period-1?mean(values.slice(0,period)):values[i]*alpha+out[i-1]*(1-alpha);
 return out;
}
export function evaluateCandleStrategy(id,packet,{hasPosition=false,entryPrice=null,now=Date.now()}={}){
 const strategy=candleStrategy(id);if(!strategy)return null;
 const result={ready:false,entry:false,exit:false,confidence:0,confidenceBasis:'TECHNICAL_SIGNAL_STRENGTH_NOT_PROBABILITY',confidenceValidated:false,requiredHistory:strategy.requiredHistory,historySamples:0,reason:'REAL_OHLCV_UNAVAILABLE',memoryDirective:CANDLE_MEMORY_DIRECTIVE};
 if(packet?.provider!=='YAHOO_FINANCE'||packet.interval!==strategy.interval)return result;
 let rows=normalizeCandles(packet.candles,strategy.interval==='5m'?300000:3600000,now);
 if(id==='GITHUB_VOLATILITY_SYSTEM_OHLCV')rows=resampleThreeHours(rows);
 result.historySamples=rows.length;if(rows.length<strategy.requiredHistory)return {...result,reason:'OHLCV_WARMUP'};
 const last=rows.at(-1),intervalMs=strategy.timeHorizon==='CLOSED_3H'?10800000:strategy.interval==='5m'?300000:3600000;
 if(now-(last.time+intervalMs)>intervalMs*2)return {...result,reason:'OHLCV_STALE'};
 let entry=false,exit=false,strength=0,metrics={};
 if(id===MICRO_STRATEGY_ID){
  const values=rows.map(r=>r.close),fast=seededEma(values,8).at(-1),slow=seededEma(values,21).at(-1),atr=wilderAtr(rows).at(-1),stopDistance=1.5*atr,targetDistance=3*atr;
  entry=last.volume>0&&fast>slow&&last.close>rows.at(-2).close;exit=hasPosition&&(fast<slow||Number.isFinite(entryPrice)&&entryPrice>0&&(last.close<=entryPrice-stopDistance||last.close>=entryPrice+targetDistance));
  strength=atr>0?Math.min(1,Math.abs(fast-slow)/atr):0;metrics={ema8:fast,ema21:slow,atr14:atr,stopDistance,targetDistance,entryPrice};
 }else if(id==='GITHUB_TRIPLE_SUPERTREND_OHLCV'){
  const buy=[[8,4],[9,7],[8,1]].map(([p,m])=>supertrend(rows,p,m).at(-1));
  const sell=[[16,1],[18,3],[18,6]].map(([p,m])=>supertrend(rows,p,m).at(-1));
  entry=last.volume>0&&buy.every(s=>s.direction==='up');exit=hasPosition&&last.volume>0&&sell.every(s=>s.direction==='down');
  const scale=wilderAtr(rows).at(-1);strength=scale?Math.min(1,Math.min(...(exit?sell:buy).map(s=>Math.abs(last.close-s.value)))/scale):0;metrics={buy,sell};
 }else if(id==='GITHUB_EMA_HEIKIN_ASHI_OHLCV'){
  const values=rows.map(r=>r.close),fast=seededEma(values,20),mid=seededEma(values,50),slow=seededEma(values,100);
  let haOpen=(rows[0].open+rows[0].close)/2,haClose=0;
  for(let i=0;i<rows.length;i++){const r=rows[i];if(i)haOpen=(haOpen+haClose)/2;haClose=(r.open+r.high+r.low+r.close)/4;}
  entry=fast.at(-2)<=mid.at(-2)&&fast.at(-1)>mid.at(-1)&&haClose>fast.at(-1)&&haOpen<haClose;
  exit=hasPosition&&mid.at(-2)<=slow.at(-2)&&mid.at(-1)>slow.at(-1)&&haClose<fast.at(-1)&&haOpen>haClose;
  const scale=wilderAtr(rows).at(-1);strength=scale?Math.min(1,Math.abs(fast.at(-1)-mid.at(-1))/scale):0;metrics={ema20:fast.at(-1),ema50:mid.at(-1),ema100:slow.at(-1),haOpen,haClose};
 }else{
  const atr=wilderAtr(rows),change=last.close-rows.at(-2).close,threshold=2*atr.at(-2);
  entry=threshold>0&&change>threshold;exit=hasPosition&&threshold>0&&-change>threshold;
  strength=threshold>0?Math.min(1,Math.abs(change)/threshold):0;metrics={change3h:change,previousDoubleAtr14:threshold};
 }
 return {...result,ready:true,entry,exit,confidence:strength,candleTime:last.time,signalExpiresAt:last.time+intervalMs*3,reason:exit?'OHLCV_EXIT':entry?'OHLCV_ENTRY':'NO_OHLCV_SIGNAL',metrics};
}
export function configureCandleCohort(policy,limit=48){
 const assigned=policy.bees.filter(b=>b.strategyProfile?.assignmentSource==='GITHUB_CANDLE_COHORT');let count=assigned.length;
 for(const bee of policy.bees){
  if(count>=limit)break;
  if(!common.roles.includes(bee.role)||bee.strategyProfile?.assignmentLocked||bee.transactionCount>0||Object.values(bee.positions||{}).some(q=>Number(q)>0))continue;
  const originals=CANDLE_STRATEGIES.filter(s=>s.id!==MICRO_STRATEGY_ID);const s=originals[count%originals.length];Object.assign(bee.strategyProfile,{activeStrategyId:s.id,activeVersion:s.version,activeParameters:{...s.risk},assignmentLocked:true,assignmentSource:'GITHUB_CANDLE_COHORT',validationStatus:s.validation});bee.strategy=s.name;count++;
 }return count;
}
