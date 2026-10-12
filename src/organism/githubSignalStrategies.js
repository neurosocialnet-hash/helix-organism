import {GITHUB_STRATEGY_SOURCES} from './githubStrategySources.js';

const source = id => ({...GITHUB_STRATEGY_SOURCES.find(s => s.id === id), project:id==='sma-cross'?'backtesting.py SmaCross':'QuantConnect LEAN RsiAlphaModel'});
const common = {version:'1.0.0', roles:['SCOUT','ANALYST','HARVESTER','WARRIOR'], scenarios:['TREND','RANGE','REVERSAL'], assets:['SPY','QQQ','IBEX','NVDA','ASML','TSM','GLD','BTC'], scope:'PAPER_ONLY', timeHorizon:'QUOTE_SERIES', validation:'EXPERIMENTAL_QUOTE_ADAPTATION', confidenceValidated:false, risk:{maxPositionPct:.001,maxDrawdownPct:.035}};
export const GITHUB_SIGNAL_STRATEGIES = Object.freeze([
 {...common,id:'GITHUB_SMA_10_20_QUOTE',name:'GITHUB SMA CROSS 10/20',family:'TREND',indicators:[{type:'SMA',period:10},{type:'SMA',period:20}],entry:'STRICT SMA10 CROSS ABOVE SMA20',exit:'STRICT SMA10 CROSS BELOW SMA20; LONG ONLY',source:source('sma-cross')},
 {...common,id:'GITHUB_RSI_WILDER_QUOTE',name:'GITHUB WILDER RSI 14',family:'MEAN_REVERSION',indicators:[{type:'WILDER_RSI',period:14}],entry:'NEW OVERSOLD STATE BELOW 30; REARM ABOVE 35',exit:'NEW OVERBOUGHT STATE ABOVE 70; REARM BELOW 65; LONG ONLY',source:source('rsi-alpha')}
]);
export const GITHUB_SIGNAL_IDS = Object.freeze(GITHUB_SIGNAL_STRATEGIES.map(s=>s.id));
const average = xs=>xs.reduce((a,b)=>a+b,0)/xs.length;

// These scores describe signal magnitude, not a probability of profit.
export function evaluateGithubSignal(id, values, hasPosition=false){
 if(id==='GITHUB_SMA_10_20_QUOTE'){
  if(values.length<21)return {requiredHistory:21};
  const fast=average(values.slice(-10)),slow=average(values.slice(-20));
  const priorFast=average(values.slice(-11,-1)),priorSlow=average(values.slice(-21,-1));
  const entry=priorFast<priorSlow&&fast>slow,exit=hasPosition&&priorFast>priorSlow&&fast<slow;
  const changes=values.slice(-20).map((v,i,a)=>i?Math.abs(v-a[i-1]):0);
  const scale=average(changes),strength=scale?Math.min(1,Math.abs(fast-slow)/scale):0;
  return {ready:true,entry,exit,confidence:strength,requiredHistory:21,reason:entry?'GITHUB_SMA_CROSS_UP':exit?'GITHUB_SMA_CROSS_DOWN':'NO_GITHUB_SMA_CROSS',metrics:{sma10:fast,sma20:slow,priorSma10:priorFast,priorSma20:priorSlow},confidenceBasis:'TECHNICAL_SIGNAL_STRENGTH_NOT_PROBABILITY'};
 }
 if(id==='GITHUB_RSI_WILDER_QUOTE'){
  if(values.length<16)return {requiredHistory:16};
  let gain=0,loss=0,state='MIDDLE',entry=false,exit=false,current=50;
  for(let i=1;i<values.length;i++){
   const change=values[i]-values[i-1];
   if(i<=14){gain+=Math.max(0,change)/14;loss+=Math.max(0,-change)/14;}
   else {gain=(gain*13+Math.max(0,change))/14;loss=(loss*13+Math.max(0,-change))/14;}
   if(i<14)continue;
   current=loss===0?(gain===0?50:100):100-100/(1+gain/loss);
   const previous=state;
   if(current>70)state='HIGH';else if(current<30)state='LOW';
   else if(state==='LOW'&&current>35||state==='HIGH'&&current<65)state='MIDDLE';
   entry=i===values.length-1&&state!==previous&&state==='LOW';
   exit=i===values.length-1&&hasPosition&&state!==previous&&state==='HIGH';
  }
  return {ready:true,entry,exit,confidence:Math.abs(current-50)/50,requiredHistory:16,reason:entry?'GITHUB_RSI_OVERSOLD':exit?'GITHUB_RSI_OVERBOUGHT':'NO_GITHUB_RSI_STATE_CHANGE',metrics:{wilderRsi14:current,state},confidenceBasis:'TECHNICAL_SIGNAL_STRENGTH_NOT_PROBABILITY'};
 }
 return null;
}

export function configureGithubCohort(policy, limit=48){
 let count=policy.bees.filter(b=>b.strategyProfile?.assignmentSource==='GITHUB_PAPER_COHORT').length;
 for(const bee of policy.bees){
  if(count>=limit)break;
  if(!common.roles.includes(bee.role)||bee.strategyProfile?.assignmentLocked||Object.values(bee.positions||{}).some(q=>Number(q)>0)||bee.transactionCount>0)continue;
  const strategy=GITHUB_SIGNAL_STRATEGIES[count%GITHUB_SIGNAL_STRATEGIES.length];
  Object.assign(bee.strategyProfile,{activeStrategyId:strategy.id,activeVersion:strategy.version,activeParameters:{...strategy.risk},assignmentLocked:true,assignmentSource:'GITHUB_PAPER_COHORT',validationStatus:strategy.validation});
  bee.strategy=strategy.name;count++;
 }
 return count;
}
