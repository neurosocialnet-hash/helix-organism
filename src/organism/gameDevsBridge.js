import {canOperateAsset} from './assetOwnership.js';
import {DEFAULT_DEV_ASSETS} from './devAssetUniverse.js';
import {devAnalysisReferences} from './devExperimentParticipation.js';
// Native host EventTarget + HTTP adapter; the plugin never owns the bee population.
export class GameDevsBridge extends EventTarget {
 constructor(policy,{base='http://127.0.0.1:3001',fetchImpl=globalThis.fetch}={}){super();this.policy=policy;this.base=base;this.fetch=fetchImpl.bind(globalThis);this.state=null;this.error=null;this.received=new Set();}
 async request(route='',method='GET',body){const r=await this.fetch(this.base+'/plugins/game-devs/'+route,{method,signal:AbortSignal.timeout(65000),headers:{'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});const data=await r.json();if(!r.ok)throw Error(data.error||'GAME-DEVS request failed');return data;}
 refresh(){if(this.refreshPending)return this.refreshPending;this.refreshPending=(async()=>{try{this.state=await this.request('state');this.error=null;this.applyConfig();for(const p of this.state.projects)this.deliver(p.learningReport);return this.state;}catch(e){this.error=e.message;throw e;}finally{this.refreshPending=null;}})();return this.refreshPending;}
 applyConfig(){if(!this.state)return;const c=this.state.config;this.policy.rctCognitionEnabled=c.rctEnabled&&c.engine!=='NONE';this.policy.supermemoryResearch=this.state.supermemoryResearch||null;this.policy.gameDevsReferences=devAnalysisReferences(this.state).filter(r=>canOperateAsset('HELIX',r.asset));this.policy.gameDevsAssetUniverse=[...(c.assetUniverse??DEFAULT_DEV_ASSETS)];this.policy.gameDevsAnalysisAssets=[...new Set([...(c.gameDevsEnabled?this.policy.gameDevsAssetUniverse:[]),...this.policy.gameDevsReferences.map(r=>r.asset)])];this.dispatchEvent(new Event('helix:gamedevs:state'));this.policy.gameDevsTargets=c.gameDevsEnabled&&c.engine==='GAME-DEVS'?Object.fromEntries(this.state.projects.filter(p=>p.stage==='COMMIT'&&p.context.source==='market'&&c.beeIds.includes(p.beeId)&&Date.now()-p.commit.time<300000).map(p=>[p.beeId,p.asset])):{};}
 async configure(config){const ids=new Set(this.policy.bees.map(b=>b.id));if(config.beeIds.some(id=>!ids.has(id)))throw Error('Bee does not exist in V8');this.state=await this.request('config','PUT',config);this.applyConfig();return this.state;}
 async project(input){if(!canOperateAsset('HELIX',input.asset))throw Error('BTC_EXCLUSIVE_SEVENBEE');if(!this.policy.bees.some(b=>b.id===input.beeId))throw Error('Bee does not exist in V8');return this.request('projects','POST',input);}
 async advance(p,input={}){const next=await this.request('projects/'+encodeURIComponent(p.projectId)+'/advance','POST',{...input,expectedRevision:p.revision});this.deliver(next.learningReport);return next;}
 async result(p,input){return this.request('projects/'+encodeURIComponent(p.projectId)+'/result','POST',{...input,beeId:p.beeId,expectedRevision:p.revision});}
 deliver(report){if(!report||report.source!=='gamedevs'||!canOperateAsset('HELIX',report.asset))return false;const bee=this.policy.bees.find(b=>b.id===report.beeId);if(!bee)return false;
  // Namespaced structured delivery. No write to historical finance/learning tables.
  bee.pluginLearning ||= {};bee.pluginLearning.gamedevs ||= {};
  if(bee.pluginLearning.gamedevs[report.id]){this.received.add(report.id);return false;}bee.pluginLearning.gamedevs[report.id]=structuredClone(report);this.received.add(report.id);
  this.dispatchEvent(new CustomEvent('helix:gamedevs:learning',{detail:structuredClone(report)}));return true;
 }
 applyProposals(){if(this.policy.proposals?.some(p=>p.operationContext?.mode==='STRATEGY_DEVS_ECONOMY'))return;const s=this.state,c=s?.config;if(!c?.gameDevsEnabled||!['GAME-DEVS','A/B'].includes(c.engine))return;
  const ids=new Set(c.beeIds),original=this.policy.proposals||[];
  // A/B is a shadow comparison: one proposal per bee reaches collective allocation.
  this.comparisons=[];
  const projects=new Map(s.projects.filter(p=>p.stage==='COMMIT'&&p.context.source==='market'&&Date.now()-p.commit.time<300000).map(p=>[p.beeId,p]));
  const selected=original.map(base=>{if(!ids.has(base.beeId))return base;const p=projects.get(base.beeId),bee=this.policy.bees.find(b=>b.id===base.beeId);
   const action=p?.commit.action,operating=bee?.active!==false&&(action==='SELL'?['OPERATING','MANAGE_ONLY'].includes(bee?.sessionMode):bee?.sessionMode==='OPERATING');
   const technicalOK=Boolean(p&&base.asset===p.asset&&(action==='SELL'?base.technicalExitConfirmed===true:base.technicalEntryConfirmed===true));
   const cognitiveOK=Boolean(p&&operating&&p.commit.confidence>p.commit.risk); 
   const proposal=p?{...base,asset:p.asset,intent:p.commit.action==='BUY'?'ENTRY_PROPOSAL':p.commit.action==='SELL'?'EXIT_PROPOSAL':'WAIT',reason:'GAMEDEVS_COMMIT',confidence:p.commit.confidence,risk:p.commit.risk,source:'gamedevs',projectId:p.projectId,provenance:p.provenance,strategyId:'GAMEDEVS_'+p.genre,strategyFamily:'GAMEDEVS_'+p.genre,signalFamily:'ASSET_PROJECT',independenceVerified:false,
    // Existing technical/risk authorization cannot transfer across assets.
    technicalConfirmed:technicalOK,rctAuthorized:cognitiveOK&&(!c.rctEnabled||base.rctAuthorized===true),cognitiveAuthorized:cognitiveOK}: {...base,intent:'WAIT',reason:'GAMEDEVS_AWAITING_COMMIT',source:'gamedevs'};
   this.comparisons.push({beeId:base.beeId,rct:base,gamedevs:proposal});return c.engine==='A/B'?base:proposal;
  });this.policy.proposals=selected;
 }
}
