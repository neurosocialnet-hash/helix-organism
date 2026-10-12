import {assetIdentityMarkup,assetIconMarkup} from './assetIdentity.js';
import {PluginPortfolio} from './pluginPortfolio.js';
import {fetchFinanceSnapshot} from './financeSnapshot.js';
import {resolveSuperInstanceDirective} from './superInstanceDirective.js';
import {mountSectorUI} from './sectorUI.js';
import {NeurotransmitterPanel} from './neurotransmitterPanel.js';
import {mountEagleEyePanel} from './eagleEyePanel.js';
import {mountEconomyPanel} from './economyPanel.js';
import {mountGameDevsPanel} from './gameDevsPanel.js';
import {mountDevAssetsPanel} from './devAssetsPanel.js';
import { radialGradient } from "./canvasSafety.js";
import { BRAIN_REGIONS, LAYERS } from "./brainRegistry.js";
import { MultidimensionalView } from "./multidimensionalView.js";
import { NestedStateView } from "./nestedStateView.js";
import { MorphogenicBrainView } from "./advancedVisuals.js";
import { PaperTradingView } from "./paperTradingView.js";
import { OperationalEqualizer } from "./operationalEqualizer.js";

const OPERATIONAL_ORB_STYLE = Object.freeze({
  sensitivity: 1.9,
  jagged: true,
  radialSpikeGradient: true
});
import { ReactableFlowView } from "./reactableFlowView.js";
import { DependencyDiagram } from "./dependencyDiagram.js";
import { ConnectomeLifeCycle } from "./connectomeLifeCycle.js";
import { HiveView } from "./hiveView.js";
import { SuperInstance } from "./superInstance.js";
import { BeeActivityView } from "./beeActivityView.js";
import { InspectorWindows } from "./inspectorWindows.js";
import { MemorySuperintendence } from "./memorySuperintendence.js";

const pct = (v) => v!=null&&v!==''&&Number.isFinite(Number(v))?`${Math.round(Number(v)*100)}%`:'N/A';
const score = (v) => v!=null&&v!==''&&Number.isFinite(Number(v))?Number(v).toFixed(3):'N/A';

