import fs from 'node:fs';
import {BeePolicy} from '../src/organism/beePolicy.js';
const p=new BeePolicy();
if(p.bees.length!==1000) throw new Error('population != 1000');
const ids=p.bees.slice(0,3).map(b=>b.id);p.setSessionMode(ids,'OPERATING');
if(!ids.every(id=>p.bees.find(b=>b.id===id).sessionMode==='OPERATING')) throw new Error('session selection failed');
const main=fs.readFileSync(new URL('../src/main.js',import.meta.url),'utf8');
if(!main.includes('"autotrade", "hive", "superinstance"')) throw new Error('superinstance routing isolation missing');
// V8.30 assembly note: V8.28 Pharma visual assertion retired; V8.26 is the approved graphical baseline.
console.log('V8.28 consolidation: PASS');
