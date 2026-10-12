export const PAPER_SYMBOLS=['SPY','QQQ','VIX','GLD','TLT','BTC','IBEX','FTSE','DAX','CAC','EUROSTOXX'];
const MAX_AGE=15*60*1000;
export function quoteTime(value){const n=typeof value==='number'?value:Date.parse(value||'');return Number.isFinite(n)?(n>0&&n<1e12?n*1000:n):0;}
export class PaperAccount {
  constructor(){this.initialCapital=100;this.currency='GBP';this.cash=this.initialCapital;this.positions={};this.lastPrices={};this.trades=[];this.sequence=0;}
  equity(quotes={}){return this.cash+Object.entries(this.positions).reduce((sum,[symbol,quantity])=>sum+quantity*(Number(quotes[symbol]?.price)||this.lastPrices[symbol]||0),0);}
  trade({symbol,side,fraction},quote,now=Date.now()){
    if(!PAPER_SYMBOLS.includes(symbol)||!['BUY','SELL'].includes(side))throw new Error('Activo u operación no válidos.');
    if(!Number.isFinite(fraction)||fraction<=0||fraction>.01)throw new Error('El importe debe ser mayor que cero y como máximo el 1 % del patrimonio.');
    const price=Number(quote?.price),at=quoteTime(quote?.quoteTime??quote?.quoteTimestamp);
    if(!Number.isFinite(price)||price<=0||!at||now-at>MAX_AGE||at-now>60000)throw new Error('Falta una cotización reciente. Selecciona DEMO para probar sin datos de mercado.');
    if(symbol!=='BTC'&&quote.marketState!=='REGULAR')throw new Error('Mercado cerrado. El escenario DEMO permite probar en cualquier momento.');
    const equity=this.equity({[symbol]:quote}),notional=equity*fraction;
    let quantity=notional/price;
    if(side==='SELL')quantity=Math.min(quantity,this.positions[symbol]||0);
    if(quantity<=0)throw new Error('No hay posición disponible para vender.');
    const amount=quantity*price,fee=Math.max(.01,amount*.0005);
    if(side==='BUY'&&amount+fee>this.cash)throw new Error('Saldo virtual insuficiente.');
    if(side==='SELL'&&amount<=fee)throw new Error('La posición es inferior a la comisión simulada.');
    this.cash+=side==='BUY'?-amount-fee:amount-fee;
    this.positions[symbol]=(this.positions[symbol]||0)+(side==='BUY'?quantity:-quantity);this.lastPrices[symbol]=price;
    const trade={id:++this.sequence,at:new Date(now).toISOString(),symbol,side,quantity,price,fee,status:'SIMULATED'};
    this.trades.push(trade);this.trades=this.trades.slice(-300);return trade;
  }
  save(){return {version:1,initialCapital:this.initialCapital,currency:this.currency,cash:this.cash,positions:this.positions,lastPrices:this.lastPrices,trades:this.trades,sequence:this.sequence};}
  restore(saved){
    if(saved?.version!==1||!Number.isFinite(saved.cash)||saved.cash<0)return false;
    if(!saved.positions||!saved.lastPrices||!Array.isArray(saved.trades))return false;
    for(const [s,q] of Object.entries(saved.positions))if(!PAPER_SYMBOLS.includes(s)||!Number.isFinite(q)||q<0||!Number.isFinite(saved.lastPrices[s])||saved.lastPrices[s]<=0)return false;
    this.cash=saved.cash;this.positions={...saved.positions};this.lastPrices={...saved.lastPrices};this.trades=saved.trades.slice(-300);this.sequence=Math.max(0,Number(saved.sequence)||0);return true;
  }
}
