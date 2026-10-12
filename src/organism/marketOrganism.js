import {closedPaperEvidence} from './closedPaperEvidence.js';
import {preparePaperSessionRestore} from './paperSessionRestore.js';
import {CandleMarketBridge} from './candleMarketBridge.js';
import {refreshConsolidatedLearning} from './refreshConsolidatedLearning.js';
import {mergePublicPretrade} from './marketPretrade.js';
import {GameDevsBridge} from './gameDevsBridge.js';
import {HiveLifecycle} from './hiveLifecycle.js';
import {stepCollectivePaper} from './collectivePaper.js';
import { BRAIN_REGIONS, CONNECTOME_MAP } from "./brainRegistry.js";
import { FeedDivergenceEngine } from "./feedDivergence.js";
import { FinancialEnvironment } from "./financialEnvironment.js";
import { EmergentLab } from "./emergentLab.js";
import { BeePolicy } from "./beePolicy.js";
import { BeeCognitiveSubstrate } from "./beeCognitiveSubstrate.js";
import {FinanceOutbox} from './financeOutbox.js';

const clamp = (v, min = 0, max = 1) => Math.max(min, Math.min(max, Number(v) || 0));
const ASSETS = ["spy", "qqq", "vix", "gld", "tlt", "btc", "ibex", "ftse", "dax", "cac", "eurostoxx"];

export class MarketOrganism {
  constructor({population=1000}={}) {
    this.feeds = new FeedDivergenceEngine(1000);
    this.environment = new FinancialEnvironment();
    this.lab = new EmergentLab();
    this.bee = new BeePolicy({population});
    if(typeof window!=='undefined')this.candleMarket=new CandleMarketBridge(this.bee.technical).start();
    this.gameDevs = new GameDevsBridge(this.bee);
    if(typeof window!=='undefined')this.gameDevs.refresh().catch(()=>{});
    this.hiveLifecycle=new HiveLifecycle();
    this.cognitive = new BeeCognitiveSubstrate();
    this.tick = 0;
    this.memory = [];
    this.state = {
      alive: true, energy: 0.72, reserves: 0.82, hunger: 0.35, stress: 0.2,
      health: 0.88, growth: 0.5, plasticity: 0.55, sleepPressure: 0.12,
      age: 0, regime: "OBSERVING", riskBudget: 0.01,
      operatingMode: "PAPER TRADING", paperTradingEnabled: true, learningCycles: 0, tradingCycles: 0
    };
    this.brain = Object.fromEntries(BRAIN_REGIONS.map((region) => [region.id, 0]));
    this.opportunities = [];
    this.orderIntents = [];
    this.telemetry = { latencyMs: 0, errors: 0, blocked: 0, nodes: BRAIN_REGIONS.length };
    this.connectome = { loaded: false, gains: {}, totals: null };
    this.finance = { available:false, pending:false, lastEventKey:null, error:null };
    this.financeHydrated=typeof window==='undefined';
    try{this.financeOutbox=new FinanceOutbox({storage:typeof window==='undefined'?null:window.localStorage,onState:state=>{this.finance={...this.finance,...state};if(state.state){this.syncFinanceAttribution(state.state);this.mergeFinanceExecutions();}if(state.state?.positions&&Number.isFinite(state.state.cash)){this.lab.cash=state.state.cash;this.lab.positions=Object.fromEntries(state.state.positions.map(p=>[p.asset,p.quantity]));}
      if(state.lastEventKey)for(const pending of this.hiveLifecycle.pending)if(pending.financeEventKey===state.lastEventKey)pending.financeRecorded=true}});}
    catch(error){this.finance.error=String(error.message||error);}
    if(typeof window!=='undefined')this.restoreFinanceState();
    this.vfbFusion = {connected:false,mode:'WAITING',memoryBoundary:'SEPARATE'};
    if(typeof window!=='undefined'){
      refreshConsolidatedLearning(this);
      this.memoryConfidenceTimer=setInterval(()=>refreshConsolidatedLearning(this),30000);
    }
  }

  setConnectome(summary) {
    const maxSynapses = Math.max(...summary.neuropils.map((n) => n.synapses), 1);
    const gains = {};
    for (const [region, prefixes] of Object.entries(CONNECTOME_MAP)) {
      const synapses = summary.neuropils.filter((n) => prefixes.some((p) => n.neuropil === p || n.neuropil.startsWith(`${p}_`))).reduce((sum, n) => sum + n.synapses, 0);
      gains[region] = clamp(Math.log1p(synapses) / Math.log1p(maxSynapses));
    }
    this.connectome = { loaded: true, gains, totals: summary.totals, release: summary.dataset.release };
  }

