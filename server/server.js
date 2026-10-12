import {SqliteReadWorker} from './sqliteReadWorker.js';
import {executionOwnerForProposals} from './executionOwner.js';
import {sevenBeeResearchState} from './sevenBeeResearchState.js';
import {mountSevenBeePaperLedger} from './sevenBeePaperLedger.js';
import {decideWithMemory} from '../src/organism/memoryDecision.js';
import {mountMarketCandles} from './marketCandles.js';
import {installRequestBody} from './requestBody.js';
import {SupermemoryResearchService} from './learning/supermemoryResearchService.js';
import {readPaperDirective,writePaperDirective} from './learning/paperDirective.js';
import {extractFeedImage} from './newsImages.js';
import {MemoryConfidenceService} from './learning/memoryConfidenceService.js';
import {memoryTopology} from './memoryTopology.js';
import {acceptsMemoryGeneration} from './learning/memoryGeneration.js';
import {acceptsPaperSession} from './finance/paperSession.js';
import {ReadCache} from './readCache.js';
import {mountEconomy} from './plugins/economyRoutes.js';
import {mountGameDevs} from './plugins/gameDevsRoutes.js';
import {mountAerospace} from './plugins/aerospaceRoutes.js';
import {aggregateProposals,allocateResources} from '../src/organism/hiveIntelligence.js';
import {runJsonProcess} from './runJsonProcess.js';
import path from "path";
import fs from "fs";
import express from "express";
import cors from "cors";
import YahooFinance from "yahoo-finance2";
import { ExtendedCookieJar } from "yahoo-finance2/lib/cookieJar";
import { FileCookieStore } from "tough-cookie-file-store";
import { ExecutionEngine } from "./execution/executionEngine.js";
import { spawn } from "child_process";
import { fileURLToPath } from "url";
import os from "os";
import { Trading212Adapter } from "./brokers/trading212Adapter.js";
import { DATA_HOME, loadRegistry, registerResource, registeredPath, findResource, findResources, fingerprint } from "./resourceRegistry.js";
import { aiStatus, answerSuperinstance, answerSuperinstanceStream } from "./ai/superinstanceAI.js";
import {recycledChatMemory} from './ai/recycledMemory.js';
import { VfbFusionPipeline } from "./connectome/vfbFusionPipeline.js";
import { resolveHelixMemory } from './learning/memoryLocation.js';

const PORT = process.env.PORT || 3001;
const SERVER_DIR = path.dirname(fileURLToPath(import.meta.url));
let CONNECTOME_DB = process.env.CONNECTOME_DB || registeredPath("connectome") || path.join(SERVER_DIR, "data", "connectome_783.sqlite");
const CONNECTOME_QUERY = path.join(SERVER_DIR, "connectome", "query_connectome.py");
const PYTHON = process.env.PYTHON || (process.platform === "win32" ? "python" : "python3");
const PROJECT_DIR = path.dirname(SERVER_DIR);
const memoryLocation = resolveHelixMemory(process.env, DATA_HOME);
const MEMORY_DB = memoryLocation.path;
const MEMORY_DEVICE_LABEL = memoryLocation.label;
const MEMORY_ONLINE = memoryLocation.available;
const MEMORY_SCRIPT = path.join(SERVER_DIR, "learning", "memory_store.py");
const MEMORY_MIGRATOR = path.join(PROJECT_DIR, "tools", "migrate_legacy_memory.py");
const FINANCE_SCRIPT = path.join(SERVER_DIR, "finance", "finance_store.py");
const FINANCE_DB = process.env.HELIX_FINANCE_DB || path.join(DATA_HOME, "finance", "helix_finance.sqlite");

let connectomeRecoveryState={running:false,searched:false,error:null};
async function ensureConnectome(){
  if(fs.existsSync(CONNECTOME_DB)){try{registerResource("connectome",CONNECTOME_DB,{flywire:"v783",fingerprint:fingerprint(CONNECTOME_DB)});}catch{}return CONNECTOME_DB;}
  if(connectomeRecoveryState.running)return null;
  connectomeRecoveryState={running:true,searched:false,error:null};
  try{
    const candidate=findResource(["connectome_783.sqlite","connectome_783_full.sqlite"],{minSize:100_000_000,maxDepth:18});
    connectomeRecoveryState.searched=true;
    if(!candidate)throw new Error("NO EXISTING DATABASE FOUND");
    CONNECTOME_DB=candidate;registerResource("connectome",candidate,{flywire:"v783",fingerprint:fingerprint(candidate),autoLocated:true});
    return candidate;
  }catch(error){connectomeRecoveryState.error=error.message;return null;}finally{connectomeRecoveryState.running=false;}
}
setImmediate(()=>{ensureConnectome().catch(()=>{});});

function parseEnvValue(raw='') {
  let value=String(raw).trim();
  if((value.startsWith('"')&&value.endsWith('"'))||(value.startsWith("'")&&value.endsWith("'"))) value=value.slice(1,-1);
  return value.trim();
}
function loadLocalEnvironment() {
  const loaded={};
  for(const name of ["configuracion-trading212.env","configuracion-ai.env"]){
    const filename=path.join(PROJECT_DIR,name);if(!fs.existsSync(filename))continue;
    for (const line of fs.readFileSync(filename, "utf8").replace(/^\uFEFF/,'').split(/\r?\n/)) {
      const match = line.match(/^\s*([A-Z][A-Z0-9_]*)\s*=\s*(.*?)\s*$/);
      if (!match) continue;
      const value=parseEnvValue(match[2]);
      // A blank project file must never mask a valid Windows/user environment variable.
      if(process.env[match[1]]===undefined && value) process.env[match[1]]=value;
      if(value) loaded[match[1]]=name;
    }
  }
  return loaded;
}

const LOCAL_ENV_SOURCES=loadLocalEnvironment();

// ======================================================
// MARKET CACHE
// ======================================================

const CACHE_TTL_MS = 30_000;

// ======================================================
// CORRELATION
// ======================================================

const HISTORY_WINDOW_DAYS = 30;


// ======================================================
// YAHOO COOKIE PERSISTENCE
// ======================================================

const cookiePath =
  path.join(
    process.cwd(),
    ".yahoo-cookies.json"
  );

const cookieJar =
  new ExtendedCookieJar(
    new FileCookieStore(
      cookiePath
    )
  );

const yahooFinance =
  new YahooFinance({

    cookieJar,

    suppressNotices: [
      "yahooSurvey"
    ]

  });


// ======================================================
// EXPRESS
// ======================================================

const app =
  express();

const executionEngine = new ExecutionEngine({journalPath:path.join(DATA_HOME,'execution','intent-journal.jsonl')});
const trading212 = new Trading212Adapter();
const vfbFusion = new VfbFusionPipeline();
const startedAt = new Date().toISOString();

app.use(
  cors()
);
mountMarketCandles(app,yahooFinance);

installRequestBody(app);

