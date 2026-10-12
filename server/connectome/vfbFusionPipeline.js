const clamp=(value,min=-1,max=1)=>Math.max(min,Math.min(max,Number(value)||0));

export class VfbFusionPipeline{
  constructor(endpoint=process.env.SEVENBEE_ENDPOINT||'http://127.0.0.1:8787'){
    this.endpoint=endpoint.replace(/\/$/,'');this.last={connected:false,mode:'NEUTRAL',at:null,error:null};
  }
  async sevenBeeState(){
    const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),1800);
    try{const response=await fetch(`${this.endpoint}/api/state`,{signal:controller.signal});if(!response.ok)throw new Error(`7bee-${response.status}`);return await response.json();}
    finally{clearTimeout(timeout)}
  }
  async fuse(input={}){
    const helixScore=clamp(input.helixVfbScore??input.score??0),helixConfidence=Math.max(0,Math.min(1,Number(input.confidence)||0));
    let externalBrain={connected:false,source:'VFBquery',access:'READ_ONLY'};
    try{
      const state=await this.sevenBeeState();
      const vfb=state.vfb||{};externalBrain={connected:vfb.connected===true,source:'VFBquery',access:'READ_ONLY',mode:vfb.mode||'neutral',topologyGain:vfb.connected?Number(vfb.topologyGain)||1:1,updated:vfb.updated||null,circuit:vfb.circuit||null};
      if(state?.running!==true)throw new Error('7bee-not-running');
      if(state.error)throw new Error('7bee-cycle-error');
      const bees=Array.isArray(state.bees)?state.bees:[];
      const valid=bees.filter(bee=>typeof bee?.vfb_score==='number'&&Number.isFinite(bee.vfb_score)&&typeof bee.confidence==='number'&&Number.isFinite(bee.confidence));
      if(!valid.length)throw new Error('7bee-no-valid-signals');
      const sevenScore=valid.reduce((sum,bee)=>sum+clamp(bee.vfb_score),0)/valid.length,sevenConfidence=valid.reduce((sum,bee)=>sum+clamp(bee.confidence,0,1),0)/valid.length;
      const agreement=Math.sign(helixScore)===Math.sign(sevenScore)||Math.abs(helixScore)<.05||Math.abs(sevenScore)<.05;
      const fused=clamp(helixScore*.72+sevenScore*.28),confidence=Math.max(0,Math.min(1,helixConfidence*.72+sevenConfidence*.28+(agreement ? .04 : -.06)));
      this.last={connected:true,mode:'VFB_OUTPUT_FUSION',at:new Date().toISOString(),sevenBeeEndpoint:this.endpoint,helixScore,sevenBeeScore:sevenScore,fusedScore:fused,confidence,agreement,memoryBoundary:'SEPARATE'};
    }catch(error){this.last={connected:false,mode:'NEUTRAL_HELIX_ONLY',at:new Date().toISOString(),sevenBeeEndpoint:this.endpoint,helixScore,fusedScore:helixScore,confidence:helixConfidence,memoryBoundary:'SEPARATE',error:String(error?.message||error)};}
    this.last.externalBrain=externalBrain;return this.last;
  }
  status(){return {...this.last,sevenBeeEndpoint:this.endpoint,memoryBoundary:'SEPARATE',credentialsShared:false};}
}
