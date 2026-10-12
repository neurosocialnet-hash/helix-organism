const clamp=v=>Math.max(0,Math.min(1,Number(v)||0));
export const REACTABLE_MODULES=[
 {id:'market',label:'MARKET',color:'#00f0ff',icon:'M',position:[.12,.22]},
 {id:'feeds',label:'FEEDS',color:'#ff2d74',icon:'F',position:[.12,.61]},
 {id:'economy',label:'ECONOMY',color:'#ffc14a',icon:'E',plugin:'economy',tab:'economy',position:[.31,.15]},
 {id:'gamedevs',label:'DEVS',color:'#a855f7',icon:'D',plugin:'gamedevs',tab:'gamedevs',position:[.32,.43]},
 {id:'eagleeye',label:'OJO DE AGUILA',color:'#ff6b5e',icon:'O',plugin:'eagleeye',tab:'eagle-eye',position:[.29,.78]},
 {id:'sensory',label:'SENSORY',color:'#20ffb4',icon:'S',position:[.51,.18]},
 {id:'memory',label:'SUPERMEMORY',color:'#d4e9ff',icon:'C',position:[.49,.74]},
 {id:'brain',label:'BRAIN',color:'#33a3ff',icon:'B',position:[.61,.44]},
 {id:'action',label:'ACTION',color:'#f4f7fb',icon:'A',position:[.82,.21]},
 {id:'body',label:'HOMEOSTASIS',color:'#20ffb4',icon:'H',position:[.83,.77]},
 {id:'sevenbee',label:'7BEE',color:'#ffd43b',icon:'7',plugin:'sevenbee',href:'http://127.0.0.1:8787/',position:[.89,.49]}
];
export function reactableGraph(snapshot={},status={},devState=null,now=Date.now()){
 const average=o=>{const v=Object.values(o||{}).filter(Number.isFinite);return v.length?v.reduce((a,b)=>a+b,0)/v.length:0;};
 const b=snapshot.bee||{},lab=snapshot.lab||{},memory=snapshot.confidenceCalibration||{},backing=memory.experimentBacking||memory.eagleBacking||{};
 const memoryFresh=Number.isFinite(memory.checkedAt)&&memory.checkedAt<=now&&now-memory.checkedAt<=900000;
 const versions={market:snapshot.market?.quoteTime||snapshot.market?.quoteTimestamp||null,feeds:snapshot.feeds?.processed??null,sensory:snapshot.tick,brain:snapshot.tick,body:snapshot.tick,memory:memory.checkedAt||b.learningTrace?.at(-1)?.cycle||null,action:lab.actions?.at(-1)?.id||null,gamedevs:devState?.projects?.map(p=>p.projectId+':'+p.revision).join('|')||snapshot.devsResearch?.snapshotId||null,economy:snapshot.economy?.timestamp||null,eagleeye:backing.checkedAt||null,sevenbee:snapshot.vfbFusion?.at||null};
 const sensoryValues=['OL','AL','AMMC'].map(id=>snapshot.brain?.[id]).filter(Number.isFinite);
 const sensoryActivity=sensoryValues.length?sensoryValues.reduce((a,b)=>a+b,0)/sensoryValues.length:null;
 const raw={market:clamp(snapshot.environment?.risk),feeds:clamp(snapshot.feeds?.divergence),sensory:sensoryActivity==null?null:clamp(sensoryActivity),brain:clamp(average(snapshot.brain)),memory:Number.isFinite(snapshot.state?.plasticity)?clamp(snapshot.state.plasticity):null,action:Number.isFinite(snapshot.brain?.DN)?clamp(snapshot.brain.DN):null,body:Number.isFinite(snapshot.state?.health)&&Number.isFinite(snapshot.state?.energy)?clamp((snapshot.state.health+snapshot.state.energy)/2):null};
 const payloads={market:{assets:snapshot.market?.assets||{},quoteTime:snapshot.market?.quoteTime||null},feeds:snapshot.feeds||null,sensory:Object.fromEntries(['OL','AL','AMMC'].map(id=>[id,snapshot.brain?.[id]??null])),brain:{...snapshot.brain,rhythm:b.superInstanceState?.rhythm||b.rhythm?.last||null,chord:b.superInstanceState?.chord||null},memory:{source:memory.source||null,checkedAt:memory.checkedAt||null,status:memory.status||null,samples:memory.samples??null,counts:memory.counts||null},action:{lastAction:lab.actions?.at(-1)||null,collectiveDecision:lab.collectiveDecision||null},body:{homeostasis:snapshot.homeostasis||null,health:snapshot.state?.health??null,energy:snapshot.state?.energy??null},gamedevs:{state:devState,research:snapshot.devsResearch||null},economy:snapshot.economy||null,eagleeye:{health:status.eagleeye?.sample||null,backing:backing.available?backing:null},sevenbee:{status:status.sevenbee?.sample||null,fusion:snapshot.vfbFusion||null,externalReference:snapshot.homeostasis?.externalBrain||null}};
 const nodes=REACTABLE_MODULES.map(module=>{
  const connection=module.plugin?status[module.plugin]:null;
  const fresh=connection?.checkedAt==null||connection.checkedAt<=now&&now-connection.checkedAt<=90000;
  const state=module.plugin?fresh?(connection?.state||'connecting'):'connecting':module.id==='memory'?(memoryFresh&&memory.status!=='UNAVAILABLE'?'on':'idle'):Number(snapshot.tick)>0?'on':'idle';
  return {...module,state,active:Boolean(state==='on'||state==='idle'&&module.plugin&&connection?.detail?.startsWith('ON')),value:module.plugin?(state==='on'?1:0):Number.isFinite(raw[module.id])?raw[module.id]:null,version:versions[module.id],payload:payloads[module.id],requestLatencyMs:Number.isFinite(connection?.requestLatencyMs)?connection.requestLatencyMs:null,detail:connection?.detail||''};
 });
 const backingFresh=Number.isFinite(backing.checkedAt)&&backing.checkedAt<=now&&now-backing.checkedAt<=900000;
 const links=[],add=(from,to,type,active,label)=>links.push({id:from+'>'+to,from,to,type,active:Boolean(active),label});
 const model=Number(snapshot.tick)>0,byId=Object.fromEntries(nodes.map(n=>[n.id,n]));
 add('market','sensory','data',model&&Object.keys(snapshot.market?.assets||{}).length>0,'QUOTES');
 add('feeds','sensory','data',Number(snapshot.feeds?.processed)>0,'NEWS');
 add('sensory','brain','data',model&&sensoryValues.length>0,'PERCEPTION');
 add('memory','brain','data',memoryFresh&&memory.status!=='UNAVAILABLE','READ ONLY');
 add('brain','action','control',model,'INDIVIDUAL DECISION');
 add('brain','body','control',model&&snapshot.homeostasis!=null,'REGULATION');
 add('body','brain','control',model&&snapshot.homeostasis!=null,'HOMEOSTASIS');
 add('action','memory','data',(b.learningTrace||[]).some(trace=>trace.memorySaved===true),'LEARNING');
 add('economy','sensory','data',snapshot.economy?.enabled&&byId.economy.active,'WORLD STATE');
 add('gamedevs','brain','data',byId.gamedevs.active&&snapshot.devsResearch?.available,'RESEARCH CONTEXT');
 add('economy','gamedevs','data',devState?.config?.useEconomy&&snapshot.economy?.enabled&&byId.gamedevs.active,'ECONOMY CONTEXT');
 add('eagleeye','brain','data',byId.eagleeye.active&&backingFresh&&backing.available&&(backing.resources||[]).length>0,'CONTEXT / READ ONLY');
 add('sevenbee','brain','data',byId.sevenbee.active&&snapshot.vfbFusion?.connected===true,'7BEE VFB FUSION / READ ONLY');
 add('action','core','data',Boolean(snapshot.lab),'PAPER LEDGER');
 return {nodes,links,measurement:{engineLatencyMs:Number.isFinite(snapshot.telemetry?.latencyMs)?snapshot.telemetry.latencyMs:null},sensoryMeaning:"REGIONAL_ACTIVITY_OL_AL_AMMC_NOT_LEARNING_QUALITY",environmentPressure:clamp((Number(snapshot.environment?.risk||0)+Number(snapshot.environment?.volatility||0))/2),animationIsLatencyMeasurement:false};
}
