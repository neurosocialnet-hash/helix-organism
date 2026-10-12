export class EconomyCore {
  constructor() {
    this.observations = [];
    this.worldState = {
      timestamp: null, temperature: 0, regime: "UNKNOWN",
      regions: {}, fx: {}, macro: {}, news: [], markets: {}
    };
  }
  ingest(items = []) {
    for (const x of items) {
      if (!x || !x.source || !x.timestamp) continue;
      this.observations.push(x);
    }
    this.observations = this.observations.slice(-5000);
    return this.rebuild();
  }
  rebuild() {
    const s = {timestamp:new Date().toISOString(),temperature:0,regime:"UNKNOWN",
      regions:{},fx:{},macro:{},news:[],markets:{}};
    for (const o of this.observations) {
      if (o.category === "fx") s.fx[o.metric] = o;
      else if (o.category === "macro") s.macro[o.metric] = o;
      else if (o.category === "news") s.news.push(o);
      else if (o.category === "market") s.markets[o.metric] = o;
      if (o.region) (s.regions[o.region] ||= []).push(o);
    }
    const nums = this.observations.map(o=>Number(o.heat)).filter(Number.isFinite);
    s.temperature = nums.length ? nums.reduce((a,b)=>a+b,0)/nums.length : 0;
    this.worldState = s;
    return s;
  }
  snapshot(){ return structuredClone ? structuredClone(this.worldState) : JSON.parse(JSON.stringify(this.worldState)); }
}
export const normalizeObservation = (x={}) => ({
  source:String(x.source||"unknown"),
  timestamp:x.timestamp||new Date().toISOString(),
  category:String(x.category||"other"),
  region:x.region||"GLOBAL",
  metric:String(x.metric||"unknown"),
  value:x.value ?? null,
  heat:Number.isFinite(Number(x.heat)) ? Number(x.heat) : 0,
  metadata:x.metadata||{}
});
