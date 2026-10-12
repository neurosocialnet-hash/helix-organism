import assert from 'node:assert/strict';
import fs from 'node:fs';
import {spawnSync} from 'node:child_process';
import {closedPaperEvidence} from '../src/organism/closedPaperEvidence.js';
const manifest=JSON.parse(fs.readFileSync(new URL('../src/organism/invalidatedPaperLearning.json',import.meta.url)));
assert.equal(manifest.closedExecutions.length,12);
const action={action:'SELL',financeRecorded:true,financeEventKey:'FUTURE_VALID_NEGATIVE',executionId:'future',quantity:1,monetaryPnl:-1,closedNetProceeds:99};
assert.equal(closedPaperEvidence({...action,executionId:manifest.closedExecutions[0]}),null);
assert.equal(closedPaperEvidence(action).monetaryPnl,-1,'valid losses remain learnable');
const script=`import sys,json,pathlib
sys.path.insert(0,str(pathlib.Path('server/learning').resolve()))
from experience_extractor import extract
from learning_exclusions import excluded,TOKENS
invalid=next(iter(TOKENS))
bad={'memorySaved':True,'orderId':invalid,'ticker':'SPY','reward':-0.01}
good={'memorySaved':True,'orderId':'FUTURE_VALID_NEGATIVE','ticker':'SPY','reward':-0.01}
assert len(extract({'learningTrace':[bad,good]},{}))==1
assert not excluded({'orderId':'7BEE_VALID_LOSS','reward':-1})
assert excluded(json.dumps({'knowledge':{'record':{'evidence_json':json.dumps(bad)}}}))
print('PASS exact identifiers, nested provenance and no re-extraction; future and 7Bee losses preserved')`;
const result=spawnSync(process.env.PYTHON||'py',['-c',script],{encoding:'utf8'});
assert.equal(result.status,0,result.stderr);console.log(result.stdout.trim());
