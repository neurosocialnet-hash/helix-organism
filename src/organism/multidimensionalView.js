import { radialGradient } from "./canvasSafety.js";
import { PROCESS_RULES } from './processRules.js';
import { BeatClock, EventField } from './eventField.js';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,Number(v)||0));
const TAU=Math.PI*2;
const hash=s=>[...s].reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,7);
// Formula dependencies, never claimed as individual biological synapses.
export const DEPENDENCIES=[['FEEDS','AL'],['FEEDS','AMMC'],['FEEDS','MB'],['FEEDS','LH'],['FEEDS','CRE'],['FEEDS','SLP'],['AN','IB'],['CCP','IB'],['CRE','IB'],['AN','INP'],['CCP','INP'],['CRE','INP'],['PB','CX'],['EB','CX'],['FB','CX'],['INP','CX'],['CX','NO'],['INP','SEZ'],['CX','DN'],['SEZ','DN'],['MB','PLASTICITY'],['PLASTICITY','MB'],['LAB','STRESS'],['LAB','RESERVES'],['STRESS','HEALTH'],['RESERVES','HEALTH'],['HEALTH','DN']];
export function graphFromSnapshot(s={}){
  const f=s.feeds||{},st=s.state||{},lab=s.lab||{};
  const nodes=Object.entries(s.brain||{}).map(([id,v])=>({id,value:clamp(v),volume:clamp(v),kind:'REGION',detail:`ACTIVATION ${Number(v).toFixed(4)} / ${PROCESS_RULES[id]||'REGIONAL STATE'}`}));
  nodes.push({id:'FEEDS',value:clamp(f.divergence),volume:clamp((f.processed||0)/1000),kind:'INGEST',detail:`${f.processed||0} PROCESSED / DIVERGENCE ${Number(f.divergence||0).toFixed(4)}`});
  for(const k of ['stress','health','plasticity','reserves'])nodes.push({id:k.toUpperCase(),value:clamp(st[k]),volume:clamp(st[k]),kind:'STATE',detail:`${k.toUpperCase()} ${Number(st[k]||0).toFixed(4)}`});
  nodes.push({id:'LAB',value:clamp(Math.abs(lab.reward||0)*1000),volume:clamp((lab.actions?.length||0)/500),kind:'PAPER',detail:`EQUITY ${Number(lab.equity??100).toFixed(2)} / REWARD ${Number(lab.reward||0).toFixed(6)}`});
  const edges=DEPENDENCIES.map(([from,to])=>({from,to,label:'DEPENDENCY'}));
  for(const [key,value] of Object.entries(st)){
    if(typeof value!=='number'||nodes.some(n=>n.id===key.toUpperCase()))continue;
    nodes.push({id:key.toUpperCase(),value:clamp(value),volume:clamp(value),kind:'STATE',detail:`${key} = ${value}`});
  }
  for(const [key,value] of Object.entries(s.environment||{})){
    if(typeof value!=='number')continue;
    nodes.push({id:`SENSE:${key}`,value:clamp(value),volume:clamp(value),kind:'SENSE',detail:`ENVIRONMENT / ${key} = ${value}`});
  }
  edges.push({from:'SENSE:vision',to:'OL',label:'VISION'}, {from:'HEALTH',to:'GROWTH',label:'HOMEOSTASIS'}, {from:'MB',to:'GROWTH',label:'PLASTICITY'}, {from:'HUNGER',to:'SEZ',label:'DRIVE'}, {from:'STRESS',to:'SEZ',label:'INHIBITION'}, {from:'ENERGY',to:'HUNGER',label:'1 − ENERGY'}, {from:'SLEEPPRESSURE',to:'FB',label:'PRESSURE'}, {from:'RESERVES',to:'ANEU',label:'RESERVES'});
  for(const o of s.opportunities||[]){nodes.push({id:o.asset,value:clamp(o.confidence),volume:clamp((f.assets?.[o.asset]||0)/Math.max(1,f.processed||0)),kind:'ASSET',detail:`CONF ${Number(o.confidence||0).toFixed(3)} / BIAS ${Number(lab.bias?.[o.asset]||0).toFixed(6)}`});edges.push({from:'FEEDS',to:o.asset,label:'CONSENSUS'},{from:'STRESS',to:o.asset,label:'ENVIRONMENT'},{from:o.asset,to:'LAB',label:'CANDIDATE'});}
  const trace=s.bee?.learningTrace?.at?.(-1);
  if(trace){
    const cycle=`LEARN:${trace.cycle}`;
    nodes.push({id:cycle,value:clamp(.55+Math.abs(trace.reward||0)*20),volume:clamp((trace.synapsesUpdated||1)/32),kind:'LEARNING',detail:`${trace.ticker} ${trace.action} / PRED ${Number(trace.predicted||0).toFixed(6)} / OBS ${Number(trace.observed||0).toFixed(6)} / REWARD ${Number(trace.reward||0).toFixed(6)} / ERROR ${Number(trace.predictionError||0).toFixed(6)} / DOPAMINE Δ ${Number(trace.dopamineDelta||0).toFixed(6)} / SYNAPSES ${trace.synapsesUpdated||0} / Δw ${Number(trace.weightDelta||0).toFixed(6)} / ${trace.memorySaved?'MEMORY SAVED':'MEMORY WAITING'}`});
    nodes.push({id:'MEMORY',value:trace.memorySaved?1:.25,volume:clamp((s.bee?.learningCycles||0)/1000),kind:'MEMORY',detail:`${s.bee?.learningCycles||0} LEARNING CYCLES / ${trace.memorySaved?'SAVED':'WAITING'}`});
    edges.push({from:'LAB',to:cycle,label:'REWARD'},{from:cycle,to:'PLASTICITY',label:'PLASTICITY'},{from:'PLASTICITY',to:'MEMORY',label:'MEMORY'});
  }
  const ids=new Set(nodes.map(n=>n.id));return {nodes,edges:edges.filter(e=>ids.has(e.from)&&ids.has(e.to))};
}

