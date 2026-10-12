import glyphAtlasUrl from './assets/reactable-glyphs.png';
import {watchSystemStatus} from '../systemStatus.js';
import {REACTABLE_MODULES,reactableGraph} from './reactableTopology.js';
const TAU=Math.PI*2,clamp=v=>Math.max(0,Math.min(1,Number(v)||0));
export class ReactableFlowView {
 constructor(root,organism){
  this.root=root;this.organism=organism;this.canvas=root.querySelector('#reactableCanvas');this.ctx=this.canvas.getContext('2d');
  this.nodes=REACTABLE_MODULES.map(module=>({...module,x:0,y:0,r:55,manual:false,halo:false,spin:0}));
  this.core={id:'core',label:'ORGANISM',icon:'H',color:'#f4f7fb',position:[.66,.87],x:0,y:0,r:58};
  this.glyphAtlas=new Image();this.glyphAtlas.src=glyphAtlasUrl;this.glyphCache=new Map();this.placementKey='helix.reactable.layout.v1';this.restorePlacement();
  this.history=new Map();this.signals=[];this.versions=new Map();this.status={};this.lastDirectory=0;this.bind();this.mountDirectory();
  this.unwatch=watchSystemStatus(status=>{this.status=status});this.frame=requestAnimationFrame(this.animate);
 }
 mountDirectory(){
  this.directory=document.createElement('aside');this.directory.className='reactable-directory fui-window';
  this.directory.innerHTML='<button type="button" class="reactable-directory-toggle">SIGNAL MATRIX / DATA &amp; CONTROL</button><div class="reactable-directory-body"></div><p class="reactable-measurements"></p>';
  const body=this.directory.querySelector('.reactable-directory-body');
  for(const node of this.nodes){const row=document.createElement(node.href?'a':'button');if(node.href){row.href=node.href;row.target='_blank';row.rel='noopener noreferrer';}else{row.type='button';row.onclick=event=>{if(event.shiftKey&&node.tab){this.openPlugin(node);return;}if(node.placed===false)node.manual=false;node.placed=true;this.focus=node.id;this.directory.querySelector('[data-glyph-target]').value=node.id;this.savePlacement();};}
   row.draggable=true;row.addEventListener('dragstart',event=>{event.dataTransfer.setData('application/x-helix-module',node.id);event.dataTransfer.effectAllowed='copy';});row.dataset.signal=node.id;row.style.setProperty('--signal',node.color);row.innerHTML='<i>'+node.icon+'</i><span><b>'+node.label+'</b><small>WAITING FOR DATA</small></span><strong>WAIT</strong>';const cell=document.createElement('div');cell.className='reactable-module-slot';const toggle=document.createElement('button');toggle.type='button';toggle.className='reactable-placement-toggle';toggle.textContent=node.placed===false?'ADD':'REMOVE';toggle.setAttribute('aria-label','Place or remove '+node.label);toggle.onclick=()=>{node.placed=node.placed===false;toggle.textContent=node.placed?'REMOVE':'ADD';this.savePlacement();};cell.append(row,toggle);body.append(cell);}
  this.mountGlyphCatalogue();
  this.root.append(this.directory);this.directory.querySelector('.reactable-directory-toggle').onclick=()=>this.directory.classList.toggle('collapsed');
 }
 openPlugin(node){if(node.href){window.open(node.href,'_blank','noopener,noreferrer');return;}document.querySelector('[data-deck-tab="'+node.tab+'"]')?.click();}
 point(event){const r=this.canvas.getBoundingClientRect();return{x:(event.clientX-r.left)*this.canvas.width/r.width,y:(event.clientY-r.top)*this.canvas.height/r.height};}
 hit(point){return [this.core,...this.nodes].filter(node=>node.placed!==false).find(node=>Math.hypot(node.x-point.x,node.y-point.y)<node.r+10);}
 bind(){
  this.canvas.addEventListener('dragover',event=>{if([...event.dataTransfer.types].includes('application/x-helix-module')){event.preventDefault();event.dataTransfer.dropEffect='copy';}});
  this.canvas.addEventListener('drop',event=>{const node=this.nodes.find(node=>node.id===event.dataTransfer.getData('application/x-helix-module'));if(!node)return;event.preventDefault();const p=this.point(event);node.x=p.x;node.y=p.y;const index=Number(event.dataTransfer.getData('application/x-helix-glyph'));if(event.dataTransfer.getData('application/x-helix-glyph')!==''&&Number.isInteger(index)&&index>=0&&index<90)node.glyphIndex=index;node.placed=true;node.manual=true;this.savePlacement();});
  this.canvas.oncontextmenu=event=>{event.preventDefault();const node=this.hit(this.point(event));if(node)node.halo=!node.halo;};
  this.canvas.onpointerdown=event=>{if(event.button!==0)return;const node=this.hit(this.point(event));if(node){this.drag=node;this.selectedNode=node.id;this.dragMoved=false;this.dragStart={x:event.clientX,y:event.clientY};node.manual=true;this.canvas.setPointerCapture(event.pointerId);}};
  this.canvas.onpointermove=event=>{if(!this.drag)return;const p=this.point(event);if(Math.hypot(event.clientX-this.dragStart.x,event.clientY-this.dragStart.y)>4)this.dragMoved=true;this.drag.x=p.x;this.drag.y=p.y;};
  const release=event=>{if(this.drag){if(!this.dragMoved)this.inspectNode(this.drag);this.savePlacement();}this.drag=null;if(this.canvas.hasPointerCapture(event.pointerId))this.canvas.releasePointerCapture(event.pointerId);};
  this.canvas.onpointerup=release;this.canvas.onpointercancel=release;
  this.canvas.ondblclick=event=>{const node=this.hit(this.point(event));if(!node)return;if(node.tab||node.href)this.openPlugin(node);else{node.manual=false;this.savePlacement();}};
  this.root.querySelector('#reactableReset')?.addEventListener('click',()=>{for(const node of [...this.nodes,this.core]){node.manual=false;node.placed=true;}this.focus=null;this.savePlacement();});
 }
 restorePlacement(){try{const saved=JSON.parse(localStorage.getItem(this.placementKey)||'{}');for(const node of this.nodes){const row=saved[node.id];node.placed=row?.placed!==false;if(Number.isInteger(row?.glyphIndex)&&row.glyphIndex>=0&&row.glyphIndex<90)node.glyphIndex=row.glyphIndex;if(row?.manual&&Number.isFinite(row.x)&&Number.isFinite(row.y)){node.restoredPosition={x:Math.max(0,Math.min(1,row.x)),y:Math.max(0,Math.min(1,row.y))};node.manual=true;}}}catch{}}
 savePlacement(){try{localStorage.setItem(this.placementKey,JSON.stringify(Object.fromEntries(this.nodes.map(node=>[node.id,{placed:node.placed!==false,glyphIndex:node.glyphIndex,manual:node.manual,x:node.x/Math.max(1,this.canvas.width),y:node.y/Math.max(1,this.canvas.height)}]))));}catch{}}
 glyph(node){
  if(!this.glyphAtlas.complete||!this.glyphAtlas.naturalWidth)return null;
  const defaults={market:20,feeds:34,economy:63,gamedevs:41,eagleeye:42,sensory:10,memory:61,brain:72,action:9,body:82,sevenbee:7,core:79};
  const index=node.glyphIndex??defaults[node.id]??20,key=node.id+':'+index;
  if(this.glyphCache.has(key))return this.glyphCache.get(key);
  const cellWidth=this.glyphAtlas.naturalWidth/15,cellHeight=this.glyphAtlas.naturalHeight/6,canvas=document.createElement('canvas');canvas.width=64;canvas.height=64;
  const ctx=canvas.getContext('2d');ctx.drawImage(this.glyphAtlas,index%15*cellWidth,Math.floor(index/15)*cellHeight,cellWidth,cellHeight,0,0,64,64);
  const mask=ctx.getImageData(0,0,64,64);for(let i=0;i<mask.data.length;i+=4)mask.data[i+3]=Math.max(mask.data[i],mask.data[i+1],mask.data[i+2])*mask.data[i+3]/255;
  ctx.putImageData(mask,0,0);ctx.globalCompositeOperation='source-in';ctx.fillStyle=node.color;ctx.fillRect(0,0,64,64);this.glyphCache.set(key,canvas);if(this.glyphCache.size>64)this.glyphCache.delete(this.glyphCache.keys().next().value);return canvas;
 }
 mountGlyphCatalogue(){
  const catalogue=document.createElement('details');catalogue.className='reactable-glyph-catalogue';catalogue.innerHTML='<summary>GRAPHIC SYMBOLS / COMPLETE SHEET / 90</summary><label>MODULE <select data-glyph-target></select></label><div class="reactable-glyph-grid"></div>';
  const selector=catalogue.querySelector('select');for(const node of this.nodes){const option=document.createElement('option');option.value=node.id;option.textContent=node.label;selector.append(option);}
  for(let index=0;index<90;index++){const button=document.createElement('button');button.type='button';button.className='reactable-glyph-choice';button.dataset.glyph=String(index);button.title='Symbol '+(index+1)+' / select or drag onto the table';button.setAttribute('aria-label','Symbol '+(index+1));button.style.backgroundImage='url("'+glyphAtlasUrl+'")';button.style.backgroundPosition=-(index%15)*40+'px '+-Math.floor(index/15)*40+'px';button.draggable=true;button.onclick=()=>{const node=this.nodes.find(node=>node.id===selector.value);node.glyphIndex=index;this.savePlacement();};button.addEventListener('dragstart',event=>{event.dataTransfer.setData('application/x-helix-module',selector.value);event.dataTransfer.setData('application/x-helix-glyph',String(index));event.dataTransfer.effectAllowed='copy';});catalogue.querySelector('.reactable-glyph-grid').append(button);}
  this.directory.append(catalogue);
 }
 inspectNode(node){
  if(node.id==='core')return;const data=this.lastGraph?.nodes.find(value=>value.id===node.id);if(!data)return;
  this.directory.querySelector('[data-glyph-target]').value=node.id;
  if(!this.inspector){this.inspector=document.createElement('aside');this.inspector.className='reactable-data-inspector';this.inspector.innerHTML='<button type="button" data-close>Close</button><h3></h3><p></p><pre></pre>';this.inspector.querySelector('[data-close]').onclick=()=>{this.inspector.hidden=true;};this.root.append(this.inspector);}
  this.inspector.hidden=false;this.inspector.querySelector('h3').textContent=node.label+' / OBSERVED DATA';this.inspector.querySelector('p').textContent=data.state.toUpperCase()+' / HTTP '+(data.requestLatencyMs==null?'N/A':data.requestLatencyMs.toFixed(1)+' ms')+' / VERSION '+String(data.version??'N/A');this.inspector.querySelector('pre').textContent=JSON.stringify(data.payload,null,2);
 }

