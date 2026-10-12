const mean=a=>a.reduce((s,n)=>s+n,0)/a.length;
export const EAGLE_ACTION_ID='OJO_ACTION_DAILY';
export const EAGLE_ACTION_ASSETS=['SPY','QQQ','GLD','TLT','NVDA','ASML','TSM','NEE','AVGO','FSLR'];
export const EAGLE_ACTION_DIRECTIVE='OJO_ACTION_PAPER_CONTEXT_V1';
export const EAGLE_RESOURCE_STRATEGIES=new Set(['TREND_EMA_12_26','TIME_SERIES_MOMENTUM','BOLLINGER_MEAN_REVERSION','BREAKOUT_ATR','PAIRS_DISTANCE','DEFENSIVE_VOLATILITY']);
export const EAGLE_ACTION_STRATEGY={id:EAGLE_ACTION_ID,name:'OJO DE AGUILA · ACTION LOGIC',version:'1.0.0',family:'OJO_DAILY_ACTION',roles:['SCOUT','ANALYST','HARVESTER','WARRIOR'],scenarios:['TREND','RANGE','REVERSAL'],assets:EAGLE_ACTION_ASSETS,scope:'PAPER_ONLY',timeHorizon:'CLOSED_1D',interval:'1d',requiredHistory:20,indicators:[{type:'RSI',period:14},{type:'MOMENTUM',period:4},{type:'RESOURCE_STRATEGIES'}],entry:'OJO ORIGINAL SIGNAL OR TWO RESOURCE ENTRIES WITH OWN SCORE GATE',exit:'OJO SELL SIGNAL OR TWO RESOURCE EXITS; LONG ONLY',risk:{maxPositionPct:.02,maxDrawdownPct:.035},validation:'EXPERIMENTAL_SHARED_OJO_ACTION_LOGIC',memoryDirective:EAGLE_ACTION_DIRECTIVE,source:{project:'Ojo de Aguila shared action rules',url:'LOCAL',license:'PROJECT_NATIVE'}};
export function analyzeEagleMarket(symbol,raw,{now=Date.now(),config={minScore:8,maxDataAgeDays:5},sentiment=0}={}){
 const rows=raw.map(row=>({date:new Date(row.date??row.time).toISOString(),close:row.adjClose??row.close,volume:row.volume})).filter(r=>Number.isFinite(r.close)&&r.close>0).sort((a,b)=>a.date.localeCompare(b.date));
 if(rows.length<20)throw Error('HISTORIAL_INSUFICIENTE: se requieren 20 sesiones');
 for(let i=1;i<rows.length;i++)if(rows[i].date===rows[i-1].date)throw Error('HISTORIAL_DUPLICADO');
 const last=rows.at(-1),age=now-Date.parse(last.date);
 if(age< -86400000||age>config.maxDataAgeDays*86400000)throw Error('DATOS_ANTIGUOS_O_FUTUROS');
 const closes=rows.map(r=>r.close),changes=closes.slice(1).map((p,i)=>(p/closes[i]-1)*100),recent=changes.slice(-14);
 const gains=recent.reduce((s,n)=>s+Math.max(n,0),0),losses=recent.reduce((s,n)=>s+Math.max(-n,0),0);
 const rsi=gains===0&&losses===0?50:losses===0?100:100-100/(1+gains/losses);
 const momentum=(last.close/closes.at(-5)-1)*100,micro=(last.close/closes.at(-2)-1)*100,macro=(last.close/closes.at(-10)-1)*100;
 const avg=mean(changes),volatility=Math.sqrt(changes.reduce((s,n)=>s+(n-avg)**2,0)/(changes.length-1));
 const volumes=rows.slice(-5).map(r=>r.volume),validVolumes=volumes.every(n=>Number.isFinite(n)&&n>=0),volumeScore=validVolumes&&last.volume>mean(volumes)?2:0;
 let volatilityScore=volatility<4?2:0,momentumScore=momentum>2?3:1;
 if(sentiment>2)momentumScore*=1.5;else volatilityScore*=1.5;
 const score=(rsi>=40&&rsi<=65?3:1)+momentumScore+(macro>3?3:1)+(micro>0?1:0)+volumeScore+volatilityScore+1;
 const qualifies=score>=config.minScore&&Math.abs(momentum)>.5&&rsi<70,side=qualifies?(momentum>0?'BUY':'SELL'):'WATCH';
 return {symbol,side,entry:last.close,stop:side==='WATCH'?null:last.close*(side==='BUY'?.97:1.03),target:side==='WATCH'?null:last.close*(side==='BUY'?1.06:.94),score,metrics:{rsi,momentum,micro,macro,volatility,sentiment,volumeAvailable:validVolumes,score},marketDate:last.date.slice(0,10),observedAt:new Date(now).toISOString(),source:'YAHOO_FINANCE',strategy:'OJO_DE_AGUILA_LEGACY_RULES',modelStatus:'REGLAS_ORIGINALES_SIN_RANDOM_FOREST',executed:false,financialTrade:false,delivery:{status:'PENDING'}};
}
export function decideEagleAction({analysis,helix=[],btc={applicable:false,strategies:[]},evidence=[],heldQuantity=0,minScore=8}){
 const helixEntry=helix.filter(r=>r.ready&&r.entry).length,helixExit=helix.filter(r=>r.ready&&r.exit).length,btcEntry=(btc.strategies||[]).filter(r=>r.ready&&r.entry).length,btcExit=(btc.strategies||[]).filter(r=>r.ready&&r.exit).length;
 let side=analysis.side,reason='OJO_ORIGINAL_DIRECTIVE';
 const ownGate=analysis.score>=minScore&&analysis.metrics.rsi<70;
 if(side==='WATCH'&&ownGate&&helixEntry>=2&&(!btc.applicable||btcEntry>=2)&&analysis.metrics.micro>0){side='BUY';reason='OJO_RESOURCE_ENTRY_EXPERIMENT';}
 if(heldQuantity>0&&helixExit>=2&&(!btc.applicable||btcExit>=2)){side='SELL';reason='OJO_RESOURCE_EXIT_EXPERIMENT';}
 const riskCaps=helix.filter(r=>r.ready&&r.entry).map(r=>r.risk?.maxPositionPct).filter(n=>n>0);
 const adverse=evidence.some(r=>r.confidence>=.6&&Number.isFinite(r.fields?.reward)&&r.fields.reward<0);
 const waitReason=analysis.metrics.rsi>=70?'OJO_RSI_OVERBOUGHT':analysis.score<minScore?'OJO_SCORE_BELOW_MINIMUM':analysis.metrics.micro<=0?'OJO_NO_POSITIVE_MICRO_MOMENTUM':'OJO_RESOURCE_CONFIRMATION_PENDING';
 return {side,reason,waitReason,ownGate,score:analysis.score,rsi:analysis.metrics.rsi,micro:analysis.metrics.micro,allocationFraction:Math.min(.02,...riskCaps,adverse?.01:.02),helixEntry,helixExit,btcEntry,btcExit};
}
export function configureEagleActionCohort(policy,limit=24){
 let count=policy.bees.filter(b=>b.strategyProfile?.assignmentSource==='OJO_ACTION_COHORT').length;
 for(const bee of policy.bees){if(count>=limit)break;if(!EAGLE_ACTION_STRATEGY.roles.includes(bee.role)||bee.strategyProfile?.assignmentLocked||bee.transactionCount>0||Object.values(bee.positions||{}).some(q=>q>0))continue;
  Object.assign(bee.strategyProfile,{activeStrategyId:EAGLE_ACTION_ID,activeVersion:'1.0.0',activeParameters:{...EAGLE_ACTION_STRATEGY.risk},assignmentLocked:true,assignmentSource:'OJO_ACTION_COHORT',validationStatus:EAGLE_ACTION_STRATEGY.validation});bee.strategy=EAGLE_ACTION_STRATEGY.name;count++;
 }return count;
}
