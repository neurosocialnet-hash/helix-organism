import {canOperateAsset} from './assetOwnership.js';
const preferences={SCOUT:['ENERGY','METALS','INDUSTRIAL','TECH'],ANALYST:['TECH','BATTERY','METALS'],HARVESTER:['FOOD','FORESTRY','WATER'],DEFENDER:['WATER','ENERGY','FOOD'],WARRIOR:['ENERGY','METALS','INDUSTRIAL'],MEMORY_KEEPER:['WATER','FORESTRY','FOOD']};
const key=r=>String(r.symbol||r.name||r.category||'');
export function determineBeeGeopositioning(bees,proposals,feed,{enabled=true,now=Date.now()}={}){
 const result={owner:'SUPER_INSTANCE',enabled,updatedAt:now,source:feed?.provider||null,resourceTimestamp:feed?.fetchedAt||null,assignments:{},status:enabled?'WAITING_REAL_RESOURCE_LOCATIONS':'DISABLED',coordinateMeaning:'RESOURCE_LOCATION_NOT_PHYSICAL_BEE_LOCATION'};
 const age=now-Number(feed?.fetchedAt);
 if(!enabled||!Number.isFinite(age)||age< -60000||age>900000)return result;
 const resources=(feed.resources||[]).filter(r=>typeof r.lat==='number'&&typeof r.lon==='number'&&Number.isFinite(r.lat)&&Number.isFinite(r.lon)&&Math.abs(r.lat)<=90&&Math.abs(r.lon)<=180&&key(r)&&canOperateAsset('HELIX',r.symbol||''));
 if(!resources.length)return result;
 const intents=new Map((proposals||[]).map(p=>[p.beeId,p]));const occupied=new Map();
 for(const bee of [...bees].sort((a,b)=>String(a.id).localeCompare(String(b.id)))){
  if(bee.active===false||bee.sessionMode==='DORMANT')continue;
  const requestedAsset=intents.get(bee.id)?.asset||bee.rctBehavior?.target;const asset=canOperateAsset('HELIX',requestedAsset||'')?requestedAsset:null;
  const exact=resources.filter(r=>r.symbol===asset),pool=exact.length?exact:resources;
  const ranked=pool.map(r=>({r,score:(preferences[bee.role]||[]).includes(String(r.category).toUpperCase())?1:0})).map(x=>({...x,score:x.score+Math.max(0,Math.min(1,Number(x.r.concentration)||0))*2+Math.min(1,Math.abs(Number(x.r.change)||0)/8)-(occupied.get(key(x.r))||0)/Math.max(1,bees.length/resources.length)})).sort((a,b)=>b.score-a.score||key(a.r).localeCompare(key(b.r)));
  const r=ranked[0].r,resourceKey=key(r);occupied.set(resourceKey,(occupied.get(resourceKey)||0)+1);
  result.assignments[bee.id]={beeId:bee.id,resourceKey,asset:asset||null,lat:r.lat,lon:r.lon,country:r.country||null,category:r.category||null,reason:exact.length?'ACTION_ASSET_LOCATION':'RESOURCE_CONTEXT_ALLOCATION',source:result.source};
 }
 result.status='ASSIGNED';result.assignedCount=Object.keys(result.assignments).length;return result;
}
