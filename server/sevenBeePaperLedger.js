import {ReadCache} from './readCache.js';
export function validateSevenBeePaperLedger(body){
 if(body?.available!==true)return {available:false,access:'READ_ONLY',sourceWrites:0,operations:[],error:String(body?.error||'Leyendo historial PAPER de 7Bee'),reading:body?.reading===true};
 if(body.source!=='7BEE_DURABLE_PAPER_LEDGER'||body.access!=='READ_ONLY'||body.sourceWrites!==0||!Array.isArray(body.operations))throw Error('7Bee ledger provenance unavailable');
 if(body.operations.some(row=>row.account!=='7BEE_PAPER'||row.status!=='FILLED'||!['BUY','SELL'].includes(row.side)||(row.mode&&row.mode!=='PAPER')))throw Error('Non-PAPER operation rejected');
 return {...body,operations:body.operations.slice(0,100)};
}
export function mountSevenBeePaperLedger(app,{endpoint,fetchImpl=fetch}){
 const cache=new ReadCache(10000);
 app.get('/sevenbee/paper-ledger',async(_req,res)=>{try{res.json(await cache.read(async()=>{const response=await fetchImpl(endpoint+'/api/paper-ledger',{signal:AbortSignal.timeout(10000)});if(!response.ok)throw Error('7Bee HTTP '+response.status);return validateSevenBeePaperLedger(await response.json());}));}catch(error){res.status(503).json({available:false,access:'READ_ONLY',sourceWrites:0,operations:[],error:error.message});}});
}
