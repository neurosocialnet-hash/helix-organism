const finite=n=>typeof n==='number'&&Number.isFinite(n);
export function eaglePaperQuote(asset,quote,candles=[],now=Date.now()){
 if(!quote||quote.currency!=='USD'||!finite(quote.regularMarketPrice)||quote.regularMarketPrice<=0)return null;
 const raw=quote.regularMarketTime,time=raw instanceof Date?raw.getTime():typeof raw==='number'?raw*1000:Date.parse(raw||'');
 if(!finite(time)||time>now+60000||now-time>900000)return null;
 const price=quote.regularMarketPrice,bid=quote.bid,ask=quote.ask,bidSize=quote.bidSize,askSize=quote.askSize;
 const sides=finite(bid)&&finite(ask)&&bid>0&&ask>=bid&&Math.abs((ask+bid)/2/price-1)<=.01,sizes=finite(bidSize)&&finite(askSize)&&bidSize>0&&askSize>0;
 const spreadBps=sides?(ask-bid)/price*10000:null;
 const closes=candles.slice(-21).map(r=>r.close),returns=closes.slice(1).map((p,i)=>p/closes[i]-1);
 const average=returns.reduce((s,n)=>s+n,0)/Math.max(1,returns.length);
 const volatility=returns.length>=20?Math.sqrt(returns.reduce((s,n)=>s+(n-average)**2,0)/returns.length):null;
 return {price,change:finite(quote.regularMarketChangePercent)?quote.regularMarketChangePercent:0,quoteTimestamp:time,quoteTime:new Date(time).toISOString(),marketState:quote.marketState,quoteCurrency:'USD',bid:sides?bid:null,ask:sides?ask:null,
  preTrade:{source:'YAHOO_FINANCE_PUBLIC_PAPER',instrument:asset+'_USD',quoteCurrency:'USD',quoteTime:time,volatility,spreadBps,liquidityNotional:sides&&sizes?Math.min(bid*bidSize,ask*askSize):null,quoteQuality:sides?'CONSISTENT_SIDES':'MISSING_CROSSED_OR_OUTLIER_SIDES',liquidityBasis:'DISPLAYED_QUOTE_SIZES_CONSERVATIVELY_TREATED_AS_UNITS',slippageBps:spreadBps,slippageBasis:'PAPER_CONSERVATIVE_SPREAD_MODEL_NOT_OBSERVED_FILL',exitFeasible:sides&&sizes}};
}
