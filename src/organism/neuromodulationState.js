const clamp=(value,min=0,max=1)=>Math.max(min,Math.min(max,Number(value)||0));

export const NEUROMODULATORS=Object.freeze({
  dopamine:{label:'DOPAMINE',role:'REWARD / REINFORCEMENT'},
  serotonin:{label:'SEROTONIN',role:'STABILITY / PATIENCE'},
  noradrenaline:{label:'NORADRENALINE',role:'ALERT / RISK RESPONSE'},
  acetylcholine:{label:'ACETYLCHOLINE',role:'ATTENTION / PLASTICITY'},
  gaba:{label:'GABA',role:'INHIBITION / PROTECTION'},
  glutamate:{label:'GLUTAMATE',role:'EXCITATION / SIGNAL PROPAGATION'},
  octopamine:{label:'OCTOPAMINE',role:'ENERGY / ACTION DRIVE'}
});

const grade=value=>value>=.85?'CRITICAL HIGH':value>=.68?'HIGH':value>=.45?'BALANCED':value>=.25?'LOW':'CRITICAL LOW';
const hue=value=>Math.round(220-(clamp(value)*220));

export function consolidateNeuromodulation(nt={},context={}){
  const markers=Object.entries(NEUROMODULATORS).map(([id,meta])=>{
    const value=clamp(nt[id]);
    return{id,...meta,value,percent:Math.round(value*100),grade:grade(value),color:`hsl(${hue(value)} 92% 58%)`};
  });
  const value=id=>markers.find(item=>item.id===id)?.value||0;
  const excitation=clamp((value('dopamine')+value('acetylcholine')+value('glutamate')+value('octopamine'))/4);
  const inhibition=clamp((value('gaba')+value('serotonin'))/2);
  const alert=clamp(value('noradrenaline'));
  const modulation=clamp(.24*value('dopamine')+.18*value('octopamine')+.16*value('acetylcholine')+.12*value('serotonin')-.16*value('gaba')-.14*alert+.3,.05,.95);
  const health=clamp(context.health??.5),energy=clamp(context.energy??.5),plasticity=clamp(context.plasticity??.5),stress=clamp(context.stress??.5),risk=clamp(context.risk??.5);
  const standbyReadiness=clamp(health*.24+energy*.18+plasticity*.20+(1-stress)*.20+(1-risk)*.18);
  const mode=stress>.78||risk>.82?'PROTECTIVE INHIBITION':modulation>.68?'ACTIVE AMPLIFICATION':modulation<.38?'CONSERVATION':'BALANCED REGULATION';
  return{version:1,markers,excitation,inhibition,alert,modulation,balance:clamp(.5+(excitation-inhibition)*.5),standbyReadiness,mode,authority:'SUPERINSTANCE + HOMEOSTASIS',hardware:'FLYWIRE v783',updatedAt:Date.now()};
}
