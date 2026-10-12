import {RCT_THE_LINE_DIRECTIVE} from './rctTheLineDirective.js';

// Projection of the shared policy, not a second allocator or a broker switch.
export function resolveSuperInstanceDirective(snapshot={},now=Date.now()) {
 const memory=snapshot.confidenceCalibration||{},checkedAt=Number(memory.checkedAt);
 const fresh=Number.isFinite(checkedAt)&&checkedAt<=now&&now-checkedAt<=900000;
 const minimumSamples=Math.max(30,Number(memory.minimumSamples)||30);
 const samples=Number(memory.samples)||0;
 const validated=memory.source==='C_CONSOLIDATED_MEMORY'&&fresh&&memory.status==='CALIBRATED'&&samples>=minimumSamples;
 const liveMemoryReady=validated&&memory.liveReadiness?.ready===true;
 const decision=snapshot.lab?.collectiveDecision||{};
 const directives=Array.isArray(decision.directives)?decision.directives:[];
 const research=snapshot.devsResearch||{};
 return {
  name:RCT_THE_LINE_DIRECTIVE.name,scope:RCT_THE_LINE_DIRECTIVE.scope,
  decisionAuthority:RCT_THE_LINE_DIRECTIVE.decisionAuthority,
  attractions:RCT_THE_LINE_DIRECTIVE.attractions,pricing:RCT_THE_LINE_DIRECTIVE.pricing,
  collectiveVeto:RCT_THE_LINE_DIRECTIVE.collectiveVeto,
  observers:RCT_THE_LINE_DIRECTIVE.observers,thresholdOwner:RCT_THE_LINE_DIRECTIVE.thresholdOwner,
  memory:{source:memory.source||'UNAVAILABLE',status:memory.status||'UNAVAILABLE',fresh,samples,minimumSamples,validated,sourceWrites:0},
  live:{memoryReady:liveMemoryReady,reason:liveMemoryReady?'MEMORY_READY_EXECUTOR_CHECK_REQUIRED':!fresh?'SUPERMEMORY_UNAVAILABLE_OR_STALE':memory.liveReadiness?.reason||'SUPERMEMORY_NOT_VALIDATED',brokerAuthorizationGranted:false},
  devs:{priority:'PRIMARY_RESEARCH_RESOURCE',access:'READ_ONLY',available:research.available===true,snapshotId:research.snapshotId||null,confirmedClosuresInScan:research.confirmedClosuresInScan??null,participation:decision.devParticipation||null},
  externalBrain:snapshot.homeostasis?.externalBrain||{connected:false,source:'VFBquery',access:'READ_ONLY'},
  homeostasisRouting:snapshot.homeostasis?.routing||'LOCAL_FALLBACK',
  executionMode:snapshot.executionMode||'UNKNOWN',
  strategyLab:snapshot.strategyLab||null,
  approvedEntrepreneurs:directives.filter(item=>item.decision==='APPROVE').map(item=>({asset:item.asset,beeId:item.entrepreneurBeeId||null,side:item.side||null})),
  blockers:directives.filter(item=>item.decision==='WAIT'||item.decision==='REJECT').map(item=>({asset:item.asset,decision:item.decision,reasons:item.reasons||[]})),
  closedOutcomePolicy:'CONFIRMED_CLOSURES_ONLY',experimentalEvidence:'PAPER_ONLY',
  orchestration:'OBSERVE_AND_EXPLAIN_EXISTING_EXECUTOR',canPlaceOrders:false
 };
}
