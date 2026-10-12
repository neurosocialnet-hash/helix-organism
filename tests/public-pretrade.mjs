import assert from 'node:assert/strict';
import {publicPretrade,mergePublicPretrade} from '../src/organism/marketPretrade.js';
import {MarketOrganism} from '../src/organism/marketOrganism.js';
import {stepCollectivePaper} from '../src/organism/collectivePaper.js';

const now=Date.now(),state={paperAccount:{cash:999},bees:[{action:'BUY'}],market:{price:100,raw:{b:99.99,k:100.01},preTrade:{instrument:'BTC_USD',source:'CRYPTOCOM_EXCHANGE_PUBLIC',quoteTime:now,marketOpen:true,volatility:.001,liquidityNotional:100000,spreadBps:2,slippageBps:1,exitFeasible:true,rewardRisk:999}}};
const publicData=publicPretrade(state,now);
assert.equal(publicData.available,true);assert.equal(publicData.financialAccountShared,false);
assert.equal(publicData.paperAccount,undefined);assert.equal(publicData.bees,undefined);assert.equal(publicData.assets.btc.preTrade.rewardRisk,undefined);
assert.equal(publicPretrade(state,now+60001).available,false);
assert.equal(publicPretrade({...state,market:{...state.market,preTrade:{...state.market.preTrade,instrument:'BTC_USDT'}}},now).available,false);
const original={assets:{btc:{price:95,marketState:'24/7'},spy:{price:50}}};
assert.deepEqual(mergePublicPretrade(original,publicData,now+60001),original);
const merged=mergePublicPretrade(original,publicData,now);
assert.equal(original.assets.btc.price,95);assert.equal(merged.assets.btc.price,100);assert.equal(merged.assets.spy.price,50);

const organism=new MarketOrganism({population:7});
organism.financeHydrated=true;organism.finance={available:true,error:null,periodLoss:0,riskReadAt:now};
organism.lab.cash=99;organism.lab.positions={BTC:.01};organism.lab.lastPrices={BTC:100};
organism.bee.proposals=[{beeId:'BEE-001',asset:'BTC',intent:'EXIT_PROPOSAL',confidence:.75,risk:.01,strategyId:'EXIT_TEST',strategyFamily:'TREND',rctAuthorized:true,technicalConfirmed:true}];
const emitted=[];organism.persistPaperFinance=(_,action)=>{if(action)emitted.push(action)};
stepCollectivePaper(organism,original);
assert.equal(emitted.length,0);
assert(organism.collectiveDecision.directives[0].reasons.includes('MISSING_LIQUIDITYNOTIONAL'));
stepCollectivePaper(organism,merged);
assert.equal(emitted.length,1);assert.equal(emitted[0].action,'SELL');
assert.equal(emitted[0].quantity,.01);
assert.equal(emitted[0].beeIds[0],'BEE-001');
console.log('PASS public pretrade: freshness, USD identity, isolated accounts, no imported payoff, missing data blocks and observed depth enables PAPER exit');
