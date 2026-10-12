export async function readCompletedDevResearch(){
 const response=await fetch('http://127.0.0.1:3001/plugins/game-devs/completed-research',{signal:AbortSignal.timeout(65000)});
 if(!response.ok)throw Error('Devs: experimentos concluidos no disponibles');
 const body=await response.json();
 if(body.source!=='COMPLETED_DEV_EXPERIMENTS'||body.access!=='READ_ONLY'||body.sourceWrites!==0||!Array.isArray(body.entries))throw Error('Devs: procedencia de investigación no válida');
 return body;
}
