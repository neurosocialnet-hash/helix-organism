import {SqliteReadWorker} from '../sqliteReadWorker.js';
import {ReadCache} from '../readCache.js';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {randomUUID} from 'node:crypto';
import {runJsonProcess} from '../runJsonProcess.js';
import {EconomyCore,EconomyProjection,normalizeObservation} from '../../plugins/economy/economy-core.js';
import {makeConnectors} from '../../plugins/economy/connectors.js';
const script=fileURLToPath(new URL('../../plugins/economy/storage.py',import.meta.url));
export class EconomyService {
 constructor({dataHome,dbPath=null,python=process.env.PYTHON||(process.platform==='win32'?'python':'python3'),connectors=null,getMarket=()=>null,autoSchedule=true}={}){
  this.db=dbPath||path.join(dataHome,'plugins/economy/economy.sqlite');this.python=python;this.reader=new SqliteReadWorker('economy',this.db,python);this.connectors=connectors||makeConnectors({getMarket});this.autoSchedule=autoSchedule;this.generation=0;this.queue=Promise.resolve();this.inflight=null;this.timer=null;this.closed=false;
  // This adapter owns writes and invalidates on each mutation. Reuse immutable
  // storage snapshots longer, while projection freshness is recomputed per read.
  this.readCache=new ReadCache(60000);this.projection=new EconomyProjection();this.ready=this.initialize();
 }
 initialize(){return this.store({command:'read'}).then(s=>{this.config=s.config;this.schedule(true);return s;}).catch(error=>{this.ready=null;throw error;});}
 ensureReady(){if(!this.ready)this.ready=this.initialize();return this.ready;}
 store(payload){const run=()=>runJsonProcess(this.python,[script,this.db],{payload,timeoutMs:60000});if(payload.command==='read')return this.readCache.read(()=>this.reader.read('read'));this.readCache.invalidate();return run().finally(()=>this.readCache.invalidate());}
 lock(fn){const p=this.queue.then(fn);this.queue=p.catch(()=>{});return p;}
 schedule(immediate=false){clearTimeout(this.timer);if(this.closed||!this.autoSchedule||!this.config?.enabled)return;this.timer=setTimeout(()=>this.collect().catch(error=>{this.error=error.message;}).finally(()=>this.schedule()),immediate?0:this.config.intervalSeconds*1000);this.timer.unref?.();}
 async read(){await this.ensureReady();const s=await this.store({command:'read'}),world=this.projection.read(s.observations);return {config:s.config,memoryPath:s.memoryPath,counts:s.counts,lastRun:s.lastRun,world,collecting:Boolean(this.inflight),error:this.error||null,version:'2.0.0-helix-adapter.1',capabilities:{trading:false,providers:this.connectors.map(c=>c.id),fred:'DISABLED_REQUIRES_KEY',expandedProviders:'NOT_INCLUDED_IN_V2.0'}};}
 async configure(c){await this.ensureReady();if(typeof c.enabled!=='boolean'||!Number.isInteger(c.intervalSeconds)||c.intervalSeconds<300||c.intervalSeconds>86400)throw Error('enabled boolean and intervalSeconds 300..86400 required');
  // Invalidate in-flight data before any await; OFF is a write barrier.
  this.generation++;this.abort?.abort();clearTimeout(this.timer);
  await this.lock(async()=>{await this.store({command:'config',config:{enabled:c.enabled,intervalSeconds:c.intervalSeconds}});this.config={enabled:c.enabled,intervalSeconds:c.intervalSeconds};});this.schedule(true);return this.read();
 }
 async collect(){await this.ensureReady();if(!this.config.enabled)throw Error('ECONOMY is OFF');if(this.inflight)return this.inflight;
  const token=this.generation,abort=new AbortController();this.abort=abort;
  this.inflight=(async()=>{
   const s=await this.store({command:'read'});if(s.lastRun&&Date.now()-Date.parse(s.lastRun.finishedAt)<60000)return this.read();
   const startedAt=new Date().toISOString(),settled=await Promise.allSettled(this.connectors.map(c=>c.collect(abort.signal))),observations=[],diagnostics=[];
   for(const [i,result] of settled.entries()){
    let rejected=0;const accepted=[];
    if(result.status==='fulfilled')for(const raw of result.value){try{accepted.push(normalizeObservation(raw));}catch{rejected++;}}
    observations.push(...accepted);diagnostics.push({connector:this.connectors[i].id,status:result.status==='rejected'?'ERROR':accepted.length?'OK':'EMPTY',observations:accepted.length,rejected,error:result.status==='rejected'?String(result.reason?.message||result.reason):null});
   }
   if(token!==this.generation||!this.config.enabled||this.closed)throw Error('Collection cancelled; no data committed');
   const run={id:randomUUID(),startedAt,finishedAt:new Date().toISOString(),source:'economy',status:observations.length?diagnostics.some(d=>d.status!=='OK')?'PARTIAL':'OK':'NO_DATA',diagnostics};
   await this.lock(async()=>{if(token!==this.generation||!this.config.enabled||this.closed)throw Error('Collection cancelled');const prior=await this.store({command:'read'});const world=new EconomyCore().ingest([...prior.observations,...observations]);await this.store({command:'collect',run,observations,world});});this.error=null;return this.read();
  })().finally(()=>{this.inflight=null;this.abort=null;});return this.inflight;
 }
 async context(){const s=await this.read();if(!s.config.enabled)throw Error('ECONOMY context requested while ECONOMY is OFF');if(!s.world.observations.some(o=>!o.stale))throw Error('ECONOMY has no current observations');return {source:'economy',snapshotId:s.lastRun?.id||null,collectedAt:s.lastRun?.finishedAt||null,regime:s.world.regime,temperature:s.world.temperature,coverage:s.world.coverage,macro:s.world.macro,fx:s.world.fx,markets:s.world.markets,news:s.world.news.slice(0,8)};}
 close(){this.reader.close();this.closed=true;this.generation++;clearTimeout(this.timer);this.abort?.abort();}
}
export function mountEconomy(app,options){const service=new EconomyService(options);service.ready.catch(e=>console.error('[ECONOMY]',e.message));
 const wrap=fn=>async(req,res)=>{try{res.json(await fn(req));}catch(e){res.status(400).json({source:'economy',error:e.message});}};
 app.get('/plugins/economy/state',wrap(()=>service.read()));app.get('/plugins/economy/world-state',wrap(async()=>{const s=await service.read();return {enabled:s.config.enabled,world:s.world,diagnostics:s.lastRun?.diagnostics||[]};}));
 app.put('/plugins/economy/config',wrap(req=>service.configure(req.body)));app.post('/plugins/economy/collect',wrap(()=>service.collect()));return service;
}
