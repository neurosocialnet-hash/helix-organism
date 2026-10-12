import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { finite, linearGradient, radialGradient } from '../src/organism/canvasSafety.js';

assert.equal(finite(NaN, 7), 7);
assert.equal(finite(Infinity, 8), 8);
assert.equal(finite(undefined, 9), 9);
assert.equal(finite('12.5'), 12.5);

const calls=[];
const ctx={
  createLinearGradient(...args){ assert(args.every(Number.isFinite)); calls.push(['linear',args]); return {}; },
  createRadialGradient(...args){ assert(args.every(Number.isFinite)); assert(args[2]>=0 && args[5]>=0); calls.push(['radial',args]); return {}; }
};
linearGradient(ctx, NaN, Infinity, undefined, '14');
radialGradient(ctx, NaN, 2, -Infinity, 3, undefined, NaN);
assert.equal(calls.length,2);

const here=path.dirname(fileURLToPath(import.meta.url));
const org=path.resolve(here,'../src/organism');
for(const name of fs.readdirSync(org).filter(n=>n.endsWith('.js')&&n!=='canvasSafety.js')){
  const text=fs.readFileSync(path.join(org,name),'utf8');
  assert(!/\.create(?:Linear|Radial)Gradient\s*\(/.test(text), `${name} bypasses canvasSafety`);
}
console.log('graphics safety: PASS');
