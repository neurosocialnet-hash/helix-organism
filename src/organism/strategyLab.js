import {StrategyProjectRegistry} from './strategyProjectRegistry.js';
import {CANDLE_STRATEGIES} from './candleStrategies.js';
import {StrategyEvaluationClient} from './strategyEvaluationClient.js';
import {snapshotEvaluationData} from './strategyEvaluationCache.js';
import {mountBtcResearchPanel} from './btcResearchPanel.js';
import './strategyLab.css';
export function mountStrategyLab(organism){
 let storage=null;try{storage=window.localStorage;}catch{}
 const registry=new StrategyProjectRegistry({storage});organism.strategyLab=registry;organism.bee.projectRegistry=registry;
 const button=document.createElement('button');button.type='button';button.dataset.strategyLabLaunch='true';button.textContent='STRATEGY LAB';
 const dialog=document.createElement('dialog');dialog.className='helix-strategy-lab';dialog.setAttribute('aria-label','Strategy Lab PAPER');
 dialog.innerHTML='<header><strong>STRATEGY LAB · PAPER</strong><button type="button" data-close>Cerrar</button></header><p>Comparación aislada. Las activaciones y asignaciones de este laboratorio no generan órdenes ni cambian las estrategias operativas.</p><p>Superinstance: revisión pendiente · REAL bloqueado en este laboratorio · RCT LEGACY conservado</p><div data-projects></div><fieldset><legend>Asignación de comparación por abeja</legend><label>Abeja <select data-bee></select></label><label>Proyecto <select data-project></select></label><label>Estrategia <select data-strategy></select></label><button type="button" data-assign>Asignar comparación</button><pre data-assignments></pre></fieldset><fieldset><legend>Datos y parámetros</legend><label>Activo <select data-asset><option>SPY</option><option>QQQ</option><option>GLD</option><option>TLT</option></select></label><p>Se usan las velas disponibles del organismo. Hummingbot necesita bid/ask reales; no se derivan de velas.</p><label>Hummingbot: spread bps / cantidad / refresh ms / antigüedad ms<textarea data-mm>{"spreadBps":null,"quantity":null,"refreshMs":30000,"maxAgeMs":5000}</textarea></label><label>Backtrader: presupuesto y costes bps por lado<textarea data-bt>{"initialCash":null,"notional":null,"costs":{"feeBps":null,"spreadBps":null,"slippageBps":null}}</textarea></label><button type="button" data-config>Guardar parámetros</button><button type="button" data-evaluate>Evaluar datos disponibles</button></fieldset><p data-error role="status"></p><div data-results></div><details><summary>Estado y parámetros</summary><pre data-state></pre></details>';
 document.body.append(dialog);
 const btcPanel=mountBtcResearchPanel(dialog);
 const btcLaunch=document.createElement('button');btcLaunch.type='button';btcLaunch.textContent='Ver 7Bee · BTC';btcLaunch.className='btc-research-shortcut';dialog.querySelector('[data-projects]').before(btcLaunch);btcLaunch.onclick=()=>{btcPanel.element.scrollIntoView({behavior:'smooth',block:'start'});void btcPanel.refresh();};
 const routingLabel=document.createElement('label'),routing=document.createElement('input');routing.type='checkbox';routing.checked=registry.state.paperRouting;
 routingLabel.append(routing,document.createTextNode(' Usar propuestas PAPER de las abejas asignadas (Freqtrade; riesgo y Finance conservados)'));dialog.querySelector('[data-assignments]').before(routingLabel);
 const q=s=>dialog.querySelector(s),projectSelect=q('[data-project]'),strategySelect=q('[data-strategy]');
 const replayField=document.createElement('fieldset');
 replayField.innerHTML='<legend>Hummingbot · simulación de órdenes límite</legend><p>Importar una secuencia observada: asset, mode PAPER, books con time, provider, bid, ask, bidSize y askSize; initialCash, initialInventory y costs con feeBps/slippageBps. La liquidez debe corresponder al activo. Sin cortos, sin órdenes a Finance. Las ejecuciones son supuestos de simulación, no fills confirmados.</p><label>Paquete JSON con procedencia<textarea data-books placeholder="Pegar el paquete observado; no se generan precios ni liquidez"></textarea></label><button type="button" data-replay>Evaluar libro observado</button>';
 q('[data-results]').before(replayField);
 const walkButton=document.createElement('button');walkButton.type='button';walkButton.textContent='Evaluar ventanas temporales';q('[data-evaluate]').after(walkButton);
 const cohortButton=document.createElement('button');cohortButton.type='button';cohortButton.textContent='Asignar cohorte Freqtrade existente';q('[data-assign]').after(cohortButton);
 cohortButton.onclick=()=>{for(const bee of organism.bee.bees)if(bee.strategyProfile?.assignmentSource==='GITHUB_CANDLE_COHORT'&&!registry.state.assignments[bee.id])registry.assign(bee.id,'project_01',bee.strategyProfile.activeStrategyId);render();};
 let generation=0,destroyed=false;const evaluationClient=new StrategyEvaluationClient();
 const workerEvaluate=(input,type='BACKTEST')=>evaluationClient.run(input,type);
 const state=registry.snapshot();
 const option=(select,value,label)=>{const o=document.createElement('option');o.value=value;o.textContent=label;select.append(o);};
 let beesLoaded=false;
 for(const p of state.projects){
  option(projectSelect,p.id,p.name);
  const card=document.createElement('section');card.className='strategy-lab-project';
  const title=document.createElement('strong');title.textContent=p.name+' · '+p.version;card.append(title);
  const link=document.createElement('a');link.href=p.origin;link.target='_blank';link.rel='noopener noreferrer';link.textContent=p.license+' · origen';card.append(link);
  const label=document.createElement('label'),toggle=document.createElement('input');toggle.type='checkbox';toggle.checked=state.state.enabled[p.id];label.append(toggle,document.createTextNode(' Evaluación activada'));card.append(label);
  toggle.onchange=()=>{registry.enable(p.id,toggle.checked);render();};q('[data-projects]').append(card);
 }
 const strategies=()=>{strategySelect.replaceChildren();const p=state.projects.find(p=>p.id===projectSelect.value);if(!p.strategies.length)option(strategySelect,'BOOK_QUOTATION_PLAN','Planificador de libro');for(const id of p.strategies)option(strategySelect,id,CANDLE_STRATEGIES.find(s=>s.id===id)?.name||id);};projectSelect.onchange=strategies;strategies();
 const render=()=>{
  const s=registry.snapshot();q('[data-error]').textContent=s.error||'';q('[data-assignments]').textContent=JSON.stringify(s.state.assignments,null,2);q('[data-state]').textContent=JSON.stringify({...s,results:undefined},null,2);
  q('[data-results]').replaceChildren();q('[data-assignments]').textContent=JSON.stringify({assignments:s.state.assignments,results:s.beeResults},null,2);
  for(const p of s.projects){const r=s.results[p.id];const details=document.createElement('details'),summary=document.createElement('summary'),pre=document.createElement('pre');summary.textContent=p.name+' · '+(r?r.reason||r.intent:'SIN EVALUACIÓN');pre.textContent=JSON.stringify(r||{reason:'NOT_EVALUATED'},null,2);details.append(summary,pre);q('[data-results]').append(details);}
  dialog.querySelector('header').nextElementSibling.textContent=s.state.paperRouting?'Propuestas PAPER asignadas activadas. Finance y el motor de riesgo confirman las ejecuciones. Hummingbot y Backtrader no generan órdenes operativas.':'Comparación aislada. Las asignaciones no alteran el trading mientras el envío de propuestas PAPER esté desactivado.';
 };
 q('[data-replay]').onclick=()=>{try{
  const text=q('[data-books]').value;if(text.length>500000)throw new Error('BOOK_PACKET_TOO_LARGE');
  const input=JSON.parse(text);registry.replayMarketMaking({...input,mode:'PAPER',now:Date.now()});render();
 }catch(e){q('[data-error]').textContent=e.message;}};
 routing.onchange=()=>{registry.setPaperRouting(routing.checked);render();};
 q('[data-assign]').onclick=()=>{try{registry.assign(q('[data-bee]').value,projectSelect.value,strategySelect.value);render();}catch(e){q('[data-error]').textContent=e.message;}};
 q('[data-config]').onclick=()=>{try{const mm=JSON.parse(q('[data-mm]').value),bt=JSON.parse(q('[data-bt]').value);registry.configureBatch({project_02:mm,project_03:bt});render();}catch(e){q('[data-error]').textContent=e.message;}};
 const evaluate=async(type)=>{
  const run=++generation;q('[data-evaluate]').disabled=true;walkButton.disabled=true;
  try{
  const asset=q('[data-asset]').value,selected=strategySelect.value,defaultId=state.projects[0].strategies[0],strategyId=CANDLE_STRATEGIES.some(s=>s.id===selected)?selected:defaultId;
  const packets=new Map(),getPacket=interval=>{if(!packets.has(interval))packets.set(interval,snapshotEvaluationData(organism.bee.technical.candles[asset+':'+interval]));return packets.get(interval);};
  const strategy=CANDLE_STRATEGIES.find(s=>s.id===strategyId),packet=getPacket(strategy.interval),now=Date.now();
  for(const a of Object.values(registry.state.assignments)){const s=CANDLE_STRATEGIES.find(s=>s.id===a.strategyId);if(s)getPacket(s.interval);}
  const quote=organism.snapshot().market?.assets?.[asset.toLowerCase()];
  const book=quote&&{bid:quote.bid,ask:quote.ask,time:quote.quoteTimestamp,provider:quote.provider};
  for(const p of state.projects){if(destroyed||run!==generation)return;await registry.evaluateAsync(p.id,{mode:'PAPER',owner:'HELIX',asset,strategyId,packet,book,now,orders:[]},input=>workerEvaluate(input,type));}
  if(destroyed||run!==generation)return;
  await registry.evaluateAssignmentsAsync((beeId,a)=>{const s=CANDLE_STRATEGIES.find(s=>s.id===a.strategyId);return {mode:'PAPER',asset,packet:s?getPacket(s.interval):undefined,book,now,orders:[]};},input=>workerEvaluate(input,type),{isCancelled:()=>destroyed||run!==generation});
  if(!destroyed&&run===generation)render();
  }catch(e){if(!destroyed&&run===generation)q('[data-error]').textContent=e.message;}finally{if(!destroyed&&run===generation){q('[data-evaluate]').disabled=false;walkButton.disabled=false;}}
 };
 q('[data-evaluate]').onclick=()=>evaluate('BACKTEST');walkButton.onclick=()=>evaluate('WALK_FORWARD');
 q('[data-close]').onclick=()=>dialog.close();
 button.onclick=()=>{if(!beesLoaded){for(const bee of organism.bee.bees)option(q('[data-bee]'),bee.id,bee.id+' · '+bee.role);beesLoaded=true;}q('[data-mm]').value=JSON.stringify(registry.state.parameters.project_02,null,2);q('[data-bt]').value=JSON.stringify(registry.state.parameters.project_03,null,2);render();dialog.showModal();void btcPanel.refresh();};
 return {registry,dialog,button,destroy(){destroyed=true;generation++;evaluationClient.dispose();btcPanel.destroy();button.remove();dialog.remove();if(organism.strategyLab===registry)delete organism.strategyLab;if(organism.bee.projectRegistry===registry)delete organism.bee.projectRegistry;}};
}
