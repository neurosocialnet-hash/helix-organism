export class FrankfurterConnector {
  async collect(){
    const r=await fetch("https://api.frankfurter.app/latest?from=USD");
    if(!r.ok) return [];
    const j=await r.json();
    return Object.entries(j.rates||{}).map(([ccy,value])=>({
      source:"Frankfurter",timestamp:new Date().toISOString(),category:"fx",
      region:"GLOBAL",metric:`USD/${ccy}`,value,heat:0,metadata:{date:j.date}
    }));
  }
}
