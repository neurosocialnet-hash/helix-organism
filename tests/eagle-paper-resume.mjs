import assert from 'node:assert/strict';
import {EagleSession} from '../plugins/eagle-eye/session-core.js';
const rows=Array.from({length:25},(_,i)=>({date:new Date(Date.now()-(26-i)*86400000),close:100+i%4,volume:100}));
const s=new EagleSession({market:{history:async()=>rows,quote:async()=>({price:100,currency:'USD',timestamp:Date.now(),source:'TEST_ONLY'})},resources:{evaluate:async({analysis})=>({...analysis,side:'BUY',id:'unit-test-signal',directive:{allocationFraction:.001}}),state:()=>({})}});
s.config.symbols=['SPY'];s.config.autoPaper=false;await s.scan();assert.equal(s.paper.orders.length,0);assert.equal(s.signals.size,1);
s.config.autoPaper=true;await s.scan();assert.equal(s.paper.orders.length,1,'an existing unexecuted signal can run after paper resumes');await s.scan();assert.equal(s.paper.orders.length,1,'the same signal cannot execute twice');assert.equal(s.state().real.ordersSent,0);s.close();
console.log('PASS Ojo paper resume retries existing signals once, duplicate prevention, no real orders');
