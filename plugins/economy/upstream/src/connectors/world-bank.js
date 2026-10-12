export class WorldBankConnector {
  constructor(indicators=["NY.GDP.MKTP.CD","FP.CPI.TOTL.ZG"]){this.indicators=indicators;}
  async collect(){
    const out=[];
    for(const indicator of this.indicators){
      const u=`https://api.worldbank.org/v2/country/WLD/indicator/${indicator}?format=json&per_page=2`;
      const r=await fetch(u); if(!r.ok) continue;
      const j=await r.json(); const row=j?.[1]?.find(x=>x?.value!=null); if(!row) continue;
      out.push({source:"World Bank",timestamp:new Date().toISOString(),category:"macro",
        region:"GLOBAL",metric:indicator,value:row.value,heat:0,
        metadata:{date:row.date,country:row.country?.value}});
    }
    return out;
  }
}
