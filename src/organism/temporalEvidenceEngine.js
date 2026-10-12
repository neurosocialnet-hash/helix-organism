const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,Number(v)||0));
const mean=a=>a.length?a.reduce((s,v)=>s+v,0)/a.length:0;
const std=a=>{if(a.length<2)return 0;const m=mean(a);return Math.sqrt(mean(a.map(v=>(v-m)**2)))};
const ema=(a,p)=>{if(!a.length)return 0;const k=2/(p+1);let e=a[0];for(let i=1;i<a.length;i++)e=a[i]*k+e*(1-k);return e};
const rsi=(a,p=14)=>{if(a.length<3)return 50;let g=0,l=0,n=0;for(let i=Math.max(1,a.length-p);i<a.length;i++){const d=a[i]-a[i-1];if(d>0)g+=d;else l-=d;n++}if(!n)return 50;if(l===0)return 100;const rs=(g/n)/(l/n);return 100-100/(1+rs)};
export class TemporalEvidenceEngine{
 constructor(limit=120){this.limit=limit;this.history=new Map();}
 restore(saved={}){this.limit=Math.max(24,Math.min(480,Number(saved.limit)||this.limit));this.history=new Map(Array.isArray(saved.history)?saved.history.map(([ticker,points])=>[ticker,Array.isArray(points)?points.slice(-this.limit):[]]):[]);return true}
 snapshot(){return{limit:this.limit,history:[...this.history.entries()].map(([ticker,points])=>[ticker,points.slice(-this.limit)])}}
 observe(prices={},context={}){for(const [ticker,p0] of Object.entries(prices)){const p=Number(p0);if(!(p>0))continue;const a=this.history.get(ticker)||[];a.push({p,t:Date.now(),news:clamp(context.newsQuality??context.informationQuality??.5),risk:clamp(context.risk)});if(a.length>this.limit)a.splice(0,a.length-this.limit);this.history.set(ticker,a)}}
 evaluate(ticker,strategyId,context={}){const h=this.history.get(ticker)||[],a=h.map(x=>x.p),p=a.at(-1)||0,prev=a.at(-2)||p;if(a.length<6)return{ready:false,action:'HOLD',confidence:0,evidence:['INSUFFICIENT_TEMPORAL_HISTORY']};const m20=mean(a.slice(-20)),s20=std(a.slice(-20)),z=s20?(p-m20)/s20:0,r=rsi(a),e8=ema(a.slice(-30),8),e21=ema(a.slice(-40),21),hi=Math.max(...a.slice(-20)),lo=Math.min(...a.slice(-20)),ret=prev?p/prev-1:0,info=clamp(context.informationQuality??context.newsQuality??.5),risk=clamp(context.risk),evidence=[`HISTORY_${a.length}`,`INFO_${info.toFixed(2)}`,`RISK_${risk.toFixed(2)}`];let action='HOLD',raw=.5;
  if(strategyId==='FAST_BUY_DIP_SELL_RALLY'){if(z<-.7&&ret<=0){action='BUY';raw=Math.min(1,.55+Math.abs(z)*.12)}else if(z>.7&&ret>=0){action='SELL';raw=Math.min(1,.55+Math.abs(z)*.12)}evidence.push(`ZSCORE_${z.toFixed(2)}`)}
  else if(strategyId==='FAST_RSI_REVERSAL'){if(r<35){action='BUY';raw=.58+(35-r)/100}else if(r>65){action='SELL';raw=.58+(r-65)/100}evidence.push(`RSI_${r.toFixed(1)}`)}
  else if(strategyId==='FAST_EMA_MOMENTUM'){if(e8>e21&&ret>0){action='BUY';raw=.62}else if(e8<e21&&ret<0){action='SELL';raw=.62}evidence.push(`EMA8_${e8.toFixed(3)}`,`EMA21_${e21.toFixed(3)}`)}
  else if(strategyId==='FAST_DONCHIAN_BREAKOUT'){const prior=a.slice(-21,-1);const ph=Math.max(...prior),pl=Math.min(...prior);if(p>=ph){action='BUY';raw=.65}else if(p<=pl){action='SELL';raw=.65}evidence.push(`RANGE_${lo.toFixed(3)}_${hi.toFixed(3)}`)}
  const confidence=clamp(raw*.55+info*.3+(1-risk)*.15);const ready=action!=='HOLD'&&info>=.35&&risk<=.78&&confidence>=.55;return{ready,action:ready?action:'HOLD',confidence,evidence,zscore:z,rsi:r,informationQuality:info,risk};
 }
}
