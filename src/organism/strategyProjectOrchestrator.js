import {STRATEGY_PROJECTS} from './strategyProjects.js';
import {canOperateAsset} from './assetOwnership.js';
// A policy adapter only. It cannot place orders or mutate cash, positions or memory.
export function projectAuthorization({registry,assignment,bee,strategy,technical,mode,asset,held,operationContext,now=Date.now()}){
 if(!assignment)return null;
 const wait=reason=>({intent:'WAIT',reason,policyAuthorized:false,projectId:assignment.projectId,source:'strategy-project',chord:null,decisionAuthority:'PROJECT_SIGNAL_THEN_EXISTING_RISK_FINANCE'});
 if(mode!=='PAPER')return wait('PROJECT_PAPER_ONLY');
 if(!registry?.state.enabled[assignment.projectId])return wait('PROJECT_DISABLED');
 if(registry.owner!=='HELIX'||!canOperateAsset('HELIX',asset))return wait('PROJECT_OWNER_MISMATCH');
 if(assignment.projectId==='project_02')return wait('LIMIT_EXECUTOR_UNAVAILABLE');
 if(assignment.projectId==='project_03')return wait('BACKTEST_IS_NOT_OPERATIVE_SIGNAL');
 const project=STRATEGY_PROJECTS.find(p=>p.id===assignment.projectId);
 if(!project?.strategies.includes(strategy.id)||strategy.id!==assignment.strategyId)return wait('PROJECT_STRATEGY_MISMATCH');
 if(bee.active===false||!['OPERATING','MANAGE_ONLY'].includes(bee.sessionMode))return wait('BEE_NOT_OPERATING');
 if(!technical?.ready)return wait('PROJECT_SIGNAL_NOT_READY');
 if(!Number.isFinite(technical.candleTime)||!Number.isFinite(technical.signalExpiresAt)||technical.candleTime>now||technical.signalExpiresAt<now)return wait('PROJECT_SIGNAL_STALE');
 if(operationContext&&operationContext.ready!==true)return wait(operationContext.reason||'PROJECT_CONTEXT_UNAVAILABLE');
 const side=held&&technical.exit===true?'EXIT_PROPOSAL':!held&&bee.sessionMode==='OPERATING'&&technical.entry===true?'ENTRY_PROPOSAL':'WAIT';
 return {...wait(side==='WAIT'?'PROJECT_WAITING_FOR_SIGNAL':'PROJECT_TECHNICAL_SIGNAL'),intent:side,policyAuthorized:side!=='WAIT'};
}
