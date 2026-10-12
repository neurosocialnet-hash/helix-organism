import {SqliteReadWorker} from '../sqliteReadWorker.js';
import {ReadCache} from '../readCache.js';
import {validateDevAssets} from '../../src/organism/devAssetUniverse.js';
import {completedDevResearch} from '../../src/organism/devCompletedResearch.js';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {runJsonProcess} from '../runJsonProcess.js';
import {DEFAULT_CONFIG,validateConfig,createProject,advanceProject,applyResult,applyPaperResult} from '../../plugins/game-devs/engine.js';
const root=fileURLToPath(new URL('../../plugins/game-devs/',import.meta.url));
const reference=JSON.parse(fs.readFileSync(path.join(root,'data/gdt_reference_data.json'),'utf8'));
export class GameDevsService {
 constructor({dataHome,dbPath=null,python=process.env.PYTHON||(process.platform==='win32'?'python':'python3'),getMarket=()=>null,getAssetQuote=null,getEconomyContext=null,getPaperExecutions=null,getSupermemoryContext=null}){this.db=dbPath||path.join(dataHome,'plugins/game-devs/gamedevs.sqlite');this.python=python;this.reader=new SqliteReadWorker('devs',this.db,python);this.getMarket=getMarket;this.getAssetQuote=getAssetQuote;this.assetQuoteCaches=new Map();this.getEconomyContext=getEconomyContext;this.getPaperExecutions=getPaperExecutions;this.getSupermemoryContext=getSupermemoryContext;this.readCache=new ReadCache();this.paperSync={connected:Boolean(getPaperExecutions),error:null,waiting:[],completed:[]};this.queue=Promise.resolve();}
 async store(payload){
  this.assetCache??=new ReadCache(60000);this.readCache.ttlMs=60000;
  const run=()=>runJsonProcess(this.python,[path.join(root,'storage.py'),this.db],{payload,timeoutMs:60000});let s;
  if(payload.command==='read')s=await this.readCache.read(()=>this.reader.read('read'));
  else if(payload.command==='assets')s=await this.assetCache.read(()=>this.reader.read('assets'));
  else{this.readCache.invalidate();this.assetCache.invalidate();try{s=await run();}finally{this.readCache.invalidate();this.assetCache.invalidate();}}
  return {...s,config:{...structuredClone(DEFAULT_CONFIG),...s.config}};
 }
 async read(){return {...await this.store({command:'read'}),paperSync:structuredClone(this.paperSync),supermemoryResearch:await this.researchContext()};}
 async researchContext(){return this.getSupermemoryContext?this.getSupermemoryContext():{available:false,source:'C_SUPERMEMORY',access:'READ_ONLY',sourceWrites:0,error:'ADAPTER_NOT_CONFIGURED'};}
 mutate(fn){const job=this.queue.then(fn);this.queue=job.catch(()=>{});return job;}
 syncPaper(){
  if(this.paperSyncJob)return this.paperSyncJob;
  const job=this.runPaperSync();this.paperSyncJob=job;
  job.finally(()=>{if(this.paperSyncJob===job)this.paperSyncJob=null;}).catch(()=>{});
  return job;
 }
 runPaperSync(){return this.mutate(async()=>{
  const state=await this.store({command:'read'});this.paperSync.error=null;this.paperSync.waiting=[];this.paperSync.completed=[];
  if(!state.config.gameDevsEnabled)return {enabled:false,...this.paperSync};
  if(!this.getPaperExecutions){this.paperSync.error='Finance adapter unavailable';return this.paperSync;}
  const projects=state.projects.filter(p=>p.stage==='COMMIT'&&p.context.source==='market'&&state.config.beeIds.includes(p.beeId));
  if(!projects.length)return this.paperSync;
  try{
   const executions=await this.getPaperExecutions(projects.map(p=>p.projectId));
   for(const project of projects){
    const evidence=executions.find(e=>e.projectAssignments?.[project.beeId]===project.projectId);
    if(!evidence){this.paperSync.waiting.push({projectId:project.projectId,reason:'WAIT_FINANCE_EXECUTION'});continue;}
    let next;
    try{next=applyPaperResult(project,evidence,await this.quote(project.asset));}catch(error){this.paperSync.waiting.push({projectId:project.projectId,reason:error.message});continue;}
    // One atomic project/report write: retry after restart cannot duplicate learning.
    next=advanceProject(next,{expectedRevision:next.revision,lesson:'Confirmed Paper execution; subsequent market return after costs. Finance remains the authority for realized PnL.'},reference);
    next=advanceProject(next,{expectedRevision:next.revision},reference);
    await this.store({command:'save',project:next,expectedRevision:project.revision});this.paperSync.completed.push(next.projectId);
   }
  }catch(error){this.paperSync.error=error.message;}
  this.paperSync.checkedAt=new Date().toISOString();return structuredClone(this.paperSync);
 });}
 config(c){return this.mutate(async()=>{const state=await this.store({command:'read'});return this.store({command:'config',config:validateConfig({...state.config,...c})});});}
 assetState(){return this.store({command:'assets'});}
 assets(assets){const selected=validateDevAssets(assets);return this.mutate(async()=>{const state=await this.assetState();return this.store({command:'assets-config',config:validateConfig({...state.config,assetUniverse:selected})});});}
 async completedResearch(){return completedDevResearch(await this.store({command:'read'}));}
 async quote(asset){const m=this.getMarket();let q=m?.assets?.[asset.toLowerCase()];if(!q&&this.getAssetQuote){const state=await this.store({command:'read'});if(!state.config.assetUniverse.includes(String(asset).toUpperCase()))throw Error('Asset is not registered in Devs');let cache=this.assetQuoteCaches.get(asset);if(!cache){cache=new ReadCache(60000);this.assetQuoteCaches.set(asset,cache);}q=await cache.read(()=>this.getAssetQuote(asset));}const raw=q?.quoteTimestamp??q?.timestamp??q?.asOf??q?.regularMarketTime;const t=typeof raw==='number'?(raw<1e12?raw*1000:raw):Date.parse(raw);if(!q||!(q.price>0)||!Number.isFinite(t)||Date.now()-t>300000||t>Date.now()+5000||q.stale||q.synthetic)throw Error('Fresh timestamped host market quote unavailable');return {source:'market',price:q.price,observedAt:t,evidence:{provider:q.provider||m?.provider||'HOST_MARKET',timestamp:t,asset:asset.toUpperCase()}};}
 create(i){return this.mutate(async()=>{const s=await this.read();if(!s.config.gameDevsEnabled||!s.config.beeIds.includes(i.beeId))throw Error('GAME-DEVS off or bee outside configured cohort');if(s.projects.some(p=>p.projectId===i.projectId))throw Error('Duplicate projectId');if(s.projects.some(p=>p.beeId===i.beeId&&p.stage!=='LEARN'))throw Error('Bee already has an active project');const context=i.context?.source==='market'?await this.quote(i.asset):i.context;if(s.config.useEconomy){if(!this.getEconomyContext)throw Error('ECONOMY bridge unavailable');context.economy=await this.getEconomyContext();}else if(context?.economy){throw Error('Economic context must be attested by the ECONOMY plugin');}if(this.getSupermemoryContext){context.supermemory=await this.researchContext();if(!context.supermemory.available)throw Error('Supermemory research unavailable; project not created');}const p=createProject({...i,context},reference);await this.store({command:'save',project:p,expectedRevision:-1});return p;});}
 update(id,input,result=false){return this.mutate(async()=>{const s=await this.read(),p=s.projects.find(p=>p.projectId===id);if(!p)throw Error('Unknown project');if(!s.config.gameDevsEnabled||!s.config.beeIds.includes(p.beeId))throw Error('GAME-DEVS off or bee outside configured cohort');if(!result&&p.stage==='ASSET_PROJECT'&&this.getSupermemoryContext){p.context.supermemory=await this.researchContext();if(!p.context.supermemory.available)throw Error('Supermemory research unavailable; research not advanced');}let i=input;if(result&&input.source==='market'){const quote=await this.quote(p.asset);i={...input,...quote};}const next=result?applyResult(p,i):advanceProject(p,i,reference);await this.store({command:'save',project:next,expectedRevision:p.revision});return next;});}
}
export function mountGameDevs(app,options){
 const service=new GameDevsService(options);
 service.read().catch(error=>console.error('[GAME-DEVS] Initialization failed:',error.message));
 const wrap=fn=>async(req,res)=>{try{res.json(await fn(req));}catch(e){res.status(/conflict|Duplicate/.test(e.message)?409:400).json({error:e.message,source:'gamedevs'});}};
 // Reuse Express. No replacement event bus, orchestrator or V8 memory manager.
 app.post('/plugins/game-devs/sync-paper',wrap(()=>service.syncPaper()));
 app.get('/plugins/game-devs/research-memory',wrap(()=>service.researchContext()));
 app.get('/plugins/game-devs/state',wrap(()=>service.read()));
 app.get('/plugins/game-devs/reference',(_req,res)=>res.json(reference));
 app.put('/plugins/game-devs/config',wrap(req=>service.config(req.body)));
 app.put('/plugins/game-devs/assets',wrap(req=>service.assets(req.body.assets)));
 app.get('/plugins/game-devs/assets',wrap(()=>service.assetState()));
 app.get('/plugins/game-devs/completed-research',wrap(()=>service.completedResearch()));
 app.post('/plugins/game-devs/projects',wrap(req=>service.create(req.body)));
 app.post('/plugins/game-devs/projects/:id/advance',wrap(req=>service.update(req.params.id,req.body)));
 app.post('/plugins/game-devs/projects/:id/result',wrap(req=>service.update(req.params.id,req.body,true)));
 return service;
}