const aiRequests=new Map();
let aerospacePlugin=null;
app.get("/ai/status",(_request,response)=>response.json({...aiStatus(),readOnly:true}));
app.post("/ai/superinstance",async(request,response)=>{
  let heartbeat=null;const controller=new AbortController();
  const emit=event=>{if(!response.destroyed&&!controller.signal.aborted)response.write(`data: ${JSON.stringify(event)}\n\n`)};
  response.on('close',()=>{controller.abort();if(heartbeat)clearInterval(heartbeat)});
  try{
    const key=request.ip||"local",now=Date.now(),recent=(aiRequests.get(key)||[]).filter(time=>now-time<60_000);
    if(recent.length>=20)return response.status(429).json({error:"ai-rate-limit"});recent.push(now);aiRequests.set(key,recent);
    const body={...(request.body||{})};
    const baseContext=body.context&&typeof body.context==='object'?body.context:{};
    if(JSON.stringify(baseContext).length>30_000)return response.status(413).json({error:"ai-context-too-large"});
    const streaming=body.stream===true;
    if(streaming){
      response.setHeader('Content-Type','text/event-stream; charset=utf-8');
      response.setHeader('Cache-Control','no-cache');response.flushHeaders();
      emit({type:'progress',phase:'PREPARING_RECYCLED_MEMORY',...aiStatus()});
      heartbeat=setInterval(()=>{if(!response.destroyed)response.write(': connection-alive\n\n')},15000);
    }
    let aerospace=null;
    try{aerospace=await recycledChatMemory(String(body.message||''));}catch(error){aerospace={memory:'AEROSPACE TOTAL MEMORY / SUPERMEMORY',available:false,error:String(error?.message||error).slice(0,180)};}
    body.context={...baseContext,aerospace};
    if(controller.signal.aborted)return;
    const result=streaming?await answerSuperinstanceStream(body,emit,controller.signal):await answerSuperinstance(body);
    if(streaming){emit(result?{type:'done',...result,readOnly:true}:{type:'error',error:'model-not-configured',...aiStatus()});response.end()}
    else if(!result)response.status(503).json({error:"model-not-configured",...aiStatus()});
    else response.json({...result,readOnly:true});
  }catch(error){
    const body={error:error?.name==='AbortError'?'MODEL_RESPONSE_TIMEOUT':String(error?.message||error).slice(0,300),...aiStatus()};
    if(response.headersSent){emit({type:'error',...body});response.end()}
    else response.status(502).json(body);
  }finally{if(heartbeat)clearInterval(heartbeat)}
});

app.get("/execution/status", (_request, response) => {
  response.json(executionEngine.status(trading212));
});
app.get("/vfb/fusion/status",(_request,response)=>response.json(vfbFusion.status()));
app.post("/vfb/fusion",async(request,response)=>response.json(await vfbFusion.fuse(request.body||{})));
app.get('/market/pretrade',async(_request,response)=>{
  try{const {publicPretrade}=await import('../src/organism/marketPretrade.js');response.json(publicPretrade(await vfbFusion.sevenBeeState()));}
  catch(error){response.status(503).json({available:false,assets:{},error:String(error.message||error)});}
});
app.post('/sevenbee/run',async(req,res)=>{try{const {setSevenBeeRunning}=await import('./sevenBeeControl.js');res.json(await setSevenBeeRunning(vfbFusion,req.body));}catch(e){res.status(409).json({error:String(e.message||e)});}});
app.get('/sevenbee/paper',async(_req,res)=>{try{res.json(sevenBeeResearchState(await vfbFusion.sevenBeeState()));}catch(e){res.status(503).json({error:String(e.message||e)});}});
mountSevenBeePaperLedger(app,{endpoint:vfbFusion.endpoint});
app.get("/sevenbee/status",async(_request,response)=>{
  try{
    const state=await vfbFusion.sevenBeeState();
    response.json({connected:true,endpoint:vfbFusion.endpoint,running:Boolean(state?.running),mode:String(state?.mode||"UNKNOWN"),bees:Array.isArray(state?.bees)?state.bees.length:0,cryptoPublic:String(state?.cryptoPublic?.state||"IDLE"),cryptoPrivateConnected:Boolean(state?.crypto?.connected),cryptoPrivateCredentials:Boolean(state?.crypto?.credentialsLoaded),vfbConnected:Boolean(state?.vfb?.connected),localMemoryConnected:Boolean(state?.localMemory?.connected),masterMemoryAvailable:Boolean(state?.memory?.available),error:state?.error?String(state.error).slice(0,240):null});
  }catch(error){
    response.status(503).json({connected:false,endpoint:vfbFusion.endpoint,running:false,mode:"OFFLINE",bees:0,error:String(error?.message||error)});
  }
});

app.post("/execution/intents", async (request, response) => {
  try {
    const body = { ...request.body };
    if (!body.ticker && String(body.side || "HOLD").toUpperCase() !== "HOLD") body.ticker = trading212.resolveTicker(body.symbol);
    const result = await executionEngine.accept(body, trading212);
    response.status(result.status === "SUBMITTED" ? 201 : 202).json(result);
  } catch (error) {
    response.status(400).json({ error: error.message });
  }
});

function queryConnectome(args) {
  return runJsonProcess(PYTHON,[CONNECTOME_QUERY,CONNECTOME_DB,...args],{timeoutMs:12000,maxBytes:8000000});
}

app.get("/connectome/status", async (_request, response) => {
  try {
    if(!fs.existsSync(CONNECTOME_DB)){const found=await ensureConnectome();if(!found)return response.status(503).json({available:false,autoLocate:true,...connectomeRecoveryState});}
    response.json({...await queryConnectome(["status"]),autoLocated:Boolean(registeredPath("connectome")),cached:true});
  } catch (error) { response.status(503).json({ available: false, autoLocate:true, error: error.message,...connectomeRecoveryState }); }
});

app.post("/connectome/recover", async (_request, response) => {
  try {
    if (!fs.existsSync(CONNECTOME_DB)) {
      const candidate = findResource(["connectome_783.sqlite","connectome_783_full.sqlite"], {minSize:100_000_000,maxDepth:18});
      if (!candidate) return response.status(404).json({ available:false, searched:true, error:"NO EXISTING DATABASE FOUND" });
      CONNECTOME_DB=candidate;registerResource("connectome",candidate,{flywire:"v783",fingerprint:fingerprint(candidate)});
    } else registerResource("connectome",CONNECTOME_DB,{flywire:"v783",fingerprint:fingerprint(CONNECTOME_DB)});
    response.json({ ...(await queryConnectome(["status"])), recovered:true, cached:true, path:CONNECTOME_DB });
  } catch (error) { response.status(503).json({ available:false, error:error.message }); }
});

app.get("/connectome/connections", async (request, response) => {
  const pre = String(request.query.pre || "").trim();
  const post = String(request.query.post || "").trim();
  const neuropil = String(request.query.neuropil || "").trim().slice(0, 32);
  const limit = String(Math.min(500, Math.max(1, Number(request.query.limit) || 100)));
  const offset = String(Math.min(10_000_000, Math.max(0, Number(request.query.offset) || 0)));
  if (!pre && !post && !neuropil) return response.status(400).json({ error: "pre, post or neuropil is required" });
  if ((pre && !/^\d+$/.test(pre)) || (post && !/^\d+$/.test(post))) return response.status(400).json({ error: "neuron ids must be integers" });
  try { response.json(await queryConnectome(["connections", "--pre", pre, "--post", post, "--neuropil", neuropil, "--limit", limit, "--offset", offset])); }
  catch (error) { response.status(503).json({ error: error.message }); }
});

