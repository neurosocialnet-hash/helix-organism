import assert from 'node:assert/strict';
import http from 'node:http';
import { VfbFusionPipeline } from '../server/connectome/vfbFusionPipeline.js';

let state={running:true,bees:[{vfb_score:.5,confidence:.8}]};
const server=http.createServer((request,response)=>{
  assert.equal(request.url,'/api/state');
  response.setHeader('content-type','application/json');
  response.end(JSON.stringify(state));
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const fusion=new VfbFusionPipeline(`http://127.0.0.1:${server.address().port}`);
const input={helixVfbScore:-.5,confidence:.6};
try{
  const result=await fusion.fuse(input);
  assert.equal(result.connected,true);
  assert.ok(Math.abs(result.fusedScore-(-.22))<1e-10);
  assert.equal(result.agreement,false);
  assert.equal(result.memoryBoundary,'SEPARATE');
  for(const invalid of [
    {...state,running:false},
    {...state,error:'market unavailable'},
    {running:true,bees:[]},
    {running:true,bees:[{vfb_score:null,confidence:.8}]},
    {running:true,bees:[{vfb_score:.5,confidence:'invalid'}]},
    null,
  ]){
    state=invalid;
    const fallback=await fusion.fuse(input);
    assert.equal(fallback.connected,false);
    assert.equal(fallback.fusedScore,input.helixVfbScore);
    assert.equal(fallback.confidence,input.confidence);
  }
}finally{await new Promise(resolve=>server.close(resolve));}
const offline=await fusion.fuse(input);
assert.equal(offline.mode,'NEUTRAL_HELIX_ONLY');
assert.equal(offline.fusedScore,input.helixVfbScore);
console.log('V8.43 7BEE HTTP fusion and neutral fallback: PASS');