export class OrganismDashboard {
  constructor(organism) {
    this.organism = organism;
    this.memorySuperintendence = new MemorySuperintendence();
    this.inspectors = new InspectorWindows('superinstance');
    this.learningRestored = false;
    this.views = {};
    this.root = document.createElement("div");
    this.root.className = "bio-root";
    document.body.appendChild(this.root);
    for (const name of ["market", "brain", "connectome", "full-connectome", "organism", "life", "memory", "lab", "multidimensional", "systems", "admin", "opportunities", "autotrade", "hive", "superinstance", "gamedevs", "economy", "eagle-eye", "portfolio", "dev-assets"]) {
      const view = document.createElement("section");
      view.className = `bio-view bio-${name}`;
      view.dataset.bioView = name;
      this.root.appendChild(view);
      this.views[name] = view;
    }
    this.views.market.innerHTML = `<div class="process-grid"><article class="bio-card process-window"><h2>MARKET INGEST PROCESS</h2><canvas class="process-orb" id="marketIngestOrb"></canvas><pre id="marketIngestLog"></pre></article><article class="bio-card process-window"><h2>ORGANISM DECISION PROCESS</h2><canvas class="process-orb" id="marketDecisionOrb"></canvas><pre id="marketDecisionLog"></pre></article><article class="bio-card process-window"><h2>MEMORY / EXECUTION PROCESS</h2><canvas class="process-orb" id="marketMemoryOrb"></canvas><pre id="marketMemoryLog"></pre></article></div>`;
    this.views.market.querySelectorAll(".process-window").forEach((card,index)=>card.insertAdjacentHTML("beforeend",`<h2 class="dependency-title">MODULE DEPENDENCIES</h2><canvas class="dependency-diagram" data-dependency="${["INGEST","DECISION","MEMORY"][index]}"></canvas>`));
    this.views.brain.innerHTML = `<span id="brainNodeCount" class="bio-note">SWC LOADING</span><div class="brain-evolution-layout"><section class="bio-card morphogenic-stage"><h2>MORPHOGENIC BRAIN · LEARNING-DERIVED GROWTH</h2><canvas id="morphBrainCanvas"></canvas><p class="bio-note">DRAG TO MOVE · WHEEL TO SCALE · morphology changes only after consolidated learning.</p></section><aside class="bio-card functional-wheel"><h2>FUNCTIONAL TRANSCRIPTION · INTERPRETED STATE</h2><div id="functionalStateList" class="functional-state-list"></div><div id="functionalStateNarrative" class="functional-state-narrative"></div><div id="brainRegions" class="region-list compact"></div></aside></div>`;
    this.views.connectome.innerHTML = `<div class="pharma-grid connectome-pharma"><section class="bio-card pharma-card connectome-status-card"><div class="pharma-code">CN-783 · STRUCTURAL INDEX</div><h2>CONNECTOME STATUS</h2><div id="connectomeTotals"></div></section><section class="bio-card pharma-card nt-dashboard-card"><div class="pharma-code">NT · REGULACIÓN Y PERFIL ESTRUCTURAL</div><h2>NEUROTRANSMISORES</h2><div id="connectomeNt"></div></section><section class="bio-card pharma-card creature-insight-card"><div class="pharma-code">CI-TRACE · COMPUTATIONAL INTERPRETATION</div><h2>CREATURE INSIGHT</h2><p id="creatureInsight">WAITING FOR CONNECTOME LOADâ€¦</p><p class="bio-note">TRACEABLE COMPUTATIONAL-STATE DESCRIPTION · NOT A PSYCHOLOGICAL ASSESSMENT.</p></section></div>`;
    this.neurotransmitterPanel=new NeurotransmitterPanel(this.views.connectome.querySelector('#connectomeNt'));
    this.views["full-connectome"].innerHTML = `<div class="bio-grid full-connectome-layout"><div class="bio-card full-toolbar"><h2>FULL CONNECTOME · FLYWIRE v783</h2><div id="fullConnectomeStatus" class="connectome-status">CHECKING LOCAL DATABASEâ€¦</div><span id="recoverConnectome" class="connectome-auto">AUTO-LOCATE · ENABLED</span><form id="connectomeSearch"><label>PRE NEURON<input name="pre" inputmode="numeric" placeholder="root id"></label><label>POST NEURON<input name="post" inputmode="numeric" placeholder="root id"></label><label>NEUROPIL<input name="neuropil" placeholder="e.g. ME_R"></label><label>LIMIT<input name="limit" type="number" min="1" max="500" value="100"></label><button>QUERY CIRCUIT</button></form></div><div class="bio-card wide"><h2>CONNECTION EXPLORER</h2><p class="bio-note">Biological weights remain immutable. Financial activation is shown as a separate functional layer.</p><div id="connectomeResults" class="connectome-results"><div class="connectome-empty">Select a neuron or neuropil. At most 500 strongest matching connections are rendered per request.</div></div></div><div class="bio-card"><h2>FUNCTIONAL ASSIGNMENTS</h2><div id="functionalAssignments" class="assignment-list"></div></div><div class="bio-card"><h2>DATA PROVENANCE</h2><dl><dt>BIOLOGICAL DATA</dt><dd>FlyWire v783</dd><dt>FUNCTIONAL MAPPING</dt><dd>Market translation layer</dd><dt>LEARNED WEIGHT</dt><dd>Separated / reversible</dd><dt>EXECUTION</dt><dd>LOCKED</dd></dl></div></div>`;
    this.views.organism.innerHTML = `<div class="bio-grid"><div class="bio-card"><h2>HOMEOSTASIS</h2><div id="organismVitals" class="vital-grid"></div></div><div class="bio-card"><h2>BEHAVIOURAL STATE · OPERATIONAL NOISE</h2><div id="organismBehaviour"><canvas id="organismEqualizer" class="organism-equalizer"></canvas><div id="organismBehaviourMeta"></div><p class="bio-note">The moving circle translates processing latency, feed divergence, stress and pending operations to a 0â€“7 visual noise scale. It does not use the microphone or represent physical sound.</p></div></div><div class="bio-card wide"><h2>CONNECTOME LIFE CYCLE · FLYWIRE v783</h2><canvas id="organismLife" class="connectome-life-cycle" aria-label="Connectome-derived functional life cycle"></canvas><p class="bio-note">Circle size reflects regional structural gain from the loaded connectome summary; rim intensity reflects current functional activation. Travelling signals show the operational cycle, not individual propagation across every synapse.</p></div></div>`;
    this.views.life.innerHTML = `<div class="bio-grid"><div class="bio-card"><h2>OPERATING STATE</h2><div id="lifeMode" class="life-mode">LEARNING</div><p>When no confirmed broker execution is active, the organism continues sensing, updating memory and learning. TRADING is reserved for a confirmed live execution interval.</p></div><div class="bio-card"><h2>FINANCIAL BODY</h2><div id="lifeBody"></div></div><div class="bio-card wide"><h2>EXPERIMENT BOUNDARY</h2><dl><dt>CONNECTOME DATA</dt><dd>FULL GRAPH AVAILABLE</dd><dt>ACTIVE MODEL</dt><dd>REGIONAL FUNCTIONAL TRANSCRIPTION</dd><dt>ALL 138,639 NEURONS FIRING</dt><dd>NOT YET IMPLEMENTED</dd><dt>LIVE ORDERS</dt><dd>LOCKED</dd></dl></div></div>`;
    this.views.memory.innerHTML = `<div class="pharma-grid memory-pharma"><section class="bio-card pharma-card"><div class="pharma-code">MEM-CORE · PERSISTENT HISTORICAL STORE</div><h2>PERSISTENT MEMORY</h2><div id="memoryStatus">INITIALISING SQLITEâ€¦</div></section><section class="bio-card pharma-card"><div class="pharma-code">MEM-CYCLE · CONSOLIDATION CONTROL</div><h2>CONSOLIDATION / CYCLES</h2><div id="memoryConsolidation"></div><button type="button" id="consolidateMemory" class="page-button">CONSOLIDATE NOW</button></section><section class="bio-card pharma-card pharma-wide memory-contract"><div class="pharma-code">MEM-CONTRACT · CAUSAL LEARNING</div><h2>LEARNING CONTRACT</h2><p>OBSERVATION → INTERNAL STATE → BEE DECISION → PAPER EXECUTION → RESULT → REWARD → PREDICTION ERROR → LOCAL SYNAPTIC ΔW → MEMORY SAVED. HISTORICAL MEMORY IS RETAINED ACROSS RESTARTS AND DISTRIBUTED ACROSS INDIVIDUAL BEES WITHOUT FORCING IDENTICAL AGENT STATES.</p></section><section class="bio-card pharma-card pharma-wide memory-reports"><div class="pharma-code">MEM-TRACE · CONSECUTIVE CAUSAL RECORDS</div><h2>CONSECUTIVE CYCLE REPORTS</h2><div id="memoryReports">WAITING FOR REPORTSâ€¦</div></section></div>`;
    this.views.lab.innerHTML = `<div class="bio-grid"><div class="bio-card"><h2>EMERGENT ACTION</h2><div id="labAction"></div></div><div class="bio-card"><h2>PAPER BODY</h2><div id="labBody"></div></div><div class="bio-card wide"><h2>CONTROL GROUPS</h2><div id="labBenchmarks"></div><p>Identical starting capital. CASH is inert, BUY & HOLD follows SPY, RANDOM uses the same market observations with random direction. Results are experimental and never reach the broker.</p></div></div>`;
    this.views.multidimensional.innerHTML = `<nav class="dimension-tabs" aria-label="Multidimensional views"><button class="dimension-tab active" data-dimension="neon">MULTIDIMENSIONAL / V8.12</button><button class="dimension-tab" data-dimension="nested">01 · NESTED STATE</button><button class="dimension-tab" data-dimension="reactable">02 · REACTABLE FLOW</button><button class="dimension-tab" data-dimension="bee-activity">03 · BEE ACTIVITY</button><button class="dimension-tab" data-dimension="bee-activity-expanded">04 · EXPANDED MAP</button><button class="dimension-tab bee-layer-toggle" id="beeLayerToggle" type="button">BEE LAYER · OFF</button><button class="dimension-tab" data-dimension="all">ALL DIMENSIONS</button></nav><div class="dimension-deck" data-dimension-mode="neon"><section class="dimension-pane dimension-neon"></section><section class="dimension-pane dimension-nested"><div class="bio-grid multidimensional-layout"><div class="bio-card multidimensional-stage"><h2>NESTED MARKET ORGANISM · LIVE STATE SPACE</h2><canvas id="multiCanvas" aria-label="Interactive nested multidimensional market organism"></canvas><div class="multi-hint">DRAG: FULL ROTATION · WHEEL: ZOOM · DOUBLE CLICK: RESET</div></div><aside class="bio-card multidimensional-panel"><h2>STATE VECTOR</h2><div id="multiHud"></div><h2 class="multi-section">DISPLAY LAYERS</h2><div class="multi-layers"><label><input type="checkbox" data-multi-layer="outer" checked> OUTER MARKET SPHERE</label><label><input type="checkbox" data-multi-layer="inner" checked> INNER ORGANISM SPHERE</label><label><input type="checkbox" data-multi-layer="links" checked> TRANSMISSION LINKS</label><label><input type="checkbox" data-multi-layer="pulses" checked> SIGNAL PULSES</label><label><input type="checkbox" data-multi-layer="nodes" checked> MARKET NODES</label></div><button type="button" id="multiReset" class="page-button multi-reset">RESET VIEW</button><h2 class="multi-section">VISUAL TRANSCRIPTION</h2><p><b class="cyan">OUTER:</b> market pressure and environment.<br><b class="magenta">INNER:</b> organism health and plasticity.<br><b class="yellow">PULSES:</b> sensing and response travelling between both layers.</p><p class="bio-note">This view represents the existing regional functional model. It does not claim that all 138,639 neurons are being individually simulated.</p></aside></div></section><section class="dimension-pane dimension-reactable"><div class="bio-card reactable-stage"><div class="reactable-title"><div><h2>REACTABLE FLOW · LIVE COMPUTATIONAL TABLE</h2><p>Direct visual transcription of active market-organism pathways.</p></div><button type="button" id="reactableReset" class="page-button">RESET OBJECTS</button></div><canvas id="reactableCanvas" aria-label="Interactive Reactable-style live data flow"></canvas><div class="reactable-hint">DRAG CIRCLES · DOUBLE CLICK: RELEASE · FLASHES: NEW COMPUTATIONAL EVENTS</div></div></section><section class="dimension-pane dimension-bee-activity"></section><section class="dimension-pane dimension-bee-activity-expanded"></section></div>`;
    this.views.systems.innerHTML = `<div class="pharma-grid system-pharma"><section class="bio-card pharma-card"><div class="pharma-code">SYS-0826-R · NEURAL COMPUTATION CONTROL</div><h2>COMPONENT MONITOR</h2><div id="systemTelemetry"></div></section><section class="bio-card pharma-card"><div class="pharma-code">FD-1000 · SOURCE CONSENSUS CONTROL</div><h2>1,000-FEED DIVERGENCE</h2><div id="feedTelemetry"></div></section><section class="bio-card pharma-card pharma-wide"><div class="pharma-code">LN-23 · DECISION ACCELERATION SYSTEM</div><h2>LAYERS AND NODES</h2><div id="layerTelemetry" class="layer-grid"></div></section></div>`;
    this.views.admin.innerHTML = `<div class="bio-grid"><div class="bio-card"><h2>PROCESS / PERFORMANCE</h2><canvas id="performanceGraph" class="performance-graph"></canvas><div id="performanceMetrics"></div></div><div class="bio-card"><h2>SERVICES</h2><div id="adminServices">WAITING FOR BACKENDâ€¦</div></div><div class="bio-card"><h2>TRADING 212 INVEST</h2><div id="brokerStatus">CHECKING ADAPTERâ€¦</div><button type="button" id="testBroker" class="page-button">TEST READ-ONLY CONNECTION</button><div id="brokerTest"></div></div><div class="bio-card"><h2>VERSION / RUNTIME</h2><div id="runtimeStatus"></div></div></div>`;
    this.views.opportunities.innerHTML = `<div class="bio-card full"><h2>SHORT / LONG OPPORTUNITY OUTPUT</h2><p class="bio-note">Ranked decision-support output. Scores are model signals, not promised returns.</p><div id="opportunityTable"></div></div>`;
    this.views.autotrade.innerHTML = `<div class="bio-grid"><div class="bio-card paper-lab"><h2>LAB · MARKET / EXPERIMENT STATE</h2><div id="paperLabState"></div></div><div class="bio-card"><h2>REAL EXECUTION GATE</h2><div class="execution-lock">LOCKED</div><p>Architecture ready for broker adapters. Live orders remain disabled until paper testing, risk limits and explicit activation.</p></div><div class="bio-card"><h2>RISK GENOME</h2><div id="riskGenome"></div></div><div class="bio-card wide finance-hive-accounting"><h2>FINANCES / HIVE ACCOUNTING · PAPER</h2><div id="financeState">WAITING FOR FINANCE DATABASE…</div></div><div class="bio-card wide"><h2>ORDER INTENTS</h2><div id="orderTable"></div></div></div>`;
    this.injectStyles();
    this.views.superinstance.innerHTML = `<div class="super-center"><section class="bio-card pharma-card super-management"><div class="pharma-code">SI-MGMT · MACHINE COMMAND</div><h2>SUPERINSTANCE · ADVANCED MACHINE MANAGEMENT</h2><button type="button" id="openSuperInfo" class="rct-open-info">SUPER INSTANCE INFO â†—</button><div class="rct-system-targets"><button type="button" data-si-target="CONNECTOME">CONNECTOME</button><button type="button" data-si-target="MEMORY">MEMORY</button><button type="button" data-si-target="MARKET">MARKET</button><button type="button" data-si-target="HIVE CONTROL">HIVE CONTROL</button><button type="button" data-si-target="EXECUTION">EXECUTION</button></div><nav class="super-info-tabs"><button data-si="overview" class="active">OVERVIEW</button><button data-si="processing">PROCESSING</button><button data-si="finance">FINANCE / WALLET</button><button data-si="bees">BEES / HIVES</button><button data-si="research">RESEARCH</button><button data-si="memory">MEMORY</button><button data-si="system">SYSTEM</button><button data-si="checkout">CHECKOUT</button></nav><div id="superInfo"></div><canvas id="brainUtilization" width="900" height="210"></canvas></section><aside class="bio-card pharma-card super-chat"><div class="pharma-code">SI-CHAT · CONTEXTUAL AI · READ ONLY</div><h2>ADVANCED CHAT · SUPERINSTANCE</h2><div class="super-ai-status" id="superAiStatus">CHECKING AI PROVIDERâ€¦</div><div id="superChatLog"><p>SUPERINSTANCE CONTEXT ENGINE READY · CHECKING OPTIONAL AI MODEL.</p></div><form id="superChat"><input id="superChatInput" autocomplete="off" maxlength="2000" placeholder="ASK SUPERINSTANCE ABOUT THE MACHINEâ€¦"><button>SEND</button></form></aside></div>`;
    this.views.hive.innerHTML = `<div class="hive-mount"></div>`;
    // Keep the three operational multidimensional instruments requested by the operator.
    for(const selector of ['[data-dimension="bee-activity-expanded"]','[data-dimension="all"]','.dimension-bee-activity-expanded'])this.views.multidimensional.querySelector(selector)?.remove();
    this.hive = new HiveView(this.views.hive, this.organism);
    this.multidimensional = new MultidimensionalView(this.views.multidimensional.querySelector(".dimension-neon"), this.organism);
    this.nestedState = new NestedStateView(this.views.multidimensional.querySelector(".dimension-nested"), this.organism);
    this.beeActivity = new BeeActivityView(this.views.multidimensional.querySelector(".dimension-bee-activity"), this.organism);
    this.reactableFlow = new ReactableFlowView(this.views.multidimensional.querySelector(".dimension-reactable"), this.organism);
    this.paperTrading = new PaperTradingView(this.views.autotrade, this.organism);
    this.pluginPortfolio=new PluginPortfolio(this.views.portfolio,this.organism);
    this.pluginPortfolio.mountPluginLaunchers();

    this.superInstance = new SuperInstance(this, this.organism);
    this.gameDevsPanel = mountGameDevsPanel(this.views.gamedevs, this.organism.gameDevs);
    this.devAssetsPanel = mountDevAssetsPanel(this.views['dev-assets'], this.organism.gameDevs);
    this.economyPanel = mountEconomyPanel(this.views.economy, this.organism);
    this.eagleEyePanel = mountEagleEyePanel(this.views['eagle-eye']);
    this.sectorUI=mountSectorUI(this.views);
    for(const plugin of ['gamedevs','economy','eagle-eye']){const button=document.createElement('button');button.type='button';button.textContent='Abrir ventana flotante';button.onclick=()=>this.openPluginFloating(plugin);this.views[plugin].prepend(button);}
    this.superMode='overview'; this.brainUtilHistory=[];
    this.views.superinstance.querySelector('#openSuperInfo').onclick=()=>this.openSuperInspector();
    this.views.superinstance.querySelectorAll('[data-si-target]').forEach(b=>b.onclick=()=>this.openSuperElementInspector(b.dataset.siTarget));
    this.views.superinstance.querySelectorAll('[data-si]').forEach(b=>b.onclick=()=>{this.superMode=b.dataset.si;this.views.superinstance.querySelector('#openSuperInfo').onclick=()=>this.openSuperInspector();
    this.views.superinstance.querySelectorAll('[data-si-target]').forEach(b=>b.onclick=()=>this.openSuperElementInspector(b.dataset.siTarget));
    this.views.superinstance.querySelectorAll('[data-si]').forEach(x=>x.classList.toggle('active',x===b));this.renderSuperInstance()});
    const superMemoryTab=this.views.superinstance.querySelector('[data-si="memory"]');if(superMemoryTab)superMemoryTab.addEventListener('click',()=>this.openSuperElementInspector('MEMORY'));
    const chatMode=document.createElement('select');chatMode.id='superChatMode';chatMode.setAttribute('aria-label','Modo de respuesta del chat');
    chatMode.innerHTML='<option value="quick">Rápido · estado de HELIX</option><option value="model">Modelo avanzado · bajo demanda</option>';
    const chatModeLabel=document.createElement('label');chatModeLabel.className='super-chat-mode';chatModeLabel.append(document.createTextNode('Respuesta '),chatMode);
    this.views.superinstance.querySelector('#superChat').before(chatModeLabel);
    chatMode.onchange=()=>this.refreshAIStatus();
    this.views.superinstance.querySelector('#superChat').onsubmit=async e=>{
      e.preventDefault();
      const input=this.views.superinstance.querySelector('#superChatInput'),button=e.currentTarget.querySelector('button'),log=this.views.superinstance.querySelector('#superChatLog'),status=this.views.superinstance.querySelector('#superAiStatus'),q=input.value.trim();
      if(!q||button.disabled)return;
      const add=(role,text)=>{const p=document.createElement('p'),b=document.createElement('b');b.textContent=role;p.append(b,document.createTextNode(` ${text}`));log.append(p);return p};
      const quick=chatMode.value==='quick';add('YOU',q);const reply=add('SUPERINSTANCE',quick?'Consultando estado de HELIX…':'Preparando memoria reciclada…');
      const update=text=>{reply.lastChild.textContent=` ${text}`;log.scrollTop=log.scrollHeight};
      input.value='';button.disabled=true;input.disabled=true;chatMode.disabled=true;status.textContent=quick?'CHAT RÁPIDO · ESTADO DE HELIX':'PREPARANDO MEMORIA RECICLADA';
      try{
        const result=await this.superInstance.command(q,{mode:chatMode.value,onUpdate:event=>{
          if(event.type==='answer')update(event.answer);
          if(event.type==='progress')status.textContent=event.phase==='PREPARING_RECYCLED_MEMORY'?'PREPARANDO MEMORIA RECICLADA':event.phase==='MODEL_CONNECTED'?'IA CONECTADA · ESPERANDO RESPUESTA':'IA CONECTADA · GENERANDO RESPUESTA';
        }});
        update(result.answer);
        status.textContent=result.quick?'CHAT RÁPIDO · REGLAS LOCALES / ESTADO DE HELIX':result.provider==='local'?'REGLAS LOCALES · RESPUESTA DE IA NO DISPONIBLE':`AI MODEL · ${String(result.provider).toUpperCase()}${result.model?` · ${result.model}`:''}`;
        status.title=result.modelError||'';
      }catch(error){update(`AI ERROR · ${error?.message||'UNKNOWN'}`);status.textContent='RESPUESTA DE IA NO DISPONIBLE'}
      finally{button.disabled=false;input.disabled=false;chatMode.disabled=false;input.focus();log.scrollTop=log.scrollHeight;this.renderSuperInstance()}
    };
    this.refreshAIStatus();
    this.refreshFinanceStatus();
    setInterval(()=>this.refreshFinanceStatus(),5000);
    setInterval(()=>this.renderSuperInstance(),2000);
    this.connectomeLifeCycle = null;
    this.views.multidimensional.querySelectorAll("[data-dimension]").forEach(button=>button.addEventListener("click",()=>{const mode=button.dataset.dimension;this.views.multidimensional.querySelector(".dimension-deck").dataset.dimensionMode=mode;this.views.multidimensional.querySelectorAll(".dimension-tab").forEach(x=>x.classList.toggle("active",x===button));}));
    const beeLayerToggle=this.views.multidimensional.querySelector("#beeLayerToggle"); if(beeLayerToggle) beeLayerToggle.addEventListener("click",()=>{const deck=this.views.multidimensional.querySelector(".dimension-deck");const on=!deck.classList.contains("bee-layer-on");deck.classList.toggle("bee-layer-on",on);deck.dataset.dimensionMode=on?'bee-activity':'neon';beeLayerToggle.textContent=`BEE LAYER · ${on?"ON":"OFF"}`;beeLayerToggle.classList.toggle("active",on);});
    this.equalizers = [
      new OperationalEqualizer(this.views.organism.querySelector("#organismEqualizer"), () => ({level:this.machineNoise()}), "MACHINE NOISE", OPERATIONAL_ORB_STYLE),
      new OperationalEqualizer(this.views.market.querySelector("#marketIngestOrb"), () => ({level:(this.organism.feeds.snapshot.divergence||0)*7}), "INGEST", OPERATIONAL_ORB_STYLE),
      new OperationalEqualizer(this.views.market.querySelector("#marketDecisionOrb"), () => ({level:(this.organism.brain.DN||0)*7}), "DECISION", OPERATIONAL_ORB_STYLE),
      new OperationalEqualizer(this.views.market.querySelector("#marketMemoryOrb"), () => ({level:Math.min(7,(this.organism.telemetry.latencyMs||0)/4)}), "MEMORY", OPERATIONAL_ORB_STYLE)
    ];
    this.dependencyDiagrams=[...this.views.market.querySelectorAll(".dependency-diagram")].map(canvas=>new DependencyDiagram(canvas,canvas.dataset.dependency,()=>{const s=this.organism.snapshot();return canvas.dataset.dependency==="DECISION"?Object.values(s.brain||{}):canvas.dataset.dependency==="MEMORY"?[s.state?.plasticity,s.lab?.marketReward,s.lab?.costPenalty,s.lab?.chosen?.quantity,s.brain?.DN,s.lab?.equity/100]:Object.values(s.market?.assets||{}).slice(0,6).map(asset=>(Number(asset.change)||0)/5)}));
    this.initFullConnectome();
    this.loadSwc();
    this.loadConnectome();
    this.refreshExecutionStatus();
    this.performanceHistory=[];
    this.refreshAdmin();
    this.refreshLearning();
    this.restoreLearning();
    this.views.memory.querySelector("#consolidateMemory").addEventListener("click", () => this.consolidateLearning());
    this.views.admin.querySelector("#testBroker").addEventListener("click", () => this.testBroker());
    setInterval(() => this.refreshExecutionStatus(), 15000);
    setInterval(() => this.refreshAdmin(), 2000);
    setInterval(() => this.persistLearning(), 30000);
    setInterval(() => this.refreshLearning(), 15000);
    setInterval(() => this.consolidateLearning(), 15 * 60 * 1000);
  }

