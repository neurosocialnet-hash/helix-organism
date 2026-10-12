const esc=v=>String(v??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const key=r=>r.financeEventKey||r.event_key||(r.executionId?'PAPER:'+r.executionId:null);
export function paperSessionOrderChart(symbol,orders,{anchorId=null,history=[]}={}){
 const recorded=orders.filter(row=>row.symbol===symbol&&row.mode==='PAPER'&&row.realMoney===false&&['BUY','SELL'].includes(row.side)&&Number(row.quantity)>0&&Number(row.price)>0&&Number.isFinite(Date.parse(row.at))).sort((a,b)=>Date.parse(a.at)-Date.parse(b.at));
 const entry=anchorId?recorded.find(row=>row.id===anchorId):recorded.filter(row=>row.side==='BUY').at(-1);
 if(!entry)return '<p>Sin entrada PAPER registrada para esta posición.</p>';
 const trades=recorded.map((row,index)=>({id:index,event_key:'SESSION:'+row.id,asset:row.symbol,paper_or_live:'PAPER',event_type:row.side,quantity:row.quantity,entry_price:row.side==='BUY'?row.price:null,exit_price:row.side==='SELL'?row.price:null,timestamp:row.at}));
 return paperOperationChart({asset:symbol,financeEventKey:'SESSION:'+entry.id},{finance:{state:{ledgerTrades:trades}},bee:{technical:{history:{[symbol]:history}}}},{sourceLabel:'OJO DE ÁGUILA · órdenes simuladas de su sesión propia. Sin escrituras en HELIX.'});
}
export function paperOperationEpisode(item,snapshot={}){
 const finance=snapshot.finance?.state||{},payloads=new Map((finance.executions||[]).map(r=>[key(r),r]));
 const trades=(finance.ledgerTrades||[]).filter(r=>r.paper_or_live==='PAPER'&&r.asset===item.asset&&['BUY','SELL'].includes(r.event_type)&&Number(r.quantity)>0).sort((a,b)=>Number(a.id)-Number(b.id));
 const episodes=[];let current=null,quantity=0;
 for(const row of trades){
  const payload=payloads.get(row.event_key),trade={...row,side:row.event_type,time:Number(payload?.quoteTime)||Date.parse(row.timestamp),price:Number(row.event_type==='BUY'?row.entry_price:row.exit_price),payload};
  if(row.event_type==='BUY'){
   if(!current){current={entries:[],exits:[],closed:false,completeHistory:true};quantity=0;}
   current.entries.push(trade);quantity+=Number(row.quantity);
  }else{
   if(!current){current={entries:[],exits:[],closed:false,completeHistory:false};quantity=Number(row.quantity);}
   current.exits.push(trade);quantity-=Number(row.quantity);
  }
  if(quantity<=1e-12){current.closed=true;episodes.push(current);current=null;quantity=0;}
 }
 if(current)episodes.push(current);
 const episode=episodes.find(e=>[...e.entries,...e.exits].some(r=>r.event_key===key(item)));
 if(!episode)return {entries:[],exits:[],points:[],closed:false,completeHistory:false,net:null,reason:'NO_VERIFIED_ENTRY_EXIT_LINK'};
 const start=episode.entries[0]?.time??episode.exits[0]?.time;
 const end=episode.closed?episode.exits.at(-1)?.time:Infinity;
 const series=snapshot.bee?.technical?.history?.[item.asset]||[];
 const events=[...episode.entries,...episode.exits];
 const prices=[...series.map(p=>({time:Number(p.time),price:Number(p.close)})),...events.flatMap(r=>(r.payload?.pricePath||[]).map(p=>({time:Number(p.time),price:Number(p.price)}))),...events.map(r=>({time:r.time,price:r.price}))].filter(p=>Number.isFinite(p.time)&&p.price>0&&p.time>=start&&p.time<=end);
 const unique=new Map(prices.map(p=>[p.time,p]));
 const points=[...unique.values()].sort((a,b)=>a.time-b.time);
 const net=episode.closed&&episode.completeHistory&&episode.exits.every(r=>Number.isFinite(r.realized_pnl))?episode.exits.reduce((n,r)=>n+r.realized_pnl,0):null;
 return {...episode,points,net,reason:episode.closed?'FINANCE_CONFIRMED_CLOSURE':'OPEN_POSITION'};
}
export function paperOperationChart(item,snapshot,{sourceLabel='Modelo PAPER; valoración FX no verificada.'}={}){
 const e=paperOperationEpisode(item,snapshot),events=[...e.entries,...e.exits];
 if(!events.length)return '<section data-paper-operation-chart><h3>ENTRADA / SALIDA</h3><p>Sin datos contables suficientes para enlazar esta operación.</p></section>';
 const points=e.points,values=points.map(p=>p.price),low=Math.min(...values),high=Math.max(...values),range=Math.max(high-low,Math.abs(low)*.00001),first=points[0]?.time||0,last=points.at(-1)?.time||first+1;
 const x=t=>64+(t-first)/Math.max(1,last-first)*752,y=p=>238-(p-low)/range*166;
 const poly=points.map(p=>`${x(p.time).toFixed(2)},${y(p.price).toFixed(2)}`).join(' ');
 const markers=events.map(r=>{const px=x(r.time),py=y(r.price),buy=r.side==='BUY',color=buy?'#39ff8a':'#ff526d';return `<g data-operation-marker="${r.side}"><line x1="${px}" y1="48" x2="${px}" y2="248" stroke="${color}" stroke-dasharray="4 5" opacity=".5"/><circle cx="${px}" cy="${py}" r="6" fill="${color}"/><text x="${Math.min(742,Math.max(68,px))}" y="${buy?32:276}" fill="${color}" font-size="17">${buy?'ENTRADA':'SALIDA'} ${r.price.toFixed(2)}</text><title>${esc(r.side+' '+r.timestamp+' · '+r.quantity+' '+item.asset)}</title></g>`;}).join('');
 const row=r=>`${r.side==='BUY'?'Entrada':'Salida'}: ${r.price.toFixed(2)} · ${esc(new Date(r.time).toLocaleString())}`;
 return `<section data-paper-operation-chart style="border:1px solid #29dfc655;border-radius:12px;padding:16px;background:#020a0d"><h3 style="color:#5fffe1">${esc(item.asset)} · GRÁFICA DE ENTRADA Y SALIDA</h3><svg viewBox="0 0 880 300" role="img" aria-label="Cotizaciones registradas, entrada y salida de ${esc(item.asset)}" style="width:100%;min-height:230px;filter:drop-shadow(0 0 4px #29dfc633)"><line x1="64" y1="248" x2="830" y2="248" stroke="#426370"/><text x="4" y="76" fill="#d8f8ff" font-size="14">${high.toFixed(2)}</text><text x="4" y="238" fill="#d8f8ff" font-size="14">${low.toFixed(2)}</text><polyline points="${poly}" fill="none" stroke="#5cf5ff" stroke-width="2.5"/>${markers}</svg><p style="color:#39ff8a">${e.entries.map(row).join('<br>')||'Entrada fuera del historial disponible'}</p><p style="color:#ff7288">${e.exits.map(row).join('<br>')||'Salida pendiente · posición abierta'}</p><strong style="color:${e.net==null?'#ffcc55':e.net>=0?'#39ff8a':'#ff526d'}">${e.net==null?'Resultado neto cerrado pendiente':'NETO CONFIRMADO: '+(e.net>=0?'+':'')+e.net.toFixed(8)+' · '+(e.net<0?'PÉRDIDA':e.net>0?'GANANCIA':'SIN VARIACIÓN')}</strong><p style="font-size:13px;color:#a6bdc5">${points.length} cotizaciones registradas. ${points.length<=2?'Solo se conservan los extremos; no hay trayectoria intermedia.':''} ${esc(sourceLabel)}</p></section>`;
}
