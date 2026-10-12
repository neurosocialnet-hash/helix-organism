import assert from 'node:assert/strict';
import {PluginPortfolio} from '../src/organism/pluginPortfolio.js';
import {InspectorWindows} from '../src/organism/inspectorWindows.js';

const originalFetch=globalThis.fetch,originalDocument=globalThis.document;
try {
 const requests=[];
 globalThis.fetch=url=>new Promise(resolve=>requests.push({url,resolve}));
 const view=Object.assign(Object.create(PluginPortfolio.prototype),{
  paths:{helix:'helix',eagle:'eagle'},data:{},errors:{},renders:0,
  render(){this.renders++;}
 });
 const pending=view.refresh();
 await view.refresh();
 assert.equal(requests.length,2,'overlapping refresh must not duplicate requests');
 requests[1].resolve({ok:true,json:async()=>({paper:{cash:100}})});
 await new Promise(resolve=>setTimeout(resolve,0));
 assert.equal(view.data.eagle.paper.cash,100);
 assert.equal(view.renders,1,'ready account renders without waiting for slow account');
 assert.equal(view.pending,true);
 requests[0].resolve({ok:true,json:async()=>({account:'PAPER',cash:99})});
 await pending;
 assert.equal(view.pending,false);
 globalThis.fetch=async()=>({ok:false,status:503});
 await view.refresh();
 assert.equal(view.data.helix.cash,99,'failure preserves last confirmed account');
 assert.equal(view.errors.helix,'HTTP 503');
 let draws=0;
 const inspector=Object.assign(Object.create(InspectorWindows.prototype),{
  windows:new Map([['test',{hidden:false,classList:{contains:()=>false},dataset:{activeTab:'status'},contains:()=>false,_rctPanelSource:()=>({})}]]),
  renderPanel(){draws++;}
 });
 globalThis.document={hidden:true,activeElement:null};
 inspector.refreshLive();
 assert.equal(draws,0);
 globalThis.document.hidden=false;
 inspector.refreshLive();
 assert.equal(draws,1);
 console.log('PASS independent refresh, request deduplication, retained data and hidden inspector suspension');
} finally {
 globalThis.fetch=originalFetch;
 globalThis.document=originalDocument;
}
