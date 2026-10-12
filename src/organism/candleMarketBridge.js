import {EAGLE_ACTION_ASSETS} from './eagleActionLogic.js';
import {eaglePaperQuote} from './eaglePaperMarket.js';
export class CandleMarketBridge{
 constructor(technical,{fetcher=globalThis.fetch,baseUrl='http://127.0.0.1:3001'}={}){this.technical=technical;this.fetcher=fetcher.bind(globalThis);this.baseUrl=baseUrl;this.status={};this.pending=false;}
 async refresh(){
  if(this.pending)return;this.pending=true;
  try{await Promise.all(EAGLE_ACTION_ASSETS.flatMap(asset=>(['SPY','QQQ','GLD','TLT'].includes(asset)?['5m','60m','1d']:['1d']).map(async interval=>{
   const key=asset+':'+interval;
   try{const response=await this.fetcher(`${this.baseUrl}/market/candles/${asset}?interval=${interval}`,{signal:AbortSignal.timeout(25000)});if(!response.ok)throw new Error(`HTTP_${response.status}`);const packet=await response.json();if(packet.asset!==asset||packet.interval!==interval||packet.provider!=='YAHOO_FINANCE')throw new Error('INVALID_OHLCV_PROVENANCE');this.technical.candles[key]=packet;this.status[key]={ready:true,bars:packet.candles.length,fetchedAt:packet.fetchedAt};}
   catch(error){this.status[key]={ready:false,error:String(error.message||error)};}
   if(interval==='1d'){this.technical.eagleMarketQuotes??={};const packet=this.technical.candles[key],quote=eaglePaperQuote(asset,packet?.quote,packet?.candles);if(quote)this.technical.eagleMarketQuotes[asset.toLowerCase()]=quote;else delete this.technical.eagleMarketQuotes[asset.toLowerCase()];}
  })));}finally{this.pending=false;}
 }
 async refreshEagleMemory(){
  try{const response=await this.fetcher('http://127.0.0.1:8790/api/memory',{signal:AbortSignal.timeout(25000)});if(!response.ok)throw new Error('MEMORY_UNAVAILABLE');const memory=await response.json();if(memory.access!=='READ_ONLY'||memory.sourceWrites!==0||memory.available!==true)throw new Error('INVALID_MEMORY_PROVENANCE');this.technical.eagleMemoryEvidence=memory.records||[];this.memoryStatus={available:true,access:'READ_ONLY',sourceWrites:0,checkedAt:Date.now()};}
  catch(error){this.technical.eagleMemoryEvidence=[];this.memoryStatus={available:false,access:'READ_ONLY',sourceWrites:0,error:String(error.message||error)};}
 }
 start(){this.refresh();this.refreshEagleMemory();this.timer=setInterval(()=>this.refresh(),60000);this.memoryTimer=setInterval(()=>this.refreshEagleMemory(),60000);return this;}
 stop(){clearInterval(this.timer);clearInterval(this.memoryTimer);}
}
