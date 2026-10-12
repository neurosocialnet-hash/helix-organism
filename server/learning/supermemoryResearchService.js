import {ReadCache} from '../readCache.js';
import {runJsonProcess} from '../runJsonProcess.js';
import {fileURLToPath} from 'node:url';
export class SupermemoryResearchService{
 constructor(path,python=process.env.PYTHON||'py'){this.path=path;this.python=python;this.cache=new ReadCache(60000);}
 async read(){try{return await this.cache.read(()=>runJsonProcess(this.python,[fileURLToPath(new URL('./supermemory_research.py',import.meta.url)),this.path],{timeoutMs:15000,maxBytes:500000}));}catch(error){return {available:false,source:'C_SUPERMEMORY',access:'READ_ONLY',sourceWrites:0,error:String(error.message),records:[],closedOperations:[]};}}
}
