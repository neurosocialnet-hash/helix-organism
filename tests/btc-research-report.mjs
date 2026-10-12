import assert from 'node:assert/strict';
import fs from 'node:fs';
import {btcResearchMarkup,equityChart} from '../src/organism/btcResearchPanel.js';
import {sevenBeeResearchState} from '../server/sevenBeeResearchState.js';
const report=JSON.parse(fs.readFileSync(new URL('../public/research/btc-report.json',import.meta.url),'utf8'));
assert.equal(report.owner,'SEVENBEE');assert.equal(report.asset,'BTC/USD');assert.equal(report.initialCashUsd,100);assert.equal(report.results.length,3);
for(const result of report.results){assert.equal(result.liveEnabled,false);assert.equal(result.feeRatePerSide,.001);assert(result.equity.length<=202);assert(Math.abs(result.netUsd-(result.grossUsd-result.feesUsd))<1e-5);assert.equal(result.spreadCostUsd,null);assert.equal(result.slippageCostUsd,null);assert(result.equity.every(p=>p.every(Number.isFinite)));assert.equal(result.bootstrap.independentValidation,false);}
assert.throws(()=>btcResearchMarkup({...report,owner:'HELIX'}));assert.throws(()=>btcResearchMarkup({...report,asset:'ETH/USD'}));
const html=btcResearchMarkup({...report,limitations:['<img src=x onerror=alert(1)>']});assert(!html.includes('<img'));assert(html.includes('&lt;img'));assert(html.includes('NO MEDIDO'));
assert(!equityChart([[1,100]],'X').includes('<svg'),'missing history cannot manufacture a curve');
const s=sevenBeeResearchState({mode:'LIVE',running:true,paperAccount:{cash:999},bees:Array.from({length:100},(_,i)=>({id:i,action:'BUY',secret:'PRIVATE'})),credentials:'PRIVATE'});
assert.equal(s.paperAccount,null);assert.equal(s.bees.length,7);assert(!JSON.stringify(s).includes('PRIVATE'));
console.log('PASS bounded BTC-only report, costs reconcile, missing costs unknown, safe HTML, LIVE account exclusion and no private data');
