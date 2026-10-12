import {createHash} from 'node:crypto';
import {decideEagleAction} from '../../src/organism/eagleActionLogic.js';
import {fileURLToPath} from 'node:url';
import {STRATEGY_CATALOG} from '../../src/organism/strategyRepository.js';
import {StrategyTechnicalEngine} from '../../src/organism/strategyTechnicalEngine.js';
import {runJsonProcess} from '../../server/runJsonProcess.js';
const supported=new Set(['TREND_EMA_12_26','TIME_SERIES_MOMENTUM','BOLLINGER_MEAN_REVERSION','BREAKOUT_ATR','PAIRS_DISTANCE','DEFENSIVE_VOLATILITY']);
export class EagleResources{
 constructor(){this.last={access:'READ_ONLY',sourceWrites:0,directive:'OJO_INDEPENDENT_EXPERIMENTS',helixCatalog:STRATEGY_CATALOG.length,btcStrategies:0,memoryAvailable:false};this.memory=null;this.memoryAt=0}
 state(){return structuredClone(this.last)}
 async readMemory(){if(this.memory&&Date.now()-this.memoryAt<60000)return this.memory;try{const r=await fetch('http://127.0.0.1:8790/api/memory',{signal:AbortSignal.timeout(22000)});if(!r.ok)throw Error();this.memory=await r.json();this.memoryAt=Date.now();return this.memory}catch{return null}}
 async evaluate({symbol,rows,analysis,heldQuantity=0,entryPrice=0,minScore=8}){
  const ticker=symbol==='BTC-USD'?'BTC':symbol,engine=new StrategyTechnicalEngine();engine.history[ticker]=rows.map(r=>({time:Date.parse(r.date),close:r.adjClose??r.close})).filter(r=>Number.isFinite(r.close)&&r.close>0);
  const catalog=STRATEGY_CATALOG.filter(s=>s.assets.includes(ticker)),helix=catalog.filter(s=>supported.has(s.id)).map(s=>({...engine.evaluate(structuredClone(s),ticker,{hasPosition:heldQuantity>0,volatility:analysis.metrics.volatility/100}),risk:structuredClone(s.risk)}));
  let btc={applicable:false,strategies:[],sourceWrites:0};
  if(symbol==='BTC-USD'){try{btc=await runJsonProcess(process.env.PYTHON||(process.platform==='win32'?'py':'python3'),['-B',fileURLToPath(new URL('./evaluate_btc_resources.py',import.meta.url))],{payload:{symbol,rows:rows.map(r=>({open:r.open,high:r.high,low:r.low,close:r.close})),entryPrice},timeoutMs:20000,maxBytes:128*1024})}catch{btc={applicable:true,strategies:[],error:'BTC resources not available; original directive retained',sourceWrites:0}}}
  const memory=await this.readMemory(),evidence=(memory?.records||[]).filter(r=>[symbol,ticker].includes(r.fields?.asset||r.fields?.ticker));
  const {side,reason,allocationFraction,helixEntry,helixExit,btcEntry,btcExit}=decideEagleAction({analysis,helix,btc,evidence,heldQuantity,minScore});
  const directive={owner:'OJO_DE_AGUILA',reason,independent:true,paperOnly:true,sourceWrites:0,allocationFraction,helixEntry,helixExit,btcEntry,btcExit,memoryEvidence:evidence.length,memoryAvailable:!!memory?.available,interval:'1d',helix,btc};
  this.last={...this.last,memoryAvailable:!!memory?.available,memoryPath:memory?.path||null,btcStrategies:(btc.strategies||[]).length,helixEvaluated:helix.length,lastSymbol:symbol,lastReason:reason};
  return {...analysis,side,id:side===analysis.side?analysis.id:createHash('sha256').update(symbol+'|'+analysis.marketDate+'|'+side+'|ojo-resource-v1').digest('hex'),stop:side==='WATCH'?null:analysis.entry*(side==='BUY'?.97:1.03),target:side==='WATCH'?null:analysis.entry*(side==='BUY'?1.06:.94),directive};
 }
}
