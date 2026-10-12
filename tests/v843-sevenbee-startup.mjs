import assert from 'node:assert/strict';
import fs from 'node:fs';
import {spawnSync} from 'node:child_process';
const launcher=fs.readFileSync(new URL('../INICIAR V8.43 HELIXMEMO.bat',import.meta.url),'utf8');
const startup=fs.readFileSync(new URL('../tools/start_topology.py',import.meta.url),'utf8');
assert.match(launcher,/start_topology\.py/);assert.match(startup,/seven=ensure_paper_running/);
const result=spawnSync(process.env.PYTHON||'py',['-c',`
from tools.sevenbee_startup import ensure_paper_running
state={'mode':'PAPER','running':False,'memory':{'readOnly':True}}
calls=[]
def start(value):
 calls.append(value);state['running']=value
assert ensure_paper_running(lambda:state,start)['running'] is True
assert calls==[True]
ensure_paper_running(lambda:state,start)
assert calls==[True]
for invalid in [{'mode':'LIVE','memory':{'readOnly':True}},{'mode':'PAPER','memory':{'readOnly':False}},{'mode':'PAPER','memory':{'readOnly':True},'error':'OFFLINE'}]:
 try:ensure_paper_running(lambda:invalid,start)
 except RuntimeError:pass
 else:raise AssertionError('invalid startup accepted')
assert calls==[True]
print('PASS PAPER-only activation, idempotence, LIVE rejection and memory contract')
`],{encoding:'utf8'});assert.equal(result.status,0,result.stderr);console.log(result.stdout.trim());
