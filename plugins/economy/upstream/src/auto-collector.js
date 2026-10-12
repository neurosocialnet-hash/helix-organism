import { normalizeObservation } from "./economy-core.js";
export class AutoCollector {
  constructor(connectors=[]){ this.connectors=connectors; }
  async collect(){
    const settled=await Promise.allSettled(this.connectors.map(c=>c.collect()));
    return settled.flatMap((r,i)=>{
      if(r.status!=="fulfilled") return [];
      const arr=Array.isArray(r.value)?r.value:[r.value];
      return arr.filter(Boolean).map(normalizeObservation);
    });
  }
}
