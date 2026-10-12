import {assetIconMarkup,assetIdentityMarkup} from './assetIdentity.js';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=(v,d=4)=>v!=null&&v!==''&&Number.isFinite(Number(v))?Number(v).toLocaleString('es-ES',{maximumFractionDigits:d}):'Sin dato';
export function applyTileDensity(container,count){
 const density=Math.min(1,Math.max(0,Math.log2(Math.max(1,count)/4)/4));
 container.dataset.tileCount=String(count);
 container.style.setProperty('--eagle-card-min',`${Math.round(280-density*130)}px`);
 container.style.setProperty('--eagle-card-padding',`${Math.round(16-density*8)}px`);
 container.style.setProperty('--eagle-card-gap',`${Math.round(14-density*8)}px`);
 container.style.setProperty('--eagle-card-font',`${13-density}px`);
}
export function renderSignalTiles(container,signals,{configured=false,onSend}={}){
 container.className='eagle-tile-grid';container.innerHTML=signals.map((x,i)=>'<article class="eagle-tile" data-side="'+esc(x.side)+'"><header><b class="tile-number">'+String(i+1).padStart(2,'0')+'</b><strong>'+assetIdentityMarkup(x.symbol)+'</strong></header><b class="tile-action">'+esc(x.side)+' / SEÑAL</b><dl><dt>Entrada</dt><dd>'+num(x.entry)+'</dd><dt>Stop</dt><dd>'+num(x.stop)+'</dd><dt>Objetivo</dt><dd>'+num(x.target)+'</dd><dt>RSI / Score</dt><dd>'+num(x.metrics?.rsi,2)+' / '+num(x.score,2)+'</dd></dl><small>Recursos / HELIX '+(x.directive?.helixEntry??0)+' / BTC '+(x.directive?.btcEntry??0)+' / memoria '+(x.directive?.memoryEvidence??0)+'</small><small>'+esc(x.source)+' / '+esc(x.marketDate)+'</small><button data-send="'+esc(x.id)+'" '+(!configured||!['PENDING','FAILED'].includes(x.delivery?.status)?'disabled':'')+'>Telegram</button><small>'+esc(x.delivery?.status||'PENDING')+'</small></article>').join('')||'<p class="tiles-empty">No hay señales confirmadas. Los cuadros aparecerán con el análisis de mercado.</p>';
 container.querySelectorAll('[data-send]').forEach(b=>b.onclick=()=>onSend?.(b.dataset.send));
}
export function renderPaperTiles(container,orders){
 applyTileDensity(container,orders.length);
 container.className='eagle-tile-grid eagle-paper-compact';container.innerHTML=orders.map((o,i)=>'<article class="eagle-tile" data-side="'+esc(o.side)+'"><header>'+assetIconMarkup(o.symbol)+'<strong>'+esc(o.symbol)+'</strong><b class="tile-number">'+String(i+1).padStart(2,'0')+'</b></header><b class="tile-action">'+esc(o.side)+' / PAPER</b><dl><dt>Cantidad</dt><dd>'+num(o.quantity,6)+'</dd><dt>Precio '+esc(o.currency||'USD')+'</dt><dd>'+num(o.price)+'</dd><dt>Comisión '+esc(o.currency||'USD')+'</dt><dd>'+num(o.fee)+'</dd></dl><small>'+esc(o.status)+' / SIMULACIÓN</small><small>'+esc(o.at)+'</small></article>').join('')||'<p class="tiles-empty">Sin operaciones simuladas en esta sesión. Las compras y ventas aparecerán debajo del saldo PAPER.</p>';
}
