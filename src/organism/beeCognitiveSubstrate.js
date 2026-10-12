const clamp=(v,a=-1,b=1)=>Math.max(a,Math.min(b,Number.isFinite(Number(v))?Number(v):0));
const unit=v=>clamp(v,0,1);
const ASSETS=['SPY','QQQ','VIX','GLD','TLT','BTC','IBEX','FTSE','DAX','CAC','EUROSTOXX'];

// BETA computational transcription of honeybee learning principles.
// It does not relabel FlyWire neurons as Apis neurons; it overlays context,
// sparse/configural association, reversal, consolidation and metaplasticity.
export class BeeCognitiveSubstrate {
  constructor(){
    this.version=1; this.tick=0; this.contextMemory=new Map(); this.lastContext='INIT';
    this.metrics={multisensory:0,configural:0,attention:0,generalization:0,reversal:0,consolidation:0,metaplasticity:0};
    this.last={};
  }
  restore(saved={}){
    if(!saved||typeof saved!=='object')return false;
    this.tick=Number(saved.tick)||0; this.lastContext=String(saved.lastContext||'INIT');
    this.metrics={...this.metrics,...(saved.metrics||{})};
    this.contextMemory=new Map(Array.isArray(saved.contextMemory)?saved.contextMemory:[]);
    return true;
  }
  context(market,feed,state){
    const risk=unit(market.risk),vol=unit(market.volatility),trend=unit(market.trend),div=unit(feed.divergence),stress=unit(state.stress);
    if(risk>.7||vol>.75||stress>.72)return 'SHOCK';
    if(trend>.64&&div<.62)return 'TREND_UP';
    if(trend<.36&&div<.62)return 'TREND_DOWN';
    if(div>.68)return 'CONFLICT';
    return 'RANGE';
  }
  encode(asset,item,market,feed,state){
    const rawChange=Number(market.assets?.[asset.toLowerCase()]?.change||0);
    const momentum=clamp(rawChange/5,-1,1),vol=unit(market.volatility),risk=unit(market.risk),liq=unit(market.volume);
    const consensus=clamp((Number(feed.consensus??.5)-.5)*2,-1,1),div=unit(feed.divergence),stress=unit(state.stress);
    const confidence=unit(item.confidence),stability=unit(1-.65*risk-.2*vol-.15*stress);
    return {momentum,volatility:vol,risk,liquidity:liq,consensus,divergence:div,confidence,stability};
  }
  apply(opportunities,market={},feed={},state={}){
    this.tick++; const context=this.context(market,feed,state); const contextChanged=context!==this.lastContext;
    const outputs=opportunities.map(item=>{
      const asset=item.asset.toUpperCase(),x=this.encode(asset,item,market,feed,state);
      // Sparse/configural code: interactions matter, not only isolated features.
      const positive=unit((x.momentum+1)/2*.28 + (x.consensus+1)/2*.20 + x.liquidity*.12 + x.stability*.20 + x.confidence*.20);
      const threat=unit(x.risk*.34+x.volatility*.26+x.divergence*.22+(1-x.liquidity)*.18);
      const configural=clamp(positive-threat,-1,1);
      const key=`${asset}|${context}`; const mem=this.contextMemory.get(key)||{value:0,visits:0,confidence:0,reversals:0,consolidated:0,lastSign:0};
      const sign=Math.sign(configural),reversal=mem.visits>=4&&mem.lastSign!==0&&sign!==0&&sign!==mem.lastSign;
      if(reversal)mem.reversals++;
      const attention=unit(.38*x.confidence+.24*x.divergence+.20*x.volatility+.18*Math.abs(configural));
      const lr=.012+.035*attention*(1-unit(mem.consolidated/12));
      mem.value=clamp(mem.value+(configural-mem.value)*lr,-1,1); mem.visits++; mem.confidence=unit(mem.confidence*.9+attention*.1);
      if(mem.visits>=6&&Math.abs(mem.value)>.08)mem.consolidated=Math.min(12,mem.consolidated+1);
      if(sign)mem.lastSign=sign; this.contextMemory.set(key,mem);
      // Generalization is deliberately bounded: nearby market contexts can contribute, never dominate.
      const relatives=[...this.contextMemory.entries()].filter(([k,m])=>k.startsWith(`${asset}|`)&&k!==key&&m.visits>=4);
      const generalized=relatives.length?clamp(relatives.reduce((s,[,m])=>s+m.value,0)/relatives.length,-1,1):0;
      const associative=clamp(mem.value*.78+generalized*.22,-1,1);
      const reversalInhibition=reversal?.12:0;
      const cognitiveDelta=clamp(associative*.16+configural*.12-reversalInhibition,-.22,.22);
      const shortScore=unit(item.shortScore+cognitiveDelta);
      const longScore=unit(item.longScore+cognitiveDelta*.65);
      const confidence=unit(item.confidence*(.82+.18*attention)*(1-(reversal?.18:0)));
      return {...item,shortScore,longScore,confidence,cognitive:{context,vector:x,configural,attention,associative,generalized,reversal,consolidated:mem.consolidated,visits:mem.visits,cognitiveDelta}};
    });
    const n=Math.max(1,outputs.length); const avg=k=>outputs.reduce((s,o)=>s+Number(o.cognitive?.[k]||0),0)/n;
    this.metrics={multisensory:unit(outputs.reduce((s,o)=>s+Object.keys(o.cognitive.vector).length/8,0)/n),configural:unit((avg('configural')+1)/2),attention:unit(avg('attention')),generalization:unit(outputs.filter(o=>Math.abs(o.cognitive.generalized)>.001).length/n),reversal:unit(outputs.filter(o=>o.cognitive.reversal).length/n),consolidation:unit(outputs.reduce((s,o)=>s+o.cognitive.consolidated/12,0)/n),metaplasticity:unit(outputs.reduce((s,o)=>s+Math.min(1,o.cognitive.visits/12),0)/n)};
    this.last={tick:this.tick,context,contextChanged,metrics:{...this.metrics},assets:Object.fromEntries(outputs.map(o=>[o.asset,o.cognitive]))}; this.lastContext=context;
    return outputs;
  }
  snapshot(){return{version:this.version,beta:true,tick:this.tick,lastContext:this.lastContext,metrics:{...this.metrics},last:this.last,contextMemory:[...this.contextMemory.entries()].slice(-500)}}
}
