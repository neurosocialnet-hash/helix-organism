import {spawn,execFile} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const script=fileURLToPath(new URL('./sqliteReadWorker.py',import.meta.url));
const pythonExecutables=new Map();
function executable(python){
 if(process.platform!=='win32'||!/(?:^|[\\/])py(?:\.exe)?$/i.test(python))return Promise.resolve(python);
 if(!pythonExecutables.has(python)){const promise=new Promise((resolve,reject)=>execFile(python,['-c','import sys;print(sys.executable)'],{windowsHide:true,timeout:10000,env:{...process.env,PYTHONIOENCODING:'utf-8'}},(error,stdout)=>error?reject(error):stdout.trim()?resolve(stdout.trim()):reject(Error('Python executable unavailable'))));pythonExecutables.set(python,promise);promise.catch(()=>pythonExecutables.delete(python));}
 return pythonExecutables.get(python);
}
export class SqliteReadWorker{
 constructor(kind,path,python=process.env.PYTHON||(process.platform==='win32'?'py':'python3')){this.kind=kind;this.path=path;this.python=python;this.child=null;this.pending=new Map();this.sequence=0;this.starts=0;this.buffer='';this.boot=null;this.epoch=0;}
 async start(){
  if(this.child)return;if(this.boot)return this.boot;const epoch=this.epoch;
  this.boot=this.launch(epoch).finally(()=>this.boot=null);return this.boot;
 }
 async launch(epoch){
  const binary=await executable(this.python);if(epoch!==this.epoch)throw Error('readonly-worker-closed');
  const child=spawn(binary,['-u',script,this.kind,this.path],{windowsHide:true,stdio:['pipe','pipe','pipe'],env:{...process.env,PYTHONIOENCODING:'utf-8'}});this.child=child;this.starts++;this.buffer='';let stderr='';
  child.unref();child.stdin.unref?.();child.stdout.unref?.();child.stderr.unref?.();
  child.stdout.setEncoding('utf8');
  const fail=error=>{if(this.child!==child)return;this.child=null;child.stdin.destroy();child.stdout.destroy();child.stderr.destroy();child.kill();for(const item of this.pending.values()){clearTimeout(item.timer);item.reject(error);}this.pending.clear();this.buffer='';};
  child.on('error',fail);child.stdin.on('error',fail);child.stdout.on('error',fail);child.stderr.on('error',fail);
  child.stderr.on('data',chunk=>stderr=(stderr+chunk).slice(-32000));
  child.stdout.on('data',chunk=>{
   if(this.child!==child)return;this.buffer+=chunk;
   if(Buffer.byteLength(this.buffer)>64*1024*1024){fail(Error('readonly-worker-output-limit'));return;}
   let end;while((end=this.buffer.indexOf('\n'))>=0){const line=this.buffer.slice(0,end);this.buffer=this.buffer.slice(end+1);let response;try{response=JSON.parse(line);}catch{fail(Error('invalid-readonly-worker-json'));return;}
    const item=this.pending.get(response.id);if(!item){fail(Error('unexpected-readonly-worker-response'));return;}this.pending.delete(response.id);clearTimeout(item.timer);
    if(response.error)item.reject(Error(response.error));else if(Buffer.byteLength(line)>item.maxBytes)item.reject(Error('readonly-worker-output-limit'));else item.resolve(response.value);
   }
  });
  child.on('close',(code,signal)=>fail(Error(stderr.trim()||'readonly-worker-exit: '+(code??signal))));
  this.fail=fail;
 }
 async read(command,{account='PAPER',timeoutMs=60000,maxBytes=12*1024*1024}={}){
  await this.start();if(!this.child)throw Error('readonly-worker-unavailable');
  return new Promise((resolve,reject)=>{const id=++this.sequence;const timer=setTimeout(()=>this.fail?.(Error('readonly-worker-timeout')),timeoutMs);this.pending.set(id,{resolve,reject,timer,maxBytes});try{this.child.stdin.write(JSON.stringify({id,command,account})+'\n');}catch(error){this.fail?.(error);}});
 }
 close(){this.epoch++;const child=this.child;if(!child)return this.boot?.catch(()=>{})||Promise.resolve();child.ref();const closed=new Promise(resolve=>child.once('close',resolve));this.fail?.(Error('readonly-worker-closed'));return closed;}
}