  rctConnectionPanels(s,label='SUPER INSTANCE'){
    const b=s.bee||{},bees=b.bees||[],si=b.superInstanceState||{},last=(b.ledger||[]).at(-1),trace=(b.learningTrace||[]).at(-1),collective=(b.collectiveMemory||[]).at(-1),technical=si.technical||{},rhythm=si.rhythm||b.rhythm?.last||{},operating=bees.filter(x=>x.sessionMode==='OPERATING').length,positionBees=bees.filter(x=>Object.values(x.positions||{}).some(q=>Number(q)>0)).length;
    const link=InspectorWindows.rows([['CONTEXT',label],['PIPELINE',s.connections?.pipeline||'MARKET → RCT → HIVE → PAPER → MEMORY'],['ACCOUNT',s.finance?.state?.account||'PAPER / SHARED FINANCE'],['HIVE ↔ PAPER',s.connections?.paperHive?'SYNCHRONIZED':'WAITING'],['RESOURCES ↔ HIVE',s.connections?.resourceHive?'SYNCHRONIZED':'WAITING'],['RCT ↔ PAPER',s.connections?.rctPaper?'SYNCHRONIZED':'WAITING'],['TICK',s.tick||0],['DATA QUALITY',document.documentElement.dataset.dataQuality||'—'],['REAL EXECUTION','LOCKED']]);
    return{
      status:InspectorWindows.telemetry([['OPERATING BEES',bees.length?operating/bees.length*100:0,`${operating} / ${bees.length}`],['POSITION BEES',operating?positionBees/operating*100:0,`${positionBees} WITH PAPER EXPOSURE`],['CONFIDENCE',last?.confidence==null?null:Number(last.confidence)*100,last?.technicalReason||'WAITING'],['DATA FEEDS',Math.min(100,Number(s.feeds?.processed||0)/10),`${s.feeds?.processed||0} PROCESSED`]])+link,
      command:InspectorWindows.rows([['MARKET SCENARIO',si.scenario||'OBSERVING'],['MARKET RHYTHM',`${rhythm.bpm||'—'} BPM`],['HIVE CHORD',si.chord||'WAITING FOR RHYTHM'],['CATALOG STRATEGY',si.catalogStrategyId||'WAITING'],['TECHNICAL SIGNAL',technical.reason||'WARMUP'],['ELIGIBLE BEES',si.eligible||0],['PARTICIPATING BEES',si.participants||0],['CHORD ROLE',si.chordAuthority||'CONTEXT'],['CHORD DISTRIBUTION',JSON.stringify(si.chordCounts||{})],['DECISION OWNER','QUALIFIED ENTREPRENEUR / SUPERMEMORY']]),
      market:InspectorWindows.rows([['SCENARIO',si.scenario||'OBSERVING'],['RHYTHM',`${rhythm.bpm||'—'} BPM · PHASE ${Number(rhythm.phase||0).toFixed(2)}`],['OPPORTUNITY',score(rhythm.opportunity)],['THREAT',score(rhythm.threat)],['LAST ASSET',last?.ticker||'WAITING'],['QUOTE',last?.price?Number(last.price).toFixed(4):'WAITING'],['ACTION',last?.action||'OBSERVE'],['QUOTE POLICY','REAL / NO SYNTHETIC']]),
      hive:InspectorWindows.rows([['POPULATION',bees.length],['OPERATING',operating],['PAPER POSITION BEES',positionBees],['ELIGIBLE TEAM',si.eligible||0],['PARTICIPANTS',si.participants||0],['SQUAD',(si.squad||[]).length],['HIVES',(b.hives||[]).length],['RCT COMMIT',b.rctBehavior?.states?.COMMIT||0]]),
      memory:InspectorWindows.rows([['LEARNING CYCLES',b.learningCycles||0],['CAUSAL TRACES',(b.learningTrace||[]).length],['COLLECTIVE RECORDS',(b.collectiveMemory||[]).length],['LAST TRACE',trace?.cycle||'WAITING'],['TRACE ASSET',trace?.ticker||'—'],['TRACE REWARD',trace?Number(trace.reward||0).toFixed(8):'—'],['COLLECTIVE MEMORY',collective?.id||'WAITING'],['RECIPIENTS',collective?.recipients||0]]),
      connectome:InspectorWindows.rows([['REFERENCE',s.connectome?.loaded?'FLYWIRE v'+s.connectome.release:'NOT LOADED'],['STRUCTURAL SYNAPSES',s.connectome?.totals?.synapses??'N/A'],['MAPPED GAINS',Object.keys(s.connectome?.gains||{}).length],['EXTERNAL BRAIN',s.homeostasis?.externalBrain?.connected?'CONNECTED / READ ONLY':'DISCONNECTED'],['REGULATION ROUTE',s.homeostasis?.routing||'N/A'],['TOPOLOGY','IMMUTABLE SHARED ARCHITECTURE'],['ADAPTIVE LAYER','RCT WEIGHTS + STRATEGY PROFILES'],['SYNAPTIC EVENTS',(b.synapticEvents||[]).length],['NEURAL NODES',s.telemetry?.nodes||0],['PLASTICITY',Number(s.state?.plasticity||0).toFixed(3)],['MEMORY LINK',collective?.id||'WAITING'],['EXECUTION LINK',last?.id||'WAITING']]),
      input:link,decision:InspectorWindows.rows([['SCENARIO',si.scenario||'OBSERVING'],['CHORD',si.chord||'WAITING FOR RHYTHM'],['STRATEGY',si.catalogStrategyId||'WAITING'],['TECHNICAL',technical.reason||'WARMUP'],['CONFIDENCE',score(last?.confidence)],['RISK',score(last?.risk)]]),resources:InspectorWindows.rows([['PAPER CASH',Number(b.cash||0).toFixed(4)],['PAPER EQUITY',Number(b.equity||0).toFixed(4)],['OPEN ASSETS',Object.values(b.positions||{}).filter(q=>Number(q)>0).length],['POSITION BEES',positionBees],['FIVER BUDGET',Number(b.fiver?.budget||0).toFixed(4)],['REAL CAPITAL','LOCKED']]),learning:InspectorWindows.rows([['LAST CYCLE',trace?.cycle||'WAITING'],['ACTION',trace?.action||'—'],['REWARD',trace?Number(trace.reward||0).toFixed(8):'—'],['TIMING',trace?.timing||'—'],['MEMORY SAVED',trace?.memorySaved?'YES':'WAITING'],['COLLECTIVE RECIPIENTS',trace?.collectiveRecipients||0]])
    };
  }

  async refreshAIStatus(){const node=this.views.superinstance?.querySelector('#superAiStatus');if(!node)return;if(this.views.superinstance.querySelector('#superChatMode')?.value==='quick'){node.textContent='CHAT RÁPIDO · REGLAS LOCALES / ESTADO DE HELIX';node.dataset.provider='local';return;}try{const response=await fetch('http://127.0.0.1:3001/ai/status'),status=await response.json();node.textContent=status.configured?`AI MODEL · ${String(status.provider).toUpperCase()} · ${status.model}`:'CONTEXT ENGINE · LOCAL RULES · MODEL NOT CONFIGURED';node.dataset.provider=status.provider||'local-fallback'}catch{node.textContent='CONTEXT ENGINE · BACKEND UNAVAILABLE'}}

  openSuperInspector(){const panels=()=>this.rctConnectionPanels(this.organism.snapshot()),initial=panels(),tabs=[{id:'status',label:'STATUS'},{id:'command',label:'COMMAND'},{id:'market',label:'MARKET'},{id:'hive',label:'HIVE'},{id:'memory',label:'MEMORY'},{id:'connectome',label:'CONNECTOME'}];this.inspectors.open({key:'super-general',title:'SUPER INSTANCE · INFORMATION',subtitle:'CONNECTED SYSTEM STATE · LIVE RCT TRANSCRIPTION',x:60,y:92,tabs,panels,content:initial.status})}

  async openSuperElementInspector(name){
    const s=this.organism.snapshot(),b=s.bee||{},directive=resolveSuperInstanceDirective(s),upper=String(name).toUpperCase();
    let panels=this.rctConnectionPanels(s,name),content=panels.status,tabs=[{id:'status',label:'STATUS'},{id:'input',label:'INPUT'},{id:'decision',label:'DECISION'},{id:'resources',label:'RESOURCES'},{id:'learning',label:'LEARNING'}];
    if(upper==='MEMORY'){
      let m=this.memoryAudit;
      try{m=await this.memorySuperintendence.status();this.memoryAudit=m}catch{}
      let memoryReports=[];try{memoryReports=(await fetch('http://127.0.0.1:3001/learning/reports').then(r=>r.ok?r.json():{reports:[]})).reports||[]}catch{}
      this.memoryInspectorReports=memoryReports;
      ({panels,tabs}=this.memoryInspectorPanels(s,m,memoryReports));content=panels.status;
    }else if(upper==='MARKET'){
      const labels={ibex:'IBEX 35 · SPAIN',ftse:'FTSE 100 · UK',dax:'DAX · GERMANY',cac:'CAC 40 · FRANCE',eurostoxx:'EURO STOXX 50 · EUROZONE'};
      const rows=Object.entries(labels).map(([key,label])=>{const q=s.market?.assets?.[key];return[label,q?`${Number(q.price||0).toFixed(2)} · ${Number(q.change||0)>=0?'+':''}${Number(q.change||0).toFixed(2)}%`:'WAITING FOR QUOTE']});
      content=InspectorWindows.rows([['EUROPEAN INTEGRATION','ACTIVE'],['QUOTE SOURCE','YAHOO FINANCE'],['EXECUTION',directive.executionMode],['LIVE MEMORY',directive.live.memoryReady?'READY / EXECUTOR REQUIRED':directive.live.reason],...rows]);panels.status=content;panels.input=content;
    }
    const inspector=this.inspectors.open({key:'super-element',title:`SUPER INSTANCE · ${name}`,subtitle:'SELECTED SYSTEM ELEMENT · LIVE RCT TRANSCRIPTION',x:475,y:125,tabs,panels:upper==='MEMORY'?()=>this.memoryInspectorPanels(this.organism.snapshot(),this.memoryAudit,this.memoryInspectorReports).panels:()=>{const current=this.organism.snapshot(),live=this.rctConnectionPanels(current,name);if(upper==='MARKET'){const quotes=Object.entries(current.market?.assets||{}).map(([asset,q])=>[asset.toUpperCase(),Number.isFinite(q.price)?q.price:'N/A']);live.status=InspectorWindows.rows([['QUOTE SOURCE',current.market?.provider||'UNAVAILABLE'],...quotes]);live.input=live.status;}return live;},content});
    if(upper==='MEMORY'&&!inspector.dataset.memoryControlsBound){inspector.dataset.memoryControlsBound='true';inspector.addEventListener('click',async event=>{const action=event.target.closest('[data-memory-action]')?.dataset.memoryAction;if(!action)return;event.target.disabled=true;try{if(action==='snapshot')await this.persistLearning();if(action==='consolidate')await this.consolidateLearning();if(action==='refresh')this.memoryAudit=await this.memorySuperintendence.status();await this.openSuperElementInspector('MEMORY')}finally{event.target.disabled=false}})}
  }

  memoryInspectorPanels(s,m,memoryReports=[]){
    const b=s.bee||{},directive=resolveSuperInstanceDirective(s);
      const bees=Number(m?.latestBeeCount||0),profiles=Number(m?.strategyProfileCount||0),traces=Number(m?.learningTraceCount||0),experiences=Number(m?.strategicExperiences||0),verified=Boolean(m?.lastWriteOk)&&m?.integrity==='ok';
      const content=InspectorWindows.telemetry([
        ['BEE SNAPSHOT',bees?Math.min(100,bees/10):0,`${bees.toLocaleString()} / 1,000 STORED`],
        ['STRATEGY COVERAGE',bees?profiles/bees*100:0,`${profiles.toLocaleString()} PROFILES`],
        ['PERSISTENCE HEALTH',verified?100:0,verified?'VERIFIED WRITE':'WRITE NOT VERIFIED'],
        ['CAUSAL EVIDENCE',Math.min(100,experiences),`${experiences.toLocaleString()} EXPERIENCES`]
      ])+InspectorWindows.rows([
        ['INTEGRITY',m?.integrity||'UNKNOWN'],['LAST VERIFIED WRITE',m?.lastWriteAt||'WAITING'],
        ['OBSERVATIONS',Number(m?.samples||0).toLocaleString()],['BEES STORED',bees.toLocaleString()],
        ['STRATEGY PROFILES',profiles.toLocaleString()],['CAUSAL TRACES',traces.toLocaleString()],
        ['STRATEGIC EXPERIENCES',experiences.toLocaleString()],['SNAPSHOT SCHEMA',`v${Number(m?.snapshotSchema||0)}`],
        ['CLIENT STATE',m?.client?.phase||'WAITING'],['WRITE ERROR',m?.client?.lastError||m?.lastWriteError||'NONE']
      ]);
      const last=(b.learningTrace||[]).at(-1),reward=Number(last?.reward||0),money=Number(last?.monetaryPnl||0),predicted=Number(last?.predicted||0),observed=Number(last?.observed||0),correct=Boolean(last&&Math.sign(predicted)===Math.sign(observed)&&Math.sign(predicted)!==0),positive=Boolean(last&&reward>0&&money>=0&&correct);
      const synaptic=InspectorWindows.telemetry([['POSITIVE STIMULUS',positive?Math.min(100,Math.max(1,reward*10000)):0,positive?'COLLECTIVE POSITIVE REINFORCEMENT':last?'NO POSITIVE REINFORCEMENT':'WAITING FOR EVALUATED OPERATION'],['DIRECTION ACCURACY',correct?100:0,correct?'CONFIRMED':'NOT CONFIRMED'],['TIMING',last?.timing==='ON_TIME'?100:0,last?.timing||'WAITING'],['MEMORY COMMIT',last?.memorySaved?100:0,last?.memorySaved?'SAVED':'WAITING']])+InspectorWindows.rows([['LAST CYCLE',last?.cycle||'WAITING'],['STRATEGY',last?.strategyId||'—'],['ASSET',last?.ticker||'—'],['ACTION',last?.action||'—'],['NET LEARNING REWARD',last?reward.toFixed(8):'—'],['MONETARY P&L',last?money.toFixed(8):'—'],['DOPAMINE Δ',last?Number(last.dopamineDelta||0).toFixed(8):'—'],['SYNAPSES UPDATED',last?.synapsesUpdated??'WAITING'],['MEAN WEIGHT Δ',last?Number(last.weightDelta||0).toFixed(8):'—']]);
      const collective=(b.collectiveMemory||[]).at(-1),collectivePanel=InspectorWindows.telemetry([['HIVE DISTRIBUTION',collective?100:0,collective?`${collective.recipients||bees} BEES UPDATED`:'WAITING'],['COLLECTIVE CONFIDENCE',Number(collective?.confidence||0)*100,'CONTEXT-WEIGHTED'],['CONFIRMATIONS',Math.min(100,Number(collective?.confirmations||0)*10),`${collective?.confirmations||0} SOURCE BEES`],['PERSISTENT COMMIT',collective?.memorySaved?100:0,collective?.memorySaved?'SAVED':'WAITING']])+InspectorWindows.rows([['COLLECTIVE RECORDS',(b.collectiveMemory||[]).length],['LAST MEMORY',collective?.id||'WAITING'],['SOURCE BEES',(collective?.sourceBeeIds||[]).join(', ')||'—'],['ASSET',collective?.ticker||'—'],['ACTION',collective?.action||'—'],['STRATEGY',collective?.strategyId||'—'],['REWARD',collective?Number(collective.reward||0).toFixed(8):'—'],['RECIPIENTS',collective?.recipients||0]]);
      const universal=InspectorWindows.telemetry([['UNIVERSAL CAPACITY',Number(m?.universalMemoryMaxEntries||4096)?Number(m?.universalMemoryEntries||0)/Number(m?.universalMemoryMaxEntries||4096)*100:0,`${Number(m?.universalMemoryEntries||0).toLocaleString()} / ${Number(m?.universalMemoryMaxEntries||4096).toLocaleString()} RECORDS`],['UNIVERSAL STORAGE',Number(m?.universalMemoryMaxBytes||67108864)?Number(m?.universalMemoryBytes||0)/Number(m?.universalMemoryMaxBytes||67108864)*100:0,`${(Number(m?.universalMemoryBytes||0)/1048576).toFixed(2)} / 64 MB`]])+InspectorWindows.rows([['CONNECTOME',s.connectome?.loaded?'FLYWIRE v'+s.connectome.release:'NOT LOADED'],['STRATEGIC EXPERIENCES',experiences.toLocaleString()],['RETENTION','24 H · 5 MIN'],['INHERITANCE','COMPACT VALIDATED VARIATION'],['EXECUTION',directive.executionMode],['LIVE MEMORY',directive.live.memoryReady?'READY / EXECUTOR REQUIRED':directive.live.reason]]);
      const reportsPanel=`<div class="rct-memory-reports">${memoryReports.slice(0,30).map(r=>`<article><b>TICK ${Number(r.tick||0)}</b><span>${this.safe(r.mode||'WAITING')} · ${this.safe(r.regime||'WAITING')}</span><em>${this.safe(r.action||'WAITING')} · REWARD ${Number(r.reward||0).toFixed(6)} · EQUITY ${Number(r.equity||100).toFixed(2)}</em></article>`).join('')||'NO REPORTS'}</div>`;
      const control=`<div class="rct-memory-controls"><button type="button" data-memory-action="snapshot">SAVE VERIFIED SNAPSHOT</button><button type="button" data-memory-action="consolidate">CONSOLIDATE NOW</button><button type="button" data-memory-action="refresh">REFRESH AUDIT</button><p>Controls preserve the active database and operate through Memory Superintendence.</p></div>${content}`;
      const panels={status:content,universal,synaptic,collective:collectivePanel,reports:reportsPanel,control,learning:synaptic};const tabs=[{id:'status',label:'STATUS'},{id:'universal',label:'UNIVERSAL'},{id:'synaptic',label:'SYNAPTIC REWARD'},{id:'collective',label:'COLLECTIVE MEMORY'},{id:'reports',label:'REPORTS'},{id:'control',label:'CONTROL'}];
    return {panels,tabs};
  }

