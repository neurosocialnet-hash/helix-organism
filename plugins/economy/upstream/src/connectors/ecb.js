export class ECBConnector {
  async collect(){
    const r=await fetch("https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml");
    if(!r.ok) return [];
    const xml=await r.text(); const out=[];
    for(const m of xml.matchAll(/currency=['"]([A-Z]{3})['"]\s+rate=['"]([^'"]+)/g)){
      out.push({source:"ECB",timestamp:new Date().toISOString(),category:"fx",
        region:"EU",metric:`EUR/${m[1]}`,value:Number(m[2]),heat:0});
    }
    return out;
  }
}
