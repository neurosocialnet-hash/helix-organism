
import {createRequire} from 'node:module';
const require=createRequire(new URL('../../server/package.json',import.meta.url));
const YahooFinance=require('yahoo-finance2').default;
export class EagleMarket{
 constructor(){this.client=new YahooFinance({suppressNotices:['yahooSurvey']});this.historyCache=new Map()}
 async history(symbol){
  const cached=this.historyCache.get(symbol);if(cached&&Date.now()-cached.at<900000)return cached.rows;
  const chart=await this.client.chart(symbol,{period1:new Date(Date.now()-420*86400000),interval:'1d'},{fetchOptions:{signal:AbortSignal.timeout(25000)}});
  const rows=(chart.quotes||[]).filter(r=>r.date&&Number.isFinite(r.close));
  if(!rows.length)throw Error('Proveedor sin historial real para '+symbol);
  this.historyCache.set(symbol,{at:Date.now(),rows});return rows;
 }
 async quote(symbol){
  const q=await this.client.quote(symbol,{}, {fetchOptions:{signal:AbortSignal.timeout(20000)}});
  const date=q.regularMarketTime instanceof Date?q.regularMarketTime.getTime():Number(q.regularMarketTime)*1000;
  return {price:q.regularMarketPrice,currency:q.currency,timestamp:date,marketState:q.marketState,source:'YAHOO_FINANCE'};
 }
}
