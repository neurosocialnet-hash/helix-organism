const BASES=Object.freeze({demo:"https://demo.trading212.com/api/v0",live:"https://live.trading212.com/api/v0"});
const delay=milliseconds=>new Promise(resolve=>setTimeout(resolve,milliseconds));

export class Trading212Adapter {
  constructor(options={}){this.environment=process.env.T212_ENV==="live"?"live":"demo";this.apiKey=process.env.T212_API_KEY||"";this.apiSecret=process.env.T212_API_SECRET||"";this.allowOrders=process.env.T212_ALLOW_ORDERS==="true";this.liveConfirmed=process.env.T212_LIVE_CONFIRM==="I_UNDERSTAND_REAL_MONEY";this.fetchImpl=options.fetchImpl||globalThis.fetch;this.timeoutMs=Math.max(2000,Number(process.env.T212_TIMEOUT_MS)||10000);this.minimumOrderIntervalMs=Math.max(2000,Number(process.env.T212_ORDER_INTERVAL_MS)||5000);this.lastOrderAt=0;try{this.symbolMap=JSON.parse(process.env.T212_SYMBOL_MAP||"{}");}catch{this.symbolMap={};}}
  ordersEnabled(){return this.allowOrders&&(this.environment==="demo"||this.liveConfirmed);}
  status(){return{broker:"Trading 212 Invest",environment:this.environment,configured:Boolean(this.apiKey&&this.apiSecret),readOnly:!this.ordersEnabled(),ordersEnabled:this.ordersEnabled(),liveConfirmed:this.environment!=="live"||this.liveConfirmed,liveOrders:this.environment==="live"&&this.ordersEnabled()};}
  headers(){if(!this.apiKey||!this.apiSecret)throw new Error("trading212-not-configured");return{Authorization:`Basic ${Buffer.from(`${this.apiKey}:${this.apiSecret}`).toString("base64")}`,"Content-Type":"application/json"};}
  async request(path,options={}){const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),this.timeoutMs);try{const response=await this.fetchImpl(`${BASES[this.environment]}${path}`,{method:options.method||"GET",headers:this.headers(),body:options.body===undefined?undefined:JSON.stringify(options.body),signal:controller.signal});const body=await response.json().catch(()=>({}));if(!response.ok){const detail=String(body?.message||body?.error||"request-rejected").slice(0,180);throw new Error(`trading212-http-${response.status}:${detail}`);}return body;}finally{clearTimeout(timer)}}
  account(){return this.request("/equity/account/summary")}
  async cash(){const s=await this.account();return {free:s.cash?.availableToTrade,total:s.totalValue,currency:s.currency};}
  portfolio(){return this.request("/equity/positions")}
  orders(){return this.request("/equity/orders")}
  instruments(){return this.request("/equity/metadata/instruments")}
  resolveTicker(symbol){const ticker=String(this.symbolMap[String(symbol).toUpperCase()]||"");if(!ticker)throw new Error(`missing-t212-symbol-map:${symbol}`);return ticker;}
  async testConnection(){const account=await this.account();if(!account?.currency||!Number.isFinite(account?.cash?.availableToTrade))throw new Error("invalid-broker-account-response");return{connected:true,accountAvailable:true,cashAvailable:true,currency:account.currency,...this.status()};}
  async validateIntent(intent,maxFraction){
    const [summary,positions,instruments]=await Promise.all([this.account(),this.portfolio(),this.instruments()]);
    const instrument=instruments.find(item=>item.ticker===intent.ticker);
    if(!instrument)throw new Error('broker-instrument-not-found');
    if(instrument.currencyCode!==summary.currency)throw new Error('verified-FX-conversion-required');
    if(!Number.isFinite(summary.totalValue)||summary.totalValue<=0||intent.orderValue>summary.totalValue*maxFraction)throw new Error('broker-equity-size-cap');
    if(intent.side==='BUY'&&(!Number.isFinite(summary.cash?.availableToTrade)||intent.orderValue>summary.cash.availableToTrade))throw new Error('insufficient-broker-cash');
    if(intent.side==='SELL'){
      const position=positions.find(item=>(item.instrument?.ticker||item.ticker)===intent.ticker);
      if(!Number.isFinite(position?.quantityAvailableForTrading)||intent.quantity>position.quantityAvailableForTrading)throw new Error('insufficient-broker-position');
    }
  }
  async placeMarketOrder({ticker,quantity}){if(!this.ordersEnabled())throw new Error("trading212-order-gate-locked");if(!/^[A-Za-z0-9_.-]{1,40}$/.test(String(ticker||"")))throw new Error("invalid-trading212-ticker");if(!Number.isFinite(quantity)||quantity===0)throw new Error("invalid-order-quantity");const waitMs=this.minimumOrderIntervalMs-(Date.now()-this.lastOrderAt);if(waitMs>0)await delay(waitMs);const result=await this.request("/equity/orders/market",{method:"POST",body:{ticker,quantity}});this.lastOrderAt=Date.now();return result;}
}
