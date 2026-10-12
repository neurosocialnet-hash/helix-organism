import assert from 'node:assert/strict';
import {preparePaperSessionRestore} from '../src/organism/paperSessionRestore.js';
const old={restored:true,lab:{cash:95,positions:{SPY:1},actions:[{id:8}],actionSequence:8,bias:{SPY:.4}},bee:{cash:95,ledger:[{id:8}],strategyLearning:{s:7},learningTrace:[{evidenceId:'kept'}],bees:[{id:'BEE-1',positions:{SPY:1},transactionCount:1,experience:.7,memory:[{reward:1}]}]}};
const before=structuredClone(old),fresh=preparePaperSessionRestore(old,'new-session');
assert.deepEqual(old,before);assert.equal(fresh.lab.cash,100);assert.deepEqual(fresh.lab.positions,{});assert.deepEqual(fresh.lab.actions,[]);assert.equal(fresh.lab.actionSequence,8);assert.deepEqual(fresh.lab.bias,old.lab.bias);
assert.deepEqual(fresh.bee.ledger,[]);assert.equal(fresh.bee.bees[0].transactionCount,0);assert.deepEqual(fresh.bee.strategyLearning,old.bee.strategyLearning);assert.deepEqual(fresh.bee.learningTrace,old.bee.learningTrace);assert.equal(fresh.bee.bees[0].experience,.7);assert.deepEqual(fresh.bee.bees[0].memory,old.bee.bees[0].memory);
const active={...fresh,lab:{...fresh.lab,cash:98,actions:[{id:9}]}};
assert.equal(preparePaperSessionRestore(active,'new-session'),active);assert.equal(preparePaperSessionRestore(old,null),old);
console.log('PASS paper reset preserves knowledge, identifiers, and new-session operations');
