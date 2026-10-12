import assert from 'node:assert/strict';
import fs from 'node:fs';

const main=fs.readFileSync(new URL('../src/main.js',import.meta.url),'utf8');
assert.match(main,/class="main-tab"\s+data-tab="global"/,'GLOBAL must remain directly accessible from the main tabs');
for(const component of ['global-center-console','global-media-column','global-weather-time','global-bottom-market','global-display-layers','global-globe-controls']){
  assert.match(main,new RegExp(component),`GLOBAL component ${component} must be present`);
}
assert.match(main,/function enterGlobalDashboard\(\)/,'GLOBAL must have an entry lifecycle');
assert.match(main,/updateGlobalGlobeLayout\(\)/,'GLOBAL must restore its globe layout on entry');
console.log('V8.43 Global tab and components: PASS');
