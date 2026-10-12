import assert from 'node:assert/strict';
import fs from 'node:fs';
import {composePaperOperationRows} from '../src/organism/paperOperationRows.js';

const hive = fs.readFileSync(new URL('../src/organism/hiveView.js', import.meta.url), 'utf8');
const lab = fs.readFileSync(new URL('../src/organism/emergentLab.js', import.meta.url), 'utf8');
const paper = fs.readFileSync(new URL('../src/organism/paperTradingView.js', import.meta.url), 'utf8');
const index = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');

assert.match(hive, /data-hive="operations"/, 'operations subtab must exist');
assert.match(hive, /key:`operation-\$\{item\.id\}`/, 'each operation needs an independent RCT window');
assert.match(hive, /class="operation-chart"/, 'operation window needs its classic chart');
assert.match(hive, /WAITING FOR EVALUATED CYCLE/, 'missing causal memory must not render as null');
assert.match(hive, /RESPONSIBLE BEE/, 'operation ledger must identify the responsible bee instead of exposing only a numeric id');
const ownerRows=composePaperOperationRows({actions:[{id:1,executionId:'TEST',asset:'BTC',action:'BUY',beeIds:['BEE-003'],quantity:1,status:'PAPER_EXECUTED'}]},{});assert.deepEqual(ownerRows[0].beeIds,['BEE-003'],'actual execution attribution must survive the shared ledger');
assert.match(hive, /class="net-result/, 'NET result must have a dedicated emphasized section');
assert.match(hive, /--bee-accent/, 'operation rows must inherit the responsible bee color');
assert.match(hive, /<th>BEE STATE<\/th>/, 'operations must expose the responsible bee RCT state');
assert.match(hive, /RCT_STATE_COLOR\[beeState\]/, 'operation action color must follow OBSERVE, EXPLORE and the other RCT states');
assert.match(hive, /bee\.accent\|\|ROLE_COLOR\[bee\.role\]/, 'every responsible bee id must reuse its Bee Population color');
assert.match(paper, /paper-bee-state/, 'automatic operation ledger must expose the bee RCT state');assert.match(paper, /paper-state-action/, 'automatic ledger action must inherit state color');assert.match(paper, /paper-net/, 'automatic ledger must emphasize NET');
assert.match(lab, /pricePath/, 'operation price evolution must be persisted');
assert.match(lab, /assetHistory/, 'asset history must survive snapshots');
assert.match(index, /8\.(?:3[2-9]|[4-9]\d)\.\d+-[a-z0-9-]+/, 'frontend build identity must prevent stale launches');

console.log('V8.32 operations/RCT: PASS');
