const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,Number(v)||0));
export const BUMBLEBEE_LIMIT=16;
export const BUMBLEBEE_TYPES=Object.freeze({
  ORACLE:{limit:4,color:'#8f7cff',function:'STRATEGY SYNTHESIS · CONFIDENCE CALIBRATION',roles:['ANALYST','SCOUT']},
  GUARDIAN:{limit:4,color:'#4da6ff',function:'RISK · HOMEOSTASIS · CAPITAL PRESERVATION',roles:['DEFENDER']},
  PROSPECTOR:{limit:4,color:'#efad4d',function:'OPPORTUNITY · GLOBAL RESOURCE ORIENTATION',roles:['HARVESTER','WARRIOR']},
  ARCHIVIST:{limit:4,color:'#50c9b5',function:'UNIVERSAL MEMORY · CONSOLIDATION · INHERITANCE',roles:['MEMORY_KEEPER']}
});
const intelligence=bee=>clamp(Number(bee.experience||0)*.30+Number(bee.readiness||0)*.28+Math.min(1,Number(bee.learningCycles||0)/120)*.18+Math.min(1,(bee.memory?.length||0)/160)*.16+clamp(bee.strategyProfile?.learningReward)*.08);
const resources=bee=>clamp(Number(bee.energy||0)*.34+Math.min(1,Number(bee.virtualCash||0)/140)*.30+clamp(Number(bee.maturity||0))*.20+clamp(Number(bee.strategyProfile?.monetaryPnl||0)/10+.5)*.16);
const chooseType=bee=>Object.entries(BUMBLEBEE_TYPES).find(([,value])=>value.roles.includes(bee.role))?.[0]||'ORACLE';
export class BumblebeeEvolution{
  constructor(){this.sequence=0;this.lastCycle=0;this.events=[]}
  restore(saved={}){this.sequence=Number(saved.sequence)||0;this.lastCycle=Number(saved.lastCycle)||0;this.events=Array.isArray(saved.events)?saved.events.slice(-64):[]}
  evaluate(bees=[],cycle=0,hiveResources=0){
    if(cycle<1||cycle===this.lastCycle||cycle%120!==0)return null;this.lastCycle=cycle;const evolved=bees.filter(b=>b.caste==='BUMBLEBEE');if(evolved.length>=BUMBLEBEE_LIMIT||hiveResources<.62)return null;
    const counts=Object.fromEntries(Object.keys(BUMBLEBEE_TYPES).map(type=>[type,evolved.filter(b=>b.bumblebeeType===type).length]));const candidates=bees.filter(b=>b.active!==false&&b.caste!=='BUMBLEBEE'&&Number(b.maturity||0)>=.58&&intelligence(b)>=.48&&resources(b)>=.55).sort((a,b)=>(intelligence(b)+resources(b))-(intelligence(a)+resources(a)));if(candidates.length<2)return null;
    const child=candidates[0],mate=candidates.find(b=>b.id!==child.id&&b.hiveId===child.hiveId)||candidates[1];let type=chooseType(child);if(counts[type]>=BUMBLEBEE_TYPES[type].limit)type=Object.keys(BUMBLEBEE_TYPES).find(key=>counts[key]<BUMBLEBEE_TYPES[key].limit);if(!type)return null;
    const variation=((child.id.charCodeAt(child.id.length-1)+cycle)%9-4)/100;child.specialization={...child.specialization};for(const key of ['explore','attack','defense','memory'])child.specialization[key]=clamp(Number(child.specialization[key]||0)*.58+Number(mate.specialization?.[key]||0)*.32+variation);
    child.caste='BUMBLEBEE';child.bumblebeeType=type;child.bumblebeeFunction=BUMBLEBEE_TYPES[type].function;child.accent=BUMBLEBEE_TYPES[type].color;child.generation=Math.max(Number(child.generation||1),Number(mate.generation||1))+1;child.parentLineage=[child.parent||child.id,mate.id].filter(Boolean);child.inheritedMemory=[...(child.memory||[]),...(mate.memory||[])].sort((a,b)=>Number(b.reward||0)-Number(a.reward||0)).slice(0,48);child.plasticityReserve=.35;child.evolutionScore=clamp((intelligence(child)+resources(child))/2);child.virtualCash=Math.max(0,Number(child.virtualCash||0)-5);
    const event={id:`BUM-${++this.sequence}`,cycle,beeId:child.id,type,function:BUMBLEBEE_TYPES[type].function,parents:[child.id,mate.id],intelligence:intelligence(child),resources:resources(child),materials:{capital:5,memory:child.inheritedMemory.length,strategyEvidence:Number(child.strategyProfile?.paperTrades||0),energy:Number(child.energy||0)},variation};this.events.push(event);this.events=this.events.slice(-64);return event;
  }
  snapshot(bees=[]){const population=bees.filter(b=>b.caste==='BUMBLEBEE');return{limit:BUMBLEBEE_LIMIT,total:population.length,available:BUMBLEBEE_LIMIT-population.length,categories:Object.fromEntries(Object.entries(BUMBLEBEE_TYPES).map(([key,value])=>[key,{...value,count:population.filter(b=>b.bumblebeeType===key).length}])),sequence:this.sequence,lastCycle:this.lastCycle,events:this.events.slice(-32)}}
}
