import assert from 'node:assert/strict';
import fs from 'node:fs';

const hive = fs.readFileSync(new URL('../src/organism/hiveView.js', import.meta.url), 'utf8');
const css = fs.readFileSync(new URL('../src/style.css', import.meta.url), 'utf8');
const index = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');

assert.match(hive, /operation-global-growth/, 'operation inspector must use Global Stock Growth layout');
assert.match(hive, /tabindex="0" role="button"/, 'the complete operation row must be interactive');
assert.match(hive, /e\.key!==\'Enter\'/, 'operation rows must support keyboard opening');
assert.match(hive, /statusText===\'EVALUATED\'\?\'evaluated\'/, 'operation status must be classified');
assert.match(css, /operation-status-pending/, 'pending status needs a distinct color');
assert.match(css, /operation-status-no-execution/, 'no-execution status needs a distinct color');
assert.match(css, /rgba\(0,229,255/, 'operation chart must retain Global cyan styling');
assert.match(index, /8\.(?:37\.1-collective-memory|38\.0-rct-software-hardware|43\.0-helixmemo-rct-finance)/, 'later builds must preserve the V8.33 operation graph while allowing a new build identity');

console.log('V8.33 operation Global Growth RCT: PASS');
