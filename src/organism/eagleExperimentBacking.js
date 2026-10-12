// Read-only context; experiments are not independent votes or closed-trade evidence.
export function normalizeEagleBacking(state={},now=Date.now()){
 const unique=new Map();for(const e of state.experiments||[]){const at=Date.parse(e.at);if(!e.id||!Number.isFinite(at)||at>now||now-at>900000||e.executionMode!=='PAPER'||e.scope!=='OJO_ONLY')continue;for(const s of e.directive?.helix||[]){if(s.ready!==true||!s.strategyId||!e.symbol)continue;const key=e.symbol+':'+s.strategyId,old=unique.get(key);if(!old||at>old.at)unique.set(key,{experimentId:e.id,asset:e.symbol,strategyId:s.strategyId,at,interval:e.directive.interval||null,entry:s.entry===true,exit:s.exit===true,reason:s.reason||null})}}
 return {source:'OJO_DE_AGUILA_EXPERIMENTS',access:'READ_ONLY',sourceWrites:0,checkedAt:now,confidenceValidated:false,independenceVerified:false,role:'STRATEGY_CONTEXT',resources:[...unique.values()],closedTrades:Number(state.performance?.closedTrades)||0};
}
export function eagleContext(backing,asset,strategies,market={},now=Date.now()){
 if(!backing||!Number.isFinite(backing.checkedAt)||backing.checkedAt>now||now-backing.checkedAt>900000||backing.access!=='READ_ONLY')return [];
 const usd=market.quoteCurrency==='USD'||market.instrument===asset+'_USD'||market.instrument===asset+'-USD';
 return (backing.resources||[]).filter(r=>strategies.includes(r.strategyId)&&(r.asset===asset||usd&&r.asset===asset+'-USD')&&now-r.at<=900000&&r.at<=now).map(r=>({...r,source:backing.source,role:'STRATEGY_CONTEXT',confidenceValidated:false,independentVote:false,horizonMatched:!!market.interval&&market.interval===r.interval}));
}