  ingestNews(news) { return this.feeds.ingest(news); }

  setGlobalResources(payload={}) { this.globalResources={...payload,resources:Array.isArray(payload.resources)?payload.resources.map(item=>({...item})):[]}; }

  setTemperatureContext(payload={}) { this.temperatureContext={temperature:Math.max(0,Math.min(10,Number(payload.temperature)||0)),state:String(payload.state||'CALM'),events:Number(payload.events)||0,updatedAt:Date.now()}; }

  setExecutionState(execution = {}) {
    const confirmedTrade = Boolean(execution.liveEnabled && execution.activeTrade);
    this.state.operatingMode = confirmedTrade ? "LIVE TRADING" : this.state.paperTradingEnabled ? "PAPER TRADING" : "LEARNING";
  }

  setPaperTradingEnabled(enabled) {
    this.state.paperTradingEnabled = Boolean(enabled);
    this.state.operatingMode = this.state.paperTradingEnabled ? "PAPER TRADING" : "LEARNING";
  }

  restorePersistentState(memory = {}) {
    if (!memory?.restored) return false;
    memory = preparePaperSessionRestore(memory, typeof window === 'undefined' ? null : window.__HELIX_PAPER_SESSION);
    const numeric = ["energy", "reserves", "health", "stress"];
    for (const key of numeric) if (Number.isFinite(Number(memory.state?.[key]))) this.state[key] = clamp(memory.state[key]);
    if (memory.state?.regime) this.state.regime = String(memory.state.regime);
    if (memory.brain && typeof memory.brain === "object") {
      for (const key of Object.keys(this.brain)) if (Number.isFinite(Number(memory.brain[key]))) this.brain[key] = clamp(memory.brain[key]);
    }
    const financial=this.financeHydrated?{cash:this.lab.cash,positions:{...this.lab.positions},lastPrices:{...this.lab.lastPrices},equity:this.lab.equity,initialCapital:this.lab.initialCapital}:null;
    this.lab.restore(memory.lab);
    this.hiveLifecycle.restore(memory.lab?.hiveLifecycle||{});
    if(financial)Object.assign(this.lab,financial);
    if (memory.bee) this.bee.restore(memory.bee);
    if (memory.cognitive) this.cognitive.restore(memory.cognitive);
    this.tick = Math.max(this.tick, Number(memory.tick) || 0);
    this.state.age = this.tick;
    this.mergeFinanceExecutions();
    return true;
  }

