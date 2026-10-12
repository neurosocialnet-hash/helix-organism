import assert from 'node:assert/strict';
import {portfolioAccounts} from '../src/organism/pluginPortfolio.js';
const [h,s,e]=portfolioAccounts({account:'PAPER',currency:'GBP',cash:90,portfolio_value:101,positions:[{asset:'SPY',quantity:.02,average_entry:500,mark_price:550}]},{paperAccount:{cash:80,quantity:.001,entry_cost:20},market:{price:21000}},{paper:{currency:'USD',cash:70,positions:{AVGO:1}},performance:{equity:102,positions:[{symbol:'AVGO',quantity:1,price:32,costBasis:30,unrealizedPnl:2}]}});
assert.equal(h.currency,'GBP');assert.equal(s.equity,101);assert.equal(s.unrealized,1);assert.equal(e.positions[0].entry,30);assert.equal(e.positions[0].pnl,2);assert.equal(portfolioAccounts({account:'LIVE',cash:400})[0].cash,null);assert.equal(portfolioAccounts()[2].equity,null);
console.log('PASS independent paper account mapping, currencies, holdings, unavailable values, live exclusion');
