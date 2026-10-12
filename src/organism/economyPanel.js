import {assetIdentityMarkup} from './assetIdentity.js';
import {renderEconomyNews,readableNewsText} from './economyNews.js';
import {mountStatusLights,refreshSystemStatus} from '../systemStatus.js';
export class EconomyBridge extends EventTarget{
 constructor(organism,{base='http://127.0.0.1:3001',fetchImpl=globalThis.fetch}={}){super();this.organism=organism;this.base=base;this.fetch=fetchImpl.bind(globalThis);this.state=globalThis.__HELIX_ECONOMY_VIEW||null;this.refreshJob=null;this.newsFeed=null;}
 async request(route,method='GET',body){const r=await this.fetch(this.base+'/plugins/economy/'+route,{method,headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(65000),...(body?{body:JSON.stringify(body)}:{})});const s=await r.json();if(!r.ok)throw Error(s.error||'Economy no responde');return s;}
 accept(s){this.state=s;globalThis.__HELIX_ECONOMY_VIEW=s;this.organism.economyContext=s.config.enabled?{source:'economy',readOnly:true,world:s.world,diagnostics:s.lastRun?.diagnostics||[]}:null;this.dispatchEvent(new CustomEvent('helix:economy:world-state',{detail:{enabled:s.config.enabled,world:s.world}}));return s;}
 refresh(){if(!this.refreshJob)this.refreshJob=this.request('state').then(s=>this.accept(s)).finally(()=>{this.refreshJob=null});return this.refreshJob;}
 async configure(enabled){return this.accept(await this.request('config','PUT',{enabled,intervalSeconds:this.state?.config.intervalSeconds||900}));}
 async collect(){return this.accept(await this.request('collect','POST',{}));}
}
export function mountEconomyPanel(container,organism,options={}){
 const bridge=new EconomyBridge(organism,options),panel=document.createElement('article');panel.className='bio-card economy-plugin-panel';
 panel.innerHTML='<h2>02 · HELIX ECONOMY</h2><p>Inteligencia económica mundial</p><div><button type="button" data-economy-toggle>ECONOMY: comprobando</button><button type="button" data-economy-collect disabled>Actualizar fuentes</button></div><div data-economy-news><h3>ECONOMY / HELIX APP · NOTICIAS</h3><p>Cargando titulares conservados...</p></div><p data-economy-status role="status"></p><section data-economy-fx></section><details><summary>Fuentes y disponibilidad</summary><div data-economy-sources></div></details><details><summary>Datos económicos y procedencia</summary><pre data-economy-data style="white-space:pre-wrap;max-height:420px;overflow:auto"></pre></details><p>Concepto y arquitectura: Laksen Merzoug.</p>';
 container.append(panel);const lights=mountStatusLights(panel,['economy','combined','market']);panel.prepend(lights.element);const q=s=>panel.querySelector(s),toggle=q('[data-economy-toggle]'),collect=q('[data-economy-collect]'),status=q('[data-economy-status]'),feed=q('[data-economy-news]');let busy=false;
 const show=()=>{
  const s=bridge.state;if(!s)return;
  toggle.disabled=false;toggle.textContent=s.config.enabled?'ECONOMY ON · apagar':'ECONOMY OFF · activar';toggle.setAttribute('aria-pressed',String(s.config.enabled));collect.disabled=busy||!s.config.enabled;
  status.textContent=(s.config.enabled?'Activo':'Apagado / histórico conservado')+' / '+s.counts.observations+' observaciones / última colecta: '+(s.lastRun?.finishedAt||'sin datos');
  const world=s.world.news?.length?s.world:(bridge.newsFeed||s.world);renderEconomyNews(feed,world,s.config.enabled);
  q('[data-economy-data]').textContent=JSON.stringify({memory:s.memoryPath,outputs:s.world.outputs,coverage:s.world.coverage,observations:s.world.observations},null,2);
  const fx=q('[data-economy-fx]');fx.replaceChildren();const rates=(s.world.observations||[]).filter(o=>o.category==='fx');if(rates.length){const title=document.createElement('h3');title.textContent='Divisas';fx.append(title);for(const o of rates){const row=document.createElement('p');row.insertAdjacentHTML('afterbegin',assetIdentityMarkup(o.metric));row.append(document.createTextNode(' · '+o.value+' · '+o.source+' · '+o.referencePeriod+(o.stale?' · HISTÓRICO':'')));fx.append(row);}}
  const sources=q('[data-economy-sources]');sources.replaceChildren();for(const d of s.lastRun?.diagnostics||[]){const p=document.createElement('p');p.textContent=d.connector+': '+d.status+' / '+d.observations+' datos'+(d.error?' / '+readableNewsText(d.error):'');sources.append(p)}
 };
 const run=fn=>async()=>{if(busy)return;busy=true;toggle.disabled=true;collect.disabled=true;try{await fn();show();refreshSystemStatus()}catch(e){status.textContent=e.message}finally{busy=false;toggle.disabled=!bridge.state;collect.disabled=!bridge.state?.config.enabled}};
 toggle.onclick=run(()=>bridge.configure(!bridge.state?.config.enabled));collect.onclick=run(()=>bridge.collect());
 const recoverFeed=async()=>{
  if(bridge.state?.world.news?.length)return;
  try{const response=await bridge.fetch(bridge.base+'/news',{signal:AbortSignal.timeout(40000)});if(!response.ok)throw Error();const data=await response.json();
   const news=(data.news||[]).filter(n=>/econom|market|inflaci|inflation|finance|finanz|bolsa|trade|banco|bank|stock|invers|tariff/i.test(n.title||'')).map(n=>({source:n.source||n.feedSource||'RSS',category:'news',region:n.feedCountry||'GLOBAL',metric:'headline',value:readableNewsText(n.title),referencePeriod:n.pubDate||new Date(n.publishedAt||n.seenAt||Date.now()).toISOString(),metadata:{url:n.link,domain:n.source,imageUrl:n.imageUrl||null,geoScope:'publisher-country'},stale:Date.now()-(n.publishedAt||n.seenAt||0)>172800000}));
   if(news.length){bridge.newsFeed={news,observations:news};if(!bridge.state?.world.news?.length){renderEconomyNews(feed,bridge.newsFeed,bridge.state?.config.enabled??true);bridge.dispatchEvent(new CustomEvent('helix:economy:world-state',{detail:{feedOnly:true}}))}}
  }catch{if(!feed.querySelector('.economy-news-card'))feed.lastElementChild.textContent='Esperando las fuentes. El histórico permanece guardado.'}
 };
 if(bridge.state)show();bridge.refresh().then(show).catch(e=>{status.textContent='Economy pendiente de respuesta: '+e.message});recoverFeed();
 const timer=setInterval(()=>{if(!busy)bridge.refresh().then(show).catch(e=>{status.textContent='Reintentando Economy: '+e.message})},15000);
 return {bridge,element:panel,destroy(){lights.destroy();clearInterval(timer);panel.remove()}};
}