import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const current = fs.readFileSync(new URL('../src/organism/hiveView.js', import.meta.url), 'utf8');
const baseline = fs.readFileSync('C:/Users/NETBOX/helix-memory-topology/note963-checkpoint/src/organism/hiveView.js', 'utf8');
function measure(source, {hidden=false, visible=true, mode='strategies'}={}) {
  const method = source.split('\n').find(line=>line.trim().startsWith('loop(){')).trim();
  let now=0, renders=0, frames=0;
  const context=vm.createContext({document:{hidden},performance:{now:()=>now},requestAnimationFrame:()=>++frames});
  const loop=vm.runInContext(`({${method}}).loop`,context);
  const view={root:{isConnected:true,offsetParent:visible?{}:null},mode,
    renderStrategies:()=>renders++,drawHive:()=>renders++};
  for(let frame=0;frame<120;frame++){now=frame*1000/60;loop.call(view)}
  return {renders,frames};
}
const before=measure(baseline),after=measure(current);
assert.equal(before.renders,120);
assert.equal(after.renders,3);
assert.equal(measure(current,{visible:false}).renders,0);
assert.equal(measure(current,{hidden:true}).renders,0);
assert.equal(measure(current,{mode:'hive'}).renders,120);
assert.equal(after.frames,120);
const paper=fs.readFileSync(new URL('../src/organism/paperTradingView.js',import.meta.url),'utf8');
const callback=paper.match(/this\.timer=setInterval\((\(\)=>\{.*?\}),1000\)/)[1];
for(const [hidden,visible,expected] of [[false,true,1],[true,true,0],[false,false,0]]){
  let renders=0;
  const scope=vm.createContext({root:{isConnected:true,offsetParent:visible?{}:null},document:{hidden},clearInterval:()=>{}});
  const refresh=vm.runInContext(`(function(){return ${callback}})`,scope).call({render:()=>renders++});
  refresh();assert.equal(renders,expected);
}
console.log(JSON.stringify({passed:true,fixture:'120 simulated animation frames',strategies:{before,after},hiddenRenders:0,visibleCanvasRenders:120}));
