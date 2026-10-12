export function createAerospaceTask({taskId,objective,supermemoryContext,createdAt=Date.now()}){
 if(!taskId||!objective) throw Error('taskId and objective required');
 if(!supermemoryContext) throw Error('AEROSPACE TOTAL MEMORY context required');
 return {taskId,objective,createdAt,stage:'STUDY',source:'AEROSPACE TOTAL MEMORY / SUPERMEMORY',ai:'SUPERMEMORY AI ENGINE',authority:'SUPERINSTANCE',directTrading:false,context:supermemoryContext,history:[{at:createdAt,stage:'STUDY'}]};
}
export function advanceAerospaceTask(task,{stage,note,result}={}){
 const allowed=['STUDY','SIMULATE','DIAGNOSE','PLAN','PROPOSE','COMPLETE']; if(stage&&!allowed.includes(stage))throw Error('Invalid aerospace stage');
 const next=structuredClone(task); if(stage)next.stage=stage; if(note)next.history.push({at:Date.now(),stage:next.stage,note}); if(result!==undefined)next.result=result; return next;
}
