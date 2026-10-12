import assert from 'node:assert/strict';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';
import {GameDevsService} from '../server/plugins/gameDevsRoutes.js';import {runJsonProcess} from '../server/runJsonProcess.js';
import {createProject,advanceProject,DEFAULT_CONFIG} from '../plugins/game-devs/engine.js';
const home=fs.mkdtempSync(path.join(os.tmpdir(),'helix-paper-learning-')),finance=path.join(home,'finance.sqlite'),python='py',now=Date.now();
const ref=JSON.parse(fs.readFileSync('plugins/game-devs/data/gdt_reference_data.json','utf8'));
const evidence=projectIds=>runJsonProcess(python,['plugins/game-devs/financeEvidence.py',finance],{payload:{projectIds}});
const options={dataHome:home,python,getMarket:()=>({assets:{btc:{price:110,quoteTimestamp:Date.now()}}}),getPaperExecutions:evidence};let service=new GameDevsService(options);
const trade=payload=>runJsonProcess(python,['server/finance/finance_store.py',finance,'trade','PAPER'],{payload});
for(const n of [1,7]){
 const ids=Array.from({length:n},(_,i)=>'BEE-'+String(i+1).padStart(3,'0'));await service.config({...DEFAULT_CONFIG,gameDevsEnabled:true,engine:'GAME-DEVS',beeIds:ids});
 const projects=[];
 for(const beeId of ids){let p=createProject({projectId:`paper-${n}-${beeId}`,beeId,asset:'BTC',genre:'Action',context:{source:'market',price:100}},ref,now-600000);
 const inputs=[{thesis:'Verified test thesis'}, {action:'BUY',risk:.2},...Array.from({length:3},()=>({dimensions:Object.fromEntries(ref.dimensions.map(d=>[d.id,75]))})),{},{}];for(const input of inputs)p=advanceProject(p,{...input,expectedRevision:p.revision},ref,now-550000);await service.store({command:'save',project:p,expectedRevision:-1});projects.push(p);}
 // No finance database: report an error, never fabricate confirmation.
 if(n===1){assert.ok((await service.syncPaper()).error);assert.equal((await service.read()).learningCycles,0);}
 const execution={executionId:'collective-'+n,asset:'BTC',action:'BUY',quantity:.1,price:100,quoteTime:now-400000,status:'PAPER_EXECUTED',source:'paper',beeIds:ids,projectAssignments:Object.fromEntries(projects.map(p=>[p.beeId,p.projectId]))};
 await trade({event_key:'PAPER:collective-'+n,timestamp:new Date(now-400000).toISOString(),asset:'BTC',side:'BUY',quantity:.1,price:100,bee_ids:ids,fees:.01,spread_cost:0,slippage_cost:0,execution,paper_or_live:'PAPER',source:'ISOLATED_TEST'});
 const attested=await evidence(projects.map(p=>p.projectId));assert.equal(attested.length,1);assert.equal(attested[0].financeRecorded,true);
 await service.config({...DEFAULT_CONFIG,beeIds:ids});assert.equal((await service.syncPaper()).enabled,false);
 await service.config({...DEFAULT_CONFIG,gameDevsEnabled:true,engine:'GAME-DEVS',beeIds:ids});const result=await service.syncPaper();assert.equal(result.completed.length,n,JSON.stringify(result));
 let state=await service.read();for(const p of state.projects.filter(p=>projects.some(x=>x.projectId===p.projectId))){assert.equal(p.stage,'LEARN');assert.equal(p.result.executed,true);assert.equal(p.result.monetaryPnl,null);assert.equal(p.provenance.result,'paper');assert.equal(p.learningReport.beeId,p.beeId);assert.equal(p.result.evidence.financeEventKey,'PAPER:collective-'+n);}
 const count=state.learningCycles;await service.syncPaper();service=new GameDevsService(options);await service.syncPaper();assert.equal((await service.read()).learningCycles,count);
}
console.log(JSON.stringify({passed:true,cohorts:[1,7],ledgerAttested:true,offRespected:true,restartIdempotent:true,realizedPnlNotInvented:true,home},null,2));
