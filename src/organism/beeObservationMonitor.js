const escapeHtml=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const labels={OBSERVE:'Observación',EXPLORE:'Explorando',WAIT:'Esperando requisito',ALL:'Todos los estados vigilados'};
const reasons={TECHNICAL_UNAVAILABLE:'Evaluador técnico no disponible',ASSET_NOT_ALLOWED:'Activo incompatible con la estrategia',BEE_NOT_OPERATING:'Fuera de sesión operativa',TECHNICAL_WARMUP:'Recogiendo historial técnico',TECHNICAL_NOT_CONFIRMED:'Sin señal técnica de entrada',CONFIDENCE_RISK_GATE:'Confianza insuficiente respecto al riesgo',SUPERMEMORY_NOT_READY:'Esperando respaldo de Supermemory',STRATEGY_ABSTENTION:'Estrategia de abstención',RCT_NOT_AUTHORIZED:'Sin autorización RCT',WAITING_FOR_SIGNAL:'Esperando señal de entrada',OBSERVING:'Estado antiguo de observación',MANAGE_ONLY:'Solo gestión de posiciones'};
const duration=milliseconds=>{const seconds=Math.floor(milliseconds/1000);return seconds<60?`${seconds} s`:`${Math.floor(seconds/60)} min ${seconds%60} s`;};

// Read actual post-proposal bee states. Elapsed time starts when this monitor first sees a state.
export class BeeObservationMonitor {
 constructor(){this.entries=new Map();}
 sample(bees=[],now=Date.now()){
  const ids=new Set(),counts={OBSERVE:0,EXPLORE:0,WAIT:0,OTHER:0,UNKNOWN:0},operating={OBSERVE:0,EXPLORE:0,WAIT:0};
  const rows=[];
  for(const bee of bees){
   ids.add(bee.id);const state=bee.rctBehavior?.state||'UNKNOWN';
   const active=bee.active!==false&&bee.sessionMode==='OPERATING';
   counts[state in counts?state:'OTHER']++;if(active&&state in operating)operating[state]++;
   let entry=this.entries.get(bee.id);
   if(!entry||entry.state!==state){entry={state,since:now};this.entries.set(bee.id,entry);}
   if(!['OBSERVE','EXPLORE','WAIT'].includes(state))continue;
   const proposal=bee.lastProposal,reason=proposal?.reason||bee.rctBehavior?.decisionReason||bee.rctBehavior?.thought||'UNKNOWN';
   rows.push({id:bee.id,state,sessionMode:bee.sessionMode||'UNKNOWN',operating:active,reason,historySamples:proposal?.historySamples,requiredHistory:proposal?.requiredHistory,asset:proposal?.asset||bee.rctBehavior?.target||'—',elapsedMs:Math.max(0,now-entry.since)});
  }
  for(const id of this.entries.keys())if(!ids.has(id))this.entries.delete(id);
  rows.sort((a,b)=>b.elapsedMs-a.elapsedMs||a.id.localeCompare(b.id));
  return {total:bees.length,counts,operating,rows,checkedAt:now};
 }
}

export function mountBeeObservationMonitor(root,{openBee,selectBees}={}){
 const element=document.createElement('section');element.className='bee-observation-monitor';
 element.innerHTML=`<header><h2>ACTIVIDAD / EXPLORACIÓN / ESPERA</h2><span data-monitor-total></span></header><div class="bee-observation-counts" data-monitor-counts></div><p>Revisión automática en cada ciclo. Sin cuota máxima de abejas ni salida forzada por tiempo.</p><div class="bee-observation-controls"><label>Estado <select data-monitor-filter><option value="ALL">Todos los estados vigilados</option><option value="EXPLORE">Explorando</option><option value="WAIT">Esperando requisito</option></select></label><label><input type="checkbox" data-monitor-operating> Solo sesión operativa</label><button type="button" data-monitor-select>Seleccionar grupo en BEE POPULATION</button></div><p data-monitor-reasons></p><small>Tiempo continuo observado desde que se abrió este seguimiento; no es antigüedad histórica.</small><div class="bee-observation-list" data-monitor-list></div>`;
 root.querySelector('#hiveMain').insertAdjacentElement('beforebegin',element);
 const tracker=new BeeObservationMonitor();let snapshot=null,lastRender=0;
 const filtered=()=>snapshot?.rows.filter(row=>(element.querySelector('[data-monitor-filter]').value==='ALL'||row.state===element.querySelector('[data-monitor-filter]').value)&&(!element.querySelector('[data-monitor-operating]').checked||row.operating))||[];
 const render=()=>{
  if(!snapshot)return;
  element.querySelector('[data-monitor-total]').textContent=`${snapshot.total} abejas · recuento real`;
  element.querySelector('[data-monitor-counts]').innerHTML=['EXPLORE','WAIT'].map(state=>`<button type="button" data-monitor-state="${state}" class="bee-observation-${state.toLowerCase()}"><span>${labels[state]}</span><strong>${snapshot.counts[state]}</strong><small>${snapshot.total?(snapshot.counts[state]/snapshot.total*100).toFixed(1):'0.0'}% de la población · ${snapshot.operating[state]} operativas</small></button>`).join('')+`<div><span>Otros estados</span><strong>${snapshot.counts.OTHER}</strong><small>Sin estado: ${snapshot.counts.UNKNOWN}</small></div>`;
  const rows=filtered(),grouped=new Map();for(const row of rows)grouped.set(row.reason,(grouped.get(row.reason)||0)+1);
  element.querySelector('[data-monitor-reasons]').textContent=`${rows.length} en el filtro · `+[...grouped].sort((a,b)=>b[1]-a[1]).map(([reason,count])=>`${reasons[reason]||reason}: ${count}`).join(' · ');
  element.querySelector('[data-monitor-select]').disabled=!rows.length;
  element.querySelector('[data-monitor-list]').innerHTML=rows.map(row=>`<button type="button" data-monitor-bee="${escapeHtml(row.id)}"><b>${escapeHtml(row.id)}</b><span>${labels[row.state]} · ${escapeHtml(row.asset)}</span><span>${escapeHtml(reasons[row.reason]||row.reason)}</span><small>${escapeHtml(row.sessionMode)} · ${duration(row.elapsedMs)}${Number.isFinite(row.requiredHistory)&&row.requiredHistory>0?` · historial ${row.historySamples||0}/${row.requiredHistory}`:''}</small></button>`).join('')||'<p>Ninguna abeja en este filtro.</p>';
 };
 element.addEventListener('change',render);
 element.addEventListener('click',event=>{const state=event.target.closest('[data-monitor-state]');if(state){element.querySelector('[data-monitor-filter]').value=state.dataset.monitorState;render();return;}const bee=event.target.closest('[data-monitor-bee]');if(bee)openBee?.(bee.dataset.monitorBee);if(event.target.closest('[data-monitor-select]'))selectBees?.(filtered().map(row=>row.id));});
 return {element,update(bees,now=Date.now()){snapshot=tracker.sample(bees,now);if(now-lastRender>=1000){lastRender=now;render();}return snapshot;}};
}