  step(market = {}) {
    if(typeof window!=='undefined'&&!this.financeHydrated&&!this.financeRestorePending&&Date.now()-Number(this.financeRestoreAt||0)>=15000)this.restoreFinanceState();
    if(typeof window!=='undefined'&&Date.now()-Number(this.pretradeReadAt||0)>=10000)this.refreshMarketPretrade();
    market=mergePublicPretrade(market,this.publicPretrade||{});
    market=mergePublicPretrade(market,{available:true,assets:this.bee.technical.eagleMarketQuotes||{}});
    this.lastMarket = market; // Read-only quote source for the separate paper account.
    const started = performance.now();
    this.tick += 1;
    const feed = this.feeds.snapshot;
    const senses = this.environment.observe(market, feed);
    const assetChanges = Object.fromEntries([...new Set([...ASSETS,...Object.keys(market.assets||{})])].map((key) => [key, clamp((market.assets?.[key]?.change || 0) / 5, -1, 1)]));
    const breadth = ASSETS.reduce((sum, key) => sum + assetChanges[key], 0) / ASSETS.length;
    const volatility = clamp(market.volatility);
    const risk = clamp(market.risk);
    const flow = clamp(market.institutionalFlow);
    const trend = clamp(market.trend);
    const sentiment = clamp(market.sentiment);
    const correlation = clamp(market.correlation);
    const volume = clamp(market.volume);

    this.brain.OL = clamp(0.35 * Math.abs(breadth) + 0.25 * volume + 0.2 * volatility + 0.2 * senses.vision);
    this.brain.AL = clamp(0.35 * feed.divergence + 0.25 * feed.shock + 0.2 * Math.abs(feed.consensus - 0.5) * 2 + 0.2 * (feed.pathways?.AL || 0));
    this.brain.AMMC = clamp(0.6 * volatility + 0.4 * feed.shock);
    this.brain.MB = clamp(0.45 * this.state.plasticity + 0.3 * correlation + 0.25 * (1 - feed.divergence));
    this.brain.LH = clamp(0.35 * risk + 0.25 * volatility + 0.2 * feed.shock + 0.2 * (feed.urgency || 0));
    this.brain.AN = clamp(0.5 * trend + 0.3 * volume + 0.2 * Math.abs(breadth));
    this.brain.CCP = clamp(0.45 * flow + 0.3 * sentiment + 0.25 * (1 - volatility));
    this.brain.CRE = clamp(0.4 * correlation + 0.25 * ((breadth + 1) / 2) + 0.15 * volume + 0.2 * feed.divergence);
    this.brain.IB = clamp((this.brain.AN + this.brain.CCP + this.brain.CRE) / 3);
    this.brain.INP = clamp(0.35 * this.brain.AN + 0.35 * this.brain.CCP + 0.3 * this.brain.CRE);
    this.brain.SMP = clamp(0.4 * flow + 0.3 * trend + 0.3 * (1 - risk));
    this.brain.SLP = clamp(0.45 * correlation + 0.35 * feed.divergence + 0.2 * sentiment);
    this.brain.PB = clamp(0.55 * trend + 0.45 * ((breadth + 1) / 2));
    this.brain.EB = clamp(0.6 * trend + 0.4 * correlation);
    this.brain.FB = clamp(0.45 * risk + 0.3 * volatility + 0.25 * this.state.sleepPressure);
    this.brain.CX = clamp(0.25 * this.brain.PB + 0.25 * this.brain.EB + 0.25 * this.brain.FB + 0.25 * this.brain.INP);
    this.brain.NO = clamp(this.brain.CX * (1 - risk));
    this.brain.SEZ = clamp(this.state.hunger * this.brain.INP * (1 - this.state.stress));
    this.brain.DN = clamp(this.brain.CX * this.brain.SEZ * this.state.health);
    this.brain.ANEU = clamp(0.5 * this.state.health + 0.5 * this.state.reserves);

    if (this.connectome.loaded) {
      for (const region of Object.keys(this.brain)) {
        const structuralGain = this.connectome.gains[region] ?? 0.5;
        this.brain[region] = clamp(this.brain[region] * (0.75 + structuralGain * 0.5));
      }
    }

    this.state.stress = clamp(0.45 * risk + 0.25 * volatility + 0.2 * feed.shock + 0.1 * feed.divergence);
    this.state.energy = clamp(this.state.energy - 0.002 - this.state.stress * 0.004 + this.state.reserves * 0.002);
    this.state.hunger = clamp(1 - this.state.energy);
    this.state.health = clamp(0.55 * this.state.health + 0.25 * (1 - this.state.stress) + 0.2 * this.state.reserves);
    this.state.growth = clamp(0.5 * this.state.growth + 0.3 * this.brain.MB + 0.2 * this.state.health);
    this.state.plasticity = clamp(0.45 * this.state.plasticity + 0.35 * feed.divergence + 0.2 * this.brain.MB);
    this.state.sleepPressure = clamp(this.state.sleepPressure + 0.001 + this.state.stress * 0.002);
    this.state.age = this.tick;
    if (this.state.operatingMode.includes("TRADING")) this.state.tradingCycles += 1;
    this.state.regime = this.state.stress > 0.68 ? "DEFENCE" : this.brain.DN > 0.28 ? "FORAGING" : "OBSERVING";

    this.opportunities = [...new Set([...ASSETS,...Object.keys(market.assets||{})])].map((asset) => {
      const move = assetChanges[asset];
      const defensive = ["vix", "gld", "tlt"].includes(asset);
      const environmentalBias = defensive ? this.state.stress : 1 - this.state.stress;
      const shortScore = clamp(0.5 + move * 0.25 + (feed.consensus - 0.5) * 0.2 + (environmentalBias - 0.5) * 0.2);
      const longScore = clamp(0.5 + (trend - 0.5) * 0.3 + (flow - 0.5) * 0.25 + (this.state.growth - 0.5) * 0.2 - risk * 0.15);
      const confidence = clamp(Math.max(Math.abs(shortScore - 0.5), Math.abs(longScore - 0.5)) * 2 * (1 - feed.divergence * 0.35));
      return { asset: asset.toUpperCase(), shortScore, longScore, confidence, risk: clamp(risk + volatility * 0.35), evidence: ["price", "feeds", "brain", "homeostasis"] };
    }).sort((a, b) => b.confidence - a.confidence);

    // V8.23 BETA: honeybee-derived cognitive layer modifies policy scores without altering FlyWire topology.
    this.opportunities = this.cognitive.apply(this.opportunities, market, feed, this.state).sort((a,b)=>b.confidence-a.confidence);

    this.bee.cash=this.lab.cash;this.bee.positions={...this.lab.positions};
    const signalStarted=performance.now();
    this.bee.learn({ ...this.snapshot(), lab:this.labState });
    const signalFinished=performance.now();
    if(typeof window!=='undefined'&&!this.gameDevsRefreshPending&&Date.now()-Number(this.gameDevsLastRefresh||0)>=15000){this.gameDevsRefreshPending=true;this.gameDevsLastRefresh=Date.now();this.gameDevs.refresh().catch(()=>{}).finally(()=>this.gameDevsRefreshPending=false);}
    this.gameDevs.applyProposals();
    const allocationStarted=performance.now();
    stepCollectivePaper(this,market);
    const allocationFinished=performance.now();
    if(this.tick%10===0){this.refreshVfbFusion();if(typeof window!=='undefined')this.refreshFinancialRisk().catch(error=>console.error('FINANCE RISK:',error.message));}
    this.state.learningCycles = Math.max(this.state.learningCycles, Number(this.bee.learningCycles)||0);
    this.state.reserves=clamp(.8*this.state.reserves+.2*(this.labState.equity/100));
    this.state.stress=clamp(this.state.stress+this.labState.drawdown*.25-Math.max(0,this.labState.reward)*.1);
    this.telemetry.blocked += this.orderIntents.filter((order) => order.status === "BLOCKED").length;
    this.telemetry.latencyMs = performance.now() - started;
    this.telemetry.pipeline={dataAndFeaturesMs:signalStarted-started,signalsAndProposalsMs:signalFinished-signalStarted,allocationAndPositionsMs:allocationFinished-allocationStarted,synchronousCycleMs:this.telemetry.latencyMs,financeCommitMs:this.financeOutbox?.lastCommitLatencyMs??null,proposalsGenerated:this.bee.proposals?.length||0,actionsInCycle:this.labState?.executedActions?.length||0,pendingLedger:this.financeOutbox?.queue.length||0};
    this.memory.push({ tick: this.tick, state: { ...this.state }, feed: { ...feed } });
    if (this.memory.length > 256) this.memory.shift();
    return this.snapshot();
  }

