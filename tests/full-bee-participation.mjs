import assert from 'node:assert/strict';
import {BeePolicy} from '../src/organism/beePolicy.js';
const fresh=new BeePolicy();assert.equal(fresh.bees.length,1000);assert.equal(fresh.sessionSummary().OPERATING,1000);
const old=fresh.snapshot();delete old.operationalParticipationVersion;old.cash=75;old.positions={BTC:.1};old.bees.forEach((b,i)=>b.sessionMode=i<240?'OPERATING':'LEARNING');old.bees[900].memory=[{evidenceId:'preserved',reward:.01}];
const restored=new BeePolicy();restored.restore(old);assert.equal(restored.sessionSummary().OPERATING,1000);assert.equal(restored.cash,75);assert.equal(restored.positions.BTC,.1);assert.equal(restored.bees[900].memory[0].evidenceId,'preserved');
const updated=restored.snapshot();updated.bees[900].sessionMode='MANAGE_ONLY';const again=new BeePolicy();again.restore(updated);assert.equal(again.bees[900].sessionMode,'MANAGE_ONLY');
console.log('PASS 1000 operating bees; legacy session migration preserves cash, positions and memory; later manual modes survive reload');