app.get("/broker/trading212/status", (_request, response) => response.json(trading212.status()));
app.get("/broker/trading212/test", async (_request, response) => {
  try { response.json(await trading212.testConnection()); }
  catch(error){response.status(503).json({connected:false,error:error.message,...trading212.status()});}
});
app.get("/broker/trading212/account", async (_request, response) => {
  try { response.json({account:await trading212.account(),cash:await trading212.cash(),portfolio:await trading212.portfolio(),readOnly:true}); }
  catch(error){response.status(503).json({error:error.message,...trading212.status()});}
});

let memoryIntegrity={integrity:'NOT_CHECKED',integrityCheckedAt:null},integrityInFlight=null;
let memoryWriteQueue=Promise.resolve();
const memoryReadCache=new Map();
const masterReadWorker=new SqliteReadWorker('memory',MEMORY_DB,PYTHON);
function memoryCommand(command,payload=null){
  if(!MEMORY_ONLINE)return Promise.reject(new Error('MASTER MEMORY OFFLINE: '+MEMORY_DEVICE_LABEL));
  const read=['status','recent','reports','integrity'].includes(command);
  const execute=()=>read&&command!=='integrity'?masterReadWorker.read(command==='status'?'status-fast':command,{maxBytes:command==='recent'?64*1024*1024:12*1024*1024}):runJsonProcess(PYTHON,[MEMORY_SCRIPT,MEMORY_DB,command==='status'?'status-fast':command],{payload,maxBytes:command==='recent'?64*1024*1024:12*1024*1024,timeoutMs:command==='integrity'?600000:['consolidate','record'].includes(command)?120000:60000});
  if(read){
    const cached=memoryReadCache.get(command);
    if(cached?.promise)return cached.promise;
    if(cached&&Date.now()-cached.at<15000)return Promise.resolve(command==='status'?{...cached.value,...memoryIntegrity}:cached.value);
    const promise=execute().then(value=>{memoryReadCache.set(command,{value,at:Date.now()});return command==='status'?{...value,...memoryIntegrity}:value;}).catch(error=>{memoryReadCache.delete(command);throw error;});
    memoryReadCache.set(command,{promise});return promise;
  }
  const result=memoryWriteQueue.then(execute).then(value=>{for(const key of ['status','recent','reports'])memoryReadCache.delete(key);return value;});
  memoryWriteQueue=result.catch(()=>{});return result;
}
function verifyMemoryIntegrity(){
 if(integrityInFlight)return integrityInFlight;
 integrityInFlight=memoryCommand('integrity').then(value=>{memoryIntegrity=value;}).catch(error=>{memoryIntegrity={integrity:'CHECK_FAILED',integrityCheckedAt:new Date().toISOString(),integrityError:error.message};}).finally(()=>{integrityInFlight=null;});
 return integrityInFlight;
}
setTimeout(verifyMemoryIntegrity,10000).unref();
setInterval(verifyMemoryIntegrity,3600000).unref();

app.post("/learning/record", async (request, response) => {
  if(!acceptsMemoryGeneration(memoryTopology.memoryGeneration?.id,request.body))return response.status(409).json({stored:false,error:'MEMORY_GENERATION_CHANGED_RELOAD_REQUIRED'});
  try { response.status(201).json(await memoryCommand("record", request.body)); }
  catch (error) { response.status(503).json({ stored: false, error: error.message }); }
});

app.post("/learning/consolidate", async (_request, response) => {
  try { response.json(await memoryCommand("consolidate")); }
  catch (error) { response.status(503).json({ error: error.message }); }
});

app.post("/learning/recover", async (_request,response)=>{
  if(!MEMORY_ONLINE)return response.status(503).json({ok:false,offline:true,label:MEMORY_DEVICE_LABEL,error:"MASTER MEMORY OFFLINE - persistent learning paused"});
  try{
    if(fs.existsSync(MEMORY_DB)&&fs.statSync(MEMORY_DB).size>0)return response.json({ok:true,reusedInPlace:true,target:MEMORY_DB,label:MEMORY_DEVICE_LABEL});
    await memoryCommand("status");response.json({ok:true,initialized:true,target:MEMORY_DB,label:MEMORY_DEVICE_LABEL});
  }catch(error){response.status(503).json({ok:false,error:error.message});}
});

app.get("/learning/status", async (_request, response) => {
  try { response.json(await memoryCommand("status")); }
  catch (error) { response.status(503).json({ available: false, error: error.message }); }
});

app.get("/learning/recent", async (_request, response) => {
  try { response.json({...await memoryCommand("recent"),memoryGeneration:memoryTopology.memoryGeneration?.id||null}); }
  catch (error) { response.status(503).json({ available: false, error: error.message }); }
});

app.get("/learning/reports", async (_request, response) => {
  try { response.json(await memoryCommand("reports")); }
  catch (error) { response.status(503).json({ available:false, reports:[], error:error.message }); }
});

const resourceOnline={connectome:true,memory:MEMORY_ONLINE,finance:true};
let topologyOnline=Object.fromEntries(Object.keys(memoryTopology.paths).map(k=>[k,true])),availabilityCheckedAt=null,availabilityBusy=false,studyStatusCache=null;
async function refreshResourceAvailability(){
 if(availabilityBusy)return;availabilityBusy=true;
 try{
  const checks=await Promise.all(Object.entries({...memoryTopology.paths,connectome:CONNECTOME_DB}).map(async([role,file])=>{try{await fs.promises.access(file);return [role,true];}catch{return [role,false];}}));
  const online=Object.fromEntries(checks);topologyOnline=Object.fromEntries(Object.keys(memoryTopology.paths).map(k=>[k,online[k]]));
  Object.assign(resourceOnline,{connectome:online.connectome,memory:online.organism,finance:online.finance});availabilityCheckedAt=new Date().toISOString();
  try{studyStatusCache=JSON.parse(await fs.promises.readFile(path.join(memoryTopology.study,'study_status.json'),'utf8'));}catch{}
 }finally{availabilityBusy=false;}
}
setTimeout(refreshResourceAvailability,1000).unref();setInterval(refreshResourceAvailability,15000).unref();
app.get("/resources/status", (_request,response)=>{const registry=loadRegistry();response.json({dataHome:DATA_HOME,availabilityCheckedAt,connectome:{path:CONNECTOME_DB,available:resourceOnline.connectome,cached:Boolean(registry.resources?.connectome?.path)},memory:{path:MEMORY_DB||null,label:MEMORY_DEVICE_LABEL,available:MEMORY_ONLINE&&resourceOnline.memory,persistentLearning:MEMORY_ONLINE},finance:{path:FINANCE_DB,available:resourceOnline.finance,account:'PAPER',separateFromMemory:true},registry});});

