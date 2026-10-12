export const STATUS_LABELS={helix:'V8 API',gamedevs:'GAME-DEVS',economy:'ECONOMY',rct:'RCT',combined:'DEV + ECONOMY',paperLearning:'PAPER > LEARNING',market:'MARKET',news:'NEWS',memory:'V8 MEMORY',learning:'LEARNING',finance:'FINANCE',universalMemory:'UNIVERSAL / E',supermemory:'SUPERMEMORY / C',consolidation:'CONSOLIDACION',sevenbee:'7BEE',eagleeye:'OJO DE AGUILA',sevenbeeMemory:'7BEE MEMORY',vfb:'VFB',cryptoPublic:'CRYPTO PUBLIC',cryptoPrivate:'CRYPTO PRIVATE',paper:'PAPER',live:'LIVE',broker:'BROKER'};
export function deriveStatus(data,now=Date.now()){
 const {health,resources,seven,fusion,admin,game,economy,topology,eagle}=data,s={},put=(id,state,detail)=>s[id]={state,detail},enabled=(id,value)=>put(id,value?'on':'off',value?'ON':'OFF');
 for(const id of Object.keys(STATUS_LABELS))put(id,'connecting','SIN RESPUESTA / REINTENTO');
 if(health)enabled('helix',health.status==='ok');
 if(resources){enabled('memory',resources.memory?.available);enabled('finance',resources.finance?.available);}
 if(topology){
  for(const [id,role] of [['universalMemory','universal'],['supermemory','aerospace']])put(id,topology.online?.[role]?'on':'off',topology.online?.[role]?'ALMACEN DISPONIBLE':'MEMORIA NO DISPONIBLE');
  const study=topology.studyStatus,at=Date.parse(study?.time),fresh=Number.isFinite(at)&&now-at>=0&&now-at<900000;
  put('consolidation',study?.status==='PASS'&&fresh?'on':study?.status==='ERROR'?'error':'idle',study?.status==='PASS'&&fresh?'D > E > C / '+Number(study.universalInserted||0)+' UNIVERSAL / '+Number(study.aerospaceInserted||0)+' SUPERMEMORY':'ESPERANDO CICLO / '+(study?.status||'SIN INFORME'));
 }
 if(seven){put('sevenbee',seven.connected?(seven.running?'on':'idle'):'off',seven.connected?(seven.running?'ON / RUN':'ON / IDLE'):'OFF');enabled('sevenbeeMemory',seven.localMemoryConnected);put('cryptoPublic',seven.cryptoPublic==='ON'?'on':seven.cryptoPublic==='IDLE'?'idle':'off',seven.cryptoPublic||'OFF');put('cryptoPrivate',seven.cryptoPrivateConnected?'on':'off',seven.cryptoPrivateConnected?'ON / READ ONLY':'OFF');}
 if(seven&&typeof seven.vfbConnected==='boolean')enabled('vfb',seven.vfbConnected);else if(fusion)enabled('vfb',fusion.connected);
 if(game){enabled('gamedevs',game.config.gameDevsEnabled);enabled('rct',game.config.rctEnabled&&game.config.engine!=='NONE');put('paperLearning',!game.config.gameDevsEnabled?'off':!game.paperSync?.connected||game.paperSync?.error?'error':game.paperSync?.waiting?.length?'idle':'on',!game.config.gameDevsEnabled?'OFF':!game.paperSync?.connected||game.paperSync?.error?'ERROR':game.paperSync?.waiting?.length?'WAIT RESULT':'CONNECTED');}
 if(economy){const bad=economy.lastRun?.diagnostics?.some(d=>d.status!=='OK'),fresh=economy.world?.observations?.some(o=>!o.stale);put('economy',!economy.config.enabled?'off':economy.error?'error':economy.collecting?'connecting':bad||!fresh?'idle':'on',!economy.config.enabled?'OFF':economy.error?'ERROR / '+economy.error:economy.collecting?'COLLECTING':bad||!fresh?'ON / PARCIAL':'ON');}
 if(game&&economy)put('combined',!game.config.useEconomy?'off':game.config.gameDevsEnabled&&economy.config.enabled&&!economy.error?'on':'idle',!game.config.useEconomy?'OFF':economy.error?'WAIT ECONOMY / '+economy.error:game.config.gameDevsEnabled&&economy.config.enabled?'ON':'WAIT PLUGINS');
 if(admin){const a=admin.services||{},t=typeof a.marketLastGoodAt==='number'?a.marketLastGoodAt:Date.parse(a.marketLastGoodAt);put('market',t&&now-t<=300000?'on':'idle',t&&now-t<=300000?'FRESH':'WAIT / STALE');put('news',a.newsItems>0?'on':'idle',a.newsItems>0?`${a.newsItems} ITEMS`:'WAIT DATA');enabled('learning',a.persistentLearning);put('paper',a.automaticPaperTrading?'on':'off',a.automaticPaperTrading?'AVAILABLE / '+(a.operatingMode||'WAIT'):'OFF');put('live',a.executionLocked?'locked':'on',a.executionLocked?'LOCKED':'ENABLED');put('broker',a.trading212?.configured?'idle':'off',a.trading212?.configured?'CONFIGURED / '+a.trading212.environment:'OFF / NO CONFIG');}
 if(eagle)put("eagleeye",eagle.status==="PASS"?"on":"error",eagle.status==="PASS"?"CONNECTED / INDEPENDENT SESSION":"HEALTH ERROR");
 const timingKeys={gamedevs:"game",economy:"economy",sevenbee:"seven",eagleeye:"eagle"};for(const [id,key] of Object.entries(timingKeys)){const timing=data.timings?.[key];if(timing){s[id].requestLatencyMs=timing.durationMs;s[id].checkedAt=timing.checkedAt;s[id].sample=data[key]||null;}}
 return s;
}
const routes={health:'health',resources:'resources/status',seven:'sevenbee/status',fusion:'vfb/fusion/status',admin:'admin/status',game:'plugins/game-devs/state',economy:'plugins/economy/state',topology:'memory/topology',eagle:'http://127.0.0.1:8789/api/health'};
let running=false,timer=null,statusData={};const listeners=new Set();let current=Object.fromEntries(Object.keys(STATUS_LABELS).map(id=>[id,{state:'connecting',detail:'CONNECTING'}]));
export async function refreshSystemStatus(){
 if(running)return;running=true;const data={...statusData,timings:{...(statusData.timings||{})}};
 const publish=()=>{statusData={...data};current=deriveStatus(data);for(const fn of listeners)fn(current)};
 try{await Promise.all(Object.entries(routes).map(async([key,path])=>{
  const started=performance.now();
  try{const timeout=['game','economy'].includes(key)?65000:7000;const r=await fetch(path.startsWith('http')?path:'http://127.0.0.1:3001/'+path,{signal:AbortSignal.timeout(timeout)});if(!r.ok)throw Error(String(r.status));data[key]=await r.json();}
  catch{data[key]=null;}
  data.timings[key]={durationMs:performance.now()-started,checkedAt:Date.now()};publish();
 }));}finally{running=false;}
}
export function watchSystemStatus(fn){listeners.add(fn);fn(current);if(!timer){refreshSystemStatus();timer=setInterval(refreshSystemStatus,10000);}return()=>{listeners.delete(fn);if(!listeners.size){clearInterval(timer);timer=null;}};}
export function mountStatusLights(container,ids=Object.keys(STATUS_LABELS)){
 const bar=document.createElement('div');bar.className='helix-status-lights';bar.setAttribute('aria-label','Estado real de conexiones');
 for(const id of ids){const badge=document.createElement('span');badge.className='helix-status-light';badge.dataset.connection=id;badge.innerHTML='<i aria-hidden="true"></i><b></b><small></small>';badge.querySelector('b').textContent=STATUS_LABELS[id];bar.append(badge);}
 container.append(bar);const unwatch=watchSystemStatus(status=>{for(const node of bar.children){const s=status[node.dataset.connection];node.dataset.state=s.state;node.querySelector('small').textContent=s.detail;node.title=STATUS_LABELS[node.dataset.connection]+': '+s.detail;}});return {element:bar,destroy(){unwatch();bar.remove();}};
}
export function mountConnectionConsole(){const console=document.createElement('details');console.className='helix-connection-console';const summary=document.createElement('summary');summary.textContent='CONEXIONES / ON - OFF';console.append(summary);const legend=document.createElement('p');legend.textContent='Verde: ON confirmado | Gris: OFF | Ambar: espera/parcial | Rojo: error | Azul: bloqueo';console.append(legend);document.body.append(console);const dock=()=>{const grid=document.querySelector('.grid-deck-launcher');if(!grid)return;const rect=grid.getBoundingClientRect();console.style.left=(rect.right+8)+'px';console.style.top=rect.top+'px';console.style.right='auto';console.style.bottom='auto';console.style.zIndex='24000'};requestAnimationFrame(dock);addEventListener('resize',dock);console.addEventListener('toggle',()=>{summary.setAttribute('aria-expanded',String(console.open));dock()});summary.setAttribute('aria-expanded','false');mountStatusLights(console);return console;}