  renderSuperInstance(){if(!this.views.superinstance)return;const s=this.organism.snapshot(),b=s.bee||{},bees=b.bees||[],mode=this.superMode||'overview',directive=resolveSuperInstanceDirective(s),info=this.views.superinstance.querySelector('#superInfo');const active=bees.filter(x=>x.active!==false).length,mem=(b.memory||[]).length,reports=this.superInstance?.reports||[],rescue=this.superInstance?.rescueAI?.last||null;const packs={overview:[['POPULATION',bees.length],['ACTIVE BEES',active],['HIVES',(b.hives||[]).length],['LEARNING CYCLES',b.learningCycles||0],['CONNECTOME',s.connectome?.loaded?'FLYWIRE v'+s.connectome.release:'NOT LOADED'],['DATA QUALITY',document.documentElement.dataset.dataQuality||'—']],processing:[['LATENCY',`${Number(s.telemetry?.latencyMs||0).toFixed(2)} ms`],['ACTIVE BEES',active],['FEEDS',s.feeds?.processed||0],['SYNAPTIC EVENTS',(b.synapticEvents||[]).length],['PENDING',(b.pending||[]).length],['NEURAL LOAD',`${Math.round((Object.values(s.brain||{}).reduce((a,x)=>a+(Number(x)||0),0)/Math.max(1,Object.keys(s.brain||{}).length))*100)}%`]],finance:[['PAPER EQUITY',Number(b.equity||0).toFixed(4)],['CASH',Number(b.cash||0).toFixed(4)],['REALIZED P&L',Number(b.realizedPnl||0).toFixed(4)],['OPEN ASSETS',Object.keys(b.positions||{}).length],['ORDERS',(b.ledger||[]).length],['REAL EXECUTION','LOCKED']],bees:[['TOTAL',bees.length],['ACTIVE',active],['WAITING',bees.length-active],['HIVES',(b.hives||[]).length],['FOUNDERS',Math.min(23,bees.length)],['GEN 2+',bees.filter(x=>(x.generation||1)>1).length]],research:[['STRATEGIES',(b.strategies||[]).length],['ASSET MEMORY',mem],['TRACE',(b.learningTrace||[]).length],['SCENARIO',b.superInstanceState?.scenario||'OBSERVING'],['CHORD',b.superInstanceState?.chord||'WAITING FOR RHYTHM'],['REPLAY','AVAILABLE']],memory:[['ASSET MEMORY',mem],['COLLECTIVE MEMORY',b.collectiveMemoryCount??(b.collectiveMemory||[]).length],['CAUSAL TRACE',(b.learningTrace||[]).length],['HISTORICAL ASSIGNMENTS',bees.reduce((a,x)=>a+(x.historicalMemories||0),0)],['LEARNING CYCLES',b.learningCycles||0],['PERSISTENCE',s.finance?.available?'FINANCE AVAILABLE / LEARNING CHECK REQUIRED':'UNVERIFIED'],['SUPERMEMORY',directive.memory.status],['CALIBRATION SAMPLES',directive.memory.samples],['DEVS RESEARCH',directive.devs.available?'READ ONLY / CONNECTED':'WAITING']],system:[['ERRORS',s.telemetry?.errors||0],['BLOCKED',s.telemetry?.blocked||0],['NODES',s.telemetry?.nodes||0],['FEED DIVERGENCE',Number(s.feeds?.divergence||0).toFixed(3)],['CHECKOUT','30 MIN'],['EXECUTION',directive.executionMode],['LIVE MEMORY',directive.live.memoryReady?'READY / EXECUTOR REQUIRED':directive.live.reason],['DIGITAL RESCUE',rescue?.level||'WAITING']],checkout:[['REPORTS',reports.length],['LAST',reports.at(-1)?.id||'WAITING'],['FAULTS',reports.at(-1)?.faults?.length||0],['CORRECTIONS',reports.at(-1)?.corrections?.length||0],['RESCUE',rescue?.level||'WAITING'],['NEXT','≤ 30 MIN'],['AUDIT','PERSISTENT']]};info.innerHTML=`<div class="neuropil-menu">${[...[["DIRECTIVE",directive.name],["DECISION OWNER",directive.decisionAuthority],["OBSERVER VETO","OFF"],["THRESHOLD SOURCE",directive.thresholdOwner]],...(packs[mode]||packs.overview)].map(([k,v])=>`<article><span>${k}</span><strong>${v}</strong></article>`).join('')}</div>${mode==='checkout'?`<div class="checkout-list">${reports.slice(-8).reverse().map(r=>`<article><b>${r.id}</b><span>${r.faults.join(' · ')||'NO FAULTS'}</span><em>${r.corrections.join(' · ')}</em></article>`).join('')}</div>`:''}`;const cv=this.views.superinstance.querySelector('#brainUtilization'),c=cv?.getContext('2d');if(c){const load=Math.max(0,Math.min(1,Object.values(s.brain||{}).reduce((a,x)=>a+(Number(x)||0),0)/Math.max(1,Object.keys(s.brain||{}).length)));this.brainUtilHistory.push(load);this.brainUtilHistory=this.brainUtilHistory.slice(-180);const w=cv.width,h=cv.height;c.clearRect(0,0,w,h);c.fillStyle='#010504';c.fillRect(0,0,w,h);c.strokeStyle='#35ffd0';c.lineWidth=2;c.beginPath();this.brainUtilHistory.forEach((v,i)=>{const x=i*w/179,y=h-18-v*(h-38);i?c.lineTo(x,y):c.moveTo(x,y)});c.stroke();c.fillStyle='#dff';c.font='700 16px Helvetica';c.fillText(`BRAIN UTILIZATION · ${Math.round(load*100)}%`,16,24)}}

  openPluginFloating(plugin){
    const handle=plugin==='gamedevs'?this.gameDevsPanel:plugin==='economy'?this.economyPanel:plugin==='eagle-eye'?this.eagleEyePanel:null;if(!handle)return;
    this.pluginInspectors ||= new InspectorWindows('plugins');
    const win=this.pluginInspectors.open({key:'plugin-'+plugin,title:plugin==='gamedevs'?'GAME-DEVS':plugin==='eagle-eye'?'OJO DE ÁGUILA':'HELIX ECONOMY',subtitle:'Mismo plugin, estado y memoria del programa principal',content:'',x:plugin==='gamedevs'?40:180,y:plugin==='gamedevs'?80:130});
    win.dataset.pluginPersistent='true';win.classList.add('plugin-floating-window','bio-'+plugin);win.querySelector('.rct-inspector-body').replaceChildren(handle.element);
    win.querySelector('[data-close]').onclick=()=>{win.hidden=true;this.views[plugin].append(handle.element);};return win;
  }

  show(name) { if(name==='portfolio')this.pluginPortfolio.refresh(); this.root.style.display = "block"; Object.entries(this.views).forEach(([key, view]) => { view.style.display = key === name || (name === "systems" && key === "admin") ? "block" : "none"; }); if(name === "systems"){ this.views.systems.style.display="grid"; this.views.systems.style.gap="12px"; this.views.admin.style.display="block"; } this.render(); }
  hide() { this.root.style.display = "none";for(const node of this.pluginPortfolio.inspectors.windows.values())node.hidden=true;for(const node of this.inspectors.windows.values())node.hidden=true;for(const node of this.hive?.inspectors?.windows?.values?.()||[])node.hidden=true; }

  machineNoise() {
    const s=this.organism.snapshot(),lab=s.lab||{};
    return Math.min(7,Math.max(0,(s.telemetry.latencyMs||0)*.16+(s.feeds.divergence||0)*2.1+(s.state.stress||0)*2+(lab.pendingAction?1.2:0)));
  }

  async refreshFinanceStatus(){
    if(this.refreshFinanceStatusPending)return;this.refreshFinanceStatusPending=true;
    try {
    try{
      const snapshot=await fetchFinanceSnapshot();
      this.financeState=snapshot.state;this.financeReport=snapshot.report;this.financeReconciliation=snapshot.reconcile;this.financeError=null;
      if(!this.organism.financeHydrated)await this.organism.restoreFinanceState();
    }
    catch(error){this.financeError=String(error?.message||error);}
  
    } finally {this.refreshFinanceStatusPending=false;}
  }

