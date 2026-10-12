import {backtraderEvaluate} from './strategyProjects.js';
import {walkForwardEvaluate} from './strategyTemporalEvaluation.js';
self.onmessage=({data})=>{
 try{const result=data.type==='WALK_FORWARD'?walkForwardEvaluate(data.input):backtraderEvaluate(data.input);self.postMessage({id:data.id,result});}
 catch(error){self.postMessage({id:data.id,error:String(error.message||error)});}
};
