// Adapted from HELIX ECONOMY V2.0: preserve absent data instead of manufacturing heat.
export function normalizeObservation(x,now=Date.now()){
 if(!x||typeof x.source!=='string'||!x.source||!['fx','macro','market','news'].includes(x.category)||typeof x.metric!=='string'||!x.metric)throw Error('Invalid observation identity');
 if(x.synthetic||/^(DEMO|TEST|SYNTHETIC)$/i.test(x.source))throw Error('Synthetic observations cannot enter ECONOMY');
 if(x.category!=='news'&&(typeof x.value!=='number'||!Number.isFinite(x.value)))throw Error('Numeric observation required');
 if(['fx','market'].includes(x.category)&&x.value<=0)throw Error('Positive quote required');
 if(x.category==='news'&&(typeof x.value!=='string'||!x.value.trim()))throw Error('Headline required');
 const time=Date.parse(x.timestamp);if(!Number.isFinite(time)||time>now+300000)throw Error('Invalid observation timestamp');
 if(typeof x.referencePeriod!=='string'||!x.referencePeriod)throw Error('Source reference period required');
 if(!/^\d{4}$/.test(x.referencePeriod)&&!Number.isFinite(Date.parse(x.referencePeriod)))throw Error('Invalid reference period');
 const hasHeat=typeof x.heat==='number'&&Number.isFinite(x.heat)&&typeof x.metadata?.heatMethod==='string';
 return {...x,source:x.source,region:x.region||'GLOBAL',timestamp:new Date(time).toISOString(),retrievedAt:new Date(now).toISOString(),heat:hasHeat?x.heat:null,provenance:{kind:x.category==='market'?'market':'economy',provider:x.source,synthetic:false},metadata:x.metadata||{}};
}
export function observationAge(o,now=Date.now()){
 const annual=/^\d{4}$/.test(o.referencePeriod);const date=annual?Date.UTC(Number(o.referencePeriod),11,31):Date.parse(o.referencePeriod);
 const age=Number.isFinite(date)?Math.max(0,(now-date)/86400000):null;
 const limit=o.category==='macro'?1095:o.category==='fx'?7:o.category==='news'?2:1/288;
 return {...o,ageDays:age,stale:age===null||age>limit,periodPrecision:annual?'YEAR':/^\d{4}-\d{2}-\d{2}$/.test(o.referencePeriod)?'DAY':'INSTANT'};
}
export function selectLatestObservations(observations){
 const latest=new Map();
 for(const o of observations){const key=[o.source,o.category,o.region,o.metric,o.category==='news'?o.metadata?.url||o.value:''].join(':');const prior=latest.get(key);if(!prior||o.referencePeriod>prior.referencePeriod||(o.referencePeriod===prior.referencePeriod&&o.retrievedAt>=prior.retrievedAt))latest.set(key,o);}
 return latest;
}
export class EconomyCore {
 constructor(){this.observations=[];this.worldState=this.rebuild();}
 ingest(items=[]){this.observations=items;return this.rebuild();}
 rebuild(now=Date.now(),preparedLatest=null){
  const latest=preparedLatest??selectLatestObservations(this.observations);
  const s={source:'economy',version:'2.0.0-helix-adapter.1',timestamp:new Date(now).toISOString(),temperature:null,regime:'INSUFFICIENT_DATA',regions:{},fx:{},macro:{},news:[],markets:{},observations:[],readOnly:true};
  for(const [key,item] of latest){const o=observationAge(item,now);s.observations.push(o);(s.regions[o.region]||=[]).push(o);if(o.category==='news')s.news.push(o);else s[o.category==='market'?'markets':o.category][key]=o;}
  const heat=s.observations.filter(o=>!o.stale&&typeof o.heat==='number'&&Number.isFinite(o.heat));
  if(heat.length){s.temperature=heat.reduce((a,o)=>a+o.heat,0)/heat.length;s.regime=s.temperature>=.65?'HIGH-TEMPERATURE':s.temperature<=-.35?'RISK-OFF':'NORMAL';}
  else if(s.news.filter(o=>!o.stale).length>100)s.regime='EVENT-DENSE';
  s.coverage={observations:s.observations.length,stale:s.observations.filter(o=>o.stale).length,heatEvidence:heat.length,providers:[...new Set(s.observations.map(o=>o.source))]};
  s.outputs={GLOBAL:{regions:Object.keys(s.regions),regime:s.regime},TEMPERATURE:{value:s.temperature,heatEvidence:heat.length,method:heat.length?'MEAN_OF_DOCUMENTED_HEAT':'NOT_AVAILABLE'},ECONOMY_DATA:{fx:Object.keys(s.fx).length,macro:Object.keys(s.macro).length,markets:Object.keys(s.markets).length,news:s.news.length}};
  this.worldState=s;return s;
 }
 snapshot(){return structuredClone(this.worldState);}
}

// Only use with immutable storage snapshots. Freshness and regime are rebuilt
// at the current time on every call; only timestamp-independent deduplication is reused.
export class EconomyProjection {
 constructor(){this.core=new EconomyCore();this.input=null;this.latest=null;this.selectionBuilds=0;}
 read(items,now=Date.now()){
  if(items!==this.input){this.input=items;this.latest=selectLatestObservations(items);this.selectionBuilds++;}
  return this.core.rebuild(now,this.latest);
 }
}
