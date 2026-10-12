export class FinanceOutbox{
  constructor({storage=null,send=payload=>fetch('http://127.0.0.1:3001/finance/payment',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.timeout(65000)}),onState=()=>{}}={}){
    this.storage=storage;this.send=send;this.onState=onState;this.key='helix.finance.outbox.v1';this.running=null;
    this.queue=JSON.parse(storage?.getItem(this.key)||'[]');
    if(!Array.isArray(this.queue))throw new Error('Invalid finance outbox; preserve and inspect stored data');
  }
  save(){this.storage?.setItem(this.key,JSON.stringify(this.queue));}
  enqueue(payload){if(!this.queue.some(x=>x.event_key===payload.event_key)){this.queue.push(payload);this.save();}return this.drain();}
  drain(){
    if(this.running)return this.running;
    this.running=(async()=>{
      while(this.queue.length){
        this.onState({pending:true,error:null});const payload=this.queue[0];
        try{
          const commitStarted=performance.now();
          const response=await this.send(payload),body=await response.json();
          if(!response.ok||!body.stored)throw new Error(body.error||`finance ${response.status}`);
          this.queue.shift();this.save();
          this.lastCommitLatencyMs=performance.now()-commitStarted;
          this.onState({available:true,pending:this.queue.length>0,lastEventKey:payload.event_key,error:null,state:body.state,ledgerId:body.ledgerId});
        }catch(error){this.onState({available:false,pending:false,error:String(error.message||error),queued:this.queue.length});throw error;}
      }
    })().finally(()=>{this.running=null;});
    return this.running;
  }
}
