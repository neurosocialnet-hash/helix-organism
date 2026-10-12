import assert from 'node:assert/strict';
import fs from 'node:fs';
import { MarketOrganism } from '../src/organism/marketOrganism.js';
import { PAPER_SYMBOLS } from '../src/organism/paperAccount.js';

const root=new URL('../',import.meta.url);
const server=fs.readFileSync(new URL('server/server.js',root),'utf8');
const helix=fs.readFileSync(new URL('src/helix.js',root),'utf8');
const ui=fs.readFileSync(new URL('src/organism/organismUI.js',root),'utf8');
for(const token of ['^IBEX','^FTSE','^GDAXI','^FCHI','^STOXX50E'])assert.ok(server.includes(token),`backend missing ${token}`);
for(const key of ['ibex','ftse','dax','cac','eurostoxx'])assert.match(helix,new RegExp(`${key}: \\{ start:`),`HELIX zone missing ${key}`);
for(const symbol of ['IBEX','FTSE','DAX','CAC','EUROSTOXX'])assert.ok(PAPER_SYMBOLS.includes(symbol),`paper universe missing ${symbol}`);
assert.match(ui,/STRATEGIC EXPERIENCES/);assert.match(ui,/LAST VERIFIED WRITE/);assert.match(ui,/EUROPEAN INTEGRATION/);
const organism=new MarketOrganism();
const quote={price:100,change:1,quoteTimestamp:Date.now(),marketState:'REGULAR'};
const assets=Object.fromEntries(['spy','qqq','vix','gld','tlt','btc','ibex','ftse','dax','cac','eurostoxx'].map(k=>[k,{...quote}]));
const snapshot=organism.step({assets,risk:.2,volatility:.2,trend:.6,volume:.5,institutionalFlow:.5,sentiment:.5,correlation:.4});
for(const symbol of ['IBEX','FTSE','DAX','CAC','EUROSTOXX'])assert.ok(snapshot.opportunities.some(o=>o.asset===symbol),`opportunity missing ${symbol}`);
console.log('V8.36 European HELIX + Superinstance RCT: PASS');
