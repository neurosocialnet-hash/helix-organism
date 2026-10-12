const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,Number.isFinite(Number(v))?Number(v):0));
const finite=(v,f=.5)=>Number.isFinite(Number(v))?Number(v):f;
export class MarketRhythmEngine{
  constructor(){this.phase=0;this.last=null;this.sequence=[];this.patternMemory=new Map();}
  restore(saved={}){this.phase=finite(saved.phase,0);this.sequence=Array.isArray(saved.sequence)?saved.sequence.slice(-64):[];this.patternMemory=new Map(Array.isArray(saved.patternMemory)?saved.patternMemory:[]);}
  sense(snapshot={}){
    const e=snapshot.environment||{},m=snapshot.market||{},feeds=snapshot.feeds||{};
    const volatility=clamp(e.volatility??m.volatility??.35),risk=clamp(e.risk??m.risk??.4),trend=clamp(e.trend??.5),news=clamp(feeds.divergence??feeds.urgentRatio??0),liquidity=clamp(e.liquidity??.65),momentum=clamp(e.momentum??Math.abs(trend-.5)*2),correlation=clamp(e.correlationStress??e.correlation??.25);
    const threat=clamp(risk*.30+volatility*.24+news*.18+correlation*.16+(1-liquidity)*.12);
    const opportunity=clamp(momentum*.28+Math.abs(trend-.5)*.30+(1-risk)*.20+liquidity*.12+(1-news)*.10);
    const intensity=clamp(volatility*.30+momentum*.24+news*.18+Math.abs(trend-.5)*.18+correlation*.10);
    const bpm=Math.round(54+intensity*166);this.phase=(this.phase+(bpm/60))%4;
    const scenario=threat>.72?'SHOCK':correlation>.68?'CORRELATION_SHOCK':volatility>.68?'VOLATILITY_SPIKE':trend>.64?'TREND':trend<.36?'REVERSAL':'RANGE';
    const attack=clamp(opportunity*(1-threat*.55)),defence=clamp(threat*.78+risk*.22),escape=clamp(threat*.60+(1-liquidity)*.25+news*.15),march=clamp((1-Math.abs(opportunity-threat))*.58+(1-intensity)*.42),charge=clamp(opportunity*.48+(1-threat)*.30+(1-news)*.22);
    this.last={bpm,phase:this.phase,intensity,threat,opportunity,scenario,signals:{volatility,risk,trend,news,liquidity,momentum,correlation},affinity:{ATTACK:attack,DEFENCE:defence,ESCAPE:escape,MARCH:march,CHARGE:charge}};return this.last;
  }
  choose(rhythm,{hasPosition=false,candidateQuality=.5,confidence=.5}={}){
    const a={...rhythm.affinity};a.ATTACK*=clamp(candidateQuality*.65+confidence*.35);a.DEFENCE*=hasPosition?1:.35;a.ESCAPE*=hasPosition?1:.72;a.CHARGE*=clamp(.55+confidence*.45);if(!hasPosition&&candidateQuality<.48)a.MARCH+=.18;
    const chord=Object.entries(a).sort((x,y)=>y[1]-x[1])[0][0];const action=chord==='ATTACK'?'BUY':chord==='DEFENCE'?(hasPosition?'ABANDON':'HOLD'):chord==='ESCAPE'?(hasPosition?'ABANDON':'HOLD'):'HOLD';
    return{chord,action,confidence:clamp(a[chord]),window:{phase:rhythm.phase,bpm:rhythm.bpm}};
  }
  evaluate(order,{observed=0,reward=0}={}){
    const phase=finite(order.rhythmPhase,0),distance=Math.min(phase,4-phase),timing=reward>0&&distance<=.8?'ON_TIME':distance<.45?'EARLY':distance>1.45?'LATE':Math.abs(observed)<.00005?'MISSED':reward>0?'ON_TIME':'LATE';
    const timingError=timing==='ON_TIME'?0:timing==='EARLY'?-distance:timing==='LATE'?distance:1;
    const item={chord:order.chord,timing,reward,timingError,scenario:order.scenario||'UNKNOWN'};this.sequence.push(item);this.sequence=this.sequence.slice(-64);
    const key=this.sequence.slice(-5).map(x=>x.chord).join('>');const prev=this.patternMemory.get(key)||{uses:0,reward:0,timingError:0};prev.uses++;prev.reward+=(reward-prev.reward)/prev.uses;prev.timingError+=(timingError-prev.timingError)/prev.uses;this.patternMemory.set(key,prev);
    return{timing,timingError,pattern:key,patternStats:{...prev}};
  }
  snapshot(){return{phase:this.phase,last:this.last,sequence:this.sequence.slice(-64),patternMemory:[...this.patternMemory.entries()].slice(-256)}}
}
