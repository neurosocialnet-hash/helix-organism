import {assetIdentityMarkup} from '../../plugins/eagle-eye/ui/assetIdentity.js';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const numeric=value=>typeof value==='number'&&Number.isFinite(value)?value:null;
export function newsMarketRecords(event={},market={},resources=[]){
 const entries=Object.entries(market.assets||{}),seen=new Set(),rows=[];
 for(const symbol of event.assets||[]){const key=String(symbol).toUpperCase();if(seen.has(key))continue;seen.add(key);
  const resource=resources.find(r=>String(r.symbol||'').toUpperCase()===key),quote=entries.find(([name])=>name.toUpperCase()===key)?.[1];
  const data=rows.length===0&&event.marketData?event.marketData:resource||quote;
  if(data)rows.push({symbol:key,...data});
 }
 return rows.slice(0,8);
}
export function newsMarketMarkup(event,market,resources){
 const rows=newsMarketRecords(event,market,resources);
 return '<section class="news-market-section"><h3>DATOS DE MERCADO</h3><div class="news-market-grid">'+(rows.map(row=>{
  const price=numeric(row.price),change=numeric(row.change),flow=numeric(row.capitalFlow),concentration=numeric(row.concentration);
  return '<article class="news-market-card"><header>'+assetIdentityMarkup(row.symbol)+'</header><dl><dt>Precio'+(row.currency?' '+esc(row.currency):'')+'</dt><dd>'+(price===null?'Sin dato':price.toLocaleString('es-ES',{maximumFractionDigits:4}))+'</dd><dt>Variación</dt><dd>'+(change===null?'Sin dato':(change>=0?'+':'')+change.toFixed(3)+'%')+'</dd>'+(row.category?'<dt>Categoría</dt><dd>'+esc(row.category)+'</dd>':'')+(flow!==null?'<dt>Flujo de capital</dt><dd>'+flow.toExponential(4)+'</dd>':'')+(concentration!==null?'<dt>Concentración</dt><dd>'+(concentration*100).toFixed(2)+'%</dd>':'')+'</dl><small>'+esc(row.provider||row.source||event.source||'Fuente sin identificar')+(row.quoteTime?' · '+esc(row.quoteTime):'')+'</small></article>';
 }).join('')||'<p>No hay cotizaciones asociadas disponibles para esta noticia.</p>')+'</div></section>';
}
