import {backtraderEvaluate} from './strategyProjects.js';
export function walkForwardEvaluate(input){
 const {packet,trainBars,testBars}=input,rows=packet?.candles;
 if(!Array.isArray(rows)||!Number.isInteger(trainBars)||trainBars<2||!Number.isInteger(testBars)||testBars<2||trainBars+testBars>rows.length)return {ready:false,intent:'WAIT',reason:'EXPLICIT_TEMPORAL_WINDOWS_REQUIRED',execution:'NONE'};
 const folds=[];
 for(let start=trainBars;start+testBars<=rows.length;start+=testBars){
  const slice=rows.slice(start-trainBars,start+testBars),testStart=rows[start].time;
  const result=backtraderEvaluate({...input,packet:{...packet,candles:slice},tradeStartTime:testStart});
  if(result.events?.some(e=>e.signalTime<testStart))throw new Error('TRAINING_TRADE_LEAKAGE');
  const values=result.equity?.filter(e=>e.time>=testStart).map(e=>e.value)||[],returns=values.slice(1).map((v,i)=>v/values[i]-1),mean=returns.length?returns.reduce((s,v)=>s+v,0)/returns.length:null;
  const sigma=returns.length?Math.sqrt(returns.reduce((s,v)=>s+(v-mean)**2,0)/returns.length):null;
  folds.push({fold:folds.length+1,trainingStart:slice[0].time,trainingEnd:rows[start-1].time,testStart,testEnd:rows[start+testBars-1].time,ready:result.ready,netPnl:result.netPnl??null,totalCosts:result.totalCosts??null,maxDrawdown:result.maxDrawdown??null,sharpePerObservation:sigma>0?mean/sigma:null,result});
 }
 return {ready:folds.length>0&&folds.every(f=>f.ready),intent:'TEMPORAL_EVALUATION',reason:'FIXED_PARAMETERS_HELD_OUT_WINDOWS',execution:'NONE',folds,negativeFolds:folds.filter(f=>f.netPnl<0).length,validFolds:folds.filter(f=>f.ready).length,totalFolds:folds.length,unusedTrailingBars:(rows.length-trainBars)%testBars,parametersOptimized:false,outOfSampleValidated:false,robustnessValidated:false,scope:'SIMULATED_PAPER',costs:input.costs,initialCash:input.initialCash,notional:input.notional};
}
