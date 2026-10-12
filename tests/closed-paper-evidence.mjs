import assert from 'node:assert/strict';
import {closedPaperEvidence} from '../src/organism/closedPaperEvidence.js';
const action={action:'SELL',financeRecorded:true,financeEventKey:'PAPER:SELL:1',quantity:1,asset:'BTC-USD',monetaryPnl:8,closedNetProceeds:108,confidence:.9};
const result=closedPaperEvidence(action);assert.equal(result.reward,.08);assert.equal(result.costBasis,100);assert.equal(result.confidence,null);assert.equal(result.closeDecisionConfidence,.9);assert.equal(result.provenance.result,'closed_position');
assert.equal(closedPaperEvidence({...action,financeRecorded:false}),null);assert.equal(closedPaperEvidence({...action,action:'BUY'}),null);assert.equal(closedPaperEvidence({...action,monetaryPnl:null}),null);assert.equal(closedPaperEvidence({...action,monetaryPnl:-5,closedNetProceeds:95}).reward,-.05);
assert.equal(closedPaperEvidence(action).evidenceId,result.evidenceId);
console.log('PASS Finance-confirmed closed net results, losses, stable identity and separation of exit confidence');
