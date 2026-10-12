import assert from 'node:assert/strict';
import {BeePolicy} from '../src/organism/beePolicy.js';
import {GameDevsBridge} from '../src/organism/gameDevsBridge.js';
const policy=new BeePolicy({population:1}),bridge=new GameDevsBridge(policy);
policy.bees[0].readiness=.9;policy.bees[0].sessionMode='OPERATING';
const base={beeId:'BEE-001',asset:'BTC',intent:'WAIT',rctAuthorized:false,technicalEntryConfirmed:true,technicalExitConfirmed:false};
const project={projectId:'routing-test',beeId:'BEE-001',asset:'BTC',genre:'Action',stage:'COMMIT',context:{source:'market'},provenance:{decision:'gamedevs',context:'market'},commit:{time:Date.now(),action:'BUY',confidence:.9,risk:.2}};
bridge.state={config:{rctEnabled:false,gameDevsEnabled:true,engine:'GAME-DEVS',beeIds:['BEE-001']},projects:[project]};bridge.applyConfig();
policy.proposals=[{...base}];bridge.applyProposals();assert.equal(policy.proposals.length,1);assert.equal(policy.proposals[0].intent,'ENTRY_PROPOSAL');assert.equal(policy.proposals[0].technicalConfirmed,true);assert.equal(policy.proposals[0].cognitiveAuthorized,true);
project.commit.action='SELL';policy.proposals=[{...base}];bridge.applyProposals();assert.equal(policy.proposals[0].technicalConfirmed,false,'An entry confirmation cannot authorize an exit');
project.asset='ETH';policy.proposals=[{...base}];bridge.applyProposals();assert.equal(policy.proposals[0].technicalConfirmed,false,'Evidence cannot transfer across assets');
project.asset='BTC';project.context.source='synthetic';policy.proposals=[{...base}];bridge.applyProposals();assert.equal(policy.proposals[0].intent,'WAIT');
project.context.source='market';project.commit.action='BUY';bridge.state.config.engine='A/B';bridge.state.config.rctEnabled=true;policy.proposals=[{...base}];bridge.applyProposals();assert.deepEqual(policy.proposals,[base],'A/B must not submit a second order');
bridge.state.config.engine='GAME-DEVS';policy.bees[0].active=false;policy.proposals=[{...base}];bridge.applyProposals();assert.equal(policy.proposals[0].cognitiveAuthorized,false);
assert.equal(policy.cash,100);assert.deepEqual(policy.positions,{});assert.deepEqual(policy.ledger,[]);console.log('PASS proposal routing, independent switches, side/asset evidence, synthetic exclusion, shadow A/B and no execution');

const report={id:'restore-race',source:'gamedevs',beeId:'BEE-001',projectId:'restore-project',provenance:{result:'synthetic'}};assert.equal(bridge.deliver(report),true);assert.equal(bridge.deliver(report),false);delete policy.bees[0].pluginLearning;assert.equal(bridge.deliver(report),true,'Reloading historical bee state must not suppress plugin report recovery');