const financeReads=new Map();let financeWriteQueue=Promise.resolve();
const financeReadWorker=new SqliteReadWorker('finance',FINANCE_DB,PYTHON);
function financeCommand(command,payload=null,account="PAPER"){
 if(['trade','payment'].includes(command)&&!acceptsPaperSession(memoryTopology.paperSessionId,payload))return Promise.reject(new Error('PAPER_SESSION_CHANGED_RELOAD_REQUIRED'));
 if(command==='trade')payload={...payload,executionOwner:'HELIX'};
 const run=()=>['state','report','reconcile','bundle'].includes(command)?financeReadWorker.read(command,{account}):runJsonProcess(PYTHON,[FINANCE_SCRIPT,FINANCE_DB,command,account],{payload,timeoutMs:60000});
 if(['state','report','reconcile','bundle'].includes(command)){
  const key=command+':'+account;if(!financeReads.has(key))financeReads.set(key,new ReadCache());return financeReads.get(key).read(run);
 }
 const job=financeWriteQueue.then(run).finally(()=>{for(const cache of financeReads.values())cache.invalidate();});financeWriteQueue=job.catch(()=>{});return job;
}
app.get('/finance/bundle',async(_req,res)=>{try{res.json(await financeCommand('bundle'));}catch(e){res.status(503).json({error:String(e.message||e)});}});
app.get('/finance/report',async(_request,response)=>{try{response.json(await financeCommand('report'))}catch(error){response.status(503).json({error:error.message})}});
app.post('/finance/mark',async(request,response)=>{try{response.json(await financeCommand('mark',request.body))}catch(error){response.status(400).json({error:error.message})}});
const memoryConfidence=new MemoryConfidenceService(memoryTopology.paths.aerospace,{consolidation:()=>studyStatusCache});
app.get('/hive/paper-directive',(_request,response)=>response.json(readPaperDirective()));
app.post('/hive/paper-directive',(request,response)=>{try{response.json(writePaperDirective(request.body))}catch(error){response.status(400).json({error:error.message})}});
app.get('/hive/confidence',async(_request,response)=>response.json(await memoryConfidence.read('HELIX')));
app.get('/sevenbee/confidence',async(_request,response)=>response.json(await memoryConfidence.read('SEVENBEE')));
app.post('/hive/decision',async(request,response)=>{try{
  const {proposals,context,options}=request.body||{};
  if(!Array.isArray(proposals)||proposals.length>16000||new Set(proposals.map(p=>p.beeId)).size>1000)throw new Error('Population must be 1..1000; bounded asset proposals required');
  const sevenbee=proposals.length<=7&&proposals.length>0&&proposals.every(p=>/^BEE0[1-7]$/.test(p.beeId));
  const owner=executionOwnerForProposals(proposals);
  response.json(await decideWithMemory(proposals,{...context,executionOwner:owner},options,()=>memoryConfidence.read(owner)));
}catch(error){response.status(400).json({error:error.message})}});
app.get("/finance/state",async(_request,response)=>{try{response.json(await financeCommand("state"))}catch(error){response.status(503).json({available:false,error:error.message})}});
app.get("/finance/reconcile",async(_request,response)=>{try{const result=await financeCommand("reconcile");response.status(result.ok?200:409).json(result)}catch(error){response.status(503).json({ok:false,error:error.message})}});
app.post("/finance/payment",async(request,response)=>{try{response.status(201).json(await financeCommand(request.body?.side?"trade":"payment",request.body))}catch(error){response.status(400).json({stored:false,error:error.message})}});

app.get("/admin/status", (_request, response) => {
  const memory=process.memoryUsage();
  const execution = executionEngine.status(trading212);
  response.json({version:"8.43.0-helixmemo-rct-finance",startedAt,uptimeSeconds:Math.round(process.uptime()),process:{pid:process.pid,node:process.version,rss:memory.rss,heapUsed:memory.heapUsed,heapTotal:memory.heapTotal,cpu:process.cpuUsage()},host:{platform:process.platform,cpuCount:os.cpus().length,totalMemory:os.totalmem(),freeMemory:os.freemem(),loadAverage:os.loadavg()},services:{marketLastGoodAt:lastGoodAt||null,newsItems:newsPool.size,newsFeeds:NEWS_FEEDS.length,newsMode:"DIRECT_RSS",persistentLearning:MEMORY_ONLINE,memoryDeviceLabel:MEMORY_DEVICE_LABEL,financeLedger:true,financeDatabase:FINANCE_DB,memorySuperintendence:true,collectiveMemory:true,europeanMarkets:['IBEX','FTSE','DAX','CAC','EUROSTOXX'],emergentLab:true,multidimensionalUi:true,reactableDimension:true,manifoldEngine:true,acousticAdapter:true,causalCreditAssignment:true,staleQuoteProtection:true,ibex:true,automaticPaperTrading:true,executionLocked:!execution.liveEnabled,operatingMode:execution.operatingMode,trading212:trading212.status()}});
});


// ======================================================
// LAST GOOD MARKET PAYLOAD
// ======================================================

let lastGoodPayload =
  null;

let lastGoodAt =
  0;


// ======================================================
// HELPERS
// ======================================================

function clamp01(
  value
) {

  return Math.min(
    Math.max(
      value,
      0
    ),
    1
  );

}

function quoteMeta(quote) {
  const raw = quote?.regularMarketTime;
  const numeric = Number(raw);
  const parsed = raw instanceof Date ? raw.getTime() : Number.isFinite(numeric) && numeric > 0 ? numeric * (numeric < 10_000_000_000 ? 1000 : 1) : Date.parse(raw || "");
  const quoteTimestamp = Number.isFinite(parsed) ? parsed : 0;
  return {
    quoteTimestamp,
    quoteTime: quoteTimestamp ? new Date(quoteTimestamp).toISOString() : null,
    marketState: String(quote?.marketState || "UNKNOWN").toUpperCase()
  };
}


async function fetchQuoteSafe(
  symbol
) {

  try {

    return await yahooFinance.quote(
      symbol
    );

  } catch (error) {

    console.warn(
      `[market] fallo al pedir ${symbol}:`,
      error.message
    );

    return null;

  }

}

