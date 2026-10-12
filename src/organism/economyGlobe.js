import {positionFloatingNews} from './floatingNews.js';
import {readableNewsText,newsProperty} from './economyNews.js';

export function mountEconomyGlobe({THREE,parent,bridge,countries,point,radius,panel,camera,isVisible=()=>true}){
 const group=new THREE.Group();group.name='ECONOMY_WORLD_STATE';parent.add(group);
 const card=panel.querySelector('.economy-world-interpretation');
 const control=document.createElement('label');control.className='economy-geometry-control';control.innerHTML='<input type="checkbox" checked> ECONOMY / DATA SPHERE';card.prepend(control);
 const summary=document.createElement('p'),list=document.createElement('div'),detail=document.createElement('pre');
 summary.className='economy-geometry-summary';list.className='economy-geometry-list';detail.className='economy-geometry-detail';detail.hidden=true;card.append(summary,list,detail);
 const info=document.createElement('aside');info.className='economy-pin-info';info.hidden=true;info.style.cssText='position:fixed;right:24px;top:120px;width:min(420px,85vw);max-height:65vh;overflow:auto;z-index:10020;background:#06131bef;color:#d8faff;border:1px solid #00e5ff;padding:18px;border-radius:10px;font:15px/1.5 system-ui,sans-serif;pointer-events:auto';info.setAttribute('aria-label','Información del pin económico');panel.append(info);const raycaster=new THREE.Raycaster();let pointerStart=null;
 const labels=document.createElement('div');labels.className='economy-globe-labels';document.body.append(labels);const newsColumn=document.createElement('section');newsColumn.className='economy-news-column';newsColumn.setAttribute('aria-label','Noticias de Economy');labels.append(newsColumn);let previousNewsKeys=new Set();const newsKey=o=>String(o.metadata?.url||o.value||'');
 const style=document.createElement('style');style.textContent='.economy-geometry-control{display:flex;gap:8px;color:#00e5ff;font:700 12px monospace;padding:8px 0}.economy-geometry-summary{color:#9edce5;font:12px monospace}.economy-geometry-list{display:flex;gap:4px;flex-wrap:wrap;max-height:95px;overflow:auto}.economy-geometry-list button{background:#031219;border:1px solid #176576;color:#99e9f1;font:12px monospace;padding:5px;cursor:pointer}.economy-geometry-detail{white-space:pre-wrap;max-height:160px;overflow:auto;color:#d8faff;background:#021018;font:14px monospace;padding:8px}.economy-globe-labels{position:fixed;inset:0;z-index:10001;pointer-events:none}.economy-orbit-label{position:absolute;max-width:230px;padding:6px 10px;border:0;border-left:1px solid var(--economy-color);border-top:1px solid rgba(116,218,233,.27);background:linear-gradient(100deg,rgba(0,8,12,.92),rgba(0,8,12,.5));color:var(--economy-color);font:11px Consolas,monospace;text-align:left;pointer-events:auto;cursor:pointer;clip-path:polygon(0 0,94% 0,100% 12%,100% 100%,0 100%);box-shadow:0 0 18px rgba(0,229,255,.06)}.economy-orbit-label strong{display:block;font:700 19px Consolas,monospace;color:#e2ffff}.economy-orbit-label small{display:block;color:#a4cbd1;font-size:10px}.temperature-panel .economy-world-interpretation [data-economic-values]{font-size:14px}';style.textContent+='.economy-news-pin{text-decoration:none;border-left:2px solid #c493ff}.economy-news-pin strong{font:700 14px/1.4 Arial,sans-serif;max-width:230px}.economy-news-pin:hover strong{text-decoration:underline;color:#c493ff}';document.head.append(style);
 let entries=[],groups=[],activeRegion=null;
 const aliases={'Czech Republic':'Czechia','Slovak Republic':'Slovakia','Bosnia-Herzegovina':'Bosnia and Herz.','Ivory Coast':"Côte d'Ivoire",'Russia':'Russia','South Korea':'South Korea'};
 const clear=()=>{group.traverse(o=>{o.geometry?.dispose();if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material?.dispose()});group.clear();labels.replaceChildren(newsColumn);newsColumn.replaceChildren();list.replaceChildren();entries=[];groups=[]};
 const showDetails=(region,rows)=>{activeRegion=region;detail.hidden=false;detail.textContent=region+'\n'+rows.map(o=>o.metric+': '+o.value+' '+(o.metadata?.unit||'')+' / '+o.source+' / '+o.referencePeriod+(o.stale?' / ANTIGUO':'')).join('\n');info.replaceChildren();const close=document.createElement('button');close.type='button';close.textContent='Cerrar ✕';close.style.cssText='float:right;background:transparent;color:#00e5ff;border:1px solid #00e5ff;padding:6px;cursor:pointer';close.onclick=()=>{info.hidden=true;activeRegion=null};const title=document.createElement('h3');title.textContent=region+' · DATOS DEL PIN';info.append(close,title);for(const o of rows){const item=document.createElement('article');const property=o.category==='news'?newsProperty(o):{color:'#00e5ff',name:o.category||'DATOS'};item.style.cssText='padding:12px;border-left:3px solid '+property.color+';margin:10px 0;background:color-mix(in srgb,'+property.color+' 8%,transparent)';const metric=document.createElement('strong');metric.style.cssText='display:block;color:'+property.color+';font-size:16px';metric.textContent=readableNewsText(o.metric||o.category||'Indicador');const value=document.createElement('p');value.style.cssText='color:color-mix(in srgb,'+property.color+' 55%,white);font-size:17px;line-height:1.5';value.textContent=(typeof o.value==='number'?o.value.toLocaleString(undefined,{maximumFractionDigits:4}):readableNewsText(o.value??'Sin valor'))+' '+(o.metadata?.unit||'');const source=document.createElement('small');source.style.cssText='display:block;color:'+property.color+';font-size:13px;line-height:1.5';source.textContent='Fuente: '+readableNewsText(o.source||'No indicada')+' · Fecha: '+(o.referencePeriod||'No indicada')+(o.stale?' · DATO ANTIGUO':'');item.append(metric,value,source);try{const url=new URL(o.metadata?.url);if(['http:','https:'].includes(url.protocol)){const link=document.createElement('a');link.href=url.href;link.target='_blank';link.rel='noopener noreferrer';link.textContent='Abrir fuente original';link.style.cssText='display:block;color:#00e5ff';item.append(link)}}catch{}info.append(item)}info.hidden=false;};
 panel.addEventListener('pointerdown',event=>{pointerStart={x:event.clientX,y:event.clientY}});
 panel.addEventListener('pointerup',event=>{if(!camera||!group.visible||!isVisible()||event.target.closest('button,a,input,.economy-pin-info')||!pointerStart||Math.hypot(event.clientX-pointerStart.x,event.clientY-pointerStart.y)>6)return;group.updateWorldMatrix(true,true);raycaster.setFromCamera(new THREE.Vector2(event.clientX/innerWidth*2-1,-event.clientY/innerHeight*2+1),camera);const hits=raycaster.intersectObjects(entries.map(e=>e.node),false),entry=hits.length?entries.find(e=>e.node===hits[0].object):null;if(entry)showDetails(entry.region,[entry.observation]);});

 const line=(points,color,opacity=.45)=>{const l=new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({color,transparent:true,opacity,depthWrite:false}));group.add(l);return l};
 const render=()=>{
  const oldNews=[...newsColumn.children];const state=bridge.state||(bridge.newsFeed?{config:{enabled:true},world:bridge.newsFeed,feedOnly:true}:null),world=state?.world;const incoming=new Set((world?.observations||[]).filter(o=>o.category==='news').map(newsKey));for(const old of oldNews){if(!incoming.has(old.dataset.newsKey)){const ghost=old.cloneNode(true),rect=old.getBoundingClientRect();ghost.classList.add('economy-news-retiring');ghost.style.cssText+=';position:fixed!important;left:'+rect.left+'px!important;top:'+rect.top+'px!important;width:'+rect.width+'px;pointer-events:none;z-index:10001';document.body.append(ghost);setTimeout(()=>ghost.remove(),450)}}clear();detail.hidden=true;
  group.visible=!!state?.config.enabled&&control.querySelector('input').checked;labels.hidden=!isVisible()||!group.visible;
  if(!state?.config.enabled){summary.textContent='ECONOMY OFF';panel.dataset.economyMarkers='0';return}
  const regions=new Map();let globalCount=0,unlocated=0;
  for(const o of world.observations||[]){
   const region=String(o.region||'GLOBAL'),m=o.metadata||{},lat=m.lat??m.latitude,lon=m.lon??m.longitude;
   let countryName=aliases[region]||region;try{if(/^[A-Z]{2}$/.test(region))countryName=new Intl.DisplayNames(['en'],{type:'region'}).of(region)}catch{}
   const country=countries.find(c=>c.name.toLowerCase()===countryName.toLowerCase()||c.iso===region||(countryName==='United States'&&c.iso==='USA'));
   const coord=typeof lat==='number'&&typeof lon==='number'&&Number.isFinite(lat)&&Number.isFinite(lon)&&Math.abs(lat)<=90&&Math.abs(lon)<=180?{lat,lon}:country;
   const global=['GLOBAL','MARKET'].includes(region);
   if((!coord&&!global)||(o.category==='news'&&!coord)){unlocated++;continue}if(global)globalCount++;
   if(!regions.has(region))regions.set(region,{coord,global:global&&!coord,rows:[]});regions.get(region).rows.push(o);
  }
  let markers=0;
  for(const [region,data] of regions){
   const numeric=data.rows.filter(o=>typeof o.value==='number'&&Number.isFinite(o.value));
   const rows=data.rows.slice().sort((a,b)=>Number(a.stale)-Number(b.stale)||(Date.parse(b.referencePeriod)||0)-(Date.parse(a.referencePeriod)||0));
   const selected=rows[0],normal=data.global?new THREE.Vector3(0,1,0):point(data.coord.lat,data.coord.lon,1).normalize();
   const u=new THREE.Vector3().crossVectors(normal,Math.abs(normal.y)>.9?new THREE.Vector3(1,0,0):new THREE.Vector3(0,1,0)).normalize(),v=new THREE.Vector3().crossVectors(normal,u).normalize();
   const center=data.global?new THREE.Vector3():normal.clone().multiplyScalar(radius+.23);
   const orbitRadius=data.global?radius+1.1:.12+Math.min(.14,Math.log2(rows.length+1)*.025);
   const track=[];for(let i=0;i<=48;i++){const a=i/48*Math.PI*2;track.push(center.clone().addScaledVector(u,Math.cos(a)*orbitRadius).addScaledVector(v,Math.sin(a)*orbitRadius))}
   // Orbital outlines removed; anchored data nodes remain.
   if(!data.global){markers++}
   const selectedRows=[...rows.filter(o=>o.category==='news').slice(0,2),...rows.filter(o=>o.category!=='news').slice(0,3)];
   selectedRows.forEach((o,i)=>{
    const color=o.category==='news'?new THREE.Color(newsProperty(o).color).getHex():o.stale?0x7894a5:({macro:0x00e5ff,fx:0x39ffb6,market:0x478dff}[o.category]||0x00e5ff);
    const node=new THREE.Mesh(new THREE.OctahedronGeometry(.025),new THREE.MeshBasicMaterial({color,transparent:true,opacity:o.stale?.5:.95}));group.add(node);
    const news=o.category==='news',anchor=news?normal.clone().multiplyScalar(radius+.035):center;
    const connector=data.global||news?null:line([anchor,anchor],color,.65);if(connector)connector.userData={newsThread:news,region};
    const label=document.createElement(news?'a':'button');if(!news)label.type='button';label.className='economy-orbit-label';label.style.setProperty('--economy-color','#'+new THREE.Color(color).getHexString());
    const name=document.createElement('span');name.textContent=region+' / '+(news?'ECONOMY NEWS':o.metric);
    const value=document.createElement('strong');value.textContent=(typeof o.value==='number'?o.value.toLocaleString(undefined,{maximumFractionDigits:4}):readableNewsText(o.value))+' '+(o.metadata?.unit||'');
    const source=document.createElement('small');source.textContent=o.source+' / '+o.referencePeriod+(o.stale?' / ANTIGUO':'');
    if(news){
     label.classList.add('economy-news-pin');source.textContent=readableNewsText(o.metadata?.domain||o.source)+' / '+o.referencePeriod+(o.stale?' / HISTÓRICO':'')+(o.source==='GDELT'||o.metadata?.geoScope==='publisher-country'?' / PAÍS DEL MEDIO':'');
     try{const url=new URL(o.metadata?.url);if(['http:','https:'].includes(url.protocol)){label.href=url.href;label.target='_blank';label.rel='noopener noreferrer';label.title='Abrir noticia original'}}catch{}
    }
    name.style.cssText='color:var(--economy-color);font-weight:700';value.style.cssText='color:color-mix(in srgb,var(--economy-color) 60%,white)';source.style.cssText='color:var(--economy-color);font-size:12px;line-height:1.4';label.append(name,value,source);label.title=label.title||'Mostrar indicador, fuente y fecha';if(!news||!label.hasAttribute('href'))label.onclick=()=>showDetails(region,[o]);if(news){label.dataset.newsKey=newsKey(o);if(!previousNewsKeys.has(newsKey(o)))label.classList.add('economy-news-entering');newsColumn.append(label)}else labels.append(label);
    entries.push({region,observation:o,node,label,connector,anchor,news,center,u,v,orbitRadius,phase:i/selectedRows.length*Math.PI*2,global:data.global,normal});
   });
   const b=document.createElement('button');b.type='button';b.textContent=region+' / '+data.rows.length;b.dataset.economyRegion=region;b.onclick=()=>showDetails(region,data.rows);list.append(b);groups.push(region);
  }
  group.userData={markers,globalCount,unlocated,orbitNodes:entries.length,style:'222_DATA_SPHERE',animatedOrbit:false,orbitalLines:false,newsThreads:entries.filter(e=>e.news&&e.connector).length};
  summary.textContent=(state.feedOnly?'FEEDS / Economy pendiente de respuesta. ':'')+markers+' regiones geolocalizadas / '+globalCount+' datos globales / '+unlocated+' sin coordenadas. Datos anclados al centro geográfico; datos globales separados. Estética de esfera de datos / 222. Selecciona una región para consultar todos sus indicadores.';
  previousNewsKeys=new Set([...newsColumn.children].map(label=>label.dataset.newsKey));panel.dataset.economyMarkers=String(markers);
 };
 const update=(now=0)=>{
  labels.hidden=!isVisible()||!group.visible;
  if(labels.hidden){info.hidden=true;return;}
  parent.updateWorldMatrix(true,true);
  const occupied=[];const newsEntries=entries.filter(e=>e.news),pageSize=5,pageCount=Math.max(1,Math.ceil(newsEntries.length/pageSize)),cycle=12000,phase=(now%cycle)/cycle,page=Math.floor(now/cycle)%pageCount,shownNews=new Set(newsEntries.slice(page*pageSize,(page+1)*pageSize));const newsOpacity=Math.min(1,phase/.12,(1-phase)/.12);
  for(const e of [...entries].sort((a,b)=>Number(b.news)-Number(a.news))){
   const a=e.phase;
   if(e.global)e.node.position.copy(e.center).addScaledVector(e.u,Math.cos(a)*e.orbitRadius).addScaledVector(e.v,Math.sin(a)*e.orbitRadius);
   else e.node.position.copy(e.center).addScaledVector(e.normal,(e.news?.65:.13)+.055*(e.phase/Math.PI));
   e.node.material.opacity=.65+.18*Math.sin(now*.0012+e.phase);
   if(e.connector){e.connector.visible=e.label.matches(":hover");e.connector.geometry.setFromPoints([e.anchor,e.node.position]);}
   if(!camera){e.label.hidden=true;continue}
   const world=parent.localToWorld(e.node.position.clone()),origin=parent.getWorldPosition(new THREE.Vector3()),normal=world.clone().sub(origin).normalize(),view=camera.position.clone().sub(origin).normalize(),screen=world.clone().project(camera);
   let x=(screen.x*.5+.5)*innerWidth+10,y=(-screen.y*.5+.5)*innerHeight;
   if(e.news){x=18;y=110;}
   const selected=activeRegion===e.region,visible=(e.global||normal.dot(view)>.12)&&screen.z>-1&&screen.z<1&&x>0&&x<innerWidth-230&&y>80&&y<innerHeight-85;
   const collides=occupied.some(p=>Math.abs(p.x-x)<235&&Math.abs(p.y-y)<80);
   e.label.hidden=e.news?!shownNews.has(e):!visible||(!selected&&!e.label.classList.contains('floating-news-pinned')&&collides);
   if(e.news){e.label.style.opacity=String(newsOpacity);e.label.style.animation='none';}if(!e.label.hidden){occupied.push({x,y});if(!e.news){e.label.style.left=x+'px';e.label.style.top=y+'px';}
    if(e.news){const source=parent.localToWorld(e.anchor.clone()).project(camera);positionFloatingNews(e.label,{x:(source.x*.5+.5)*innerWidth,y:(-source.y*.5+.5)*innerHeight})}}
  }
 };
 control.querySelector('input').onchange=e=>{group.visible=e.target.checked&&!!bridge.state?.config.enabled;update()};
 bridge.addEventListener('helix:economy:world-state',render);render();return {group,update};
}
