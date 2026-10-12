import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const cwd=fileURLToPath(new URL('../server/',import.meta.url));
const child=spawn(process.execPath,['server.js'],{cwd,windowsHide:true,env:{...process.env,PORT:'13084',TRADING_MODE:'disabled',TRADING212_API_KEY:'',TRADING212_API_SECRET:''},stdio:['ignore','pipe','pipe']});
let spawnError=null;child.on('error',e=>spawnError=e);child.stdout.resume();child.stderr.resume();
try{
 let status;
 for(let i=0;i<60;i++){if(spawnError)throw spawnError;try{const r=await fetch('http://127.0.0.1:13084/execution/status');status=await r.json();break;}catch{await new Promise(r=>setTimeout(r,250));}}
 assert(status,'backend did not start');assert.equal(status.liveEnabled,false);
 const r=await fetch('http://127.0.0.1:13084/connectome/status');const data=await r.json();
 assert([200,503].includes(r.status),'connectome status must be explicit');
 if(r.status===200){assert.equal(data.available,true);assert.equal(data.connections,16847997);assert.equal(data.synapses,54492922);}
 else assert.equal(data.available,false);
 const admin=await fetch('http://127.0.0.1:13084/admin/status').then(value=>value.json());
 assert.equal(admin.version,'8.7.0');assert.equal(admin.services.executionLocked,true);assert.equal(admin.services.automaticPaperTrading,true);
 console.log(`PASS: backend isolated port 13084; real trading disabled; connectome ${r.status===200?'online':'external database pending'}.`);
}finally{child.kill();}
