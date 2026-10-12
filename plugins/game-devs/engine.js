import {DEFAULT_DEV_ASSETS,validateDevAssets} from '../../src/organism/devAssetUniverse.js';
export const DEFAULT_CONFIG={rctEnabled:true,gameDevsEnabled:false,engine:'RCT',useEconomy:false,beeIds:['BEE-001'],assetUniverse:[...DEFAULT_DEV_ASSETS]};
export const STAGES=['ASSET_PROJECT','RESEARCH','DESIGN','DEVELOP_1','DEVELOP_2','DEVELOP_3','TEST','COMMIT','RESULT','REVIEW','LEARN'];
const check=(ok,message)=>{if(!ok)throw Error(message)};
export function validateConfig(c){
 check(typeof c.rctEnabled==='boolean'&&typeof c.gameDevsEnabled==='boolean','Invalid switches');
 check(['RCT','GAME-DEVS','A/B','NONE'].includes(c.engine),'Invalid engine');
 check(Array.isArray(c.beeIds)&&c.beeIds.length>=1&&c.beeIds.length<=7&&new Set(c.beeIds).size===c.beeIds.length&&c.beeIds.every(id=>/^BEE-\d{3,4}$/.test(id)&&Number(id.slice(4))>=1&&Number(id.slice(4))<=1000&&id===`BEE-${String(Number(id.slice(4))).padStart(Number(id.slice(4))<=23?3:4,'0')}`),'Initial cohort must contain 1..7 unique bee IDs');
 check(!['RCT','A/B'].includes(c.engine)||c.rctEnabled,'RCT is off');
 check(!['GAME-DEVS','A/B'].includes(c.engine)||c.gameDevsEnabled,'GAME-DEVS is off');
 return {rctEnabled:c.rctEnabled,gameDevsEnabled:c.gameDevsEnabled,engine:c.engine,useEconomy:c.useEconomy===true,beeIds:[...c.beeIds],assetUniverse:validateDevAssets(c.assetUniverse??DEFAULT_DEV_ASSETS)};
}
export function createProject(i,ref,now=Date.now()){
 check(typeof i.projectId==='string'&&/^[\w-]{1,100}$/.test(i.projectId),'Invalid projectId');
 check(typeof i.asset==='string'&&/^[A-Za-z0-9.^=-]{1,24}$/.test(i.asset),'Invalid asset');
 check(Object.hasOwn(ref.genreWeights,i.genre),'Unknown genre');
 check(['synthetic','market'].includes(i.context?.source),'Explicit context source required');
 check(Number.isFinite(i.context.price)&&i.context.price>0,'Positive price required');
 return {projectId:i.projectId,beeId:i.beeId,asset:i.asset.toUpperCase(),genre:i.genre,source:'gamedevs',provenance:{decision:'gamedevs',context:i.context.source,result:null,economySnapshotId:i.context.economy?.snapshotId||null,supermemorySnapshotId:i.context.supermemory?.snapshotId||null},context:structuredClone(i.context),createdAt:now,updatedAt:now,revision:0,stage:'ASSET_PROJECT',development:{dimensions:{},phases:[]}};
}
export function advanceProject(original,i,ref,now=Date.now()){
 check(i.expectedRevision===original.revision,'Project revision conflict');
 const p=structuredClone(original),next=STAGES[STAGES.indexOf(p.stage)+1];
 check(next&&next!=='RESULT','COMMIT requires an independent result');
 if(next==='RESEARCH'){check(typeof i.thesis==='string'&&i.thesis.trim().length>=5&&i.thesis.length<=8000,'Research thesis required');p.research={thesis:i.thesis,evidence:i.evidence||[],source:p.context.source,supermemoryContext:structuredClone(p.context.supermemory||null)};p.provenance.supermemorySnapshotId=p.context.supermemory?.snapshotId||null;}
 if(next==='DESIGN'){check(['BUY','SELL','WATCH','HOLD','ABSTAIN'].includes(i.action),'Invalid decision');check(Number.isFinite(i.risk)&&i.risk>=0&&i.risk<=1,'Risk must be 0..1');p.design={action:i.action,risk:i.risk,horizon:i.horizon||'OBSERVATION',invalidation:String(i.invalidation||'')};}
 if(next.startsWith('DEVELOP_')){const phase=Number(next.at(-1)),ds=ref.dimensions.slice((phase-1)*3,phase*3);for(const d of ds){const v=i.dimensions?.[d.id];check(Number.isFinite(v)&&v>=0&&v<=100,`Dimension ${d.id} must be 0..100`);p.development.dimensions[d.id]=v;}p.development.phases.push({phase,dimensions:ds.map(d=>d.id),time:now,source:'gamedevs'});}
 if(next==='TEST'){
  const vs=ref.dimensions.map(d=>p.development.dimensions[d.id]),ws=ref.genreWeights[p.genre];check(vs.length===9&&vs.every(Number.isFinite),'Nine dimensions required');
  const weighted=vs.reduce((s,v,j)=>s+v*ws[j],0)/ws.reduce((a,b)=>a+b),focus=100-(Math.max(...vs)-Math.min(...vs))*.18;
  // Original weighted/focus mechanics; no invented staff or capital bonuses.
  p.test={score:Math.max(0,Math.min(100,weighted*.78+focus*.22)),weighted,focus,tech:vs.reduce((s,v,j)=>s+v*ref.dimensions[j].td[0]/100,0),design:vs.reduce((s,v,j)=>s+v*ref.dimensions[j].td[1]/100,0),source:'gamedevs'};
 }
 if(next==='COMMIT')p.commit={id:p.projectId+':commit',beeId:p.beeId,asset:p.asset,action:p.design.action,confidence:p.test.score/100,risk:p.design.risk,time:now,source:'gamedevs',status:'PROPOSAL_ONLY',executed:false};
 if(next==='REVIEW')p.review={source:'gamedevs',resultSource:p.result.source,interpretation:p.result.source==='synthetic'?'SYNTHETIC_EXPERIMENT':p.result.source==='paper'?'CONFIRMED_PAPER_MARKET_EVALUATION':'MARKET_COUNTERFACTUAL',reward:p.result.reward,lesson:String(i.lesson||'Evaluate thesis against the observed result; execution is not inferred.')};
 if(next==='LEARN')p.learningReport={id:p.projectId+':learning',learningCycle:1,beeId:p.beeId,projectId:p.projectId,asset:p.asset,source:'gamedevs',provenance:structuredClone(p.provenance),development:structuredClone(p.development),commit:structuredClone(p.commit),result:structuredClone(p.result),reward:p.result.reward,review:structuredClone(p.review),memory:'GAME-DEVS MEMORY',economyContext:structuredClone(p.context.economy||null),supermemoryContext:structuredClone(p.context.supermemory||null),time:now};
 p.stage=next;p.revision++;p.updatedAt=now;return p;
}
export function applyResult(original,i,now=Date.now()){
 check(original.stage==='COMMIT','Result requires COMMIT');check(i.expectedRevision===original.revision,'Project revision conflict');check(i.beeId===original.beeId,'Result belongs to another bee');
 check(i.source===original.context.source,'Cannot relabel synthetic context');check(['synthetic','market'].includes(i.source),'Provider unavailable; no synthetic fallback');check(Number.isFinite(i.price)&&i.price>0,'Positive result price required');check(Number.isFinite(i.observedAt)&&i.observedAt>original.commit.time,'Result must follow COMMIT');
 const p=structuredClone(original),move=i.price/p.context.price-1;
 p.result={source:i.source,observedAt:i.observedAt,price:i.price,referencePrice:p.context.price,executed:false,monetaryPnl:null,returnFraction:move,reward:p.commit.action==='BUY'?move:p.commit.action==='SELL'?-move:0,counterfactual:move,evidence:i.evidence||null};
 p.provenance.result=i.source;p.stage='RESULT';p.revision++;p.updatedAt=now;return p;
}
// Only called by the server with a read-only, ledger-attested Paper execution.
export function applyPaperResult(original,execution,quote,now=Date.now()){
 check(original.stage==='COMMIT'&&original.context.source==='market','Paper result requires a market COMMIT');
 check(execution.financeRecorded===true&&execution.source==='paper'&&execution.status==='PAPER_EXECUTED'&&execution.financeEventKey,'Finance confirmation required');
 check(execution.projectAssignments?.[original.beeId]===original.projectId&&execution.beeIds?.includes(original.beeId),'Paper assignment mismatch');
 check(execution.asset===original.asset&&execution.action===original.commit.action,'Paper asset or side mismatch');
 check(execution.executedAt>=original.commit.time&&quote.observedAt-Math.max(execution.quoteTime,execution.executedAt)>=300000,'Waiting for independent five-minute market result');
 check([execution.price,execution.quantity,quote.price].every(v=>Number.isFinite(v)&&v>0),'Invalid Paper evidence');
 const costs=['fee','spreadCost','slippageCost','otherCost'].reduce((sum,k)=>sum+Number(execution[k]||0),0);check(Number.isFinite(costs)&&costs>=0,'Invalid Paper costs');
 const move=quote.price/execution.price-1,netReturn=(execution.action==='BUY'?move:-move)-costs/(execution.price*execution.quantity);
 const p=structuredClone(original);p.commit.executed=true;p.commit.status='PAPER_EXECUTED';
 p.result={source:'paper',observedAt:quote.observedAt,price:quote.price,referencePrice:execution.price,executed:true,monetaryPnl:null,financeRealizedPnl:execution.financeRealizedPnl,returnFraction:move,reward:netReturn,evaluation:'POST_TRADE_MARKET_RETURN_NOT_REALIZED_PNL',evidence:{financeEventKey:execution.financeEventKey,executionId:execution.executionId,beeId:p.beeId,quantity:execution.quantity,costs,market:quote.evidence}};
 p.provenance.result='paper';p.provenance.execution='paper';p.provenance.evaluation='market';p.stage='RESULT';p.revision++;p.updatedAt=now;return p;
}
