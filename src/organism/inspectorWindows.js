const safe=v=>String(v??'—').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rows=items=>`<dl class="rct-inspector-grid">${items.map(([k,v])=>`<dt>${safe(k)}</dt><dd>${safe(v)}</dd>`).join('')}</dl>`;
const telemetry=items=>`<section class="rct-telemetry">${items.map(([label,value,detail])=>{const known=value!==null&&value!==undefined&&value!==''&&Number.isFinite(Number(value));const pct=known?Math.max(0,Math.min(100,Number(value))):0;return `<article><header><span>${safe(label)}</span><b>${known?pct.toFixed(0)+'%':'N/A'}</b></header><i><em style="width:${pct}%"></em></i>${detail===undefined?'':`<small>${safe(detail)}</small>`}</article>`}).join('')}</section>`;
export class InspectorWindows{
  constructor(scope){this.scope=scope;this.instanceId=InspectorWindows.nextId=(InspectorWindows.nextId||0)+1;this.z=12000;this.windows=new Map();this.liveTimer=setInterval(()=>this.refreshLive(),1000);}
  open({key,title,subtitle='',tabs=[],active=tabs[0]?.id||'status',content='',panels=null,x=40,y=72}){
    let w=this.windows.get(key);
    if(!w){w=document.createElement('section');w.className='rct-inspector';w.dataset.inspector=key;w.style.left=`${x}px`;w.style.top=`${y}px`;w.innerHTML=`<header class="rct-titlebar"><div><b></b><small></small></div><div class="rct-window-actions"><button type="button" data-popout title="Abrir en ventana independiente para mover a otra pantalla" aria-label="Abrir RCT en otra pantalla">↗</button><button type="button" data-min title="Minimize">—</button><button type="button" data-close title="Close">×</button></div></header><nav class="rct-inspector-tabs"></nav><div class="rct-inspector-body"></div>`;document.body.appendChild(w);this.windows.set(key,w);this.bind(w,key);}
    w.hidden=false;w.classList.remove('minimized');w.querySelector('.rct-titlebar b').textContent=title;w.querySelector('.rct-titlebar small').textContent=subtitle;w.querySelector('.rct-inspector-tabs').innerHTML=tabs.map(t=>`<button type="button" data-inspector-tab="${safe(t.id)}" class="${t.id===active?'active':''}">${safe(t.label)}</button>`).join('');w._rctPanelSource=panels;w._rctFallback=content;w._rctTabs=Object.fromEntries(tabs.map(t=>[t.id,t.label]));w.dataset.activeTab=active;w.querySelectorAll('[data-inspector-tab]').forEach(button=>button.onclick=()=>this.selectTab(w,button.dataset.inspectorTab));this.renderPanel(w,active);w.style.zIndex=++this.z;w._rctPopup?.focus();return w;
  }
  panels(w){const source=w._rctPanelSource;return typeof source==='function'?source():source&&typeof source==='object'?source:null}
  renderPanel(w,id){const panels=this.panels(w),value=panels?.[id],html=typeof value==='function'?value():value??w._rctFallback??'',label=w._rctTabs?.[id]||id;w.querySelector('.rct-inspector-body').innerHTML=`<div class="rct-live-context"><b>${safe(label)}</b><span>${typeof w._rctPanelSource==='function'?'LIVE':'SNAPSHOT'} · ${new Date().toLocaleTimeString()}</span></div>${html}`}
  selectTab(w,id){w.dataset.activeTab=id;w.querySelectorAll('[data-inspector-tab]').forEach(button=>button.classList.toggle('active',button.dataset.inspectorTab===id));this.renderPanel(w,id);}
  refreshLive(){for(const w of this.windows.values()){if(w._rctPopup?.closed)this.dock(w);if(w.ownerDocument.hidden)continue;const focused=w.ownerDocument.activeElement,editing=w.contains(focused)&&focused?.matches('input,select,textarea,[contenteditable="true"]');if(!w.hidden&&!w.classList.contains('minimized')&&w.dataset.activeTab!=='customize'&&!editing&&typeof w._rctPanelSource==='function')this.renderPanel(w,w.dataset.activeTab||'status')}}
  detach(w){
    if(w._rctPopup&&!w._rctPopup.closed){this.dock(w);return;}
    const popup=window.open('',`helix-rct-${this.scope}-${this.instanceId}-${w.dataset.inspector}`.replace(/[^a-z0-9_-]/gi,'_'),'popup=yes,width=1000,height=760,resizable=yes,scrollbars=yes');
    if(!popup){w.querySelector('[data-popout]').title='El navegador bloqueó la ventana; permite ventanas emergentes para HELIX y vuelve a pulsar';return;}
    const doc=popup.document;doc.title=w.querySelector('.rct-titlebar b').textContent;
    const base=doc.createElement('base');base.href=document.baseURI;doc.head.append(base);
    for(const source of document.querySelectorAll('style,link[rel="stylesheet"]')){const copy=source.cloneNode(true);if(copy.tagName==='LINK')copy.href=source.href;doc.head.append(copy);}
    const style=doc.createElement('style');style.textContent='html,body{margin:0!important;padding:0!important;overflow:hidden!important;background:#07100f!important}.rct-inspector.rct-detached{position:fixed!important;inset:0!important;left:0!important;top:0!important;width:100vw!important;height:100vh!important;max-width:none!important;max-height:none!important;min-width:0!important;min-height:0!important;resize:none!important;box-sizing:border-box}.rct-detached .rct-inspector-body{flex:1;min-height:0!important}.rct-detached.minimized{height:58px!important}.rct-detached .rct-window-actions{flex-shrink:0}';doc.head.append(style);
    w._rctDockPosition={left:w.style.left,top:w.style.top};w._rctPopup=popup;w.classList.add('rct-detached');doc.body.append(w);
    const button=w.querySelector('[data-popout]');button.textContent='↙';button.title='Volver a integrar la ventana en HELIX';button.setAttribute('aria-label','Devolver RCT a HELIX');
    popup.addEventListener('beforeunload',()=>{if(w._rctPopup===popup)this.dock(w,false);});
    w._rctHostClose=()=>{if(!popup.closed)popup.close();};window.addEventListener('beforeunload',w._rctHostClose,{once:true});popup.focus();
  }
  dock(w,close=true){
    const popup=w._rctPopup;if(!popup)return;w._rctPopup=null;if(w._rctHostClose){window.removeEventListener('beforeunload',w._rctHostClose);w._rctHostClose=null;}document.body.append(w);w.classList.remove('rct-detached');
    if(w._rctDockPosition){w.style.left=w._rctDockPosition.left;w.style.top=w._rctDockPosition.top;}
    const button=w.querySelector('[data-popout]');button.textContent='↗';button.title='Abrir en ventana independiente para mover a otra pantalla';button.setAttribute('aria-label','Abrir RCT en otra pantalla');
    if(close&&!popup.closed)popup.close();
  }
  update(key,{subtitle,content}){const w=this.windows.get(key);if(!w||w.hidden)return;if(subtitle!==undefined)w.querySelector('.rct-titlebar small').textContent=subtitle;if(content!==undefined)w.querySelector('.rct-inspector-body').innerHTML=content;}
  bind(w,key){w.addEventListener('pointerdown',()=>w.style.zIndex=++this.z);w.querySelector('[data-popout]').onclick=()=>this.detach(w);w.querySelector('[data-close]').onclick=()=>{this.dock(w);w.hidden=true;};w.querySelector('[data-min]').onclick=()=>w.classList.toggle('minimized');let drag=null;const bar=w.querySelector('.rct-titlebar');bar.addEventListener('pointerdown',e=>{if(w._rctPopup||e.target.closest('button'))return;drag={x:e.clientX,y:e.clientY,l:parseFloat(w.style.left)||0,t:parseFloat(w.style.top)||0};bar.setPointerCapture(e.pointerId)});bar.addEventListener('pointermove',e=>{if(!drag)return;const maxX=Math.max(0,innerWidth-w.offsetWidth),maxY=Math.max(0,innerHeight-44);w.style.left=`${Math.max(0,Math.min(maxX,drag.l+e.clientX-drag.x))}px`;w.style.top=`${Math.max(0,Math.min(maxY,drag.t+e.clientY-drag.y))}px`});bar.addEventListener('pointerup',()=>drag=null);}
  static rows(items){return rows(items)}
  static telemetry(items){return telemetry(items)}
}
