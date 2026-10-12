import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const result=spawnSync(process.env.PYTHON||(process.platform==='win32'?'py':'python3'),[fileURLToPath(new URL('./test_sevenbee_closed_learning.py',import.meta.url))],{encoding:'utf8'});assert.equal(result.status,0,result.stderr);console.log('PASS closed PAPER episodes: actual costs, entry confidence, partial positions excluded, attribution and deduplication');