export class MultidimensionalView {
  constructor(root,organism){
    this.root=root;this.organism=organism;this.clock=new BeatClock(180);this.field=new EventField();
    this.nodes=new Map();this.news=[];this.offsets=new Map();this.layoutPositions=new Map();this.zoom=1;this.pan={x:0,y:0};
    this.hiddenNodes=new Set();this.paused=false;this.lastSoundEvent=0;this.audioCtx=null;this.reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;this.taps=[];this.lastTick=null;
    this.build();this.frame=t=>this.animate(t);this.raf=requestAnimationFrame(this.frame);
  }
  build(){
    this.root.innerHTML=`<div class="tron-field"><canvas tabindex="0" aria-label="Campo plano de sucesos. Arrastrar núcleos para colocarlos; seleccionar para inspeccionar."></canvas>
    <header class="tron-top"><div><small>HELIX / EVENT TRANSCRIPTION</small><h2>MULTIDIMENSIONAL <span>NEON / BEAT FIELD</span></h2></div><output class="tron-status"></output></header>
    <div class="tron-news"></div><div class="tron-inspector"><output>SELECCIONA UN NÚCLEO O UN SUCESO</output><button data-action="isolate">AISLAR CONEXIONES</button></div>
    <details class="tron-journal" open><summary>CONSOLA DE SUCESOS <span></span></summary><div role="log" aria-label="Cambios observados del organismo"><div class="tron-journal-track"></div></div></details>
    <nav class="tron-controls" aria-label="Controles de visualización"><button data-action="pause">PAUSAR VISTA</button><button data-action="reset">CENTRAR</button><button data-action="full">AMPLIAR</button><label>MARKET BPM <output class="tron-tempo">—</output></label><span class="tron-beat" aria-label="Pulso visual"></span></nav>
    <footer><span class="tron-telemetry"></span><span>BPM = RITMO TRANSCODIFICADO DEL MERCADO · COLOR/TAMAÑO/FORMA = DATOS · ENLACES = DEPENDENCIAS CAUSALES</span></footer></div>`;
    const style=document.createElement('style');style.textContent=`
    .bio-multidimensional .tron-field{height:calc(100vh - 125px);min-height:580px;background:#010203;border:1px solid #00dcff38;position:relative;overflow:hidden;color:#e9f4ff;font:13px Helvetica,Arial,sans-serif;isolation:isolate}.tron-field:fullscreen{height:100vh}.tron-field canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none;outline:none}
    .tron-top{position:absolute;top:18px;left:24px;right:24px;display:flex;justify-content:space-between;pointer-events:none;gap:15px}.tron-top small{letter-spacing:.2em;color:#68829a}.tron-top h2{font-size:20px!important;color:#8deaff!important;letter-spacing:.12em;margin:8px 0!important}.tron-top h2 span{font-size:9px;color:#68829a}.tron-status{color:#9edfff;white-space:pre-line;text-align:right;line-height:1.5;font:13px Consolas,monospace}
    .tron-controls{position:absolute;bottom:36px;right:20px;display:flex;gap:8px;align-items:center}.tron-field button{font:12px Consolas,monospace;cursor:pointer}.tron-controls button,.tron-inspector button{color:#9edfff;border:1px solid #00dcff44;background:#020812;padding:7px}.tron-controls label{display:flex;align-items:center;gap:7px;font:11px Consolas,monospace;color:#8deaff}.tron-controls input{width:110px;accent-color:#00dcff}.tron-tempo{min-width:24px}.tron-beat{width:7px;height:7px;border-radius:50%;background:#ff983d;box-shadow:0 0 8px #ff6a00}
    .tron-news{position:absolute;inset:95px 20px 210px;pointer-events:none}.tron-headline{position:absolute;width:21%;background:none!important;border:0!important;padding:0!important;text-align:left;color:#ffb568;line-height:1.5!important;pointer-events:auto;text-shadow:0 0 5px #ff682a77}.tron-headline small{display:block;color:#6994a1;letter-spacing:.1em;font-size:11px}.tron-headline em{display:block;color:#d47435;font-size:11px;font-style:normal;white-space:pre-line;margin-top:5px}.tron-headline:hover{color:#fff0c1}.tron-inspector{position:absolute;bottom:170px;left:24px;width:32%;max-height:75px;overflow:auto;color:#ffca80;font:9px/1.5 Consolas,monospace}.tron-inspector output{display:block}.tron-inspector button{margin-top:5px}
    .tron-journal{position:absolute;bottom:38px;left:24px;width:40%;max-width:570px;background:#000d;font:12px Consolas,monospace}.tron-journal summary{color:#8deaff;cursor:pointer;letter-spacing:.12em;padding:6px 0}.tron-journal summary span{color:#68829a}.tron-journal div{height:106px;overflow:auto;scrollbar-width:thin;scrollbar-color:#155a66 #000}.tron-journal button{display:block;width:100%;padding:3px 0;text-align:left;border:0;background:none;color:#d17c42;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.tron-journal button[data-active="true"]{color:#ffc87c}.tron-journal button:hover{color:#fff}.tron-field footer{position:absolute;bottom:10px;left:24px;right:24px;display:flex;justify-content:space-between;gap:15px;color:#68829a;font:11px Consolas,monospace;pointer-events:none}
    @media(max-width:900px){.tron-top h2 span{display:none}.tron-controls{right:12px;gap:4px;bottom:38px;flex-wrap:wrap;width:46%;justify-content:flex-end}.tron-controls input{width:75px}.tron-headline{width:24%}.tron-news{inset:90px 12px 220px}.tron-top{left:12px;right:12px}.tron-journal{left:12px;width:45%}.tron-inspector{left:12px;width:45%}.tron-field footer{left:12px;right:12px;font-size:7px}}
    `;this.root.append(style);this.surface=this.root.querySelector('.tron-field');this.canvas=this.root.querySelector('canvas');this.ctx=this.canvas.getContext('2d',{alpha:false});
    this.status=this.root.querySelector('.tron-status');this.newsRoot=this.root.querySelector('.tron-news');this.detail=this.root.querySelector('.tron-inspector output');this.journal=this.root.querySelector('.tron-journal-track');
    this.root.querySelector('[data-action="pause"]').onclick=e=>{this.paused=!this.paused;this.surface.classList.toggle('tron-view-paused',this.paused);e.target.textContent=this.paused?'REANUDAR VISTA':'PAUSAR VISTA';};
    this.root.querySelector('[data-action="reset"]').onclick=()=>{this.pan={x:0,y:0};this.zoom=1;this.offsets.clear();this.layoutPositions.clear();this.hiddenNodes.clear();this.isolated=false;this.selected=null;};
    this.root.querySelector('[data-action="full"]').onclick=()=>{const p=document.fullscreenElement?document.exitFullscreen():this.surface.requestFullscreen();p?.catch(()=>{});};
    this.root.querySelector('[data-action="isolate"]').onclick=e=>{if(!this.selected)return;this.isolated=!this.isolated;e.target.textContent=this.isolated?'MOSTRAR CONEXIONES':'AISLAR CONEXIONES';};
    this.canvas.oncontextmenu=e=>{e.preventDefault();const n=this.hit(this.point(e));if(n){this.hiddenNodes.add(n.id);this.selected=null;this.detail.textContent=`${n.id} OCULTO · CENTRAR PARA RESTAURAR`;}};
    this.canvas.onpointerdown=e=>{const p=this.point(e),n=this.hit(p);if(e.button===1){e.preventDefault();if(n){this.selected=n.id;this.isolated=true;this.inspect(n);this.detail.textContent+=` · CONEXIONES SUBYUGADAS VISIBLES`; }return;}this.drag={...p,id:n?.id,moved:0};if(n)this.inspect(n);this.canvas.setPointerCapture(e.pointerId);};
    this.canvas.onpointermove=e=>{if(!this.drag)return;const p=this.point(e),dx=p.x-this.drag.x,dy=p.y-this.drag.y;this.drag.moved+=Math.abs(dx)+Math.abs(dy);if(this.drag.id){const o=this.offsets.get(this.drag.id)||{x:0,y:0};this.offsets.set(this.drag.id,{x:o.x+dx,y:o.y+dy});}else{this.pan.x+=dx;this.pan.y+=dy;}Object.assign(this.drag,p);};
    this.canvas.onpointerup=()=>this.drag=null;this.canvas.onpointercancel=()=>this.drag=null;
    this.canvas.addEventListener('wheel',e=>{e.preventDefault();this.zoom=clamp(this.zoom-e.deltaY*.001,.5,2);},{passive:false});
  }
  point(e){const r=this.canvas.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top};}
  hit(p){return [...this.nodes.values()].reverse().find(n=>Math.hypot(n.x-p.x,n.y-p.y)<n.radius+10);}
  setBpm(value){this.clock.setBpm(value);this.root.querySelector('.tron-tempo').textContent=this.clock.bpm;}
  inspect(n){this.selected=n.id;const related=(this.edges||[]).filter(e=>e.from===n.id||e.to===n.id).map(e=>`${e.from} → ${e.to} [${e.label}]`).join(' · ');this.detail.textContent=`#${n.eventId} / ${n.id} / ${n.type} / PESO ${n.weight.toFixed(3)} · ${n.detail} · ${related}`;}
  sample(t){
    const s=this.organism.snapshot(),g=graphFromSnapshot(s);this.snapshot=s;this.edges=g.edges;const marketBpm=Number(s.bee?.rhythm?.last?.bpm);if(Number.isFinite(marketBpm)&&marketBpm>0)this.setBpm(marketBpm);
    if(s.tick!==this.lastTick){this.lastTick=s.tick;this.lastChange=t;}
    this.field.ingest(g,s.tick,this.clock.beat);
    const items=this.organism.feeds?.items||[],page=Math.floor(this.clock.beat/24),signature=items.map(n=>n.title).join('|');
    if(signature!==this.newsSignature||page!==this.newsPage){this.newsSignature=signature;this.newsPage=page;this.renderNews(items,page);}
    const visible=this.field.visible(this.clock.beat),active=new Set(visible.map(e=>e.eventId));
    const events=s.bee?.synapticEvents||[];const fresh=events.filter(e=>e.id>this.lastSoundEvent);if(fresh.length){this.lastSoundEvent=Math.max(this.lastSoundEvent,...fresh.map(e=>e.id));for(const e of fresh.slice(-4))if(['BUY','SELL','MEMORY','EVOLUTION','SPAWN'].includes(e.type))this.sound(e.type,e.strength);}

    const journalEvents=this.field.journal.slice(-12).reverse(),journalIds=new Set(journalEvents.map(e=>String(e.eventId)));
    for(const row of [...this.journal.children])if(!journalIds.has(row.dataset.eventId))row.remove();
    for(const [index,e] of journalEvents.entries()){
      let row=[...this.journal.children].find(node=>node.dataset.eventId===String(e.eventId));
      if(!row){row=document.createElement('button');row.dataset.eventId=String(e.eventId);row.onclick=()=>this.inspect(e);this.journal.append(row);}
      if(this.journal.children[index]!==row)this.journal.insertBefore(row,this.journal.children[index]||null);
      row.dataset.active=String(active.has(e.eventId));
      const text=`#${String(e.eventId).padStart(4,'0')} C${e.tick} ${e.id} / ${e.type} / Δ${e.delta.toFixed(4)} / ${active.has(e.eventId)?'ACTIVO':'FINALIZADO'}`;if(row.textContent!==text)row.textContent=text;
    }
    this.root.querySelector('.tron-journal summary span').textContent=`${this.field.sequence} OBSERVADOS`;
    const stale=t-(this.lastChange||t)>15000;
    this.status.textContent=`${stale?'SIN CICLOS NUEVOS':s.state?.operatingMode||'WAITING'} / CYCLE ${s.tick??'—'}\n${visible.length} NÚCLEOS / ${s.feeds?.processed||0} FEEDS\nPAPER ${Number(s.lab?.equity??100).toFixed(2)} / ${this.clock.bpm} BPM`;
  }
  sound(type,strength=.5){try{this.audioCtx=this.audioCtx||new (window.AudioContext||window.webkitAudioContext)();if(this.audioCtx.state==='suspended')return;const o=this.audioCtx.createOscillator(),g=this.audioCtx.createGain(),freq={BUY:660,SELL:220,MEMORY:880,EVOLUTION:520,SPAWN:740}[type]||440;o.type=type==='MEMORY'?'sine':'triangle';o.frequency.value=freq;g.gain.setValueAtTime(.0001,this.audioCtx.currentTime);g.gain.exponentialRampToValueAtTime(.025+.035*clamp(strength),this.audioCtx.currentTime+.01);g.gain.exponentialRampToValueAtTime(.0001,this.audioCtx.currentTime+.16);o.connect(g).connect(this.audioCtx.destination);o.start();o.stop(this.audioCtx.currentTime+.18);}catch{}}
  renderNews(items,page){
    this.newsRoot.replaceChildren();this.news=[];if(!items.length){this.newsRoot.textContent='ESPERANDO TITULARES PROCESADOS';return;}
    for(let i=0;i<Math.min(4,items.length);i++){
      const item=items[(page*4+i)%items.length],el=document.createElement('button'),side=i%2;el.className='tron-headline';el.style[side?'right':'left']='0';el.style.top=`${Math.floor(i/2)*54}%`;
      const source=document.createElement('small');source.textContent=`${item.source} / ${item.urgent?'URGENT':'INGEST'}`;const title=document.createElement('span');title.textContent=item.title;
      const info=document.createElement('em');info.textContent=`└ CLASIFICACIÓN LÉXICA\n  ├ ${item.assets.join(' / ')||'GENERAL'}\n  └ ${item.score.toFixed(2)} → CONSENSUS`;
      el.append(source,title,info);el.onclick=()=>{this.selected='FEEDS';this.detail.textContent=`${item.title} / Clasificación por reglas → consenso agregado. Asociación temática, no atribución individual del aprendizaje.`;};this.newsRoot.append(el);this.news.push({el,item,side});
    }
  }
  link(a,b,beat,weight,alpha,color='#ff762c'){
    const c=this.ctx,dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1,nx=-dy/d,ny=dx/d;
    const amplitude=this.reduced?0:3+weight*7;c.save();c.globalAlpha=alpha;c.strokeStyle=color;c.shadowColor=color;c.shadowBlur=4;c.lineWidth=1.2+weight*.7;
    c.beginPath();for(let i=0;i<=16;i++){const q=i/16,wave=Math.sin(q*TAU*3-beat*TAU)*amplitude*Math.sin(q*Math.PI),x=a.x+dx*q+nx*wave,y=a.y+dy*q+ny*wave;i?c.lineTo(x,y):c.moveTo(x,y);}c.globalAlpha=alpha;c.stroke();c.shadowBlur=0;
    const q=(beat%1+1)%1;c.fillStyle='#fff1b5';c.beginPath();c.arc(a.x+dx*q,a.y+dy*q,1.6+weight,0,TAU);c.fill();c.restore();
  }
  draw(){
    const c=this.ctx,w=this.w,h=this.h,beat=this.clock.beat,motion=this.reduced?0:beat;
    c.fillStyle='#020306';c.fillRect(0,0,w,h);
    const visible=this.field.visible(beat).filter(e=>!this.hiddenNodes.has(e.id));this.nodes.clear();
    for(const e of visible){
      const seed=hash(e.id),angle=(seed%628)/100,orbit=.07+(seed%89)/370,offset=this.offsets.get(e.id)||{x:0,y:0};
      const n={...e,seed,alpha:this.field.opacity(e,beat),radius:(12+36*Math.cbrt(e.weight))*this.zoom};
      const idealX=w*.5+Math.cos(angle+Math.sin(motion*.11+seed)*.22)*w*orbit*this.zoom+Math.sin(motion*.23+seed)*7+offset.x+this.pan.x,idealY=h*.4+Math.sin(angle+Math.cos(motion*.09+seed)*.22)*h*(.09+(seed%67)/380)*this.zoom+Math.cos(motion*.20+seed)*7+offset.y+this.pan.y,pos=this.layoutPositions.get(n.id)||{x:idealX,y:idealY,vx:0,vy:0};pos.vx+=(idealX-pos.x)*.004+Math.sin(motion*.071+seed)*.008;pos.vy+=(idealY-pos.y)*.004+Math.cos(motion*.067+seed)*.008;pos.vx*=.94;pos.vy*=.94;pos.x+=pos.vx;pos.y+=pos.vy;n.x=pos.x;n.y=pos.y;this.layoutPositions.set(n.id,pos);this.nodes.set(n.id,n);
    }
    const ordered=[...this.nodes.values()];for(let pass=0;pass<2;pass++)for(let i=0;i<ordered.length;i++)for(let j=i+1;j<ordered.length;j++){const a=ordered[i],b=ordered[j],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1,min=a.radius+b.radius+18;if(d>=min)continue;const push=(min-d)/d*.16,px=dx*push,py=dy*push;a.x-=px;a.y-=py;b.x+=px;b.y+=py}for(const edge of this.edges||[]){const a=this.nodes.get(edge.from),b=this.nodes.get(edge.to);if(!a||!b)continue;const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1,preferred=145+(a.radius+b.radius)*.4,pull=(d-preferred)/d*.004;a.x+=dx*pull;a.y+=dy*pull;b.x-=dx*pull;b.y-=dy*pull}for(const n of ordered){n.x=clamp(n.x,n.radius+8,w-n.radius-8);n.y=clamp(n.y,n.radius+58,h-n.radius-175);const pos=this.layoutPositions.get(n.id);if(pos){pos.x=n.x;pos.y=n.y}}
    const palette={VISION:'#56b9ff',INHIBITION:'#927dff',PLASTICITY:'#d06aff',CANDIDATE:'#ffc05b',CONSENSUS:'#4ff5dd',HOMEOSTASIS:'#d2ddff',DRIVE:'#ff769c',PRESSURE:'#ea70ff',DEPENDENCY:'#67a5ff',MEMORY:'#b18cff',REWARD:'#ffae52'},connected=new Set();
    for(const e of this.edges||[]){const a=this.nodes.get(e.from),b=this.nodes.get(e.to);if(!a||!b)continue;if(this.isolated&&this.selected!==a.id&&this.selected!==b.id)continue;connected.add(a.id);connected.add(b.id);const color=palette[e.label]||'#67a5ff',intensity=Math.min(a.alpha,b.alpha);this.link(a,b,motion,Math.max(a.weight,b.weight),intensity,color);if(intensity>.72){c.save();c.globalAlpha=intensity*.82;c.fillStyle=color;c.font='8px Consolas,monospace';c.textAlign='center';c.fillText(`${e.label} · ${e.from} → ${e.to}`,(a.x+b.x)/2,(a.y+b.y)/2-5);c.restore();}}
    const bounds=this.canvas.getBoundingClientRect();for(let newsIndex=0;newsIndex<this.news.length;newsIndex++){const news=this.news[newsIndex],targets=['FEEDS',...news.item.assets].map(id=>this.nodes.get(id)).filter(Boolean),target=targets.length?{x:targets.reduce((sum,n)=>sum+n.x,0)/targets.length,y:targets.reduce((sum,n)=>sum+n.y,0)/targets.length}:null,pulley=this.reduced?0:(.5+.5*Math.sin(motion*.72+newsIndex*1.9));news.el.style.transform=target?`translate(${(target.x-w*.5)*.018*pulley}px,${(target.y-h*.45)*.025*pulley}px)`:'none';const r=news.el.getBoundingClientRect(),a={x:(news.side?r.left:r.right)-bounds.left,y:r.top-bounds.top+12};for(const b of targets)this.link(a,b,motion,b.weight,b.alpha,'#56b9ff');}
    const kinds={REGION:'#7197ff',INGEST:'#55dfff',STATE:'#9c82ff',SENSE:'#4cebdc',PAPER:'#ff91c2',ASSET:'#ffc45f',LEARNING:'#d67cff',MEMORY:'#ad99ff'};
    for(const n of this.nodes.values()){
      const pulse=1,col=this.selected===n.id?'#b8efff':kinds[n.kind]||'#7ba7ff';c.save();c.globalAlpha=n.alpha*pulse;c.translate(n.x,n.y);c.strokeStyle=col;c.fillStyle=col;c.shadowColor=col;c.shadowBlur=connected.has(n.id)?5:2;c.lineWidth=1.15;c.beginPath();c.arc(0,0,n.radius,0,TAU);c.stroke();c.shadowBlur=0;
      for(let k=0;k<3;k++){const phase=motion*TAU/(5+k*2)*(k%2?-1:1)+n.seed;c.globalAlpha=n.alpha*pulse*(.24+k*.12);c.beginPath();c.arc(0,0,n.radius*(1.18+k*.22),phase,phase+TAU*(.18+n.weight*.42));c.stroke();}
      c.globalAlpha=n.alpha*pulse;c.beginPath();c.arc(0,0,2.7,0,TAU);c.fill();const a=(n.seed%628)/100,lr=n.radius*1.55,lx=Math.cos(a)*lr,ly=Math.sin(a)*lr,dir=lx>=0?1:-1;c.globalAlpha=n.alpha*.78;c.beginPath();c.moveTo(Math.cos(a)*n.radius,Math.sin(a)*n.radius);c.lineTo(lx,ly);c.lineTo(lx+dir*25,ly);c.stroke();c.textAlign=dir>0?'left':'right';c.fillStyle='#b6c3d8';c.font='bold 9px Consolas,monospace';c.fillText(n.id,lx+dir*29,ly-3);c.fillStyle='#7185a5';c.font='8px Consolas,monospace';c.fillText(`#${n.eventId} · ${n.type} · ${Math.round(n.weight*100)}%`,lx+dir*29,ly+8);c.restore();
    }
    if(!visible.length){c.textAlign='center';c.fillStyle='#527084';c.font='11px Consolas,monospace';c.fillText('ESPERANDO CAMBIOS DE LOS FEEDS Y DEL ORGANISMO',w*.5,h*.45);c.textAlign='left';}
    this.root.querySelector('.tron-beat').style.opacity=this.reduced?'.7':String(.2+.8*(1-beat%1));
    this.root.querySelector('.tron-telemetry').textContent=`${Math.round(this.fps||0)} FPS · BEAT ${Math.floor(beat)} · ${visible.length} ACTIVOS · ${this.field.dropped} OMITIDOS`;
  }  animate(t){
    if(!this.root.isConnected)return;this.raf=requestAnimationFrame(this.frame);
    const hidden=document.hidden||this.root.offsetParent===null;this.clock.advance(t,this.paused||hidden);if(hidden)return;
    if(t-(this.lastFrame||0)<1000/60)return;const dt=t-(this.lastFrame||t);this.lastFrame=t;this.fps=this.fps?this.fps*.95+1000/Math.max(1,dt)*.05:60;
    const r=this.canvas.getBoundingClientRect();if(r.width<2||r.height<2)return;this.w=r.width;this.h=r.height;const dpr=Math.min(devicePixelRatio||1,1.25);
    if(this.canvas.width!==Math.round(r.width*dpr)||this.canvas.height!==Math.round(r.height*dpr)){this.canvas.width=Math.round(r.width*dpr);this.canvas.height=Math.round(r.height*dpr);this.ctx.setTransform(dpr,0,0,dpr,0,0);}
    if(this.paused)return;if(t-(this.lastSample||0)>100){this.sample(t);this.lastSample=t;}this.draw();
  }
}

