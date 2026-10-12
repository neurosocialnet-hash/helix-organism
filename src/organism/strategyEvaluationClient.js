// Owns only evaluation workers; no trading engine, polling or persistent writes.
export class StrategyEvaluationClient{
 constructor({workerFactory=()=>new Worker(new URL('./strategyEvaluation.worker.js',import.meta.url),{type:'module'}),setTimer=setTimeout,clearTimer=clearTimeout,timeoutMs=30000}={}){
  this.workerFactory=workerFactory;this.setTimer=setTimer;this.clearTimer=clearTimer;this.timeoutMs=timeoutMs;this.active=null;this.disposed=false;this.sequence=0;
 }
 run(input,type='BACKTEST'){
  if(this.disposed)return Promise.reject(new Error('EVALUATION_CLIENT_DISPOSED'));
  if(this.active)return Promise.reject(new Error('EVALUATION_BUSY'));
  return new Promise((resolve,reject)=>{
   let worker;try{worker=this.workerFactory();}catch(error){reject(error);return;}
   const id=++this.sequence,job={worker,id,timer:null,settled:false};this.active=job;
   const finish=(error,result)=>{
    if(job.settled)return;job.settled=true;
    if(job.timer!==null)this.clearTimer(job.timer);
    worker.onmessage=null;worker.onerror=null;worker.terminate();
    if(this.active===job)this.active=null;
    if(error)reject(error);else resolve(result);
   };
   job.cancel=()=>finish(new Error('EVALUATION_CANCELLED'));
   worker.onmessage=({data})=>{if(data?.id!==id)return;if(data.error)finish(new Error(data.error));else if(!data.result||typeof data.result!=='object')finish(new Error('EVALUATION_INVALID_RESPONSE'));else finish(null,data.result);};
   worker.onerror=()=>finish(new Error('EVALUATION_WORKER_ERROR'));
   job.timer=this.setTimer(()=>finish(new Error('EVALUATION_TIMEOUT')),this.timeoutMs);
   try{worker.postMessage({id,type,input});}catch(error){finish(error);}
  });
 }
 cancel(){this.active?.cancel();}
 dispose(){this.disposed=true;this.cancel();}
}
