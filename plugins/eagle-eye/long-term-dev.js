import {createHash} from 'node:crypto';
export function longTermDevAnalysis(symbol,rows,analysis,research,heldQuantity=0,now=Date.now()){
 const day=new Date(now).setUTCHours(0,0,0,0);
 const candles=rows.map(row=>({time:new Date(row.date).getTime(),close:row.adjClose??row.close})).filter(row=>Number.isFinite(row.time)&&row.time<day&&Number.isFinite(row.close)&&row.close>0).sort((a,b)=>a.time-b.time);
 const byDay=new Map(candles.map(row=>[new Date(row.time).toISOString().slice(0,10),row]));const closed=[...byDay.values()];
 const mean=values=>values.reduce((sum,row)=>sum+row.close,0)/values.length;
 let side='WATCH',reason='LONG_TERM_INSUFFICIENT_DAILY_DATA';let sma20=null,sma50=null;
 if(closed.length>=55){
  sma20=mean(closed.slice(-20));sma50=mean(closed.slice(-50));const prior50=mean(closed.slice(-55,-5)),price=closed.at(-1).close;
  if(now-closed.at(-1).time>5*86400000)reason='LONG_TERM_STALE_DAILY_DATA';
  else if(heldQuantity>0&&price<sma50){side='SELL';reason='LONG_TERM_TREND_INVALIDATED';}
  else if(heldQuantity===0&&research&&price>sma20&&sma20>sma50&&sma50>prior50){side='BUY';reason='COMPLETED_DEV_DAILY_TREND';}
  else reason=heldQuantity>0?'LONG_TERM_HOLD':'LONG_TERM_WAIT_TREND';
 }
 const marketDate=closed.length?new Date(closed.at(-1).time).toISOString().slice(0,10):analysis.marketDate;
 const directive={...analysis.directive,owner:'OJO_DE_AGUILA',reason,interval:'1d',horizon:'LONG_TERM',entryLogic:'DAILY_SMA20_SMA50_RISING_TREND',exitLogic:'DAILY_CLOSE_BELOW_SMA50',devResearch:research||null,researchSource:'COMPLETED_DEV_EXPERIMENTS',confidenceValidated:false,experimental:true,sma20,sma50,newEntryReady:side==='BUY'};
 return {...analysis,side,marketDate,stop:null,target:null,strategy:'DEV_LONG_TERM_DAILY_SMA20_SMA50',modelStatus:'EXPERIMENTAL_LONG_TERM_NOT_CALIBRATED',directive,id:createHash('sha256').update(symbol+'|'+marketDate+'|'+side+'|dev-long-term-v1').digest('hex')};
}