  connectHivePaper(hiveOrder){
    // Compatibility view: only Paper/Finance own accounts; never allocate money to bees here.
    const chosen=this.labState?.chosen;
    if(hiveOrder){const executed=chosen?.beeOrderId===hiveOrder.id&&chosen.status==='PAPER_EXECUTED'&&Number(chosen.quantity)>0;
      Object.assign(hiveOrder,{quantity:executed?chosen.quantity:0,status:executed?'PAPER_EXECUTED':'OBSERVED',paperConnected:executed,labActionId:executed?chosen.id:null});}
    this.bee.initialCapital=this.lab.initialCapital;this.bee.cash=this.lab.cash;this.bee.positions={...this.lab.positions};
  }

  persistPaperFinance(hiveOrder,chosen=this.labState?.chosen){
    if(!this.financeOutbox)return;
    if(!chosen||!['BUY','SELL'].includes(chosen.action)||Number(chosen.quantity)<=0){this.financeOutbox.drain().catch(error=>console.error('FINANCE LEDGER ERROR:',error));return;}
    const eventKey=chosen.executionId?`PAPER:${chosen.executionId}`:`PAPER:${chosen.id}:${chosen.asset}:${chosen.action}:${chosen.quoteTime}`;
    chosen.financeEventKey=eventKey;
    if(this.finance.lastEventKey===eventKey)return;
    const payload={event_key:eventKey,timestamp:new Date().toISOString(),cycle_id:String(this.tick),bee_ids:chosen.beeIds||hiveOrder?.beeIds||[],bee_weights:chosen.attributionWeights||null,strategy_id:chosen.strategyId||hiveOrder?.strategyId||'',asset:chosen.asset,side:chosen.action,quantity:Number(chosen.quantity),price:Number(chosen.price),fees:Number(chosen.fee||0),spread_cost:Number(chosen.spreadCost||0),slippage_cost:Number(chosen.slippageCost||0),other_cost:Number(chosen.otherCost||0),execution:chosen,initial_capital:100,source:chosen.provenance?.decisionSources?.length&&chosen.provenance.decisionSources.every(s=>s==='strategy-project')?'HELIX_STRATEGY_PROJECTS':'EMERGENT_LAB_RCT',paper_or_live:'PAPER',description:`${chosen.scenario||'MARKET'} · ${chosen.chord||(chosen.provenance?.decisionSources?.includes('strategy-project')?'PROJECT_SIGNAL':'RCT')} · ${chosen.decisionSource||'HIVE'}`};
    if(typeof window!=='undefined')payload.paper_session=window.__HELIX_PAPER_SESSION;
    try{this.financeOutbox.enqueue(payload).catch(error=>console.error('FINANCE LEDGER ERROR:',error));}
    catch(error){this.finance.error=String(error.message||error);console.error('FINANCE OUTBOX ERROR:',error);}
  }

