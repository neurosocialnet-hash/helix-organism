import assert from 'node:assert/strict';
import {acceptsPaperSession} from '../server/finance/paperSession.js';
assert.equal(acceptsPaperSession(null,{}),true);
assert.equal(acceptsPaperSession('new',{}),false);
assert.equal(acceptsPaperSession('new',{paper_session:'old'}),false);
assert.equal(acceptsPaperSession('new',{paper_session:'new'}),true);
console.log('PASS old PAPER intents rejected; current session accepted; compatibility before explicit reset');
