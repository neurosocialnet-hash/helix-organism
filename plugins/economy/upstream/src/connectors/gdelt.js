export class GdeltConnector {
  constructor(query="economy OR markets OR inflation OR trade") { this.query=query; }
  async collect(){
    const u="https://api.gdeltproject.org/api/v2/doc/doc?query="+encodeURIComponent(this.query)+"&mode=ArtList&maxrecords=50&format=json";
    const r=await fetch(u); if(!r.ok) return [];
    const j=await r.json();
    return (j.articles||[]).map(a=>({
      source:"GDELT",timestamp:a.seendate||new Date().toISOString(),category:"news",
      region:a.sourcecountry||"GLOBAL",metric:"headline",value:a.title||"",
      heat:0,metadata:{url:a.url,domain:a.domain,language:a.language}
    }));
  }
}