  async restoreFinanceState(){
    if(this.financeRestorePending)return;
    this.financeRestorePending=true;this.financeRestoreAt=Date.now();
    try{
      if(!this.financeOutbox)throw new Error('Finance outbox unavailable');
      await this.financeOutbox.drain();
      const response=await fetch('http://127.0.0.1:3001/finance/state',{signal:AbortSignal.timeout(65000)}),data=await response.json();
      if(!response.ok||!Number.isFinite(data.cash)||!Array.isArray(data.positions))throw new Error(data.error||'Invalid persistent finance state');
      Object.assign(this.lab,{cash:data.cash,initialCapital:data.initial_capital,equity:data.portfolio_value,previousEquity:data.portfolio_value,positions:Object.fromEntries(data.positions.map(p=>[p.asset,p.quantity])),lastPrices:Object.fromEntries(data.positions.map(p=>[p.asset,p.mark_price||p.average_entry]))});
      await this.refreshFinancialRisk();
      this.finance={...this.finance,available:true,state:data,error:null};this.financeHydrated=true;this.mergeFinanceExecutions();
    }catch(error){this.finance.error=String(error.message||error);console.error('FINANCE RESTORE ERROR:',error);}
    finally{this.financeRestorePending=false;}
  }

  syncFinanceAttribution(state){
    this.bee.realizedPnl=Number(state.realized_pnl||0);
    const records=new Map((state.bee_accounting||[]).map(row=>[row.bee_id,row]));
    for(const bee of this.bee.bees)bee.finance=records.get(bee.id)||{source:'FINANCE',realized_pnl:0,number_of_trades:0,fees:0};
  }

  mergeFinanceExecutions(){
    if(this.finance.state)this.syncFinanceAttribution(this.finance.state);
    for(const action of this.finance.state?.executions||[]){
      const closure=closedPaperEvidence(action);if(closure&&!this.bee.learningTrace.some(t=>t.evidenceId===closure.evidenceId))this.bee.learningTrace=[...this.bee.learningTrace,closure].slice(-500);
      if(!action.executionId||!(action.quantity>0))continue;
      this.lab.lastDecisionQuoteTime[action.asset]=Math.max(Number(this.lab.lastDecisionQuoteTime[action.asset]||0),Number(action.quoteTime||0));
      this.lab.actionSequence=Math.max(this.lab.actionSequence,Number(action.id||0));
      if(this.hiveLifecycle.completed.has(action.executionId)||this.lab.actions.some(a=>a.executionId===action.executionId))continue;
      const pending=this.hiveLifecycle.pending.find(a=>a.executionId===action.executionId);
      if(pending)pending.financeRecorded=true;else this.hiveLifecycle.pending.push({...action});
    }
  }

