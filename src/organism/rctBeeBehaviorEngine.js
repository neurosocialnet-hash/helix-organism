import {chooseBeeAsset} from './rctAssetMemory.js';
import {strategyForScenario} from './strategyRepository.js';
import {RCT_THE_LINE_DIRECTIVE} from './rctTheLineDirective.js';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,Number(v)||0));
export const RCT_STATES=['EXPLORE','APPROACH','WAIT','COMMIT','EXPERIENCE','RECONSIDER','WITHDRAW','RECOVER'];
const nextState=(state,score,risk,certainty,hasPosition,stress)=>{
  if(hasPosition){
    if(risk>.78||stress>.82||score<.34)return 'WITHDRAW';
    if(state==='COMMIT'||state==='APPROACH'||state==='WAIT')return 'EXPERIENCE';
    if(state==='WITHDRAW')return 'RECOVER';
    return score>.5?'EXPERIENCE':'RECONSIDER';
  }
  if(state==='WITHDRAW')return 'RECOVER';
  if(state==='RECOVER')return stress<.55?'EXPLORE':'RECOVER';
  if(state==='EXPLORE')return score>.40&&risk<.76?'APPROACH':score<.27?'WAIT':'EXPLORE';
  if(state==='APPROACH')return certainty>.42&&score>.46&&risk<.70?'WAIT':risk>.78?'WITHDRAW':'APPROACH';
  if(state==='WAIT')return certainty>.50&&score>.50&&risk<.66?'COMMIT':risk>.76||score<.32?'RECONSIDER':'WAIT';
  if(state==='COMMIT')return 'EXPERIENCE';
  if(state==='EXPERIENCE')return 'RECONSIDER';
  if(state==='RECONSIDER')return score>.44&&risk<.68?'APPROACH':'WAIT';
  return 'WAIT';
};
export class RCTBeeBehaviorEngine{
  constructor(){this.tick=0;this.lastSummary={WAIT:0};}
  ensure(bee){
    if(!bee.rctBehavior)bee.rctBehavior={state:'WAIT',sinceTick:this.tick,target:null,intention:'WAIT',thought:'WAITING_FOR_SIGNAL',utility:0,needs:{safety:.5,curiosity:.5,reward:.5,certainty:.5},superinstanceModulation:0};
    if(['OBSERVE','OBSERVING'].includes(bee.rctBehavior.state))Object.assign(bee.rctBehavior,{state:'WAIT',intention:'WAIT',thought:'WAITING_FOR_SIGNAL',sinceTick:this.tick});
    return bee.rctBehavior;
  }
  step(bees=[],opportunities=[],context={}){
    this.tick++;
    const nt=context.nt||{},stress=clamp(context.stress),scenario=String(context.scenario||'OBSERVING'),resources=Array.isArray(context.resources)?context.resources:[];
    const modulation=clamp(.24*clamp(nt.dopamine)+.18*clamp(nt.octopamine)+.16*clamp(nt.acetylcholine)+.12*clamp(nt.serotonin)-.16*clamp(nt.gaba)-.14*clamp(nt.noradrenaline)+.3,.05,.95);
    const summary=Object.fromEntries(RCT_STATES.map(s=>[s,0]));
    for(let i=0;i<bees.length;i++){
      const b=bees[i],r=this.ensure(b),memory=Array.isArray(b.memory)?b.memory:[];
      const openPark=[RCT_THE_LINE_DIRECTIVE.name,'RCT_THE_LINE_V1'].includes(context.directive);
      const strategy=openPark?strategyForScenario(b,scenario):null;
      const compatible=strategy?opportunities.filter(o=>strategy.assets.includes(o.asset)):opportunities;
      const candidates=compatible.length?compatible:[{asset:'MARKET',confidence:0,risk:1}];
      const selection=openPark?chooseBeeAsset(b,candidates,{positions:(b.sessionMode==='MANAGE_ONLY'||b.role==='DEFENDER'||b.bumblebeeType==='GUARDIAN')?context.positions||{}:b.positions||{},pendingAssets:context.pendingAssets||[]}):null;
      const preferred=selection?.opportunity||candidates[(i+this.tick)%candidates.length]||candidates[0];
      r.assetMemory=selection?.memory||null;r.selectionUtility=selection?.selectionUtility??null;r.selectionReason=selection?'MARKET_AND_INDIVIDUAL_MEMORY':'LEGACY_ROTATION';
      const confidence=clamp(preferred.confidence??preferred.score),risk=clamp(preferred.risk??context.risk),experience=clamp(b.experience),readiness=clamp(b.readiness),energy=clamp(b.energy,0,1);
      const historical=memory.slice(-20).reduce((a,m)=>a+Number(m.reward||0),0)/Math.max(1,Math.min(20,memory.length));
      const resource=resources.find(item=>String(item.symbol||'').toUpperCase()===String(preferred.asset||'').toUpperCase())||resources[(i+this.tick)%Math.max(1,resources.length)]||null;
      const attraction=resource?clamp(Number(resource.concentration||0)*3+Math.abs(Number(resource.change||0))*.08):0;
      const hasPosition=Object.values(b.positions||{}).some(q=>Number(q)>0),assetHeld=Number(b.positions?.[preferred.asset]||0)>0;
      const satisfaction=clamp((assetHeld?.44:hasPosition?.22:0)+Math.max(0,historical)*18+attraction*.24);
      let safety=clamp(.38+risk*.38+stress*.22-energy*.12),curiosity=clamp(.34+(b.specialization?.explore||0)*.34+modulation*.22-stress*.14-attraction*.18-satisfaction*.22),rewardNeed=clamp(.42+(1-energy)*.22+Math.max(0,-historical)*.18-satisfaction*.12),certainty=clamp(confidence*.52+readiness*.22+experience*.12+clamp(nt.acetylcholine)*.14+attraction*.08);
      if(b.caste==='BUMBLEBEE'){if(b.bumblebeeType==='ORACLE')certainty=clamp(certainty+.10);if(b.bumblebeeType==='GUARDIAN')safety=clamp(safety+.12);if(b.bumblebeeType==='PROSPECTOR'){curiosity=clamp(curiosity+.10);rewardNeed=clamp(rewardNeed+.06)}if(b.bumblebeeType==='ARCHIVIST')certainty=clamp(certainty+.05+Math.min(.07,(b.inheritedMemory?.length||0)/700))}
      const affinity=clamp(.35+experience*.18+readiness*.2+(b.role==='SCOUT'?.08:0)+(b.role==='HARVESTER'?.08:0));
      const utility=clamp(confidence*.30+affinity*.16+curiosity*.10+rewardNeed*.08+modulation*.14+attraction*.14+satisfaction*.12+Math.max(-.15,Math.min(.15,historical)) - risk*.20 - safety*.06);
      // Individual phase and evidence prevent a thousand agents from marching through one state together.
      const individualPhase=((i*37+this.tick*11)%101)/100;
      const behavioralScore=clamp(utility+(individualPhase-.5)*.30+(b.role==='ANALYST'?.035:b.role==='HARVESTER'?.025:b.role==='DEFENDER'?-.035:0));
      const behavioralRisk=clamp(risk+(individualPhase-.5)*.16+(b.role==='DEFENDER'?-.04:0));
      const behavioralCertainty=clamp(certainty+(individualPhase-.5)*.24+(b.role==='MEMORY_KEEPER'?.05:0));
      let state=r.state||'WAIT';
      // New agents wait for evidence while their signal evaluation remains active.
      if(r.sinceTick==null){state='WAIT';r.sinceTick=this.tick;}
      const dwell=2+((i*13)%5),stateAge=this.tick-Number(r.sinceTick||0);
      const next=stateAge<dwell?state:nextState(state,behavioralScore,behavioralRisk,behavioralCertainty,hasPosition,stress);
      if(next!==state){r.state=next;r.sinceTick=this.tick;} else r.state=state;
      const thought=r.state==='EXPLORE'?'SEARCH_OPPORTUNITY':r.state==='APPROACH'?'OPPORTUNITY_ATTRACTIVE':r.state==='WAIT'?'NEED_MORE_EVIDENCE':r.state==='COMMIT'?'COMMIT_INTENT':r.state==='EXPERIENCE'?'POSITION_UNDER_OBSERVATION':r.state==='WITHDRAW'?'RISK_TOO_HIGH':r.state==='RECOVER'?'PRESERVE_RESOURCES':'REASSESS_OPPORTUNITY';
      r.target=preferred.asset||preferred.ticker||null;r.utility=utility;r.thought=thought;r.needs={safety,curiosity,reward:rewardNeed,certainty,attraction,satisfaction};r.resourceShop=resource?{name:resource.name||resource.symbol,symbol:resource.symbol,capital:Number(resource.capitalFlow||0),concentration:Number(resource.concentration||0)}:null;r.superinstanceModulation=modulation;r.scenario=scenario;
      r.intention=r.state==='COMMIT'?'ENTER':r.state==='WITHDRAW'?'EXIT':r.state==='APPROACH'?'INVESTIGATE':r.state==='WAIT'?'WAIT':r.state==='EXPERIENCE'?'MANAGE':'WAIT';
      summary[r.state]=(summary[r.state]||0)+1;
    }
    this.lastSummary=summary;return summary;
  }
  snapshot(){return{tick:this.tick,states:{...this.lastSummary},architecture:{hardware:'FLYWIRE_V783',software:'RCT_BEE_BEHAVIOR',regulator:'SUPERINSTANCE_NEUROMODULATION',objective:'SUSTAINABLE_RESOURCE_AND_KNOWLEDGE_GROWTH'}}}
}
