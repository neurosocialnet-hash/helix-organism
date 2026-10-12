export async function setSevenBeeRunning(fusion,input,fetchImpl=fetch){
 if(typeof input?.running!=='boolean')throw Error('running debe ser booleano');
 const state=await fusion.sevenBeeState();
 if(state.mode!=='PAPER')throw Error('El interruptor central de 7Bee requiere modo PAPER');
 const response=await fetchImpl(fusion.endpoint+'/api/run',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({running:input.running}),signal:AbortSignal.timeout(15000)});
 const result=await response.json();if(!response.ok||result.ok!==true||result.running!==input.running)throw Error(result.error||'7Bee no confirmó el cambio');return result;
}