const GLOBAL_RESOURCE_INSTRUMENTS=[
  {id:'CRUDE_OIL',symbol:'CL=F',name:'CRUDE OIL',category:'ENERGY',icon:'OIL',lat:29.76,lon:-95.37,country:'US'},
  {id:'NATURAL_GAS',symbol:'NG=F',name:'NATURAL GAS',category:'ENERGY',icon:'GAS',lat:29.76,lon:-95.37,country:'US'},
  {id:'GOLD',symbol:'GC=F',name:'GOLD',category:'METALS',icon:'AU',lat:46.2,lon:6.14,country:'CH'},
  {id:'SILVER',symbol:'SI=F',name:'SILVER',category:'METALS',icon:'AG',lat:19.43,lon:-99.13,country:'MX'},
  {id:'COPPER',symbol:'HG=F',name:'COPPER',category:'INDUSTRIAL',icon:'CU',lat:-33.45,lon:-70.67,country:'CL'},
  {id:'WHEAT',symbol:'ZW=F',name:'WHEAT',category:'FOOD',icon:'WHT',lat:50.45,lon:30.52,country:'UA'},
  {id:'CORN',symbol:'ZC=F',name:'CORN',category:'FOOD',icon:'CRN',lat:41.88,lon:-87.63,country:'US'},
  {id:'SOY',symbol:'ZS=F',name:'SOYBEANS',category:'FOOD',icon:'SOY',lat:-23.55,lon:-46.63,country:'BR'},
  {id:'COFFEE',symbol:'KC=F',name:'COFFEE',category:'FOOD',icon:'COF',lat:4.71,lon:-74.07,country:'CO'},
  {id:'URANIUM',symbol:'URA',name:'URANIUM',category:'ENERGY',icon:'U',lat:-22.56,lon:17.08,country:'NA'},
  {id:'LITHIUM',symbol:'LIT',name:'LITHIUM',category:'BATTERY',icon:'LI',lat:-23.65,lon:-68.3,country:'CL'},
  {id:'RARE_EARTHS',symbol:'REMX',name:'RARE EARTHS',category:'TECH',icon:'RE',lat:36.8,lon:98.77,country:'CN'},
  {id:'WATER',symbol:'PHO',name:'WATER',category:'WATER',icon:'H2O',lat:39.5,lon:-98.35,country:'US'},
  {id:'TIMBER',symbol:'WOOD',name:'TIMBER',category:'FORESTRY',icon:'WD',lat:56.13,lon:-106.35,country:'CA'},
  {id:'AGRICULTURE',symbol:'DBA',name:'AGRICULTURE BASKET',category:'FOOD',icon:'AGR',lat:48.86,lon:2.35,country:'FR'}
];
let globalResourceCache=null,globalResourceCacheAt=0;

app.get('/global-resources',async(request,response)=>{
  const now=Date.now();if(globalResourceCache&&now-globalResourceCacheAt<12000)return response.json({...globalResourceCache,cached:true});
  const settled=await Promise.allSettled(GLOBAL_RESOURCE_INSTRUMENTS.map(item=>fetchQuoteSafe(item.symbol)));
  const resources=GLOBAL_RESOURCE_INSTRUMENTS.map((item,index)=>{const quote=settled[index].status==='fulfilled'?settled[index].value:null;if(!quote)return null;const price=Number(quote.regularMarketPrice||0),volume=Number(quote.regularMarketVolume||0);return{...item,...quoteMeta(quote),price,change:Number(quote.regularMarketChangePercent||0),volume,capitalFlow:price*volume,currency:quote.currency||null,exchange:quote.fullExchangeName||quote.exchange||null}}).filter(Boolean);
  if(!resources.length&&globalResourceCache)return response.json({...globalResourceCache,cached:true,stale:true});
  if(!resources.length)return response.status(503).json({error:'Global resource quotes unavailable'});
  const totalFlow=resources.reduce((sum,item)=>sum+Math.max(0,item.capitalFlow),0);for(const item of resources)item.concentration=totalFlow>0?item.capitalFlow/totalFlow:0;
  globalResourceCache={provider:'YAHOO_FINANCE',fetchedAt:now,cached:false,resources};globalResourceCacheAt=now;response.json(globalResourceCache);
});


async function fetchDailyCloses(
  symbol,
  days
) {

  const period2 =
    new Date();

  const period1 =
    new Date();

  period1.setDate(
    period1.getDate() -
    days -
    5
  );


  try {

    const rows =
      await yahooFinance.historical(
        symbol,
        {

          period1,

          period2,

          interval:
            "1d"

        }
      );


    return rows
      .filter((row) => Number.isFinite(row.close) && row.date)
      .map((row) => ({ date: new Date(row.date).toISOString().slice(0,10), close: row.close }))
      .sort((a,b) => a.date.localeCompare(b.date));


  } catch (error) {

    console.warn(
      `[market] fallo al pedir histÃ³rico de ${symbol}:`,
      error.message
    );

    return null;

  }

}


function toDailyReturns(
  rows
) {
  const returns = new Map();


  for (
    let i = 1;
    i < rows.length;
    i++
  ) {

    if (rows[i - 1].close !== 0) returns.set(rows[i].date, (rows[i].close - rows[i - 1].close) / rows[i - 1].close);

  }


  return returns;

}


function pearsonCorrelation(
  seriesA,
  seriesB
) {
  const commonDates = [...seriesA.keys()].filter((date) => seriesB.has(date));
  const valuesA = commonDates.map((date) => seriesA.get(date));
  const valuesB = commonDates.map((date) => seriesB.get(date));
  const n = commonDates.length;


  if (
    n < 2
  ) {

    return null;

  }


  const meanA =
    valuesA.reduce(
      (sum, value) =>
        sum + value,
      0
    ) / n;


  const meanB =
    valuesB.reduce(
      (sum, value) =>
        sum + value,
      0
    ) / n;


  let numerator =
    0;

  let denomA =
    0;

  let denomB =
    0;


  for (
    let i = 0;
    i < n;
    i++
  ) {

    const diffA =
      valuesA[i] -
      meanA;

    const diffB =
      valuesB[i] -
      meanB;


    numerator +=
      diffA *
      diffB;

    denomA +=
      diffA *
      diffA;

    denomB +=
      diffB *
      diffB;

  }


  const denominator =
    Math.sqrt(
      denomA *
      denomB
    );


  if (
    denominator === 0
  ) {

    return null;

  }


  return (
    numerator /
    denominator
  );

}


async function computeRealCorrelation() {

  const [
    spyCloses,
    qqqCloses
  ] =
    await Promise.all([

      fetchDailyCloses(
        "SPY",
        HISTORY_WINDOW_DAYS
      ),

      fetchDailyCloses(
        "QQQ",
        HISTORY_WINDOW_DAYS
      )

    ]);


  if (
    !spyCloses ||
    !qqqCloses
  ) {

    return null;

  }


  const correlation =
    pearsonCorrelation(

      toDailyReturns(
        spyCloses
      ),

      toDailyReturns(
        qqqCloses
      )

    );


  if (
    correlation === null
  ) {

    return null;

  }


  return clamp01(
    (correlation + 1) / 2
  );

}


function computeTrend(
  spy
) {

  const price =
    spy?.regularMarketPrice;

  const ma50 =
    spy?.fiftyDayAverage;

  const ma200 =
    spy?.twoHundredDayAverage;


  if (
    !price ||
    !ma50 ||
    !ma200
  ) {

    return 0.5;

  }


  const shortTermUp =
    (
      price -
      ma50
    ) / ma50;


  const longTermUp =
    (
      ma50 -
      ma200
    ) / ma200;


  return clamp01(
    0.5 +
    shortTermUp * 4 +
    longTermUp * 2
  );

}


// ======================================================
// HEALTH
// ======================================================

