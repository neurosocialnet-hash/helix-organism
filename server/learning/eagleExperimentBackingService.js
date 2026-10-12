import {normalizeEagleBacking} from '../../src/organism/eagleExperimentBacking.js';
let cached=null,inflight=null;
export async function readEagleBacking(){
 if(cached&&Date.now()-cached.checkedAt<10000)return cached;
 if(!inflight)inflight=(async()=>{try{const response=await fetch('http://127.0.0.1:8789/api/state',{signal:AbortSignal.timeout(5000)});if(!response.ok)throw Error('Ojo unavailable');cached={...normalizeEagleBacking(await response.json()),available:true};}catch{cached={...normalizeEagleBacking(),available:false};}return cached})().finally(()=>{inflight=null});return inflight;
}
