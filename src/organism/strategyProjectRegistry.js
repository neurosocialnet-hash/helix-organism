import {STRATEGY_PROJECTS,freqtradeSignal,hummingbotPlan,backtraderEvaluate} from './strategyProjects.js';
import {canOperateAsset} from './assetOwnership.js';
import {hummingbotPaperReplay} from './hummingbotPaperReplay.js';
import {StrategyEvaluationCache} from './strategyEvaluationCache.js';
const KEY='helix.strategy-lab.paper.v1';
const copy=value=>structuredClone(value);
export class StrategyProjectRegistry{
 constructor({storage=null,owner='HELIX'}={}){
  if(!['HELIX','SEVENBEE','OJO'].includes(owner))throw new Error('UNKNOWN_OWNER');
  this.owner=owner;this.key=KEY+'.'+owner;this.storage=storage;this.error=null;this.results={};this.beeResults={};this.revision=0;this.evaluationSequence={};this.assignmentEvaluationSequence=0;
  this.state={version:1,scope:'PAPER_COMPARISON',paperRouting:false,enabled:{project_01:false,project_02:false,project_03:false},assignments:{},parameters:{project_02:{spreadBps:null,quantity:null,refreshMs:30000,maxAgeMs:5000},project_03:{initialCash:null,notional:null,trainBars:null,testBars:null,costs:{feeBps:null,spreadBps:null,slippageBps:null}}}};
  try{const raw=storage?.getItem(this.key);if(raw){const saved=JSON.parse(raw);if(saved.version!==1||saved.scope!==this.state.scope)throw new Error('INVALID_LAB_STATE');this.state.paperRouting=saved.paperRouting===true;for(const p of STRATEGY_PROJECTS)this.state.enabled[p.id]=saved.enabled?.[p.id]===true;for(const [bee,a]of Object.entries(saved.assignments||{}))if(/^BEE-[A-Z0-9_-]+$/.test(bee)&&this.validAssignment(a))this.state.assignments[bee]=a;for(const p of ['project_02','project_03'])if(saved.parameters?.[p])this.configure(p,saved.parameters[p],false);}}catch(e){this.error=String(e.message||e);}
 }
 validAssignment(a){return STRATEGY_PROJECTS.some(p=>p.id===a?.projectId&&(p.id==='project_02'?a.strategyId==='BOOK_QUOTATION_PLAN':p.strategies.includes(a.strategyId)));}
 persist(){this.revision++;try{this.storage?.setItem(this.key,JSON.stringify(this.state));this.error=null;}catch(e){this.error=String(e.message||e);}}
 enable(id,enabled){if(!STRATEGY_PROJECTS.some(p=>p.id===id))throw new Error('UNKNOWN_PROJECT');this.state.enabled[id]=enabled===true;if(!enabled){delete this.results[id];for(const [bee,r]of Object.entries(this.beeResults))if(r.projectId===id)delete this.beeResults[bee];}this.persist();}
 assign(beeId,projectId,strategyId){const a={projectId,strategyId};if(!/^BEE-[A-Z0-9_-]+$/.test(beeId)||!this.validAssignment(a))throw new Error('INVALID_ASSIGNMENT');this.state.assignments[beeId]=a;delete this.beeResults[beeId];this.persist();}
 prepareConfiguration(id,parameters){
  if(!['project_02','project_03'].includes(id)||!parameters||typeof parameters!=='object'||Array.isArray(parameters))throw new Error('INVALID_PARAMETERS');
  const allowed=id==='project_02'?['spreadBps','quantity','refreshMs','maxAgeMs']:['initialCash','notional','costs','trainBars','testBars'];
  if(Object.keys(parameters).some(k=>!allowed.includes(k)))throw new Error('UNKNOWN_PARAMETER');
  const next={...this.state.parameters[id],...copy(parameters)};
  const valid=v=>v===null||typeof v==='number'&&Number.isFinite(v)&&v>=0;
  if(id==='project_03'){
   if(!next.costs||typeof next.costs!=='object'||Array.isArray(next.costs)||Object.keys(next.costs).some(k=>!['feeBps','spreadBps','slippageBps'].includes(k)))throw new Error('INVALID_COSTS');
   next.costs={...this.state.parameters[id].costs,...next.costs};
   if(![next.initialCash,next.notional,...Object.values(next.costs)].every(valid)||next.initialCash!==null&&next.notional!==null&&next.notional>next.initialCash)throw new Error('INVALID_PARAMETERS');
   for(const k of ['trainBars','testBars'])if(next[k]!=null&&(!Number.isInteger(next[k])||next[k]<2))throw new Error('INVALID_TEMPORAL_WINDOW');
  }else if(!Object.values(next).every(valid))throw new Error('INVALID_PARAMETERS');
  return next;
 }
 invalidate(id){delete this.results[id];for(const [bee,r]of Object.entries(this.beeResults))if(r.projectId===id)delete this.beeResults[bee];}
 configure(id,parameters,persist=true){
  this.state.parameters[id]=this.prepareConfiguration(id,parameters);if(persist){this.invalidate(id);this.persist();}
 }
 configureBatch(parameters){
  if(!parameters||typeof parameters!=='object'||Array.isArray(parameters))throw new Error('INVALID_PARAMETERS');
  const next=Object.entries(parameters).map(([id,p])=>[id,this.prepareConfiguration(id,p)]);
  for(const [id,p]of next){this.state.parameters[id]=p;this.invalidate(id);}this.persist();
 }
 setPaperRouting(enabled){this.state.paperRouting=enabled===true;this.persist();}
 routeFor(beeId){return this.state.paperRouting?this.state.assignments[beeId]||null:null;}
 replayMarketMaking(input){
  let result;
  try{result=!input||typeof input!=='object'?{ready:false,intent:'WAIT',reason:'INVALID_REPLAY_INPUT',execution:'NONE'}:
   !this.state.enabled.project_02?{ready:false,intent:'WAIT',reason:'PROJECT_DISABLED',execution:'NONE'}:
   input.owner&&input.owner!==this.owner?{ready:false,intent:'WAIT',reason:'ASSET_OWNER_MISMATCH',execution:'NONE'}:
   hummingbotPaperReplay({...input,owner:this.owner,parameters:this.state.parameters.project_02});
  }catch(e){result={ready:false,intent:'WAIT',reason:String(e.message||e),execution:'NONE'};}
  this.results.project_02={...result,checkedAt:Date.now(),scope:'PAPER_COMPARISON'};
  for(const [beeId,a]of Object.entries(this.state.assignments))if(a.projectId==='project_02')this.beeResults[beeId]={beeId,projectId:a.projectId,strategyId:a.strategyId,asset:input?.asset,ready:result.ready,intent:result.intent,reason:result.reason,execution:'NONE',scope:'PAPER_COMPARISON',netPnl:result.netPnl??null,totalCosts:result.totalCosts??null,maxDrawdown:result.maxDrawdown??null,errorCount:result.errors?.length??0};
  try{this.storage?.setItem(this.key+'.market-making-replay',JSON.stringify(this.results.project_02));}catch(e){this.error=String(e.message||e);}
  return copy(this.results.project_02);
 }
 evaluate(id,input){
  this.evaluationSequence[id]=(this.evaluationSequence[id]||0)+1;
  const blocked=reason=>{this.results[id]={ready:false,intent:'WAIT',reason,execution:'NONE',asset:input.asset,checkedAt:input.now??Date.now(),scope:'PAPER_COMPARISON'};return copy(this.results[id]);};
  if(!this.state.enabled[id])return blocked('PROJECT_DISABLED');
  if(input.mode!=='PAPER')return blocked('PAPER_ONLY');
  if(input.owner&&input.owner!==this.owner||!input.asset||!canOperateAsset(this.owner,input.asset))return blocked('ASSET_OWNER_MISMATCH');
  if(input.packet&&input.packet.asset!==input.asset)return blocked('ASSET_PACKET_MISMATCH');
  try{const result=id==='project_01'?freqtradeSignal(input):id==='project_02'?hummingbotPlan({...input,parameters:this.state.parameters[id]}):id==='project_03'?backtraderEvaluate({...input,...this.state.parameters[id]}):{ready:false,reason:'UNKNOWN_PROJECT'};this.results[id]={...result,asset:input.asset,checkedAt:input.now??Date.now(),scope:'PAPER_COMPARISON'};return copy(this.results[id]);}
  catch(e){this.results[id]={ready:false,intent:'WAIT',execution:'NONE',reason:String(e.message||e),scope:'PAPER_COMPARISON'};return copy(this.results[id]);}
 }
 evaluateAssignments(resolveInput){
  this.assignmentEvaluationSequence++;
  for(const [beeId,a]of Object.entries(this.state.assignments)){
   try{this.beeResults[beeId]={...this.evaluate(a.projectId,{...resolveInput(beeId,a),strategyId:a.strategyId,owner:this.owner}),beeId,projectId:a.projectId};}
   catch(e){this.beeResults[beeId]={beeId,projectId:a.projectId,ready:false,intent:'WAIT',reason:String(e.message||e),execution:'NONE'};}
  }
  try{this.storage?.setItem(this.key+'.last-comparison',JSON.stringify({version:1,owner:this.owner,scope:'PAPER_COMPARISON',checkedAt:Date.now(),results:this.results,bees:this.beeResults}));}catch(e){this.error=String(e.message||e);}
  return copy(this.beeResults);
 }
 async evaluateAsync(id,input,runner){
  if(id!=='project_03'||!this.state.enabled[id]||input.mode!=='PAPER'||input.owner&&input.owner!==this.owner||!input.asset||!canOperateAsset(this.owner,input.asset)||input.packet?.asset!==input.asset)return this.evaluate(id,input);
  const revision=this.revision,sequence=(this.evaluationSequence[id]||0)+1;this.evaluationSequence[id]=sequence;
  try{
   const result=await runner({...copy(input),...copy(this.state.parameters[id])});
   if(sequence!==this.evaluationSequence[id])return {ready:false,intent:'WAIT',reason:'EVALUATION_SUPERSEDED',execution:'NONE',scope:'PAPER_COMPARISON'};
   if(revision!==this.revision){this.results[id]={ready:false,intent:'WAIT',reason:'CONFIGURATION_CHANGED',execution:'NONE',scope:'PAPER_COMPARISON'};return copy(this.results[id]);}
   this.results[id]={...result,asset:input.asset,checkedAt:input.now??Date.now(),scope:'PAPER_COMPARISON'};
  }catch(e){if(sequence!==this.evaluationSequence[id])return {ready:false,intent:'WAIT',reason:'EVALUATION_SUPERSEDED',execution:'NONE',scope:'PAPER_COMPARISON'};this.results[id]={ready:false,intent:'WAIT',reason:String(e.message||e),execution:'NONE',scope:'PAPER_COMPARISON'};}
  return copy(this.results[id]);
 }
 async evaluateAssignmentsAsync(resolveInput,runner,{isCancelled=()=>false}={}){
  const cache=new StrategyEvaluationCache(),revision=this.revision,batchNow=Date.now(),batchSequence=++this.assignmentEvaluationSequence;
  const interrupted=()=>isCancelled()?'EVALUATION_CANCELLED':batchSequence!==this.assignmentEvaluationSequence?'EVALUATION_SUPERSEDED':null;
  for(const [beeId,a]of Object.entries(this.state.assignments)){
   let reason=interrupted();if(reason)return {ready:false,intent:'WAIT',reason,execution:'NONE'};
   let input;try{input={...resolveInput(beeId,a),strategyId:a.strategyId,owner:this.owner};}catch(e){this.beeResults[beeId]={beeId,projectId:a.projectId,ready:false,intent:'WAIT',reason:String(e.message||e),execution:'NONE'};continue;}
   if(input.now===undefined)input.now=batchNow;
   let key;try{key=cache.key(a.projectId,input);}catch(e){this.beeResults[beeId]={beeId,projectId:a.projectId,ready:false,intent:'WAIT',reason:String(e.message||e),execution:'NONE'};continue;}
   let result=cache.get(key,input);
   if(!result){result=await this.evaluateAsync(a.projectId,input,runner);cache.set(key,input,result);}
   reason=interrupted();if(reason)return {ready:false,intent:'WAIT',reason,execution:'NONE'};
   if(revision!==this.revision)return {ready:false,reason:'CONFIGURATION_CHANGED'};
   this.beeResults[beeId]={beeId,projectId:a.projectId,strategyId:a.strategyId,asset:input.asset,ready:result.ready,intent:result.intent,reason:result.reason,execution:'NONE',netPnl:result.netPnl??null,totalCosts:result.totalCosts??null,maxDrawdown:result.maxDrawdown??null,errorCount:result.errors?.length??0};
  }
  try{this.storage?.setItem(this.key+'.last-comparison',JSON.stringify({version:1,owner:this.owner,scope:'PAPER_COMPARISON',checkedAt:Date.now(),results:this.results,bees:this.beeResults}));}catch(e){this.error=String(e.message||e);}
  return copy(this.beeResults);
 }
 summary(){return {scope:'PAPER_COMPARISON',owner:this.owner,paperRouting:this.state.paperRouting,execution:this.state.paperRouting?'PROPOSALS_THROUGH_EXISTING_PAPER_RISK':'DISCONNECTED',projects:STRATEGY_PROJECTS.map(p=>({id:p.id,name:p.name,enabled:this.state.enabled[p.id],ready:this.results[p.id]?.ready??null,reason:this.results[p.id]?.reason??'NOT_EVALUATED',netPnl:this.results[p.id]?.netPnl??null,totalCosts:this.results[p.id]?.totalCosts??null,maxDrawdown:this.results[p.id]?.maxDrawdown??null,outOfSampleValidated:false})),assignedBees:Object.keys(this.state.assignments).length,error:this.error};}
 snapshot(){return copy({projects:STRATEGY_PROJECTS,owner:this.owner,state:this.state,results:this.results,beeResults:this.beeResults,error:this.error,revision:this.revision,coordinator:'SUPERINSTANCE_REVIEW_REQUIRED',execution:this.summary().execution});}
}