  financeDetails(){
    const report=this.financeReport;if(!report)return '';
    const periods=['CURRENT','DAILY','WEEKLY','MONTHLY','ALL TIME'];
    const table=`<div class="finance-table-scroll"><table><thead><tr><th>CATEGORY</th>${periods.map(p=>`<th>${p}</th>`).join('')}</tr></thead><tbody>${Object.entries(report.categories||{}).map(([category,values])=>`<tr><td>${this.safe(category)}</td>${periods.map(p=>`<td>${Number(values[p]||0).toFixed(4)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    const charts=[['cash','CASH'],['realized_pnl','REALIZED P&L'],['portfolio_value','PORTFOLIO VALUE'],['costs','COSTS']].map(([key,label])=>{
      const values=(report.history||[]).map(row=>Number(row[key]));if(!values.length)return '';
      const min=Math.min(...values),span=Math.max(1e-8,Math.max(...values)-min),points=values.map((v,i)=>`${10+i*280/Math.max(1,values.length-1)},${85-(v-min)*65}`).join(' ');
      return `<figure><figcaption>${label}</figcaption><svg viewBox="0 0 300 100" role="img" aria-label="${label}"><polyline points="${points}" fill="none" stroke="#38f6ff" stroke-width="2"/></svg></figure>`;
    }).join('');
    return `${this.financeError?`<p class="finance-offline">${this.safe(this.financeError)}</p>`:''}<p>RECONCILIATION: ${this.financeError?'CHECK REQUIRED':this.financeReconciliation?.ok?'PASS':'PENDING'} · PAPER MODEL · FX NOT VERIFIED</p>${table}<div class="finance-history">${charts}</div>`;
  }

  async refreshExecutionStatus() {
    if(this.refreshExecutionStatusPending)return;this.refreshExecutionStatusPending=true;
    try {
    const lock = this.views.autotrade.querySelector(".execution-lock");
    try {
      const status = await fetch("http://127.0.0.1:3001/execution/status",{signal:AbortSignal.timeout(65000)}).then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.json();
      });
      this.organism.setExecutionState(status);
      this.executionStatus = status;
      lock.textContent = status.liveEnabled ? `${String(status.mode).toUpperCase()} · ENABLED` : `${String(status.mode).toUpperCase()} · LOCKED`;
      lock.dataset.online = "true";
    } catch {
      lock.textContent = "BACKEND OFFLINE · LOCKED";
      lock.dataset.online = "false";
    }
  
    } finally {this.refreshExecutionStatusPending=false;}
  }

  async refreshAdmin() {
    if(this.refreshAdminPending)return;this.refreshAdminPending=true;
    try {
    try {
      const data=await fetch("http://127.0.0.1:3001/admin/status",{signal:AbortSignal.timeout(65000)}).then(r=>{if(!r.ok)throw new Error(String(r.status));return r.json()});
      const used=1-data.host.freeMemory/data.host.totalMemory,heap=data.process.heapUsed/data.process.heapTotal,cpuTotal=data.process.cpu.user+data.process.cpu.system,now=performance.now();
      const cpu=this.lastCpu?Math.min(1,Math.max(0,(cpuTotal-this.lastCpu.total)/1000/(now-this.lastCpu.at)/Math.max(1,data.host.cpuCount))):0;this.lastCpu={total:cpuTotal,at:now};
      this.performanceHistory.push({used,heap,cpu});if(this.performanceHistory.length>120)this.performanceHistory.shift();
      this.views.admin.querySelector("#performanceMetrics").innerHTML=`<dl><dt>PROCESS CPU</dt><dd>${pct(cpu)}</dd><dt>HOST MEMORY</dt><dd>${pct(used)}</dd><dt>NODE HEAP</dt><dd>${pct(heap)}</dd><dt>PROCESS RSS</dt><dd>${(data.process.rss/1048576).toFixed(1)} MB</dd><dt>CPU CORES</dt><dd>${data.host.cpuCount}</dd><dt>UPTIME</dt><dd>${data.uptimeSeconds}s</dd></dl>`;
      const s=data.services,b=s.trading212;
      this.views.admin.querySelector("#adminServices").innerHTML=`<dl><dt>BACKEND</dt><dd class="ok">ONLINE</dd><dt>MARKET</dt><dd>${s.marketLastGoodAt?"REAL DATA RECEIVED":"WAITING / DEMO"}</dd><dt>NEWS POOL</dt><dd>${s.newsItems} / ${s.newsFeeds} DIRECT FEEDS</dd><dt>NEWS MODE</dt><dd>${s.newsMode}</dd><dt>PERSISTENT MEMORY</dt><dd>${s.persistentLearning?"ENABLED":"OFFLINE"}</dd><dt>ORGANISM</dt><dd>${s.operatingMode}</dd><dt>EXECUTION</dt><dd>${s.executionLocked?"LOCKED":"UNLOCKED"}</dd></dl>`;
      this.views.admin.querySelector("#brokerStatus").innerHTML=`<dl><dt>BROKER</dt><dd>${b.broker}</dd><dt>ENVIRONMENT</dt><dd>${b.environment.toUpperCase()}</dd><dt>CREDENTIALS</dt><dd>${b.configured?"CONFIGURED":"NOT CONFIGURED"}</dd><dt>ACCESS</dt><dd>${b.readOnly?"READ ONLY":"ORDER API ENABLED"}</dd><dt>LIVE ORDERS</dt><dd>${b.liveOrders?"ARMED":"LOCKED"}</dd></dl>`;
      this.views.admin.querySelector("#runtimeStatus").innerHTML=`<dl><dt>FRONTEND</dt><dd>8.12 BEE FUI</dd><dt>BACKEND</dt><dd>${data.version}</dd><dt>NODE</dt><dd>${data.process.node}</dd><dt>PLATFORM</dt><dd>${data.host.platform}</dd><dt>PID</dt><dd>${data.process.pid}</dd></dl>`;
      this.drawPerformance();
    } catch { this.views.admin.querySelector("#adminServices").innerHTML='<div class="connectome-empty error">BACKEND OFFLINE</div>'; }
  
    } finally {this.refreshAdminPending=false;}
  }

  async persistLearning() {
    try {
      const snapshot = this.organism.snapshot();
      await this.memorySuperintendence.record(snapshot, "PERIODIC");
    } catch { /* The failure is retained and displayed by the superintendent. */ }
  }

  async restoreLearning() {
    if(this.restoreLearningPending)return;this.restoreLearningPending=true;
    try {
    if (this.learningRestored) return;
    try {
      const data=await fetch("http://127.0.0.1:3001/learning/recent",{signal:AbortSignal.timeout(65000)}).then(r=>{if(!r.ok)throw new Error(String(r.status));return r.json()});
      const restored=this.organism.restorePersistentState(data);
      this.memorySuperintendence.memoryGeneration=data.memoryGeneration||null;
      // Applying a snapshot succeeds independently of the subsequent migration write.
      // A failed write must not reapply stale history over live observations.
      this.learningRestored=true;
      if (restored) {
        this.render();
        // Persist migrations (23→1,000 bees and strategy profiles) immediately.
        await this.memorySuperintendence.record(this.organism.snapshot(), "RESTORE_MIGRATION");
      }
      this.learningRestored = true;
    } catch (error) { this.memorySuperintendence.state.lastError=error?.message||String(error); }
  
    } finally {this.restoreLearningPending=false;}
  }

  async refreshLearning() {
    if(this.refreshLearningPending)return;this.refreshLearningPending=true;
    try {
    const node=this.views.memory.querySelector("#memoryStatus");
    try {
      const data=await this.memorySuperintendence.status();
      this.memoryAudit=data;
      if (!this.learningRestored) this.restoreLearning();
      const writeState=data.lastWriteOk&&data.integrity==='ok'?'VERIFIED':(data.client?.lastError?'FAILED':'WAITING');
      node.innerHTML=`<dl><dt>SUPERINTENDENCE</dt><dd class="${writeState==='VERIFIED'?'ok':'error'}">${writeState}</dd><dt>INTEGRITY</dt><dd>${this.safe(data.integrity||'UNKNOWN')}</dd><dt>LAST VERIFIED WRITE</dt><dd>${data.lastWriteAt||"WAITING"}</dd><dt>BEES STORED</dt><dd>${Number(data.latestBeeCount||0).toLocaleString()}</dd><dt>STRATEGY PROFILES</dt><dd>${Number(data.strategyProfileCount||0).toLocaleString()}</dd><dt>CAUSAL TRACES</dt><dd>${Number(data.learningTraceCount||0).toLocaleString()}</dd><dt>STRATEGIC EXPERIENCES</dt><dd>${Number(data.strategicExperiences||0).toLocaleString()}</dd><dt>WRITE ERROR</dt><dd>${this.safe(data.client?.lastError||data.lastWriteError||'NONE')}</dd></dl>`;
      this.views.memory.querySelector("#memoryConsolidation").innerHTML=`<dl><dt>OBSERVATIONS</dt><dd>${Number(data.samples).toLocaleString()}</dd><dt>MODE-LEARNING OBSERVATIONS</dt><dd>${Number(data.learningCycles).toLocaleString()}</dd><dt>TRADING OBSERVATIONS</dt><dd>${Number(data.tradingCycles).toLocaleString()}</dd><dt>SNAPSHOT SCHEMA</dt><dd>v${Number(data.snapshotSchema||0)}</dd><dt>UNIVERSAL MEMORY</dt><dd>${Number(data.universalMemoryEntries||0).toLocaleString()} / ${Number(data.universalMemoryMaxEntries||4096).toLocaleString()}</dd><dt>UNIVERSAL SIZE</dt><dd>${(Number(data.universalMemoryBytes||0)/1048576).toFixed(2)} / 64 MB</dd><dt>CONNECTOME</dt><dd>FLYWIRE v783 · SHARED ARCHITECTURE</dd><dt>CONSOLIDATED DAYS</dt><dd>${data.consolidatedDays}</dd><dt>RECOVERY</dt><dd>LAST VALID SNAPSHOT</dd><dt>RETENTION</dt><dd>24 H · 5 MIN · STRATEGIC LEARNING PERMANENT</dd></dl>`;
      const reports=await fetch("http://127.0.0.1:3001/learning/reports",{signal:AbortSignal.timeout(65000)}).then(r=>r.ok?r.json():{reports:[]});
      this.views.memory.querySelector("#memoryReports").innerHTML=(reports.reports||[]).map(r=>`<article><time>${this.safe(r.recordedAt)}</time><b>TICK ${r.tick} · ${this.safe(r.mode)} · ${this.safe(r.regime)}</b><span>${this.safe(r.action)} · REWARD ${Number(r.reward||0).toFixed(6)} · EQUITY ${Number(r.equity||100).toFixed(2)}</span></article>`).join("")||'<div class="connectome-empty">NO CYCLES RECORDED YET</div>';
    } catch(error) { node.innerHTML=`<div class="connectome-empty error">PERSISTENCE WRITE FAILED · ${this.safe(error?.message||'OFFLINE')}</div>`; }
  
    } finally {this.refreshLearningPending=false;}
  }

  async consolidateLearning() {
    try { await fetch("http://127.0.0.1:3001/learning/consolidate", {method:"POST"}); await this.refreshLearning(); }
    catch { /* MEMORY displays availability. */ }
  }

  async testBroker() {
    const node=this.views.admin.querySelector("#brokerTest");
    node.textContent="TESTINGâ€¦";
    try {
      const data=await fetch("http://127.0.0.1:3001/broker/trading212/test").then(r=>r.json().then(body=>{if(!r.ok)throw new Error(body.error||String(r.status));return body}));
      node.innerHTML=`<div class="connectome-status" data-online="true">CONNECTED · ${String(data.environment).toUpperCase()} · READ ONLY</div>`;
    } catch(error) { node.innerHTML=`<div class="connectome-status">NOT CONNECTED · ${this.safe(error.message)}</div>`; }
  }

  drawPerformance(){const canvas=this.views.admin.querySelector("#performanceGraph"),rect=canvas.getBoundingClientRect();if(!rect.width)return;canvas.width=rect.width*devicePixelRatio;canvas.height=180*devicePixelRatio;const c=canvas.getContext("2d"),w=canvas.width,h=canvas.height;c.clearRect(0,0,w,h);for(const [key,color] of [["used","#00e5ff"],["heap","#ff4bd8"],["cpu","#ffe45c"]]){c.beginPath();c.strokeStyle=color;c.lineWidth=2*devicePixelRatio;this.performanceHistory.forEach((p,i)=>{const x=i/119*w,y=h-p[key]*h;i?c.lineTo(x,y):c.moveTo(x,y)});c.stroke()}}

  initFullConnectome() {
    const view=this.views["full-connectome"];
    const assignments=[["ME / LO / LOP","PRICE · MOMENTUM · VOLUME"],["AL","NEWS CLASSIFICATION"],["AMMC","VOLATILITY SHOCK"],["LH","THREAT / OPPORTUNITY"],["MB","MEMORY / REWARD"],["SMP / SIP / SLP","MULTIMODAL INTEGRATION"],["CRE","DIVERGENCE RESOLUTION"],["PB / FB / EB / CX","MARKET REGIME / ACTION SELECTION"],["SEZ","CAPITAL HOMEOSTASIS"],["LAL / GNG","ORDER INTENTION · LOCKED"]];
    view.querySelector("#functionalAssignments").innerHTML=assignments.map(([bio,market])=>`<article><b>${bio}</b><span>${market}</span></article>`).join("");
    const form=view.querySelector("#connectomeSearch");
    form.insertAdjacentHTML("afterend",'<button type="button" id="connectomeNext" class="page-button">NEXT PAGE</button>');
    form.addEventListener("submit",(event)=>{event.preventDefault();this.connectomeOffset=0;this.queryFullConnectome(new FormData(event.currentTarget));});
    view.querySelector("#connectomeNext").addEventListener("click",()=>{this.connectomeOffset=(this.connectomeOffset||0)+Math.min(500,Math.max(1,Number(form.elements.limit.value)||100));this.queryFullConnectome(new FormData(form));});
    this.refreshConnectomeStatus();
  }

  async recoverConnectome() {
    const node=this.views["full-connectome"].querySelector("#fullConnectomeStatus");
    node.textContent="SEARCHING FOR AN EXISTING FLYWIRE DATABASEâ€¦";
    try { const data=await fetch("http://127.0.0.1:3001/connectome/recover",{method:"POST"}).then(r=>r.json().then(b=>{if(!r.ok)throw new Error(b.error||"not-found");return b}));node.textContent=`ONLINE · ${Number(data.connections).toLocaleString()} CONNECTIONS · ${Number(data.synapses).toLocaleString()} SYNAPSES`;node.dataset.online="true"; }
    catch(error){node.textContent=`DATABASE OFFLINE · ${this.safe(error.message)} · USE instalar_conectoma_completo.ps1`;node.dataset.online="false";}
  }

  async refreshConnectomeStatus() {
    const node=this.views["full-connectome"].querySelector("#fullConnectomeStatus");
    try { const data=await fetch("http://127.0.0.1:3001/connectome/status").then(r=>{if(!r.ok)throw new Error(String(r.status));return r.json()}); node.textContent=`ONLINE · ${Number(data.connections).toLocaleString()} CONNECTIONS · ${Number(data.synapses).toLocaleString()} SYNAPSES`; node.dataset.online="true"; }
    catch { node.textContent="AUTO-LOCATING FLYWIRE v783 DATABASEâ€¦"; node.dataset.online="false"; await this.recoverConnectome(); }
  }

  async queryFullConnectome(form) {
    const results=this.views["full-connectome"].querySelector("#connectomeResults");
    const params=new URLSearchParams();
    for(const key of ["pre","post","neuropil","limit"]){const value=String(form.get(key)||"").trim();if(value)params.set(key,value)}
    params.set("offset",String(this.connectomeOffset||0));
    if(!params.has("pre")&&!params.has("post")&&!params.has("neuropil")){results.innerHTML='<div class="connectome-empty">Enter a pre neuron, post neuron or neuropil.</div>';return}
    results.innerHTML='<div class="connectome-empty">QUERYING INDEXâ€¦</div>';
    try {
      const data=await fetch(`http://127.0.0.1:3001/connectome/connections?${params}`).then(r=>r.json().then(body=>{if(!r.ok)throw new Error(body.error||String(r.status));return body}));
      const rows=data.connections||[];
      results.innerHTML=rows.length?`<table><thead><tr><th>PRE</th><th>POST</th><th>NEUROPIL</th><th>SYN</th><th>PRIMARY NT</th><th>BIOLOGICAL WEIGHT</th><th>FUNCTIONAL LAYER</th></tr></thead><tbody>${rows.map(r=>{const nts=["ach","gaba","glut","da","ser","oct"].map(n=>[n,Number(r[n])||0]).sort((a,b)=>b[1]-a[1]);return `<tr><td>${r.pre_id}</td><td>${r.post_id}</td><td>${this.safe(r.neuropil)}</td><td>${Number(r.synapses).toLocaleString()}</td><td><i class="nt-dot nt-${nts[0][0]}"></i>${nts[0][0].toUpperCase()} ${(nts[0][1]*100).toFixed(1)}%</td><td>${Math.log1p(Number(r.synapses)).toFixed(3)}</td><td>${this.functionalLayer(r.neuropil)}</td></tr>`}).join("")}</tbody></table>`:'<div class="connectome-empty">NO MATCHING CONNECTIONS</div>';
    } catch(error) { results.innerHTML=`<div class="connectome-empty error">${this.safe(error.message)}</div>`; }
  }

  safe(value){return String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
  functionalLayer(neuropil){const n=String(neuropil||"").toUpperCase();if(/^(ME|LO|LOP|AME)/.test(n))return"SENSORY · PRICE";if(/^AL/.test(n))return"SENSORY · NEWS";if(/^(MB|CA|PED)/.test(n))return"MEMORY";if(/^(PB|FB|EB|NO)/.test(n))return"DECISION · REGIME";if(/^(SMP|SIP|SLP|CRE)/.test(n))return"INTEGRATION";if(/^SEZ/.test(n))return"HOMEOSTASIS";if(/^(LAL|GNG)/.test(n))return"ACTION · LOCKED";return"DISTRIBUTED INTEGRATION"}

  render() {
    const s = this.organism.snapshot();
    this.neurotransmitterPanel?.update(s);
    const processLines=(rows)=>rows.map(([k,v])=>`[${String(s.tick).padStart(6,"0")}] ${k.padEnd(19," ")} ${v}`).join("\n");
    const quoteRows=Object.entries(s.market?.assets||{}).slice(0,7).map(([symbol,item])=>[symbol.toUpperCase(),`${Number(item.price||0).toFixed(3)} · ${Number(item.change||0).toFixed(3)}%`]);
    this.views.market.querySelector("#marketIngestLog").textContent=processLines([["quote state",s.lab?.marketOpen?"OPEN":"CLOSED / STALE"],["quote age",s.lab?.quoteAgeMs==null?"NO QUOTE":`${Math.round(s.lab.quoteAgeMs/1000)} s`],["feeds",`${s.feeds.processed}/1000`],["divergence",pct(s.feeds.divergence)],...quoteRows]);
    this.views.market.querySelector("#marketDecisionLog").textContent=processLines([["regime",s.state.regime],["decision gate",pct(s.brain.DN)],["action",`${s.lab?.chosen?.asset||"-"} ${s.lab?.chosen?.action||"HOLD"}`],["confidence",pct(s.lab?.chosen?.confidence)],["quantity",Number(s.lab?.chosen?.quantity||0).toFixed(7)],["status",s.lab?.chosen?.status||"WAITING"],["wait",s.lab?.waitReason||"INITIALISING"],["execution","AUTONOMOUS PAPER"]]);
    this.views.market.querySelector("#marketMemoryLog").textContent=processLines([["learning cycles",s.state.learningCycles],["trading cycles",s.state.tradingCycles],["latency",`${s.telemetry.latencyMs.toFixed(2)} ms`],["virtual equity",Number(s.lab?.equity||100).toFixed(4)],["market reward",Number(s.lab?.marketReward||0).toFixed(7)],["cost penalty",Number(s.lab?.costPenalty||0).toFixed(7)],["pending",s.lab?.pendingAction?`#${s.lab.pendingAction.id} ${s.lab.pendingAction.asset}`:"NONE"],["real broker",this.executionStatus?.liveEnabled?"GATE READY":"LOCKED"]]);
    this.views.brain.querySelector("#brainRegions").innerHTML = BRAIN_REGIONS.map((r) => `<article><span>${r.id}</span><div><b>${r.name}</b><small>${r.market}</small></div><meter min="0" max="1" value="${s.brain[r.id] || 0}"></meter><strong>${pct(s.brain[r.id])}</strong></article>`).join("");
    this.views.organism.querySelector("#organismVitals").innerHTML = ["energy","reserves","hunger","stress","health","growth","plasticity","sleepPressure"].map((k) => `<div><span>${k}</span><b>${pct(s.state[k])}</b><i style="--v:${pct(s.state[k])}"></i></div>`).join("");
    this.views.organism.querySelector("#organismBehaviourMeta").innerHTML = `<div class="state-label ${s.state.regime.toLowerCase()}">${s.state.regime}</div><dl><dt>MACHINE NOISE</dt><dd>${this.machineNoise().toFixed(1)} / 7</dd><dt>ALIVE</dt><dd>${s.state.alive}</dd><dt>AGE / TICKS</dt><dd>${s.state.age}</dd><dt>DECISION GATE</dt><dd>${pct(s.brain.DN)}</dd></dl>`;
    this.views.life.querySelector("#lifeMode").textContent = s.state.operatingMode;
    this.views.life.querySelector("#lifeMode").dataset.mode = s.state.operatingMode;
    this.views.life.querySelector("#lifeBody").innerHTML = `<dl><dt>ENERGY / LIQUIDITY</dt><dd>${pct(s.state.energy)}</dd><dt>RESERVES</dt><dd>${pct(s.state.reserves)}</dd><dt>HEALTH</dt><dd>${pct(s.state.health)}</dd><dt>STRESS / RISK</dt><dd>${pct(s.state.stress)}</dd><dt>VISION / PRICE</dt><dd>${pct(s.environment?.vision)}</dd><dt>SMELL / NEWS</dt><dd>${pct(s.environment?.smell)}</dd><dt>MECHANOSENSE / VOLUME</dt><dd>${pct(s.environment?.mechanosense)}</dd><dt>DATA QUALITY</dt><dd>${pct(s.environment?.dataQuality)}</dd><dt>LEARNING CYCLES</dt><dd>${s.state.learningCycles}</dd><dt>TRADING CYCLES</dt><dd>${s.state.tradingCycles}</dd></dl>`;
    const lab=s.lab||{},choice=lab.chosen||{},evaluated=lab.lastEvaluatedAction || lab.evaluatedAction||{},bench=lab.benchmarks||{};
    this.views.lab.querySelector("#labAction").innerHTML=`<dl><dt>MARKET</dt><dd>${lab.marketOpen?"OPEN":"CLOSED / STALE"}</dd><dt>QUOTE AGE</dt><dd>${Math.round((lab.quoteAgeMs||0)/1000)} s</dd><dt>WAIT REASON</dt><dd>${lab.waitReason||"INITIALISING"}</dd><dt>PENDING ACTION</dt><dd>${lab.pendingAction?`#${lab.pendingAction.id} · ${lab.pendingAction.asset} · ${lab.pendingAction.action}`:"NONE"}</dd><dt>NEW ACTION</dt><dd>${choice.asset||"WAITING"} · ${choice.action||"HOLD"}</dd><dt>NEW STATUS</dt><dd>${choice.status||"WAITING"}</dd><dt>EXPLORATORY</dt><dd>${choice.exploratory?"YES":"NO"}</dd><dt>CONFIDENCE</dt><dd>${pct(choice.confidence)}</dd><dt>EVALUATED PREVIOUS</dt><dd>${evaluated.id?`#${evaluated.id} · ${evaluated.asset} · ${evaluated.action}`:"NONE YET"}</dd><dt>MARKET REWARD</dt><dd>${Number(lab.marketReward||0).toFixed(6)}</dd><dt>COST PENALTY</dt><dd>${Number(lab.costPenalty||0).toFixed(6)}</dd><dt>NET REWARD</dt><dd>${Number(lab.reward||0).toFixed(6)}</dd><dt>CREDIT SCHEMA</dt><dd>CAUSAL V${lab.creditAssignmentVersion||"-"}</dd><dt>LEARNING MIGRATION</dt><dd>${lab.learningReset?"OLD BIASES RESET":"CLEAN"}</dd><dt>SEED</dt><dd>${lab.seed||"-"}</dd></dl>`;
    const collective=lab.collectiveDecision;
    if(collective?.confidenceCalibration){const c=collective.confidenceCalibration;this.views.lab.querySelector('#labAction').insertAdjacentHTML('beforeend',`<p class="memory-confidence-status">UMBRAL / MEMORIA C: ${c.status==='CALIBRATED'?pct(c.minimumConfidence):'SIN EVIDENCIA SUFICIENTE'} / ${Number(c.samples)||0} experiencias válidas / ${this.safe(c.status)} / solo lectura</p>`);}
    if(collective)this.views.lab.querySelector('#labAction').insertAdjacentHTML('beforeend',`<h3>COLLECTIVE AUTHORIZATION</h3><p>${collective.population} BEE ? ${collective.directives.length} ASSET PROPOSALS ? RESERVE ${Number(collective.resources.reserve).toFixed(4)}</p><table><thead><tr><th>ASSET</th><th>AUTHORIZATION</th><th>SUPPORT / OPPOSE / ABSTAIN</th><th>EVIDENCE GROUPS</th><th>CONFIDENCE / RISK</th><th>REASON</th></tr></thead><tbody>${collective.directives.map(d=>`<tr><td>${this.safe(d.asset)}</td><td>${d.executionStatus||d.decision}</td><td>${d.supporting_bees.length} / ${d.opposing_bees.length} / ${d.abstaining_bees.length}</td><td>${d.distinct_evidence_groups} ? ${d.evidence_classification}</td><td>${pct(d.mean_confidence)} / ${pct(d.mean_risk)}</td><td>${this.safe(d.reasons.join(' / '))}</td></tr>`).join('')}</tbody></table>`);
    this.views.lab.querySelector("#labBody").innerHTML=`<dl><dt>INITIAL BUDGET</dt><dd>100.00</dd><dt>PAPER EQUITY</dt><dd>${Number(lab.equity??100).toFixed(2)}</dd><dt>CASH</dt><dd>${Number(lab.cash??100).toFixed(2)}</dd><dt>MICRO ALLOCATION</dt><dd>0.25 MIN · 0.5% TARGET</dd><dt>DRAWDOWN</dt><dd>${pct(lab.drawdown)}</dd><dt>POSITIONS</dt><dd>${Object.values(lab.positions||{}).filter(v=>v>0).length}</dd><dt>BROKER IMPACT</dt><dd>NONE</dd></dl>`;
    this.views.autotrade.querySelector("#paperLabState").innerHTML=`<dl><dt>MARKET</dt><dd>${lab.marketOpen?"OPEN":"CLOSED / STALE"}</dd><dt>QUOTE AGE</dt><dd>${Math.round((lab.quoteAgeMs||0)/1000)} s</dd><dt>WAIT REASON</dt><dd>${lab.waitReason||"INITIALISING"}</dd><dt>PENDING</dt><dd>${lab.pendingAction?`#${lab.pendingAction.id} · ${lab.pendingAction.asset} · ${lab.pendingAction.action}`:"NONE"}</dd><dt>LAST EVALUATED</dt><dd>${evaluated.id?`#${evaluated.id} · ${evaluated.asset} · ${evaluated.action}`:"NONE"}</dd><dt>NET REWARD</dt><dd>${Number(lab.reward||0).toFixed(7)}</dd><dt>LEARNING CYCLES</dt><dd>${s.state.learningCycles}</dd></dl>`;
    this.views.lab.querySelector("#labBenchmarks").innerHTML=`<table><thead><tr><th>MODEL</th><th>EQUITY</th><th>VS START</th></tr></thead><tbody>${[["FLY",lab.equity??100],["RANDOM",bench.random||100],["BUY & HOLD SPY",bench.buyHold||100],["CASH",bench.cash||100]].map(([n,v])=>`<tr><td>${n}</td><td>${Number(v).toFixed(2)}</td><td>${((Number(v)/100-1)*100).toFixed(3)}%</td></tr>`).join("")}</tbody></table>`;
    this.views.systems.querySelector("#systemTelemetry").innerHTML = `<dl><dt>TICK</dt><dd>${s.tick}</dd><dt>NODES</dt><dd>${s.telemetry.nodes}</dd><dt>LATENCY</dt><dd>${s.telemetry.latencyMs.toFixed(2)} ms</dd><dt>ERRORS</dt><dd>${s.telemetry.errors}</dd><dt>BLOCKED ORDERS</dt><dd>${s.telemetry.blocked}</dd></dl>`;
    this.views.systems.querySelector("#feedTelemetry").innerHTML = `<dl><dt>RECEIVED</dt><dd>${s.feeds.received}</dd><dt>PROCESSED</dt><dd>${s.feeds.processed} / 1000</dd><dt>DIVERGENCE</dt><dd>${pct(s.feeds.divergence)}</dd><dt>CONSENSUS</dt><dd>${pct(s.feeds.consensus)}</dd><dt>SHOCK</dt><dd>${pct(s.feeds.shock)}</dd><dt>CLUSTERS</dt><dd>${Object.keys(s.feeds.clusters).length}</dd></dl>`;
    this.views.systems.querySelector("#layerTelemetry").innerHTML = LAYERS.map((layer) => { const nodes = BRAIN_REGIONS.filter((r) => r.layer === layer); const avg = nodes.reduce((a, r) => a + (s.brain[r.id] || 0), 0) / Math.max(1, nodes.length); const load=Math.round(avg*100), state=load>=85?"SATURATED":load>=65?"HIGH LOAD":load>=35?"ACTIVE":"NOMINAL"; return `<div class="layer-pack"><b>${layer}</b><span>${nodes.length} NODES</span><em>SIGNAL · ${avg>0.05?'ACTIVE':'WAITING'}</em><meter min="0" max="1" value="${avg}"></meter><strong>LOAD ${load}%</strong><small>${state}</small></div>`; }).join("");
    this.views.opportunities.querySelector("#opportunityTable").innerHTML = `<table><thead><tr><th>ASSET</th><th>SHORT</th><th>LONG</th><th>CONFIDENCE</th><th>RISK</th><th>EVIDENCE</th></tr></thead><tbody>${s.opportunities.map((o) => `<tr><td>${assetIdentityMarkup(o.asset)}</td><td>${score(o.shortScore)}</td><td>${score(o.longScore)}</td><td>${pct(o.confidence)}</td><td>${pct(o.risk)}</td><td>${o.evidence.join(" · ")}</td></tr>`).join("")}</tbody></table>`;
    this.views.autotrade.querySelector("#riskGenome").innerHTML = `<dl><dt>MAX FRACTION / INTENT</dt><dd>${pct(s.state.riskBudget)}</dd><dt>HEALTH GATE</dt><dd>${pct(s.state.health)}</dd><dt>STRESS</dt><dd>${pct(s.state.stress)}</dd><dt>PAPER EXECUTION</dt><dd>${s.state.paperTradingEnabled===false?"PAUSED":!this.organism.financeHydrated?"WAITING FOR FINANCE":this.organism.finance?.error?"FINANCE ERROR":this.organism.financeOutbox?.queue.length?"WAITING FOR LEDGER": "ENABLED / SIGNAL AND RISK CHECKS"}</dd><dt>LIVE EXECUTION</dt><dd>${this.executionStatus?.liveEnabled?"GATED / READY":"LOCKED"}</dd><dt>LAST BROKER INTENT</dt><dd>${this.lastBrokerIntent?`${this.safe(this.lastBrokerIntent.status)} · ${this.safe(this.lastBrokerIntent.reason)}`:"NONE"}</dd></dl>`;
    this.views.autotrade.querySelector("#orderTable").innerHTML = `<table><thead><tr><th>SYMBOL</th><th>SIDE</th><th>SIZE</th><th>CONFIDENCE</th><th>STATUS</th><th>REASON</th></tr></thead><tbody>${s.orders.map((o) => `<tr><td>${assetIdentityMarkup(o.symbol)}</td><td>${o.side}</td><td>${pct(o.sizeFraction)}</td><td>${pct(o.confidence)}</td><td>${o.status}</td><td>${o.reason}</td></tr>`).join("")}</tbody></table>`;
    const f=this.financeState||s.finance?.state,financeNode=this.views.autotrade.querySelector('#financeState');if(financeNode)financeNode.innerHTML=f?`<div class="finance-kpis">${[['CASH',f.cash],['PORTFOLIO VALUE',f.portfolio_value],['NET HIVE VALUE',f.net_hive_value],['REALIZED P&L',f.realized_pnl],['UNREALIZED P&L',f.unrealized_pnl],['GROSS PROFIT',f.gross_profit],['GROSS LOSS',f.gross_loss],['NET PROFIT',f.net_profit],['FEES',f.total_fees],['SPREAD COST',f.total_spread_cost],['SLIPPAGE',f.total_slippage_cost],['TOTAL COSTS',f.total_costs],['TRADES',f.trades],['WIN RATE',`${(Number(f.win_rate||0)*100).toFixed(1)}%`]].map(([k,v])=>`<article><span>${k}</span><b>${typeof v==='number'?v.toFixed(4):v}</b></article>`).join('')}</div><p class="bio-note">LEDGER SQLITE · FINANCE DB · ${f.integrity==='ok'?'INTEGRITY OK':'CHECK REQUIRED'} · LIVE ACCOUNT LOCKED</p>${this.financeDetails()}`:`<p class="finance-offline">FINANCE OFF · ${this.safe(this.financeError||s.finance?.error||'FINANCE DATABASE NOT AVAILABLE')}</p>`;
    this.drawBrain();
    this.dispatchAutotrade(s);
  }

  async dispatchAutotrade(snapshot) {
    if (!this.executionStatus?.liveEnabled || this.executionDispatching) return;
    const chosen=snapshot.lab?.chosen, market=this.organism.lastMarket||{};
    if (!chosen?.id || chosen.status!=="PENDING_EVALUATION" || !["BUY","SELL"].includes(chosen.action) || this.lastDispatchedAction===chosen.id) return;
    const quote=market.assets?.[String(chosen.asset||"").toLowerCase()];
    const price=Number(quote?.price),quoteTimestamp=quote?.quoteTimestamp||quote?.quoteTime||market.quoteTimestamp||market.quoteTime;
    const quoteMs=Date.parse(quoteTimestamp)||Number(quoteTimestamp)||0;
    if (!Number.isFinite(price)||price<=0||!quoteMs) return;
    const quantity=Math.abs(Number(chosen.quantity)||0);
    const sizeFraction=Math.min(.005,Math.max(.0001,(quantity*price)/100));
    if (!quantity) return;
    this.executionDispatching=true;
    try {
      const response=await fetch("http://127.0.0.1:3001/execution/intents",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({symbol:chosen.asset,side:chosen.action,sizeFraction,confidence:chosen.confidence,estimatedPrice:price,quantity,quoteTimestamp:new Date(quoteMs).toISOString(),periodKey:String(quoteMs)})});
      const result=await response.json();
      if (!response.ok) throw new Error(result.error||String(response.status));
      this.lastDispatchedAction=chosen.id;
      this.lastBrokerIntent=result;
    } catch(error) { this.lastBrokerIntent={status:"REJECTED",reason:String(error.message||error)}; }
    finally { this.executionDispatching=false; }
  }

  async loadSwc() {
    try {
      const text = await fetch(new URL("../data/vfb/VFB_00101567/volume.swc", import.meta.url)).then((r) => r.text());
      this.swc = text.split(/\r?\n/).filter((line) => line && !line.startsWith("#")).map((line) => { const [id,type,x,y,z,r,parent] = line.trim().split(/\s+/).map(Number); return { id,type,x,y,z,r,parent }; });
      this.views.brain.querySelector("#brainNodeCount").textContent = `${this.swc.length.toLocaleString()} SWC NODES`;
      this.drawBrain();
    } catch { const count=this.views.brain.querySelector("#brainNodeCount");if(count)count.textContent = "SWC UNAVAILABLE"; }
  }

  async loadConnectome() {
    try {
      const summary = await fetch(new URL("../data/flywire/connectome_summary_783.json", import.meta.url)).then((r) => r.json());
      this.connectomeSummary = summary;
      this.organism.setConnectome(summary);
      // Loading structural reference must not advance a trading cycle.
      const t=summary.totals;
      this.views.connectome.querySelector("#connectomeTotals").innerHTML=`<dl><dt>NEURONS IN CONNECTIONS</dt><dd>${t.neurons_in_connections.toLocaleString()}</dd><dt>CONNECTION ROWS</dt><dd>${t.connection_rows.toLocaleString()}</dd><dt>CHEMICAL SYNAPSES</dt><dd>${t.synapses.toLocaleString()}</dd><dt>NEUROPILS</dt><dd>${t.neuropils}</dd><dt>LICENSE</dt><dd>${summary.dataset.license}</dd><dt>DOI</dt><dd>${summary.dataset.doi}</dd></dl>`;
      const nts=["ach","gaba","glut","da","ser","oct"]; const weighted=Object.fromEntries(nts.map(n=>[n,0])); let total=0;
      for(const region of summary.neuropils){total+=region.synapses;for(const n of nts)weighted[n]+=region.synapses*(region.neurotransmitters[n]||0)}
      this.neurotransmitterPanel?.setStructural(weighted,total);
      const maxNeuropilSynapses=Math.max(1,...summary.neuropils.map(n=>Number(n.synapses)||0));
      const neuropilTarget=this.views.connectome.querySelector("#connectomeNeuropils");if(neuropilTarget)neuropilTarget.innerHTML=summary.neuropils.map(n=>`<article><b>${n.neuropil}</b><span>${n.synapses.toLocaleString()} syn</span><small>${n.edges.toLocaleString()} directed edges</small><i aria-label="Relative load"><em style="width:${Math.max(2,(Number(n.synapses)||0)/maxNeuropilSynapses*100).toFixed(1)}%"></em></i></article>`).join("");
      this.connectomeInsight?.setSummary(summary.neuropils);
      this.render();
    } catch(error) { const target=this.views.connectome.querySelector("#connectomeTotals");if(target)target.textContent="CONNECTOME INDEX UNAVAILABLE: "+String(error.message||error); }
  }

  drawBrain() {
    const canvas = this.views.brain.querySelector("#flyBrainCanvas"); if (!canvas || !this.swc?.length) return;
    const rect = canvas.getBoundingClientRect(); canvas.width = Math.max(600, rect.width * devicePixelRatio); canvas.height = Math.max(420, rect.height * devicePixelRatio);
    const ctx = canvas.getContext("2d"); const w = canvas.width, h = canvas.height; ctx.clearRect(0,0,w,h);
    const xs=this.swc.map(n=>n.x), ys=this.swc.map(n=>n.y); const minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys); const sx=(w*.86)/(maxX-minX||1),sy=(h*.82)/(maxY-minY||1),scale=Math.min(sx,sy); const map=new Map(this.swc.map(n=>[n.id,n]));
    ctx.lineWidth=.55*devicePixelRatio; ctx.strokeStyle="rgba(0,229,255,.28)"; ctx.beginPath();
    for(const n of this.swc){const p=map.get(n.parent);if(!p)continue;const x=(n.x-minX)*scale+w*.07,y=h*.91-(n.y-minY)*scale,px=(p.x-minX)*scale+w*.07,py=h*.91-(p.y-minY)*scale;ctx.moveTo(px,py);ctx.lineTo(x,y);}ctx.stroke();
    const glow=radialGradient(ctx,w/2,h/2,0,w/2,h/2,w*.45);glow.addColorStop(0,"rgba(255,75,216,.13)");glow.addColorStop(1,"rgba(0,229,255,0)");ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
  }

