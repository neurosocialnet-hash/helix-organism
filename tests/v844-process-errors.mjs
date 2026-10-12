import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {PassThrough} from 'node:stream';
import {runJsonProcess} from '../server/runJsonProcess.js';
const spawnImpl=()=>{
  const child=new EventEmitter();child.stdin=new PassThrough();child.stdout=new PassThrough();child.stderr=new PassThrough();child.kill=()=>{};
  queueMicrotask(()=>{child.stdin.emit('error',Object.assign(new Error('write EOF'),{code:'EOF'}));child.emit('close',1);});return child;
};
await assert.rejects(runJsonProcess('fake',[],{payload:{test:1},spawnImpl}),/EOF/);
await assert.rejects(runJsonProcess(process.execPath,['-e','process.stderr.write("child failed");process.exit(2)']),/child failed/);
assert.deepEqual(await runJsonProcess(process.execPath,['-e','process.stdout.write(JSON.stringify({ok:true}))']),{ok:true});
console.log('PASS stdin EOF handled, failed child reported, next subprocess succeeds');
