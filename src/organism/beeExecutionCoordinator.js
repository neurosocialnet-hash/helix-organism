const finite=(v,d=0)=>Number.isFinite(Number(v))?Number(v):d;
export class BeeExecutionCoordinator{
 constructor(policy){this.policy=policy;this.stats={intents:0,passed:0,blocked:0,filled:0,closed:0,reasons:{}}}
 resetTick(){this.stats.intents=this.stats.passed=this.stats.blocked=this.stats.filled=this.stats.closed=0;this.stats.reasons={}}
 block(reason){this.stats.blocked++;this.stats.reasons[reason]=(this.stats.reasons[reason]||0)+1;return{ok:false,reason}}
 preflight(bee,{ticker,action,price,notional=0}){this.stats.intents++;if(!bee||bee.sessionMode!=='OPERATING')return this.block('BEE_NOT_OPERATING');if(!(price>0))return this.block('INVALID_QUOTE');if(!ticker)return this.block('INVALID_ASSET');if(action==='BUY'&&finite(bee.virtualCash)<notional)return this.block('INSUFFICIENT_RESOURCES');if(action==='BUY'&&notional<=0)return this.block('ZERO_NOTIONAL');if(action==='ABANDON'&&finite(bee.positions?.[ticker])<=0)return this.block('NO_OPEN_POSITION');this.stats.passed++;return{ok:true}}
 execute(bee,{ticker,action,price}){this.stats.intents++;if(!bee||!(price>0)||!ticker)return this.block('INVALID_PROPOSAL');return {status:'ATTEMPTED',intent:action==='BUY'?'ENTRY_PROPOSAL':action==='ABANDON'||action==='SELL'?'EXIT_PROPOSAL':'WAIT',beeId:bee.id,asset:ticker,quantity:0,notional:0,fee:0};}
 snapshot(){return JSON.parse(JSON.stringify(this.stats))}
}
