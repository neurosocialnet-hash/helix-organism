import {normalizeCandles} from '../src/organism/candleStrategies.js';
import {EAGLE_ACTION_ASSETS} from '../src/organism/eagleActionLogic.js';
const symbols={...Object.fromEntries(EAGLE_ACTION_ASSETS.map(asset=>[asset,asset])),IBEX:'^IBEX',FTSE:'^FTSE',DAX:'^GDAXI',CAC:'^FCHI',EUROSTOXX:'^STOXX50E',VIX:'^VIX'};
export function mountMarketCandles(app,yahooFinance){
 const cache=new Map();
 app.get('/market/candles/:asset',async(req,res)=>{
  const asset=String(req.params.asset).toUpperCase(),interval=String(req.query.interval||'60m');
  if(!symbols[asset]||!['5m','60m','1d'].includes(interval))return res.status(400).json({error:'UNSUPPORTED_CANDLE_ASSET_OR_INTERVAL'});
  const key=asset+':'+interval,now=Date.now(),entry=cache.get(key);
  try{
   if(entry?.data&&now-entry.at<60000)return res.json(entry.data);
   let promise=entry?.promise;
   if(!promise){
    promise=yahooFinance.chart(symbols[asset],{period1:new Date(now-(interval==='5m'?10:interval==='1d'?420:60)*86400000),interval,includePrePost:false}).then(async raw=>{
     const candles=normalizeCandles(raw.quotes||[],interval==='5m'?300000:interval==='1d'?86400000:3600000,Date.now());
     if(!candles.length)throw new Error('REAL_OHLCV_UNAVAILABLE');
     const quote=interval==='1d'&&typeof yahooFinance.quote==='function'?await yahooFinance.quote(symbols[asset]).catch(()=>null):null;
     const data={asset,symbol:symbols[asset],interval,provider:'YAHOO_FINANCE',fetchedAt:Date.now(),currency:raw.meta?.currency||null,candles,quote};cache.set(key,{at:Date.now(),data});return data;
    }).catch(error=>{cache.delete(key);throw error;});cache.set(key,{promise});
   }
   res.json(await promise);
  }catch(error){res.status(503).json({error:'REAL_OHLCV_UNAVAILABLE',detail:String(error.message||error)});}
 });
}
