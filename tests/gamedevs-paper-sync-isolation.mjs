import assert from 'node:assert/strict';
import {GameDevsService} from '../server/plugins/gameDevsRoutes.js';
let researchReads=0,financeReads=0;
const service=new GameDevsService({dataHome:'fixture',getSupermemoryContext:async()=>{researchReads++;throw Error('slow research');},getPaperExecutions:async()=>{financeReads++;return [];}});
service.store=async()=>({config:{gameDevsEnabled:true,beeIds:['BEE-001']},projects:[{projectId:'closed-project',beeId:'BEE-001',stage:'LEARN',context:{source:'market'}}]});
await service.syncPaper();assert.equal(researchReads,0);assert.equal(financeReads,0);
service.store=async()=>({config:{gameDevsEnabled:true,beeIds:['BEE-001']},projects:[{projectId:'active-project',beeId:'BEE-001',stage:'COMMIT',context:{source:'market'}}]});
await service.syncPaper();assert.equal(researchReads,0);assert.equal(financeReads,1);assert.equal(service.paperSync.waiting[0].reason,'WAIT_FINANCE_EXECUTION');
console.log('PASS PAPER sync consults saved projects and confirmed Finance evidence without waiting for unrelated Supermemory research');
