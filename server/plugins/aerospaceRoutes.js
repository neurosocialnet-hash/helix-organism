import path from 'node:path'; import {fileURLToPath} from 'node:url';
import {runJsonProcess} from '../runJsonProcess.js';
import {normalizeRecord,fusionContext,aiEnvelope} from '../../plugins/aerospace-total-memory/fusion-engine.js';
import {createAerospaceTask,advanceAerospaceTask} from '../../plugins/aerospace-game-dev/engine.js';
const root=fileURLToPath(new URL('../../plugins/aerospace-total-memory/',import.meta.url));
export class AerospaceService{
 constructor({dataHome,dbPath=null,python=process.env.PYTHON||(process.platform==='win32'?'python':'python3'),aiReason=null}){this.db=dbPath||path.join(dataHome,'plugins/aerospace-total-memory/aerospace_total_memory.sqlite');this.python=python;this.aiReason=aiReason;this.tasks=new Map();}
 store(payload){return runJsonProcess(this.python,[path.join(root,'storage.py'),this.db],{payload});}
 state(){return this.store({command:'state'});}
 context(){return this.store({command:'knowledge',limit:32});}
 async ingest(input){throw Error('Use CONSOLIDATION / STUDY: Aerospace consumes attested Universal Memory only');}
 async reason({purpose='system-analysis',records=[]}){const memory=await this.context();records=(memory.knowledge||[]).map(r=>({source:'UNIVERSAL MEMORY',confidence:r.confidence,payload:JSON.parse(r.synthesis)}));const context=fusionContext(records),envelope=aiEnvelope(context,purpose);let ai={provider:'local-context',model:'unconfigured',response:JSON.stringify({status:'AI_NOT_CONFIGURED',context})};if(this.aiReason)ai=await this.aiReason(envelope);await this.store({command:'ai-session',session:{purpose,context,response:ai.response||'',provider:ai.provider||'configured',model:ai.model||'configured'}});return {envelope,ai};}
 async createTask(i){const t=createAerospaceTask({...i,supermemoryContext:await this.context()});this.tasks.set(t.taskId,t);return t;}
 advanceTask(id,i){const t=this.tasks.get(id);if(!t)throw Error('Unknown aerospace task');const n=advanceAerospaceTask(t,i);this.tasks.set(id,n);return n;}
}
export function mountAerospace(app,options){const s=new AerospaceService(options),wrap=fn=>async(req,res)=>{try{res.json(await fn(req));}catch(e){res.status(400).json({error:e.message,source:'aerospace'})}};app.get('/plugins/aerospace/state',wrap(()=>s.state()));app.post('/plugins/aerospace/ingest',wrap(req=>s.ingest(req.body)));app.post('/plugins/aerospace/reason',wrap(req=>s.reason(req.body)));app.post('/plugins/aerospace/tasks',wrap(req=>s.createTask(req.body)));app.post('/plugins/aerospace/tasks/:id/advance',wrap(req=>s.advanceTask(req.params.id,req.body)));return s;}