app.get(
  "/health",
  (
    request,
    response
  ) => {

    response.json({

      status:
        "ok",

      version:
        "8.43.0-helixmemo-rct-finance",

      lastGoodAt:
        lastGoodAt ||
        null

    });

  }
);


// ======================================================
// MARKET
// ======================================================

app.get(
  "/market",
  async (
    request,
    response
  ) => {

    const now =
      Date.now();


    if (
      lastGoodPayload &&
      now -
        lastGoodAt <
        CACHE_TTL_MS
    ) {

      response.json({

        ...lastGoodPayload,

        cached:
          true

      });

      return;

    }


    const symbols = [

      "SPY",
      "QQQ",
      "^VIX",
      "GLD",
      "TLT",
      "BTC-USD",
      "^IBEX",
      "^FTSE",
      "^GDAXI",
      "^FCHI",
      "^STOXX50E"

    ];


    const results =
      await Promise.allSettled(

        symbols.map(
          fetchQuoteSafe
        )

      );


    const [
      spy,
      qqq,
      vix,
      gld,
      tlt,
      btc,
      ibex,
      ftse,
      dax,
      cac,
      eurostoxx
    ] =
      results.map(
        (result) =>

          result.status ===
          "fulfilled"

            ? result.value

            : null
      );


    if (
      !spy ||
      !vix
    ) {

      if (
        lastGoodPayload
      ) {

        response.json({

          ...lastGoodPayload,

          cached:
            true,

          stale:
            true

        });

        return;

      }


      response
        .status(503)
        .json({

          error:
            "No se pudo obtener suficiente informaciÃ³n de mercado de Yahoo Finance todavÃ­a."

        });

      return;

    }


    const correlation =
      (
        await computeRealCorrelation()
      ) ??
      clamp01(
        Math.abs(
          qqq?.regularMarketChangePercent ||
          0
        ) / 5
      );


    const payload = {

      provider: "YAHOO_FINANCE",
      fetchedAt: now,
      cached: false,

      institutionalFlow:
        clamp01(
          Math.abs(
            spy.regularMarketChangePercent ||
            0
          ) / 5
        ),


      sentiment:

        spy.regularMarketPrice >
        spy.fiftyDayAverage

          ? 1

          : 0.2,


      trend:
        computeTrend(
          spy
        ),


      volatility:
        clamp01(
          (
            vix.regularMarketPrice ||
            0
          ) / 40
        ),


      volume:
        clamp01(
          (
            spy.regularMarketVolume ||
            0
          ) / 100000000
        ),


      correlation,


      risk:
        clamp01(
          (
            vix.regularMarketPrice ||
            0
          ) / 50
        ),


      assets: {

        spy: {

          ...quoteMeta(spy),

          price:
            spy.regularMarketPrice ||
            0,

          change:
            spy.regularMarketChangePercent ||
            0

        },


        qqq:

          qqq
            ? {

                ...quoteMeta(qqq),

                price:
                  qqq.regularMarketPrice ||
                  0,

                change:
                  qqq.regularMarketChangePercent ||
                  0

              }

            : null,


        vix: {

          ...quoteMeta(vix),

          price:
            vix.regularMarketPrice ||
            0,

          change:
            vix.regularMarketChangePercent ||
            0

        },


        gld:

          gld
            ? {

                ...quoteMeta(gld),

                price:
                  gld.regularMarketPrice ||
                  0,

                change:
                  gld.regularMarketChangePercent ||
                  0

              }

            : null,


        tlt:

          tlt
            ? {

                ...quoteMeta(tlt),

                price:
                  tlt.regularMarketPrice ||
                  0,

                change:
                  tlt.regularMarketChangePercent ||
                  0

              }

            : null,


        btc:

          btc
            ? {

                ...quoteMeta(btc),

                price:
                  btc.regularMarketPrice ||
                  0,

                change:
                  btc.regularMarketChangePercent ||
                  0

              }

            : null,

        ibex:

          ibex
            ? {
                ...quoteMeta(ibex),
                price: ibex.regularMarketPrice || 0,
                change: ibex.regularMarketChangePercent || 0
              }
            : null,

        ftse: ftse ? {
          ...quoteMeta(ftse), price: ftse.regularMarketPrice || 0,
          change: ftse.regularMarketChangePercent || 0
        } : null,

        dax: dax ? {
          ...quoteMeta(dax), price: dax.regularMarketPrice || 0,
          change: dax.regularMarketChangePercent || 0
        } : null,

        cac: cac ? {
          ...quoteMeta(cac), price: cac.regularMarketPrice || 0,
          change: cac.regularMarketChangePercent || 0
        } : null,

        eurostoxx: eurostoxx ? {
          ...quoteMeta(eurostoxx), price: eurostoxx.regularMarketPrice || 0,
          change: eurostoxx.regularMarketChangePercent || 0
        } : null

      }

    };


    lastGoodPayload =
      payload;

    lastGoodAt =
      now;


    response.json(
      payload
    );

  }
);


// ======================================================
// NEWS RSS â€” DIRECT PUBLISHER REGISTRY
// ======================================================

/*
 * Publisher feeds are requested directly. Google News is deliberately
 * excluded because its anti-automation pages are not a reliable data API.
 * The 1,000 channels belong to the internal divergence engine; they are
 * not represented as 1,000 duplicated web requests.
 */

const DIRECT_NEWS_FEEDS = [
  { source: "BLOOMBERG", url: "https://feeds.bloomberg.com/markets/news.rss", weight: 1.00, country: "US" },
  { source: "BBC", url: "https://feeds.bbci.co.uk/news/world/rss.xml", weight: 0.95, country: "GB" },
  { source: "DW", url: "https://rss.dw.com/rdf/rss-en-all", weight: 0.88, country: "DE" },
  { source: "RTVE", url: "https://www.rtve.es/rss/temas_noticias.xml", weight: 0.86, country: "ES" },
  { source: "RTVE ECONOMIA", url: "https://www.rtve.es/rss/temas_economia.xml", weight: 0.90, country: "ES" },
  { source: "FOX NEWS", url: "https://moxie.foxnews.com/google-publisher/latest.xml", weight: 0.82, country: "US" },
  { source: "CNN", url: "https://rss.cnn.com/rss/edition.rss", weight: 0.84, country: "US" },
  { source: "THE GUARDIAN", url: "https://www.theguardian.com/world/rss", weight: 0.86, country: "GB" },
  { source: "AL JAZEERA", url: "https://www.aljazeera.com/xml/rss/all.xml", weight: 0.87, country: "QA" },
  { source: "NPR", url: "https://feeds.npr.org/1001/rss.xml", weight: 0.82, country: "US" },
  { source: "CBC", url: "https://www.cbc.ca/cmlink/rss-world", weight: 0.82, country: "CA" },
  { source: "ABC AUSTRALIA", url: "https://www.abc.net.au/news/feed/51120/rss.xml", weight: 0.82, country: "AU" },
  { source: "FRANCE 24", url: "https://www.france24.com/en/rss", weight: 0.84, country: "FR" },
  { source: "SKY NEWS", url: "https://feeds.skynews.com/feeds/rss/world.xml", weight: 0.82, country: "GB" },
  { source: "EL PAIS", url: "https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/portada", weight: 0.83, country: "ES" },
  { source: "EURONEWS", url: "https://www.euronews.com/rss?level=theme&name=news", weight: 0.82, country: "EU" }
  ,{ source: "CNBC", url: "https://www.cnbc.com/id/100003114/device/rss/rss.html", weight: 0.90, country: "US" }
  ,{ source: "NASA EARTH", url: "https://www.nasa.gov/earth/feed/", weight: 0.72, country: "US" }
  ,{ source: "IMF", url: "https://www.imf.org/en/News/RSS", weight: 0.94, country: "GLOBAL" }
  ,{ source: "ECB", url: "https://www.ecb.europa.eu/rss/press.html", weight: 0.96, country: "EU" }
  ,{ source: "BANK OF ENGLAND", url: "https://www.bankofengland.co.uk/rss/news", weight: 0.96, country: "GB" }
];

