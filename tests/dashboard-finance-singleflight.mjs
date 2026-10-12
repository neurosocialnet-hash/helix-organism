import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
// Exercise the actual dashboard method without importing its browser CSS assets.
const source=readFileSync(new URL('../src/organism/organismUI.js',import.meta.url),'utf8');
const method=source.slice(source.indexOf('  async refreshFinanceStatus('),source.indexOf('  financeDetails('));
const OrganismDashboard=new Function(`return class OrganismDashboard {${method}}`)();
const ui=Object.create(OrganismDashboard.prototype);ui.organism={financeHydrated:true};
const saved=globalThis.fetch;
let calls=0,releases=[];
try {
 globalThis.fetch=(_url,{signal})=>{assert(signal);calls++;return new Promise(resolve=>releases.push(resolve));};
 const pending=ui.refreshFinanceStatus();
 await Promise.all(Array.from({length:20},()=>ui.refreshFinanceStatus()));
 assert.equal(calls,3,'Repeated UI polling must share one set of finance reads');
 releases.forEach(resolve=>resolve({ok:true,json:async()=>({ok:true})}));await pending;
 assert.equal(ui.refreshFinanceStatusPending,false);assert.equal(ui.financeError,null);
 globalThis.fetch=async()=>{throw Error('timeout')};await ui.refreshFinanceStatus();
 assert.equal(ui.refreshFinanceStatusPending,false);assert.equal(ui.financeError,'timeout');
 globalThis.fetch=async()=>({ok:true,json:async()=>({ok:true})});await ui.refreshFinanceStatus();
 assert.equal(ui.financeError,null);
 console.log('PASS slow finance polling does not multiply requests, failure releases polling and next read recovers');
}finally{globalThis.fetch=saved;}
