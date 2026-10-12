const esc=value=>String(value??'—').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=value=>Number.isFinite(value)?value:null;
const usd=value=>num(value)===null?'NO MEDIDO':new Intl.NumberFormat('es-ES',{style:'currency',currency:'USD',maximumFractionDigits:3}).format(value);
const pct=value=>num(value)===null?'PENDIENTE':value.toFixed(2)+'%';
export function equityChart(points,label){
 const valid=(points||[]).filter(p=>Array.isArray(p)&&Number.isFinite(p[0])&&Number.isFinite(p[1]));
 if(valid.length<2)return '<p>Sin curva de patrimonio disponible.</p>';
 const low=Math.min(100,...valid.map(p=>p[1])),high=Math.max(100,...valid.map(p=>p[1])),range=Math.max(high-low,.01),start=valid[0][0],duration=Math.max(1,valid.at(-1)[0]-start);
 const y=v=>150-(v-low)/range*120,line=valid.map(([t,v])=>`${20+(t-start)/duration*460},${y(v)}`).join(' ');
 return `<svg viewBox="0 0 500 175" role="img" aria-label="Patrimonio simulado ${esc(label)}"><line x1="20" x2="480" y1="${y(100)}" y2="${y(100)}" class="btc-chart-baseline"/><polyline points="${line}" class="btc-chart-line"/><text x="20" y="170">${usd(low)}</text><text x="350" y="170">${usd(high)}</text></svg>`;
}
export function btcResearchMarkup(report){
 if(!report||report.owner!=='SEVENBEE'||report.asset!=='BTC/USD'||report.mode!=='PAPER_RESEARCH'||!Array.isArray(report.results))throw Error('Informe BTC incompatible');
 const tools=(report.tools||[]).map(t=>`<li><strong>${esc(t.name)}</strong><span>${esc(({INSTALLED:'INSTALADO',ADAPTED:'ADAPTADO',BLOCKED_WINDOWS:'PENDIENTE EN WINDOWS',NOT_INSTALLED:'PENDIENTE'})[t.status]||t.status)}</span><small>${esc(t.role)}</small></li>`).join('');
 const cards=report.results.map(r=>`<article class="btc-research-card"><header><h4>${esc(r.name)}</h4><span class="btc-research-badge ${r.netUsd<0?'negative':''}">${r.netUsd<0?'RESULTADO NEGATIVO':'EXPERIMENTAL'}</span></header><strong class="btc-research-net ${r.netUsd<0?'negative':''}">${usd(r.netUsd)}</strong><p>Resultado neto · ${esc(r.trades)} operaciones</p>${equityChart(r.equity,r.name)}<dl><dt>Movimiento bruto</dt><dd>${usd(r.grossUsd)}</dd><dt>Comisiones</dt><dd>${usd(r.feesUsd)}</dd><dt>Spread / slippage</dt><dd>${usd(r.spreadCostUsd)} / ${usd(r.slippageCostUsd)}</dd><dt>Drawdown</dt><dd>${pct(r.drawdownPct)}</dd><dt>Saldo final simulado</dt><dd>${usd(r.finalBalanceUsd)}</dd><dt>Movimiento BTC</dt><dd>${pct(r.marketChangePct)}</dd></dl><details><summary>Riesgo y procedencia</summary><p>Bootstrap diario: ${esc(r.bootstrap?.scenarios)} escenarios sobre ${esc(r.bootstrap?.days)} días. Percentiles 5 / 50 / 95: ${pct(r.bootstrap?.p05Pct)} / ${pct(r.bootstrap?.p50Pct)} / ${pct(r.bootstrap?.p95Pct)}. Sin validación independiente.</p><p>Motor ${esc(report.engine)} · ${r.source?`<a href="https://github.com/hummingbot/hummingbot/tree/${esc(report.source?.commit)}" target="_blank" rel="noopener noreferrer">Hummingbot · fuente fijada</a>`:'Referencia SMA 10/20'}</p></details></article>`).join('');
 const capture=report.capture?.latest;
 const book=capture?`<details><summary>Libro BTC observado · ${esc(capture.receivedAt)}</summary><p>Bid ${usd(capture.bid)} · ask ${usd(capture.ask)} · spread ${num(capture.spreadBps)===null?'NO MEDIDO':capture.spreadBps.toFixed(5)+' bps'} · liquidez ${usd(capture.liquidityNotional)}. Captura puntual ${esc(capture.provider)}; no representa costes históricos ni una cotización en directo.</p></details>`:'';
 const audit=(report.lookahead||[]).map(a=>`<li>${esc(a.strategy)}: ${a.has_bias==='False'?'sin uso de datos futuros detectado':'revisar resultado'} en ${esc(a.total_signals)} señales examinadas.</li>`).join('');
 return `<p>Comparación BTC/USD para 7Bee · ${esc(report.range?.start)} → ${esc(report.range?.end)} · ${usd(report.initialCashUsd)} simulados por estrategia.</p><p>Comisión por lado: ${pct((report.results[0]?.feeRatePerSide??NaN)*100)}. Actualizado: ${esc(report.generatedAt)}.</p><div class="btc-research-grid">${cards}</div>${book}<details><summary>Herramientas y limitaciones</summary><ul class="btc-research-tools">${tools}</ul>${audit?'<ul>'+audit+'</ul>':''}<ul>${(report.limitations||[]).map(t=>`<li>${esc(t)}</li>`).join('')}</ul></details>`;
}
export function mountBtcResearchPanel(parent,{fetchImpl=globalThis.fetch}={}){
 const element=document.createElement('section');element.className='btc-research-panel';element.setAttribute('aria-label','Investigación BTC de 7Bee');
 element.innerHTML='<header><div><h3>7BEE · LABORATORIO BTC</h3><p>Señales spot · evaluación PAPER independiente</p></div><button type="button" data-btc-refresh>Actualizar</button></header><p data-btc-live role="status">Estado operativo pendiente.</p><p data-btc-error role="status"></p><div data-btc-report><p>Abre el laboratorio para cargar la comparación.</p></div>';
 parent.append(element);const content=element.querySelector('[data-btc-report]'),error=element.querySelector('[data-btc-error]'),live=element.querySelector('[data-btc-live]');
 let signature=null,pending=false,destroyed=false,abort=null;const stats={requests:0,commits:0};
 const render=report=>{const next=JSON.stringify(report);if(next===signature)return false;const html=btcResearchMarkup(report);signature=next;content.innerHTML=html;stats.commits++;return true;};
 async function refresh(){
  if(pending||destroyed)return;pending=true;abort=new AbortController();const timer=setTimeout(()=>abort?.abort(),12000);element.querySelector('button').disabled=true;error.textContent='';
  await Promise.allSettled([
   (async()=>{try{stats.requests++;const response=await fetchImpl('/research/btc-report.json',{cache:'no-cache',signal:abort.signal});if(!response.ok)throw Error('Informe HTTP '+response.status);const report=await response.json();if(!destroyed)render(report);}catch(e){if(!destroyed)error.textContent='Informe no disponible: '+e.message;}})(),
   (async()=>{try{const response=await fetchImpl('http://127.0.0.1:3001/sevenbee/paper',{signal:abort.signal});if(!response.ok)throw Error('HTTP '+response.status);const state=await response.json();if(destroyed)return;const reasons=[...new Set((state.bees||[]).map(b=>b.reason))];live.textContent=`7Bee ${state.mode||'DESCONOCIDO'} · ${state.running?'ACTIVO':'PAUSADO'} · ${state.market?.price>0?'BTC '+usd(state.market.price):'Cotización pendiente'} · ${reasons.join(' / ')||'Analizando datos'}. Cuenta operativa separada del backtest.`;}catch(e){if(!destroyed)live.textContent='7Bee: estado operativo no disponible · '+e.message;}})()
  ]);clearTimeout(timer);pending=false;if(!destroyed)element.querySelector('button').disabled=false;
 }
 element.querySelector('button').onclick=refresh;
 return {element,refresh,render,stats,destroy(){destroyed=true;abort?.abort();element.remove();}};
}
