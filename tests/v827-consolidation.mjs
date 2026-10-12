import fs from 'node:fs';
const bee=fs.readFileSync(new URL('../src/organism/beePolicy.js',import.meta.url),'utf8');
const ui=fs.readFileSync(new URL('../src/organism/organismUI.js',import.meta.url),'utf8');
const main=fs.readFileSync(new URL('../src/main.js',import.meta.url),'utf8');
if(!bee.includes('population=1000')||!bee.includes('i<=this.population')) throw new Error('Variable population with 1000 default missing');
if(main.includes('data-tab="brain"')) throw new Error('BRAIN tab still exposed');
if(!main.includes('data-tab="superinstance"')) throw new Error('SUPERINSTANCE tab missing');
for(const token of ['ADVANCED CHAT','BRAIN UTILIZATION','CHECKOUT']) if(!ui.includes(token)) throw new Error(token+' missing');
console.log('V8.27 consolidation: PASS');