 resize(){const d=Math.min(devicePixelRatio||1,1.5),r=this.canvas.getBoundingClientRect(),w=Math.max(2,Math.floor(r.width*d)),h=Math.max(2,Math.floor(r.height*d));if(this.canvas.width!==w||this.canvas.height!==h){this.canvas.width=w;this.canvas.height=h;}return {w,h};}
 layout(w,h){for(const node of [...this.nodes,this.core]){node.r=Math.max(30,Math.min(66,Math.min(w,h)*.075));if(node.restoredPosition){node.x=node.restoredPosition.x*w;node.y=node.restoredPosition.y*h;delete node.restoredPosition;}if(!node.manual){node.x=node.position[0]*w;node.y=node.position[1]*h;}}}
 observe(graph,now){
  for(const node of graph.nodes){const previous=this.versions.get(node.id);this.versions.set(node.id,node.version);if(previous===undefined||node.version==null||node.version===previous)continue;const history=this.history.get(node.id)||[];if(Number.isFinite(node.value)){history.push(node.value);this.history.set(node.id,history.slice(-48));}
   for(const edge of graph.links.filter(edge=>edge.from===node.id&&edge.active&&this.nodes.find(n=>n.id===edge.from)?.placed!==false&&this.nodes.find(n=>n.id===edge.to)?.placed!==false))this.signals.push({edgeId:edge.id,started:now,color:node.color,payload:node.payload});}
  this.signals=this.signals.filter(signal=>now-signal.started<1000&&graph.links.some(edge=>edge.id===signal.edgeId&&edge.active)).slice(-60);
 }
 connection(edge,from,to,now){
  const c=this.ctx,dx=to.x-from.x,dy=to.y-from.y,d=Math.hypot(dx,dy)||1,ux=dx/d,uy=dy/d,start={x:from.x+ux*(from.r+8),y:from.y+uy*(from.r+8)},end={x:to.x-ux*(to.r+8),y:to.y-uy*(to.r+8)},length=Math.hypot(end.x-start.x,end.y-start.y);
  c.save();c.strokeStyle=edge.active?from.color:'#51616b';c.globalAlpha=edge.active?.65:.18;c.lineWidth=edge.type==='data'?2:1.4;
  if(edge.type==='control')c.setLineDash([5,7]);c.beginPath();
  for(let i=0;i<=48;i++){const q=i/48,history=this.history.get(edge.from)||[],mean=history.length?history.reduce((a,b)=>a+b,0)/history.length:0,offset=edge.active&&edge.type==='data'&&history.length>1?(history[Math.min(history.length-1,Math.floor(q*history.length))]-mean)*24:0,x=start.x+(end.x-start.x)*q-uy*offset,y=start.y+(end.y-start.y)*q+ux*offset;if(i)c.lineTo(x,y);else c.moveTo(x,y);}c.stroke();c.setLineDash([]);
  if(edge.type==='data')for(let i=0;i<length;i+=9){const q=i/length,x=start.x+(end.x-start.x)*q,y=start.y+(end.y-start.y)*q;c.globalAlpha=edge.active?.15:.05;c.beginPath();c.moveTo(x-uy*6,y+ux*6);c.lineTo(x+uy*6,y-ux*6);c.stroke();}
  c.globalAlpha=edge.active?.9:.25;c.fillStyle=c.strokeStyle;c.beginPath();c.moveTo(end.x,end.y);c.lineTo(end.x-ux*10-uy*4,end.y-uy*10+ux*4);c.lineTo(end.x-ux*10+uy*4,end.y-uy*10-ux*4);c.closePath();c.fill();
  for(const signal of this.signals.filter(signal=>signal.edgeId===edge.id)){const q=clamp((now-signal.started)/1000),x=start.x+(end.x-start.x)*q,y=start.y+(end.y-start.y)*q;c.globalAlpha=1;c.shadowBlur=12;c.shadowColor=signal.color;c.fillStyle=signal.color;c.beginPath();c.arc(x,y,3.5,0,TAU);c.fill();}
  c.restore();
 }
 drawNode(node,data,now){
  const c=this.ctx,active=data?.active??true,value=data?.value??0,known=Number.isFinite(data?.value),plugin=Boolean(node.plugin);
  c.save();c.translate(node.x,node.y);c.fillStyle='#000';c.beginPath();c.arc(0,0,node.r,0,TAU);c.fill();c.strokeStyle=active?node.color:'#52606c';c.shadowColor=node.color;c.shadowBlur=active?9:0;c.lineWidth=1.6;c.stroke();
  for(let i=0;i<30;i++){c.globalAlpha=i/30<value?.85:.2;c.lineWidth=5;c.beginPath();c.arc(0,0,node.r-9,i/30*TAU+.03,(i+.72)/30*TAU);c.stroke();}
  c.globalAlpha=1;c.shadowBlur=0;c.strokeStyle=active?'#d7f8ff':'#4c5860';c.lineWidth=4;c.beginPath();c.arc(0,0,node.r-19,-Math.PI/2,-Math.PI/2+TAU*.64);c.stroke();
  c.fillStyle=node.color;c.font='700 '+Math.max(17,node.r*.45)+'px monospace';c.textAlign='center';const glyph=this.glyph(node);if(glyph)c.drawImage(glyph,-node.r*.34,-node.r*.34,node.r*.68,node.r*.68);else c.fillText(node.icon,0,7);
  c.fillStyle='#dcf7ff';c.font='700 11px Arial';c.fillText(node.label,0,-node.r-14);
  c.fillStyle=active?'#59ffc3':'#b4bec5';c.font='10px monospace';c.fillText(plugin?(data?.state||'WAIT').toUpperCase():known?Math.round(value*100)+(node.id==='sensory'?'% ACTIVITY':'% STATE'):'N/A',0,node.r+16);
  if(node.halo){c.strokeStyle=node.color;c.lineWidth=1;c.setLineDash([3,5]);c.strokeRect(-node.r-10,-node.r-10,(node.r+10)*2,(node.r+10)*2);}c.restore();
 }
 draw(now){
  const started=performance.now(),{w,h}=this.resize(),s=this.organism.snapshot(),graph=reactableGraph(s,this.status,this.organism.gameDevs?.state),c=this.ctx;
  this.lastGraph=graph;this.layout(w,h);this.observe(graph,now);c.fillStyle='#000';c.fillRect(0,0,w,h);
  const byId=Object.fromEntries([...this.nodes,this.core].map(node=>[node.id,node]));
  for(const edge of graph.links){if(byId[edge.from].placed===false||byId[edge.to].placed===false)continue;this.connection(edge,byId[edge.from],byId[edge.to],now);}
  const states=Object.fromEntries(graph.nodes.map(node=>[node.id,node]));
  for(const node of this.nodes)if(node.placed!==false)this.drawNode(node,states[node.id],now);this.drawNode(this.core,{active:true,value:clamp(s.brain?.DN)},now);
  this.lastFrameMs=performance.now()-started;
  if(now-this.lastDirectory>500){this.lastDirectory=now;for(const node of graph.nodes){const row=this.directory.querySelector('[data-signal="'+node.id+'"]');row.dataset.state=node.state;row.querySelector('strong').textContent=node.plugin?node.state.toUpperCase():Number.isFinite(node.value)?Math.round(node.value*100)+'%':'N/A';const placement=row.parentElement.querySelector('.reactable-placement-toggle');placement.textContent=this.nodes.find(n=>n.id===node.id).placed===false?'ADD':'REMOVE';row.querySelector('small').textContent=node.plugin?(node.requestLatencyMs==null?'HTTP latency unavailable':'HTTP '+node.requestLatencyMs.toFixed(1)+' ms'):node.id==='sensory'?'OL / AL / AMMC ACTIVITY':'COMPUTATIONAL STATE';row.title=node.detail||node.label;}
   this.directory.querySelector('.reactable-measurements').textContent='ENGINE '+(graph.measurement.engineLatencyMs==null?'N/A':graph.measurement.engineLatencyMs.toFixed(2)+' ms')+' / UI '+this.lastFrameMs.toFixed(2)+' ms | SOLID: DATA / DASHED: CONTROL | PULSES: OBSERVED UPDATES';}
 }
 animate=(now=0)=>{if(!this.root.isConnected){this.destroy();return;}this.frame=requestAnimationFrame(this.animate);if(this.canvas.offsetParent!==null)this.draw(now);};
 destroy(){cancelAnimationFrame(this.frame);this.unwatch?.();this.directory?.remove();}
}