  injectStyles() { const style=document.createElement("style"); style.textContent=`
    .bio-root{display:none;position:fixed;inset:68px 18px 18px;z-index:10002;color:#d8faff;font-family:Inter,Arial,sans-serif;overflow:auto;background:radial-gradient(circle at 50% 40%,rgba(0,229,255,.07),transparent 45%),rgba(2,4,10,.96)}
    .bio-view{display:none;min-height:100%;padding:12px}.bio-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}.bio-card{padding:16px;border:1px solid rgba(0,229,255,.22);background:rgba(3,12,19,.86);box-shadow:0 0 26px rgba(0,229,255,.06)}.bio-card.wide{grid-column:1/-1}.bio-card.full{min-height:calc(100vh - 110px)}
    .bio-card h2{margin:0 0 14px;color:#00e5ff;font-size:10px;letter-spacing:.16em}.bio-note{color:#6e8d99;font-size:10px}.brain-layout{grid-template-columns:minmax(420px,1.25fr) minmax(380px,.75fr)}.brain-canvas-card canvas{width:100%;height:calc(100vh - 180px);min-height:420px}.brain-meta{display:flex;justify-content:space-between;color:#577886;font-size:8px;letter-spacing:.1em}
    .region-list{max-height:calc(100vh - 140px);overflow:auto}.region-list article{display:grid;grid-template-columns:32px 1fr 82px 38px;align-items:center;gap:8px;padding:7px;border-bottom:1px solid rgba(0,229,255,.08)}.region-list article>span{color:#ff4bd8;font-weight:800}.region-list b,.region-list small{display:block}.region-list b{font-size:9px}.region-list small{margin-top:2px;color:#65818e;font-size:7px}.region-list strong{font-size:8px;text-align:right}
    .nt-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}.nt-grid div{display:grid;grid-template-columns:40px 1fr 36px;align-items:center;gap:7px;font-size:8px}.neuropil-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:7px;max-height:calc(100vh - 300px);overflow:auto}.neuropil-grid article{position:relative;padding:9px;background:rgba(255,255,255,.025);overflow:hidden}.neuropil-grid b,.neuropil-grid span,.neuropil-grid small{display:block}.neuropil-grid b{color:#00e5ff}.neuropil-grid span,.neuropil-grid small{color:#688793;font-size:7px}.neuropil-grid i{display:block;width:var(--v);height:2px;margin:6px 0;background:#ff4bd8}
    meter{width:100%;height:5px;accent-color:#00e5ff}.vital-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}.vital-grid div{position:relative;padding:12px;background:rgba(255,255,255,.025);overflow:hidden}.vital-grid span{display:block;color:#6b8996;font-size:8px;text-transform:uppercase}.vital-grid b{font-size:20px}.vital-grid i{position:absolute;left:0;bottom:0;width:var(--v);height:2px;background:#00e5ff}.organism-equalizer{display:block;width:100%;height:230px}.state-label{text-align:center;color:#00e5ff;font-size:12px;letter-spacing:.18em;margin:-18px 0 14px}.state-label.defence{color:#ff5577}.connectome-life-cycle{display:block;width:100%;height:245px;border:1px solid rgba(0,229,255,.08);background:#01070b}
    dl{display:grid;grid-template-columns:1fr auto;margin:0;gap:8px;font-size:9px}dt{color:#688693}dd{margin:0;color:#e7fbff}.layer-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}.layer-grid div{display:grid;grid-template-columns:1fr auto;gap:6px;padding:10px;background:rgba(255,255,255,.025)}.layer-grid meter{grid-column:1/-1}.layer-grid span{color:#66838f;font-size:8px}.layer-grid strong{font-size:8px}
    table{width:100%;border-collapse:collapse;font-size:9px}th,td{padding:10px;border-bottom:1px solid rgba(0,229,255,.1);text-align:left}th{color:#668794;font-size:8px;letter-spacing:.1em}.execution-lock{padding:28px;border:1px solid rgba(255,85,119,.35);color:#ff5577;text-align:center;font-size:24px;letter-spacing:.22em}.bio-card p{color:#78939e;font-size:10px;line-height:1.6}
    .full-connectome-layout{grid-template-columns:1.25fr .75fr}.full-toolbar{grid-column:1/-1}.connectome-status{margin-bottom:12px;color:#ff5577;font-size:9px;letter-spacing:.1em}.connectome-status[data-online="true"]{color:#5dffb0}#connectomeSearch{display:grid;grid-template-columns:1fr 1fr 1fr 90px auto;gap:8px;align-items:end}#connectomeSearch label{color:#668794;font-size:7px;letter-spacing:.1em}#connectomeSearch input{box-sizing:border-box;width:100%;margin-top:5px;padding:9px;border:1px solid rgba(0,229,255,.25);background:#02070c;color:#d8faff}#connectomeSearch button{padding:10px 14px;border:1px solid #00e5ff;background:rgba(0,229,255,.08);color:#00e5ff;font-size:8px;letter-spacing:.1em}.connectome-results{max-height:47vh;overflow:auto}.connectome-empty{padding:40px;color:#668794;text-align:center}.connectome-empty.error{color:#ff5577}.assignment-list{display:grid;grid-template-columns:1fr 1fr;gap:6px}.assignment-list article{padding:9px;background:rgba(255,255,255,.025)}.assignment-list b,.assignment-list span{display:block}.assignment-list b{color:#00e5ff;font-size:8px}.assignment-list span{margin-top:3px;color:#78939e;font-size:7px}.nt-dot{display:inline-block;width:6px;height:6px;margin-right:5px;border-radius:50%;background:#aaa}.nt-ach{background:#00e5ff}.nt-gaba{background:#a86bff}.nt-glut{background:#ff9c45}.nt-da{background:#ffe45c}.nt-ser{background:#5dff9a}.nt-oct{background:#ff5577}
    .performance-graph{display:block;width:100%;height:180px;border:1px solid rgba(0,229,255,.12);background:linear-gradient(rgba(0,229,255,.03) 1px,transparent 1px);background-size:100% 25%}.ok{color:#5dffb0}.page-button{float:right;margin-top:8px;padding:7px 12px;border:1px solid rgba(0,229,255,.35);background:#02070c;color:#00e5ff;font-size:8px}.life-mode{padding:34px;border:1px solid rgba(0,229,255,.4);color:#00e5ff;text-align:center;font-size:28px;letter-spacing:.2em}.life-mode[data-mode="TRADING"]{border-color:#5dffb0;color:#5dffb0;box-shadow:0 0 30px rgba(93,255,176,.12)}
    .dimension-tabs{position:sticky;top:0;z-index:5;display:flex;justify-content:center;padding:8px;background:rgba(1,4,8,.94);border-bottom:1px solid rgba(0,229,255,.12)}.dimension-tab{min-width:180px;padding:9px 16px;border:1px solid rgba(0,229,255,.15);background:#03090d;color:#68828b;font:700 8px ui-monospace,monospace;letter-spacing:.12em;cursor:pointer}.dimension-tab.active{color:#dfffff;border-color:#00dff0;background:rgba(0,229,255,.075);box-shadow:inset 0 -2px #00e5ff}.dimension-pane{display:none}.dimension-deck[data-dimension-mode="neon"] .dimension-neon,.dimension-deck[data-dimension-mode="nested"] .dimension-nested,.dimension-deck[data-dimension-mode="reactable"] .dimension-reactable,.dimension-deck[data-dimension-mode="bee-activity"] .dimension-bee-activity,.dimension-deck[data-dimension-mode="bee-activity-expanded"] .dimension-bee-activity-expanded,.dimension-deck[data-dimension-mode="connectome-grid"] .dimension-connectome-grid{display:block}.dimension-deck[data-dimension-mode="all"]{display:grid;grid-template-columns:1fr 1fr;gap:8px}.dimension-deck[data-dimension-mode="all"] .dimension-pane{display:block;min-width:0}.dimension-deck[data-dimension-mode="all"] .multidimensional-layout{grid-template-columns:1fr;min-height:0}.dimension-deck[data-dimension-mode="all"] .multidimensional-panel{display:none}.dimension-deck[data-dimension-mode="all"] #multiCanvas,.dimension-deck[data-dimension-mode="all"] #reactableCanvas{height:calc(100vh - 205px);min-height:470px}.multidimensional-layout{grid-template-columns:minmax(520px,1fr) 310px;min-height:calc(100vh - 155px)}.multidimensional-stage{position:relative;min-height:620px;overflow:hidden;background:radial-gradient(circle at 50% 48%,rgba(57,40,130,.17),rgba(0,229,255,.035) 38%,rgba(3,12,19,.92) 72%)}#multiCanvas{display:block;width:100%;height:calc(100vh - 215px);min-height:540px;cursor:grab;touch-action:none}#multiCanvas:active{cursor:grabbing}.multi-hint,.reactable-hint{position:absolute;right:20px;bottom:14px;color:#587985;font-size:7px;letter-spacing:.13em}.multidimensional-panel{overflow:auto}.multidimensional-panel dl{gap:12px}.multi-section{margin-top:30px!important}.multi-layers{display:grid;gap:8px}.multi-layers label{display:flex;align-items:center;gap:9px;padding:9px;border:1px solid rgba(0,229,255,.09);color:#8cabb5;font-size:8px;letter-spacing:.08em;cursor:pointer}.multi-layers input{accent-color:#00e5ff}.multi-reset{float:none;width:100%;margin-top:14px}.reactable-stage{position:relative;min-height:calc(100vh - 155px);overflow:hidden;padding:0!important;background:#010203}.reactable-title{position:absolute;z-index:2;top:14px;left:18px;right:18px;display:flex;align-items:flex-start;justify-content:space-between;pointer-events:none}.reactable-title p{margin:4px 0;color:#63828b;font-size:8px;letter-spacing:.08em}.reactable-title button{pointer-events:auto;margin:0}#reactableCanvas{display:block;width:100%;height:calc(100vh - 155px);min-height:590px;cursor:crosshair;touch-action:none}.cyan{color:#00e5ff}.magenta{color:#ff4bd8}.yellow{color:#ffe45c}
    .process-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;min-height:calc(100vh - 115px)}.process-window{display:grid;grid-template-rows:auto 280px 1fr;min-width:0}.process-orb{width:100%;height:280px}.process-window pre{min-height:220px;margin:0;padding:14px;overflow:auto;border:1px solid rgba(0,229,255,.10);background:#010509;color:#78dce7;font:9px/2 Consolas,monospace;white-space:pre-wrap}.memory-reports{min-height:260px}.memory-reports #memoryReports{display:grid;gap:5px;max-height:38vh;overflow:auto}.memory-reports article{display:grid;grid-template-columns:190px 1fr 1.4fr;gap:12px;padding:8px;border-bottom:1px solid rgba(0,229,255,.08);font-size:8px}.memory-reports time{color:#577886}.memory-reports span{color:#8faab4}.connectome-recover{float:none;margin:0 0 12px}.connectome-auto{display:inline-block;margin:0 0 12px;color:#5dffb0;font-size:11px;letter-spacing:.12em}

    .hive-grid{display:grid;grid-template-columns:minmax(620px,1.55fr) minmax(290px,.45fr);gap:10px}.hive-space{position:relative;min-height:calc(100vh - 145px);overflow:hidden;background:radial-gradient(circle at 50% 46%,rgba(0,229,255,.055),rgba(255,75,216,.025) 34%,#010509 74%)}.hive-space header{position:absolute;z-index:2;left:15px;top:10px;pointer-events:none}.hive-space #hiveCanvas{display:block;width:100%;height:calc(100vh - 155px);min-height:610px}.hive-legend{position:absolute;bottom:12px;left:15px;color:#587985;font:7px monospace;letter-spacing:.12em}.hive-console{overflow:auto}.hive-console h2:not(:first-child){margin-top:24px}.bee-slider{display:grid;grid-template-columns:108px 1fr 34px;gap:8px;align-items:center;margin:9px 0;color:#8ec7d4;font:8px monospace}.bee-slider input{accent-color:#00e5ff}.bee-slider output{color:#d9faff}.hive-order{display:grid;grid-template-columns:55px 55px 1fr;gap:6px;padding:6px 4px;border-bottom:1px solid rgba(0,229,255,.08);font:7px monospace}.hive-order b{color:#d9faff}.hive-order span{color:#00e5ff}.hive-order em{color:#688a94;font-style:normal}
    .bee-activity-stage{height:calc(100vh - 155px);min-height:590px;background:#010306;position:relative}.bee-activity-stage canvas{width:100%;height:100%;display:block}.bee-activity-stage aside{position:absolute;right:18px;top:18px;width:280px;padding:14px;border:1px solid #0078bd;background:rgba(0,5,12,.88);color:#8fd6ff;font:13px Helvetica}.bee-activity-info{font:13px/1.6 Consolas,monospace;color:#d8f2ff}.layer-grid meter{accent-color:#ff243d!important}.layer-grid strong{color:#ff243d!important;font-size:15px!important}.layer-grid b{color:#39ff88!important;font-size:14px!important}.layer-grid span{font-size:13px!important}.layer-grid>div{border-color:rgba(57,255,136,.28)!important}.super-instance{left:auto!important;right:18px!important}.bee-profile #beeStateDonut{height:150px!important;width:100%;display:block;background:#000}.bee-profile canvas{box-shadow:none!important;filter:none!important}.pharma-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.pharma-card{position:relative;border:1px solid rgba(215,255,245,.30)!important;background:linear-gradient(180deg,rgba(255,255,255,.035),rgba(0,0,0,.08))!important;padding:18px!important;box-shadow:inset 0 0 0 1px rgba(255,255,255,.025)}.pharma-wide{grid-column:1/-1}.pharma-card h2{font:800 22px/1 Helvetica,Arial!important;letter-spacing:.08em!important;color:#f3fff9!important;margin:8px 0 18px!important}.pharma-code{font:700 13px/1.2 Helvetica,Arial;color:#8ba49d;letter-spacing:.12em}.pharma-card dl{font:700 16px/1.25 Helvetica,Arial!important;gap:12px!important}.pharma-card dt{font-size:15px!important;letter-spacing:.06em;color:#9fb4ae!important}.pharma-card dd{font-size:20px!important;color:#fff!important}.layer-grid{grid-template-columns:repeat(4,minmax(180px,1fr))!important;gap:10px!important}.layer-grid .layer-pack{display:grid!important;grid-template-columns:1fr auto!important;gap:8px!important;padding:14px!important;border:1px solid rgba(126,255,211,.28)!important;background:#020706!important}.layer-pack b{font:800 18px Helvetica!important;text-transform:uppercase;color:#f5fff9!important}.layer-pack span{font:700 15px Helvetica!important;color:#a8bbb5!important}.layer-pack em{grid-column:1/-1;font:800 14px Helvetica;color:#54ffae;font-style:normal}.layer-pack meter{grid-column:1/-1;width:100%;height:12px;accent-color:#ff315c!important}.layer-pack strong{font:900 19px Helvetica!important;color:#ff315c!important}.layer-pack small{font:800 13px Helvetica;color:#ff8ca5;text-align:right}.connectome-pharma{grid-template-columns:minmax(300px,.72fr) minmax(480px,1.28fr)}.neuropil-pharma{grid-row:span 2}.neuropil-pharma #connectomeNeuropils{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;max-height:calc(100vh - 220px);overflow:auto}.neuropil-pharma article{display:grid;grid-template-columns:1fr auto;gap:6px;padding:12px;border:1px solid rgba(0,229,255,.18);background:#010706}.neuropil-pharma article b{font:800 17px Helvetica;color:#f5ffff}.neuropil-pharma article span{font:800 16px Helvetica;color:#35f3ff}.neuropil-pharma article small{grid-column:1/-1;font:700 13px Helvetica;color:#8ba8ad}.neuropil-pharma article i{grid-column:1/-1;height:4px;background:linear-gradient(90deg,#7d5cff var(--v),rgba(255,255,255,.06) var(--v));box-shadow:0 0 8px rgba(125,92,255,.35)}.nt-grid div{font-size:15px!important}.nt-grid b{font-size:18px!important}.creature-insight-card #creatureInsight{font:600 17px/1.65 Helvetica,Arial!important}.super-instance{position:fixed!important;z-index:2147483000!important;right:18px!important;left:auto!important;bottom:18px!important;opacity:.42!important;transition:opacity .35s ease,transform .35s ease!important;pointer-events:auto}.super-instance.active{opacity:1!important;transform:translateY(-2px)} .memory-pharma #memoryStatus,.memory-pharma #memoryConsolidation{font:700 16px/1.55 Helvetica,Arial;color:#eafff5}.memory-pharma #memoryStatus b,.memory-pharma #memoryConsolidation dd{font-size:21px!important;color:#fff!important}.memory-contract p{font:700 15px/1.65 Helvetica,Arial;color:#b9d4ca;letter-spacing:.025em}.memory-pharma .memory-reports article{font-size:13px!important;grid-template-columns:180px 1fr 1.6fr;padding:11px!important}.memory-pharma .memory-reports time,.memory-pharma .memory-reports span{font-size:13px!important}.dimension-deck{position:relative}.dimension-deck.bee-layer-on[data-dimension-mode="neon"] .dimension-bee-activity{display:block!important;position:absolute;inset:0;z-index:12;pointer-events:auto;background:transparent}.dimension-deck.bee-layer-on[data-dimension-mode="neon"] .dimension-bee-activity .bee-activity-stage{background:transparent!important}.dimension-deck.bee-layer-on[data-dimension-mode="neon"] .dimension-bee-activity canvas{background:transparent!important}.bee-layer-toggle{border-color:rgba(0,157,255,.45)!important;color:#8fd6ff!important}.bee-layer-toggle.active{background:rgba(0,157,255,.14)!important;box-shadow:inset 0 -2px #009dff!important}.bee-activity-stage aside h2{font-size:20px!important}.bee-activity-stage aside{width:320px!important;font-size:14px!important;border-color:#009dff!important}.bee-activity-info{font-size:14px!important}.pharma-card .page-button{font-size:14px!important;font-weight:800!important}@media(max-width:1000px){.bio-grid,.brain-layout,.full-connectome-layout,.multidimensional-layout,.process-grid,.dimension-deck[data-dimension-mode="all"]{grid-template-columns:1fr}.layer-grid{grid-template-columns:1fr 1fr}.bio-card.wide{grid-column:auto}#connectomeSearch{grid-template-columns:1fr 1fr}.full-toolbar{grid-column:auto}.multidimensional-stage{min-height:520px}#multiCanvas,#reactableCanvas{height:58vh;min-height:440px}.dimension-tabs{overflow-x:auto;justify-content:flex-start}.dimension-tab{min-width:145px}.memory-reports article{grid-template-columns:1fr}}

    .brain-evolution-layout,.connectome-insight-layout{display:grid;grid-template-columns:minmax(520px,1.35fr) minmax(330px,.65fr);gap:12px}.morphogenic-stage canvas,.functional-wheel canvas,.connectome-wheel-card canvas{display:block;width:100%;height:calc(100vh - 205px);min-height:520px}.functional-wheel canvas{height:54vh;min-height:390px}.region-list.compact{max-height:26vh;overflow:auto}.connectome-wheel-card{overflow:hidden}.creature-insight-card #creatureInsight{font:500 16px/1.65 Helvetica,Arial;color:#d7f5f7;letter-spacing:.01em}.connectome-grid-stage{position:relative;min-height:calc(100vh - 160px);overflow:hidden;background:#010203}.connectome-grid-stage header{position:absolute;z-index:2;left:18px;top:14px;pointer-events:none}.connectome-grid-stage header p{color:#6f8e96;font:10px Helvetica}.connectome-grid-stage canvas{display:block;width:100%;height:calc(100vh - 165px);min-height:590px}.connectome-grid-hud{position:absolute;right:18px;bottom:16px;display:grid;gap:4px;text-align:right;font:10px Helvetica;color:#8eb6bd}.connectome-grid-hud b{color:#fff}.paper-lab{min-height:180px}.bee-activity-stage{height:calc(100vh - 155px);min-height:590px;background:#010306;position:relative}.bee-activity-stage canvas{width:100%;height:100%;display:block}.bee-activity-stage aside{position:absolute;right:18px;top:18px;width:280px;padding:14px;border:1px solid #0078bd;background:rgba(0,5,12,.88);color:#8fd6ff;font:13px Helvetica}.bee-activity-info{font:13px/1.6 Consolas,monospace;color:#d8f2ff}.layer-grid meter{accent-color:#ff243d!important}.layer-grid strong{color:#ff243d!important;font-size:15px!important}.layer-grid b{color:#39ff88!important;font-size:14px!important}.layer-grid span{font-size:13px!important}.layer-grid>div{border-color:rgba(57,255,136,.28)!important}.super-instance{left:auto!important;right:18px!important}.bee-profile #beeStateDonut{height:150px!important;width:100%;display:block;background:#000}.bee-profile canvas{box-shadow:none!important;filter:none!important} @media(max-width:1000px){.brain-evolution-layout,.connectome-insight-layout{grid-template-columns:1fr}.morphogenic-stage canvas,.connectome-wheel-card canvas{height:58vh}}
  `; document.head.appendChild(style); const manifoldStyle=document.createElement("style");manifoldStyle.textContent=`
    .manifold-layout{display:grid;grid-template-columns:minmax(520px,1fr) 300px;gap:12px;min-height:calc(100vh - 155px)}.manifold-stage{position:relative;padding:0!important;overflow:hidden;background:radial-gradient(circle at 50% 50%,rgba(0,229,255,.09),#010509 67%);animation:none}.manifold-head{position:absolute;z-index:2;left:16px;right:16px;top:14px;display:flex;justify-content:space-between;pointer-events:none}.manifold-head p{margin:3px 0!important;font:7px monospace!important;letter-spacing:.08em}.manifold-controls{display:flex;gap:5px;pointer-events:auto}.manifold-controls .page-button{float:none;margin:0;cursor:pointer}.manifold-panel{overflow:auto}.manifold-panel h2:not(:first-child){margin-top:28px}.manifold-legend{display:grid;grid-template-columns:repeat(4,1fr);gap:5px;margin:22px 0}.manifold-legend i{padding:7px;border:1px dashed var(--c);color:var(--c);font:700 8px monospace;text-align:center;font-style:normal;box-shadow:0 0 10px color-mix(in srgb,var(--c) 35%,transparent)}.dependency-title{margin-top:12px!important}.dependency-diagram{display:block;width:100%;height:190px;border:1px solid rgba(0,229,255,.1)}.process-window{grid-template-rows:auto 280px minmax(170px,1fr) auto 190px!important}.reactable-directory{position:absolute;z-index:4;left:12px;top:74px;width:205px;background:rgba(1,8,12,.45);border:1px solid rgba(0,229,255,.22);backdrop-filter:blur(4px);color:#bdebf2}.reactable-directory-toggle{width:100%;padding:9px;border:0;border-bottom:1px solid rgba(0,229,255,.16);background:rgba(0,0,0,.22);color:#cfffff;text-align:left;font:700 8px monospace}.reactable-directory-body{padding:7px;max-height:440px;overflow:auto}.reactable-directory[data-open="false"] .reactable-directory-body{display:none}.reactable-directory p{margin:2px 3px 9px!important;color:rgba(190,230,235,.62)!important;font:7px/1.5 monospace!important}.reactable-directory article{display:grid;grid-template-columns:18px 1fr auto;align-items:center;gap:5px;padding:7px 4px;border-top:1px solid color-mix(in srgb,var(--signal) 25%,transparent);background:linear-gradient(90deg,color-mix(in srgb,var(--signal) 9%,transparent),transparent)}.reactable-directory i,.reactable-directory strong{color:var(--signal);font:700 8px monospace}.reactable-directory span{display:grid}.reactable-directory b{font:700 7px monospace}.reactable-directory small{font:6px monospace;color:rgba(210,240,244,.55)}.automatic-paper{grid-column:1/-1}.automatic-paper header{display:flex;justify-content:space-between;gap:20px}.automatic-paper header p{color:#7897a0;font:8px monospace}.paper-switch{display:flex;align-items:center;gap:8px;color:#8fffb0;font:8px monospace}.paper-switch input{accent-color:#56ff88}.paper-operational-state{display:grid;grid-template-columns:180px 1fr 1fr;gap:12px}.paper-status{display:grid;place-content:center;border:1px solid #49ff8870;background:rgba(40,255,115,.04);text-align:center}.paper-status strong{color:#68ff96;font:11px monospace}.paper-status small{margin-top:8px;color:#76929b;font:7px monospace}.paper-operational-state dl{display:grid;grid-template-columns:1fr 1fr;gap:6px}.paper-positions{display:grid;gap:5px;align-content:start}.paper-positions i{display:flex;justify-content:space-between;padding:7px;border-left:2px solid #00e5ff;background:#00e5ff0b;font:8px monospace;font-style:normal}.paper-ledger{margin-top:14px;max-height:310px;overflow:auto}.paper-ledger table{width:100%}@keyframes manifoldGlitch{0%,96%,100%{filter:none}97%{filter:hue-rotate(22deg) contrast(1.18);transform:translateX(1px)}98%{filter:hue-rotate(-18deg);transform:translateX(-2px)}99%{filter:none;transform:none}}.bee-activity-stage{height:calc(100vh - 155px);min-height:590px;background:#010306;position:relative}.bee-activity-stage canvas{width:100%;height:100%;display:block}.bee-activity-stage aside{position:absolute;right:18px;top:18px;width:280px;padding:14px;border:1px solid #0078bd;background:rgba(0,5,12,.88);color:#8fd6ff;font:13px Helvetica}.bee-activity-info{font:13px/1.6 Consolas,monospace;color:#d8f2ff}.layer-grid meter{accent-color:#ff243d!important}.layer-grid strong{color:#ff243d!important;font-size:15px!important}.layer-grid b{color:#39ff88!important;font-size:14px!important}.layer-grid span{font-size:13px!important}.layer-grid>div{border-color:rgba(57,255,136,.28)!important}.super-instance{left:auto!important;right:18px!important}.bee-profile #beeStateDonut{height:150px!important;width:100%;display:block;background:#000}.bee-profile canvas{box-shadow:none!important;filter:none!important} @media(max-width:1000px){.manifold-layout{grid-template-columns:1fr}.manifold-stage{min-height:540px}.paper-operational-state{grid-template-columns:1fr}.reactable-directory{width:170px}}
  `;document.head.appendChild(manifoldStyle); }
}