  async refreshFinancialRisk(){
    if(this.financeRiskPending)return;this.financeRiskPending=true;
    refreshConsolidatedLearning(this);
    try{
      const quotes={};for(const [asset,q] of Object.entries(this.lastMarket?.assets||{})){const timestamp=Date.parse(q.quoteTime||'')||Number(q.quoteTimestamp)||0;if(Number(this.finance.state?.positions?.find(p=>p.asset===asset.toUpperCase())?.quantity)>0&&q.price>0&&timestamp>0&&Date.now()-timestamp<900000)quotes[asset.toUpperCase()]={price:Number(q.price),timestamp};}
      if(Object.keys(quotes).length){const mark=await fetch('http://127.0.0.1:3001/finance/mark',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({quotes}),signal:AbortSignal.timeout(65000)});if(!mark.ok)throw new Error('Finance valuation failed');}
      const response=await fetch('http://127.0.0.1:3001/finance/bundle',{signal:AbortSignal.timeout(65000)});
      const {report,reconcile,state:financeState}=await response.json();
      if(!response.ok||!reconcile?.ok||!Number.isFinite(report?.risk?.periodLoss)||!Number.isFinite(financeState?.cash))throw new Error('Finance reconciliation or risk report unavailable');
      this.finance.state=financeState;this.mergeFinanceExecutions();this.finance.periodLoss=report.risk.periodLoss;this.finance.riskReadAt=Date.now();this.finance.error=null;
    }catch(error){this.finance.error=String(error.message||error);throw error;}finally{this.financeRiskPending=false;}
  }

  async refreshMarketPretrade(){
    if(this.pretradePending)return;
    this.pretradePending=true;this.pretradeReadAt=Date.now();
    try{const response=await fetch('http://127.0.0.1:3001/market/pretrade',{signal:AbortSignal.timeout(15000)});const body=await response.json();if(!response.ok)throw Error(body.error||'Public pretrade unavailable');this.publicPretrade=body;}
    catch(error){this.publicPretrade={available:false,assets:{},error:String(error.message||error)};}
    finally{this.pretradePending=false;}
  }

  refreshVfbFusion(){
    if(this.vfbFusionPending)return;this.vfbFusionPending=true;
    fetch('http://127.0.0.1:3001/vfb/fusion',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({helixVfbScore:clamp((this.brain.DN??.5)*2-1,-1,1),confidence:clamp(this.labState?.chosen?.confidence||0)})})
      .then(async response=>{const body=await response.json();if(!response.ok)throw new Error(body.error||String(response.status));this.vfbFusion=body;})
      .catch(error=>{this.vfbFusion={connected:false,mode:'NEUTRAL_HELIX_ONLY',memoryBoundary:'SEPARATE',error:String(error?.message||error)}})
      .finally(()=>{this.vfbFusionPending=false});
  }

  snapshot() {
    const bee=this.bee.snapshot(),lab=this.labState?{...this.labState,paperSessionId:typeof window==='undefined'?null:window.__HELIX_PAPER_SESSION}:null,globalResources=this.globalResources||null;
    const connections={tick:this.tick,currency:'GBP',initialCapital:100,paperHive:Boolean(lab&&Number(lab.cash)===Number(bee.cash)),resourceHive:Boolean(globalResources),rctPaper:Boolean(bee.rctBehavior&&lab),memoryPaper:Boolean(bee.learningTrace&&lab),pipeline:'PROPOSALS ? AGGREGATION ? RCT ? PRETRADE ? PAPER ? FINANCE ? LEARNING',legacyPipeline:'MARKET → GLOBAL RESOURCES → RHYTHM → RCT → HIVE → PAPER → MEMORY → SUPERINSTANCE'};
    return { strategyLab:this.strategyLab?.summary?.()||null,devsResearch:this.bee.supermemoryResearch||null,homeostasis:{node:'EXISTING_HOMEOSTASIS',authority:'EXISTING_REGULATION',externalBrain:this.vfbFusion.externalBrain||{connected:false,access:'READ_ONLY',source:'VFBquery'},routing:this.vfbFusion.externalBrain?.connected?'EXTERNAL_STRUCTURAL_REFERENCE':'LOCAL_FALLBACK',formulaChanged:false},executionMode:'PAPER',confidenceCalibration:this.confidenceCalibration||null, economy:this.economyContext?{enabled:true,source:'economy',readOnly:true,timestamp:this.economyContext.world.timestamp,regime:this.economyContext.world.regime,temperature:this.economyContext.world.temperature,coverage:this.economyContext.world.coverage,outputs:this.economyContext.world.outputs}: {enabled:false}, tick: this.tick, state: this.state, brain: this.brain, connectome: this.connectome, environment: this.environment.last, market: this.lastMarket||{}, globalResources, lab, bee, finance:{...this.finance}, vfbFusion:{...this.vfbFusion}, connections, cognitive:this.cognitive.snapshot(), feeds: this.feeds.snapshot, opportunities: this.opportunities, orders: this.orderIntents, telemetry: this.telemetry };
  }
}
