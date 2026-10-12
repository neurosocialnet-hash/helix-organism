import assert from 'node:assert/strict';
import express from '../server/node_modules/express/index.js';
import {installRequestBody} from '../server/requestBody.js';

const app=express();installRequestBody(app);
let calls=0;
app.post('/learning/record',(req,res)=>{calls++;res.json({count:req.body.bee.bees.length,bytes:req.body.context.length,first:req.body.bee.bees[0],last:req.body.bee.bees.at(-1)});});
app.post('/other',(_req,res)=>{calls++;res.json({ok:true});});
const server=app.listen(0,'127.0.0.1');
await new Promise(resolve=>server.once('listening',resolve));
const base=`http://127.0.0.1:${server.address().port}`;
const snapshot={bee:{bees:Array.from({length:1000},(_,i)=>({id:`BEE-${i}`,strategy:{memory:[i]}}))},context:'x'.repeat(13*1024*1024)};
try {
  const response=await fetch(base+'/learning/record',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(snapshot)});
  assert.equal(response.status,200);
  const saved=await response.json();assert.equal(saved.count,1000);assert.equal(saved.bytes,snapshot.context.length);
  assert.deepEqual(saved.first,snapshot.bee.bees[0]);assert.deepEqual(saved.last,snapshot.bee.bees.at(-1));
  const rejected=await fetch(base+'/other',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(snapshot)});
  assert.equal(rejected.status,413);assert.deepEqual(await rejected.json(),{stored:false,verified:false,error:'REQUEST_BODY_TOO_LARGE',limitBytes:12*1024*1024});
  assert.equal(calls,1);
  console.log('PASS complete >12MB memory snapshot, 1000 bees preserved, unrelated route limit and structured rejection');
}finally{server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