function buildNewsFeedRegistry() {
  const seen = new Set();
  return DIRECT_NEWS_FEEDS.filter((feed) => {
    if (seen.has(feed.url)) return false;
    seen.add(feed.url);
    return true;
  });
}

const NEWS_FEEDS = buildNewsFeedRegistry();
const NEWS_BATCH_SIZE = NEWS_FEEDS.length;
const NEWS_CONCURRENCY = 8;
const NEWS_POOL_MAX = 650;
const NEWS_POOL_TTL_MS = 6 * 60 * 60 * 1000;
const NEWS_REFRESH_MS = 90 * 1000;
let newsFeedCursor = 0;
let newsLastRefreshAt = 0;
const newsPool = new Map();

function sourceWeightFor(source = "", fallback = 0.52) {
  const name = String(source).toUpperCase();
  const tiers = [
    [["BLOOMBERG","FINANCIAL TIMES","REUTERS","ASSOCIATED PRESS","AP NEWS","WSJ","WALL STREET JOURNAL"],1.00],
    [["BBC","DW","RTVE","FRANCE 24","EURONEWS","AL JAZEERA","NPR","CBC","ABC AUSTRALIA"],0.88],
    [["CNN","FOX NEWS","SKY NEWS","THE GUARDIAN","EL PAIS","LE MONDE","DER SPIEGEL","NHK"],0.80],
    [["LOCAL","REGIONAL","BLOG","OPINION"],0.42]
  ];
  for (const [names, weight] of tiers) {
    if (names.some((token) => name.includes(token))) return weight;
  }
  return Math.min(1, Math.max(0.25, Number(fallback) || 0.52));
}

// ======================================================
// HTML ENTITY DECODER
// ======================================================

function decodeHtml(text = "") {
  return text
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim();
}

function stripTags(text = "") {
  return decodeHtml(String(text).replace(/<[^>]+>/g, " ").replace(/\s+/g, " "));
}

// ======================================================
// XML TAG READER
// ======================================================

function readXmlTag(xml, tag) {
  const expression = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, "i");
  const match = xml.match(expression);
  return match ? decodeHtml(match[1]) : "";
}

// ======================================================
// RSS / ATOM PARSER
// ======================================================

