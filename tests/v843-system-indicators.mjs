import assert from 'node:assert/strict';
import {STATUS_LABELS,deriveStatus} from '../src/systemStatus.js';
for(const id of ['helix','memory','sevenbeeMemory','finance','sevenbee','vfb','cryptoPublic','cryptoPrivate','paper','live','gamedevs','economy','rct','combined','paperLearning'])assert.ok(STATUS_LABELS[id]);
const empty=deriveStatus({});assert.ok(Object.values(empty).every(x=>x.state==='connecting'));
const data={health:{status:'ok'},game:{config:{gameDevsEnabled:true,rctEnabled:true,engine:'GAME-DEVS',useEconomy:true},paperSync:{connected:true}},economy:{config:{enabled:false}},admin:{services:{executionLocked:true,automaticPaperTrading:true,marketLastGoodAt:null,newsItems:0}}};
let s=deriveStatus(data);assert.equal(s.gamedevs.state,'on');assert.equal(s.economy.state,'off');assert.equal(s.combined.state,'idle');assert.equal(s.live.state,'locked');assert.equal(s.market.state,'idle');assert.equal(s.paper.state,'on');
data.economy={config:{enabled:true},world:{observations:[{stale:false}]},lastRun:{diagnostics:[{status:'ERROR'}]}};s=deriveStatus(data);assert.equal(s.economy.state,'idle');assert.equal(s.combined.state,'on');
data.game.paperSync.error='Finance unavailable';assert.equal(deriveStatus(data).paperLearning.state,'error');
data.game.config.gameDevsEnabled=false;assert.equal(deriveStatus(data).paperLearning.state,'off');
console.log('PASS shared lights: unknown, OFF, ON, partial data, finance error, locked live and no false Paper execution');

assert.match(s.paper.detail,/AVAILABLE/);
const now=Date.now();let m=deriveStatus({topology:{online:{universal:true,aerospace:true},studyStatus:{status:'PASS',time:new Date(now).toISOString(),universalInserted:32,aerospaceInserted:128}}},now);assert.equal(m.consolidation.state,'on');assert.equal(m.supermemory.state,'on');assert.equal(deriveStatus({topology:{online:{},studyStatus:{status:'PASS',time:new Date(now+3600000).toISOString()}}},now).consolidation.state,'idle');
assert.equal(deriveStatus({seven:{vfbConnected:false},fusion:{connected:true}}).vfb.state,'off');
data.game.config.gameDevsEnabled=true;data.economy.error='disk I/O';assert.equal(deriveStatus(data).combined.state,'idle');
console.log('PASS memory pipeline, no future timestamps, external VFB distinct from fusion and truthful combined status');
