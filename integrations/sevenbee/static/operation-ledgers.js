(()=>{
 const esc=value=>String(value??'—').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const number=(value,digits=6)=>value!=null&&Number.isFinite(Number(value))?Number(value).toFixed(digits):'—';
 function helixRows(state){
  const rows=new Map();
  for(const item of state.executions||[]){const id=item.financeEventKey||item.executionId||item.id;rows.set(String(id),{id,account:'HELIX_PAPER',ts:Number(item.quoteTime)/1000,instrument:item.asset,side:item.action,price:item.price,quantity:item.quantity,beeIds:item.beeIds||[],status:item.status||'FINANCE_RECORDED',monetaryPnl:item.monetaryPnl??null});}
  for(const item of state.ledgerTrades||[]){
   if(!['BUY','SELL'].includes(item.event_type)||!(item.quantity>0))continue;
   const id=item.event_key||item.id;if(rows.has(String(id)))continue;
   let beeIds=[];try{beeIds=JSON.parse(item.bee_ids_json||'[]');}catch{}
   rows.set(String(id),{id,account:'HELIX_PAPER',ts:Date.parse(item.timestamp)/1000,instrument:item.asset,side:item.event_type,price:item.event_type==='SELL'?item.exit_price:item.entry_price,quantity:item.quantity,beeIds,status:'FINANCE_RECORDED',monetaryPnl:item.event_type==='SELL'?item.realized_pnl:null});
  }
  return [...rows.values()].sort((a,b)=>b.ts-a.ts);
 }
 const section=document.createElement('section');section.id='sevenbee-operation-ledgers';section.innerHTML=`<h2>OPERACIONES PAPER · HISTORIAL</h2><p>7Bee y Helix conservan sus cuentas. Esta vista consulta las ejecuciones guardadas.</p><article class="card full"><h3>7BEE · CUENTA PROPIA</h3><p data-ledger-summary="seven">Conectando…</p><div class="operation-scroll" data-ledger-rows="seven"></div></article><article class="card full"><h3>HELIX · SOLO CONSULTA</h3><p data-ledger-summary="helix">Conectando…</p><div class="operation-scroll" data-ledger-rows="helix"></div></article>`;
 document.querySelector('.wrap').append(section);
 function table(rows){return `<table class="operation-ledger"><thead><tr><th>Fecha</th><th>Abeja responsable</th><th>Activo</th><th>Compra / venta</th><th>Precio</th><th>Cantidad</th><th>Resultado realizado</th><th>Estado</th></tr></thead><tbody>${rows.map(row=>{const side=['BUY','SELL'].includes(row.side)?row.side:'WAIT',date=Number.isFinite(row.ts)&&row.ts>0?new Date(row.ts*1000).toLocaleString():'—';return `<tr data-operation-id="${esc(row.id)}" data-account="${esc(row.account)}"><td>${esc(date)}</td><td>${esc(row.beeIds?.join(', ')||'Sin atribución guardada')}</td><td>${esc(row.instrument)}</td><td class="${side}">${esc(row.side)}</td><td>${number(row.price,4)}</td><td>${number(row.quantity,8)}</td><td class="${row.monetaryPnl==null?'':row.monetaryPnl>=0?'BUY':'SELL'}">${number(row.monetaryPnl,8)}</td><td>${esc(row.status)}</td></tr>`}).join('')||'<tr><td colspan="8">Sin ejecuciones guardadas.</td></tr>'}</tbody></table>`;}
 async function read(name,url){
  const summary=section.querySelector(`[data-ledger-summary="${name}"]`),content=section.querySelector(`[data-ledger-rows="${name}"]`);
  try{
   const response=await fetch(url,{signal:AbortSignal.timeout(name==='seven'?15000:45000)});if(!response.ok)throw Error('HTTP '+response.status);
   const state=await response.json();if(state.available===false){if(state.reading){summary.textContent='Leyendo el historial guardado en flash…';return;}throw Error(state.error||'Cuenta no disponible');}
   if(name==='seven'){
    summary.textContent=`${state.total} ejecuciones · últimas ${(state.operations||[]).length} · saldo ${number(state.account?.cash,4)} USD · P&L realizado ${number(state.account?.realized_pnl,8)} USD`;
    content.innerHTML=table(state.operations||[]);
   }else{
    const rows=helixRows(state),currency=state.currency||'moneda no informada';summary.textContent=`${rows.length} ejecuciones · saldo ${number(state.cash,4)} ${currency} · P&L realizado ${number(state.realized_pnl,8)} ${currency} · sin efecto en la cuenta 7Bee`;
    content.innerHTML=table(rows);
   }
  }catch(error){summary.textContent='No se pudo actualizar: '+error.message+' · se conserva la última lectura.';}
 }
 async function refresh(name,url){await read(name,url);setTimeout(()=>refresh(name,url),5000);}
 window.SevenBeeOperationView={helixRows,table};refresh('seven','/api/paper-ledger');refresh('helix','http://127.0.0.1:3001/finance/state');
})();