function parseRss(xml, feed) {
  const rssItems = xml.match(/<item[\s\S]*?<\/item>/gi) || [];
  const atomItems = rssItems.length ? [] : (xml.match(/<entry[\s\S]*?<\/entry>/gi) || []);
  const blocks = rssItems.length ? rssItems : atomItems;

  return blocks.map((item) => {
    const title = stripTags(readXmlTag(item, "title"));
    let link = stripTags(readXmlTag(item, "link"));
    if (!link) {
      const href = item.match(/<link[^>]+href=["']([^"']+)["']/i);
      link = href ? decodeHtml(href[1]) : "";
    }
    const pubDate = stripTags(readXmlTag(item, "pubDate") || readXmlTag(item, "published") || readXmlTag(item, "updated"));
    const sourceMatch = item.match(/<source([^>]*)>([\s\S]*?)<\/source>/i);
    const itemSource = sourceMatch ? stripTags(sourceMatch[2]) : stripTags(readXmlTag(item, "source"));
    const sourceUrlMatch = sourceMatch?.[1]?.match(/\burl=["']([^"']+)["']/i);
    const sourceUrl = sourceUrlMatch ? decodeHtml(sourceUrlMatch[1]) : "";
    const source = itemSource || feed.source || "RSS";
    return {
      source,
      sourceUrl,
      imageUrl: extractFeedImage(item,feed.url),
      sourceWeight: sourceWeightFor(source, feed.weight),
      feedSource: feed.source,
      feedCountry: feed.country || "GLOBAL",
      title,
      link,
      pubDate
    };
  }).filter((item) => item.title && item.link);
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 7000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function fetchNewsFeed(feed) {
  try {
    const response = await fetchWithTimeout(feed.url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/151 Safari/537.36",
        "Accept": "application/rss+xml, application/atom+xml, application/xml, text/xml"
      }
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return parseRss(await response.text(), feed).slice(0, 18);
  } catch (error) {
    console.warn(`[news] ${feed.source}: ${error.message}`);
    return [];
  }
}

async function mapWithConcurrency(items, limit, worker) {
  const results = new Array(items.length);
  let cursor = 0;
  async function run() {
    while (true) {
      const index = cursor++;
      if (index >= items.length) return;
      results[index] = await worker(items[index]);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, run));
  return results;
}

function normalizedNewsKey(item) {
  return String(item.title || "")
    .toLowerCase()
    .replace(/\s+-\s+[^-]{2,40}$/g, "")
    .replace(/[^a-z0-9Ã¡Ã©Ã­Ã³ÃºÃ¼Ã±Ã Ã¨Ã¬Ã²Ã¹Ã¢ÃªÃ®Ã´Ã»Ã§Ã¤Ã¶ÃŸ\s]/gi, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 180);
}

async function refreshNewsPool() {
  const now = Date.now();
  if (now - newsLastRefreshAt < NEWS_REFRESH_MS && newsPool.size) return;
  newsLastRefreshAt = now;

  const batch = [];
  for (let i = 0; i < NEWS_BATCH_SIZE; i++) {
    batch.push(NEWS_FEEDS[(newsFeedCursor + i) % NEWS_FEEDS.length]);
  }
  newsFeedCursor = (newsFeedCursor + NEWS_BATCH_SIZE) % NEWS_FEEDS.length;

  const results = await mapWithConcurrency(batch, NEWS_CONCURRENCY, fetchNewsFeed);
  for (const item of results.flat()) {
    const normalizedKey = normalizedNewsKey(item);
    if (!normalizedKey) continue;
    const key = `${normalizedKey}|${String(item.source || item.feedSource || "RSS").toLowerCase()}`;
    const existing = newsPool.get(key);
    const publishedAt = Date.parse(item.pubDate || "") || now;
    const candidate = { ...item, publishedAt, seenAt: now };
    if (!existing || publishedAt >= (existing.publishedAt || 0) || item.sourceWeight > (existing.sourceWeight || 0)) {
      newsPool.set(key, candidate);
    }
  }

  for (const [key, item] of newsPool) {
    if (now - (item.seenAt || now) > NEWS_POOL_TTL_MS) newsPool.delete(key);
  }

  if (newsPool.size > NEWS_POOL_MAX) {
    const keep = [...newsPool.entries()]
      .sort((a,b) => (b[1].publishedAt || 0) - (a[1].publishedAt || 0))
      .slice(0, NEWS_POOL_MAX);
    newsPool.clear();
    for (const [key, item] of keep) newsPool.set(key, item);
  }
}


// ======================================================
// NEWS LINK RESOLVER
// ======================================================

function isGoogleNewsUrl(value = "") {
  try {
    const host = new URL(value).hostname.toLowerCase();
    return host === "news.google.com" || host.endsWith(".news.google.com");
  } catch {
    return false;
  }
}

function isSafeHttpUrl(value = "") {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function extractExternalArticleUrl(html = "") {
  const candidates = [];
  const patterns = [
    /<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)["']/ig,
    /<meta[^>]+property=["']og:url["'][^>]+content=["']([^"']+)["']/ig,
    /https?:\/\/[^"'<>\s\\]+/ig
  ];
  for (const pattern of patterns) {
    let match;
    while ((match = pattern.exec(html))) candidates.push(match[1] || match[0]);
  }
  return candidates
    .map((value) => decodeHtml(String(value).replace(/\u0026/g, "&").replace(/\\u003d/g, "=").replace(/\\u0026/g, "&")))
    .find((value) => isSafeHttpUrl(value) && !isGoogleNewsUrl(value) && !/googleusercontent|gstatic|googleapis|youtube\.com|youtu\.be/i.test(value)) || "";
}

app.get("/resolve-news-link", async (request, response) => {
  const rawUrl = String(request.query.url || "");
  const sourceUrl = String(request.query.sourceUrl || "");

  if (!isSafeHttpUrl(rawUrl)) {
    return response.status(400).json({ error: "Invalid URL" });
  }

  if (!isGoogleNewsUrl(rawUrl)) {
    return response.json({ url: rawUrl, resolved: true });
  }

  try {
    const upstream = await fetchWithTimeout(rawUrl, {
      redirect: "follow",
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126 Safari/537.36",
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-GB,en;q=0.9,es;q=0.8"
      }
    }, 9000);

    if (upstream.url && isSafeHttpUrl(upstream.url) && !isGoogleNewsUrl(upstream.url)) {
      return response.json({ url: upstream.url, resolved: true });
    }

    const html = await upstream.text();
    const extracted = extractExternalArticleUrl(html);
    if (extracted) return response.json({ url: extracted, resolved: true });
  } catch (error) {
    console.warn("[resolve-news-link]", error.message);
  }

  if (isSafeHttpUrl(sourceUrl) && !isGoogleNewsUrl(sourceUrl)) {
    return response.json({ url: sourceUrl, resolved: false, fallback: "publisher" });
  }

  return response.json({ url: rawUrl, resolved: false, fallback: "google" });
});

// ======================================================
// NEWS ENDPOINT
// ======================================================

app.get("/news", async (request, response) => {
  try {
    await refreshNewsPool();
    const news = [...newsPool.values()]
      .sort((a,b) => (b.publishedAt || 0) - (a.publishedAt || 0))
      .slice(0, 500);

    response.json({
      news,
      meta: {
        feedRegistrySize: NEWS_FEEDS.length,
        activeBatchSize: NEWS_BATCH_SIZE,
        accumulatedItems: newsPool.size,
        nextFeedCursor: newsFeedCursor
      }
    });
  } catch (error) {
    console.error("[news] error:", error);
    response.status(500).json({ error: error.message });
  }
});

// ======================================================
// SERVER
// ======================================================

const economyPlugin=mountEconomy(app,{dataHome:DATA_HOME,dbPath:process.env.ECONOMY_MEMORY_DB,autoSchedule:process.env.HELIX_MIGRATION_VERIFY!=='1',python:PYTHON,getMarket:()=>lastGoodPayload});
aerospacePlugin=mountAerospace(app,{dataHome:DATA_HOME,dbPath:process.env.AEROSPACE_MEMORY_DB,python:PYTHON,aiReason:async envelope=>{
  const result=await answerSuperinstance({message:`AEROSPACE SUPERMEMORY ANALYSIS\nPurpose: ${envelope?.purpose||'system-analysis'}`,history:[],context:{aerospace:envelope}});
  if(!result)return {provider:'local-context',model:'unconfigured',response:JSON.stringify({status:'AI_NOT_CONFIGURED',envelope})};
  return {provider:result.provider,model:result.model,response:result.answer};
}});
const supermemoryResearch=new SupermemoryResearchService(memoryTopology.paths.aerospace,PYTHON);
const gameDevsPlugin=mountGameDevs(app,{dataHome:DATA_HOME,dbPath:process.env.GAMEDEVS_MEMORY_DB,python:PYTHON,getMarket:()=>lastGoodPayload,getAssetQuote:async asset=>{const quote=await fetchQuoteSafe(asset);return quote?{...quoteMeta(quote),price:quote.regularMarketPrice,provider:'YAHOO_FINANCE',currency:quote.currency}:null;},getEconomyContext:()=>economyPlugin.context(),getSupermemoryContext:()=>supermemoryResearch.read(),getPaperExecutions:projectIds=>runJsonProcess(PYTHON,[path.join(SERVER_DIR,'../plugins/game-devs/financeEvidence.py'),FINANCE_DB],{payload:{projectIds}})});
setInterval(()=>gameDevsPlugin.syncPaper().catch(error=>console.error('[GAME-DEVS PAPER]',error.message)),15000).unref();

let studyBusy=false;
async function studyMemories(){if(studyBusy)throw Error('Study already running');studyBusy=true;try{return await runJsonProcess(PYTHON,[path.join(SERVER_DIR,'learning/study_memories.py'),process.env.HELIX_MEMORY_TOPOLOGY],{timeoutMs:600000,maxBytes:2000000});}finally{studyBusy=false;}}
app.get('/memory/topology',(_req,res)=>{res.json({...memoryTopology,startupMode:process.env.HELIX_MIGRATION_VERIFY==='1'?'MIGRATION_VERIFY':'NORMAL',online:topologyOnline,availabilityCheckedAt,studyStatus:studyStatusCache});});
app.post('/memory/study',async(_req,res)=>{try{res.json(await studyMemories());}catch(e){res.status(503).json({error:e.message,source:'CONSOLIDATION_STUDY'});}});
if(process.env.HELIX_MIGRATION_VERIFY!=='1')setInterval(()=>{if(!studyBusy)studyMemories().catch(e=>console.error('[MEMORY STUDY]',e.message));},300000).unref();

app.listen(
  PORT,
  () => {

    console.log(
      `Servidor de mercado iniciado en puerto ${PORT}`
    );

  }
);
