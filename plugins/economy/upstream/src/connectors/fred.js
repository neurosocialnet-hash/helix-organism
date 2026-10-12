// FRED adapter. A key may be required by FRED; this connector stays disabled
// unless a caller supplies one. The independent module does not embed credentials.
export class FredConnector {
  constructor(apiKey=null, series=[]){this.apiKey=apiKey;this.series=series;}
  async collect(){
    if(!this.apiKey) return [];
    const out=[];
    for(const id of this.series){
      const u=`https://api.stlouisfed.org/fred/series/observations?series_id=${encodeURIComponent(id)}&api_key=${encodeURIComponent(this.apiKey)}&file_type=json&sort_order=desc&limit=1`;
      const r=await fetch(u); if(!r.ok) continue; const j=await r.json();
      const o=j?.observations?.[0]; if(!o) continue;
      out.push({source:"FRED",timestamp:new Date().toISOString(),category:"macro",
        region:"US",metric:id,value:Number(o.value),heat:0,metadata:{date:o.date}});
    }
    return out;
  }
}
