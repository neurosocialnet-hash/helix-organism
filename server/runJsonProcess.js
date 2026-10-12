import {spawn} from 'node:child_process';

export function runJsonProcess(command,args,{payload=null,timeoutMs=30000,maxBytes=12*1024*1024,spawnImpl=spawn}={}){
  return new Promise((resolve,reject)=>{
    let child,done=false,timer,stdout='',stderr='',writeError=null;
    const finish=(error,value)=>{if(done)return;done=true;clearTimeout(timer);error?reject(error):resolve(value)};
    try{child=spawnImpl(command,args,{windowsHide:true,stdio:['pipe','pipe','pipe'],env:{...process.env,PYTHONIOENCODING:'utf-8'}});}
    catch(error){finish(error);return;}
    timer=setTimeout(()=>{child.kill();finish(new Error('subprocess-timeout'));},timeoutMs);
    child.on('error',error=>finish(error));
    // stdin is a Socket on Windows. A child can exit before consuming its input.
    // Observe the stream error; do not turn EOF into an unhandled Node event.
    child.stdin.on('error',error=>{writeError=error;});
    child.stdout.setEncoding?.('utf8');child.stderr.setEncoding?.('utf8');
    child.stdout.on('error',error=>{child.kill();finish(error)});
    child.stderr.on('error',error=>{child.kill();finish(error)});
    child.stdout.on('data',chunk=>{stdout+=chunk;if(Buffer.byteLength(stdout)>maxBytes){child.kill();finish(new Error('subprocess-output-limit'))}});
    child.stderr.on('data',chunk=>{stderr=(stderr+chunk).slice(-32000)});
    child.on('close',(code,signal)=>{
      if(done)return;
      if(code!==0||writeError)return finish(new Error(stderr.trim()||`${writeError?.code||'subprocess-exit'}: ${code??signal}`));
      try{finish(null,JSON.parse(stdout))}catch{finish(new Error('invalid-subprocess-json'))}
    });
    try{child.stdin.end(payload===null?'':JSON.stringify(payload));}catch(error){writeError=error;child.kill();finish(error)}
  });
}
