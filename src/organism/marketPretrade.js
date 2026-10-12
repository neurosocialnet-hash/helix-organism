// Public market observations only; no bee orders, positions or account data.
export function publicPretrade(state={},now=Date.now()){
  const market=state.market||{},risk=market.preTrade,raw=market.raw||{};
  if(!risk||risk.source!=='CRYPTOCOM_EXCHANGE_PUBLIC'||risk.instrument!=='BTC_USD')return {available:false,reason:'PUBLIC_PRETRADE_NOT_READY',assets:{}};
  if(!Number.isFinite(risk.quoteTime)||now-risk.quoteTime<0||now-risk.quoteTime>60000||!Number.isFinite(market.price)||market.price<=0)return {available:false,reason:'PUBLIC_PRETRADE_STALE',assets:{}};
  const preTrade={...risk};delete preTrade.rewardRisk;
  return {available:true,source:risk.source,readOnly:true,financialAccountShared:false,assets:{btc:{price:market.price,quoteTimestamp:risk.quoteTime,quoteTime:new Date(risk.quoteTime).toISOString(),marketState:'24/7',bid:Number(raw.b)||null,ask:Number(raw.k)||null,preTrade}}};
}

export function mergePublicPretrade(market={},observations={},now=Date.now()){
  if(!observations.available)return market;
  const assets={...market.assets};let changed=false;
  for(const [asset,quote] of Object.entries(observations.assets||{})){
    if(quote.preTrade?.instrument!==asset.toUpperCase()+'_USD'||!Number.isFinite(quote.quoteTimestamp)||now-quote.quoteTimestamp<0||now-quote.quoteTimestamp>60000)continue;
    changed=true;assets[asset]={...assets[asset],...quote,preTrade:{...assets[asset]?.preTrade,...quote.preTrade}};
  }
  return changed?{...market,assets}:market;
}
