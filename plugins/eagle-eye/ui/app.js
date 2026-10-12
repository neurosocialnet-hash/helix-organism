import {assetIdentityMarkup} from './assetIdentity.js';
import {renderSignalTiles,renderPaperTiles,applyTileDensity} from './cards.js';

const q=id=>document.getElementById(id),esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let state=null,initialized=false,busy=false,dirty=false;
async function request(route,body,method='POST'){
 const response=await fetch('/api/'+route,body===undefined?{}:{method,headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
 const data=await response.json();if(!response.ok)throw Error(data.error||'Servicio no disponible');return data;
}
function show(s){
 state=s;q('health').textContent=s.memory.persistent?'ERROR DE AISLAMIENTO':'ONLINE / RAM / AISLADO';
 q('status').textContent=s.scanning?'ANALIZANDO...':s.lastRun?'Último análisis: '+s.lastRun.status:'Preparado para analizar';q('scan').disabled=s.scanning||!s.config.enabled;
 if(!initialized||!dirty){q('enabled').checked=s.config.enabled;q('autoPaper').checked=s.config.autoPaper;q('symbols').value=s.config.symbols.join(', ');q('minScore').value=s.config.minScore;initialized=true}
 const longTerm=s.entryPolicy?.horizon==='LONG_TERM';const activeSymbols=longTerm?[...new Set([...(s.devResearch?.entries||[]).map(entry=>entry.asset),...Object.keys(s.paper.positions||{}).filter(symbol=>s.paper.positions[symbol]>0)])]:s.config.symbols;if(longTerm){q('symbols').value=activeSymbols.join(', ');q('symbols').disabled=true;}const resources=s.resources||{};q('resourceDirectiveStatus').textContent='Recursos de solo lectura / Helix: '+(resources.helixCatalog||0)+' estrategias / BTC-7Bee: '+(resources.btcStrategies||0)+' / memoria: '+(resources.memoryAvailable?'disponible':'comprobando')+' / sin escrituras externas';
 if(longTerm)q('resourceDirectiveStatus').textContent='OJO · LARGO PLAZO / velas diarias / '+(s.devResearch?.entries||[]).length+' experimentos Dev concluidos / nuevas entradas requieren tendencia 20/50 / posiciones anteriores conservadas';q('experimentTiles').className='eagle-tile-grid';q('experimentTiles').innerHTML=(s.experiments||[]).map((x,i)=>'<article class="eagle-tile" data-side="'+esc(x.side)+'"><header><b class="tile-number">'+String(i+1).padStart(2,'0')+'</b><strong>'+assetIdentityMarkup(x.symbol)+'</strong></header><b class="tile-action">'+esc(x.side)+' / EXPERIMENTO</b><small>'+esc(x.directive?.reason||'DIRECTIVA ORIGINAL')+'</small><small>Helix '+(x.directive?.helixEntry||0)+' / BTC '+(x.directive?.btcEntry||0)+' / memoria '+(x.directive?.memoryEvidence||0)+'</small><small>'+esc(x.at||'SIN FECHA')+'</small><pre class="eagle-experiment-details">'+esc(JSON.stringify({interval:x.directive?.interval??null,strategies:x.directive?.helix??null},null,2))+'</pre><small>Cuenta OJO / PAPER / RAM</small></article>').join('')||'<p>El análisis producirá experimentos propios con los recursos consultados.</p>';
 const realSelected=q('realAsset').value;q('realAsset').replaceChildren(...s.config.symbols.map(v=>new Option(v,v)));if(s.config.symbols.includes(realSelected))q('realAsset').value=realSelected;
 applyTileDensity(q('experimentTiles'),(s.experiments||[]).length);
 q('rctPaperState').textContent='PAPER '+(s.config.enabled?'DISPONIBLE':'DESACTIVADO')+' / BUY + SELL / saldo virtual USD '+s.paper.cash.toFixed(2)+' / '+s.paper.orders.length+' simulaciones';
 q('rctRealState').textContent='Órdenes reales enviadas: '+s.real.ordersSent+' / preparación manual / sin ejecución automática';
 const selected=q('asset').value;q('asset').replaceChildren(...activeSymbols.map(v=>new Option(v,v)));if(activeSymbols.includes(selected))q('asset').value=selected;
 const performance=s.performance||{},money=v=>Number.isFinite(v)?v.toFixed(2):'ESPERANDO';
 q('metrics').innerHTML=[['SALDO PAPER USD',s.paper.cash],['PATRIMONIO USD',performance.equity],['RESULTADO TOTAL USD',performance.totalPnl],['REALIZADO USD',performance.realizedPnl],['NO REALIZADO USD',performance.unrealizedPnl],['COMISIONES USD',performance.totalFees],['SEÑALES',s.counts.signals],['SIMULACIONES',s.paper.orders.length]].map(([label,value])=>'<article><span>'+esc(label)+'</span><strong class="'+(Number.isFinite(value)?value<0?'negative':value>0?'positive':'':'')+'">'+(label==='SEÑALES'||label==='SIMULACIONES'?value:money(value))+'</strong></article>').join('');
 q('paperPerformanceStatus').textContent='Valoración: '+(performance.status==='FRESH'?'cotizaciones recientes':'esperando cotizaciones recientes')+' / Resultado neto de comisiones / cuenta propia OJO / PAPER';

 q('telegramState').textContent=s.channel.connected?'Bot conectado'+(s.channel.destinationVerified?' / destino verificado':' / destino pendiente'):s.channel.configured?'Claves disponibles / pendiente de comprobación':'Sin claves / configura el bot y destino';
 renderSignalTiles(q('signals'),s.signals,{configured:s.channel.configured,onSend:id=>run(()=>request('signals/'+id+'/send',{}))});
 renderPaperTiles(q('paperOrderCards'),s.paper.orders);
 q('paperPositions').textContent='Posiciones propias: '+(Object.entries(s.paper.positions).filter(([,v])=>v>0).map(([k,v])=>k+' '+v.toFixed(6)).join(' / ')||'ninguna');
 q('diagnostics').innerHTML=(s.lastRun?.diagnostics||[]).map(d=>'<p>'+esc(d.symbol)+' / '+esc(d.status)+(d.error?' / '+esc(d.error):'')+'</p>').join('')||'<p>Aún no se han consultado fuentes.</p>';
 q('positions').textContent='Posiciones: '+(Object.entries(s.paper.positions).filter(([,v])=>v>0).map(([k,v])=>k+' '+v.toFixed(6)).join(' · ')||'ninguna');
 q('orders').innerHTML=s.paper.orders.map(o=>'<tr><td>'+esc(o.at)+'</td><td>'+assetIdentityMarkup(o.symbol)+'</td><td>'+esc(o.side)+'</td><td>'+o.quantity.toFixed(6)+'</td><td>'+o.price.toFixed(4)+'</td><td>'+o.fee.toFixed(4)+'</td><td>'+esc(o.status)+'</td></tr>').join('')||'<tr><td colspan="7">Sin operaciones simuladas en esta sesión.</td></tr>';
}
async function run(fn){if(busy)return;busy=true;q('message').textContent='';try{const data=await fn();if(data.config)show(data);else show(await request('state'));}catch(e){q('message').textContent=e.message}finally{busy=false}}
q('scan').onclick=()=>run(()=>request('scan',{}));
q('save').onclick=()=>run(async()=>{const s=await request('config',{...state.config,enabled:q('enabled').checked,autoPaper:q('autoPaper').checked,autoSend:false,symbols:state.entryPolicy?.horizon==='LONG_TERM'?state.config.symbols:q('symbols').value.split(/[\s,;]+/).filter(Boolean).map(s=>s.toUpperCase()),minScore:Number(q('minScore').value)},'PUT');dirty=false;return s});
for(const id of ['enabled','autoPaper','symbols','minScore'])q(id).oninput=()=>{dirty=true};
q('testTelegram').onclick=()=>run(()=>request('telegram/test',{}));
q('saveTelegram').onclick=()=>run(async()=>{const s=await request('telegram',{botToken:q('token').value.trim(),chatId:q('chat').value.trim()},'PUT');q('token').value='';q('chat').value='';return s});
q('orderForm').onsubmit=e=>{e.preventDefault();run(()=>request('paper/order',{symbol:q('asset').value,side:q('side').value,quantity:Number(q('quantity').value)}))};
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{document.querySelectorAll('[data-mode]').forEach(x=>x.classList.toggle('active',x===b));q('paperPanel').hidden=b.dataset.mode!=='PAPER';q('realPanel').hidden=b.dataset.mode!=='REAL'});
run(()=>request('state'));setInterval(()=>{if(!busy)request('state').then(show).catch(e=>{q('health').textContent='SIN CONEXIÓN';q('message').textContent=e.message})},5000);

q('rctOrderMount').append(q('orderForm'));
const selectRct=mode=>{q('rctPaper').hidden=mode!=='PAPER';q('rctReal').hidden=mode!=='REAL';document.querySelectorAll('[data-rct-mode]').forEach(b=>b.classList.toggle('active',b.dataset.rctMode===mode))};
document.querySelectorAll('[data-rct-mode]').forEach(b=>b.onclick=()=>selectRct(b.dataset.rctMode));
document.querySelectorAll('[data-mode]').forEach(b=>b.addEventListener('click',()=>selectRct(b.dataset.mode)));
q('realDraftForm').onsubmit=e=>{
 e.preventDefault();const quantity=Number(q('realQuantity').value);if(!Number.isFinite(quantity)||quantity<=0)return;
 const asset=q('realAsset').value,side=q('realSide').value;const block=document.createElement('article');block.className='real-draft';
 const title=document.createElement('strong');title.textContent=side+' / '+asset+' / '+quantity;
 const status=document.createElement('p');status.textContent='BORRADOR PARA REVISIÓN / no enviado / requiere confirmación individual y broker conectado';
 block.append(title,status);q('realDraft').replaceChildren(block);
};

async function readConsolidatedMemory(){
 q('readConsolidatedMemory').disabled=true;
 try{const response=await fetch('http://127.0.0.1:8790/api/memory',{signal:AbortSignal.timeout(25000)});const data=await response.json();if(!response.ok)throw Error(data.error);
 q('consolidatedMemoryStatus').textContent='SOLO LECTURA / '+data.counts.source_records+' registros / '+data.counts.fused_knowledge+' síntesis / '+data.path;
 const target=q('consolidatedMemoryRecords');target.replaceChildren();for(const row of data.records){const item=document.createElement('p');item.textContent=row.source+' / '+row.domain+' / '+(row.summary||Object.entries(row.fields).map(([k,v])=>k+': '+v).join(' / ')||row.id);target.append(item)}
 }catch(e){q('consolidatedMemoryStatus').textContent=e.message}finally{q('readConsolidatedMemory').disabled=false}
}
q('readConsolidatedMemory').onclick=readConsolidatedMemory;readConsolidatedMemory();

// Embedded panel grows to document content; no account state is modified.
if(window.parent!==window){let previousHeight=0,pending=false;const publishHeight=()=>{pending=false;const height=Math.ceil(document.body.getBoundingClientRect().height);if(height===previousHeight)return;previousHeight=height;for(const origin of ['http://127.0.0.1:5173','http://localhost:5173'])window.parent.postMessage({type:'HELIX_EAGLE_UI_HEIGHT',height},origin);};new ResizeObserver(()=>{if(!pending){pending=true;requestAnimationFrame(publishHeight);}}).observe(document.body);publishHeight();}
