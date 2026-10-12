import {mountStatusLights,refreshSystemStatus} from '../systemStatus.js';
import {renderDevProjects} from './gameDevsProjects.js';
import {DEFAULT_DEV_ASSETS,devAssetName} from './devAssetUniverse.js';
import {mountDevAssetsPanel} from './devAssetsPanel.js';
export function mountGameDevsPanel(container,bridge){
 const panel=document.createElement('article');panel.className='bio-card';panel.id='gameDevsPanel';
 panel.innerHTML=`<h2>GAME-DEVS · cognitive plugin</h2>
 <p>COMMIT = propuesta. RESULT = observación. ECONOMY: contexto independiente.</p>
 <label><input type="checkbox" data-k="rct" checked> RCT ON</label>
 <label><input type="checkbox" data-k="enabled"> GAME-DEVS ON</label>
 <label>Motor <select data-k="engine"><option>RCT</option><option>GAME-DEVS</option><option>A/B</option><option>NONE</option></select></label>
 <label><input type="checkbox" data-k="economy"> Usar contexto ECONOMY</label>
 <label>Cohorte <select data-k="cohort"><option>1</option><option>7</option></select> abejas</label>
 <button data-k="save">Guardar configuración</button><p>A/B compara en sombra; RCT conserva la propuesta enviada a autorización.</p>
 <section data-dev-supermemory></section><details data-dev-assets-manager open><summary>Activos · proyectos y experimentos</summary></details><section class="dev-project-gallery" data-dev-projects><p>Cargando proyectos guardados...</p></section><details data-dev-project-editor><summary>Asset Project · nueve dimensiones / tres fases</summary>
 <label>Abeja <select data-k="bee"></select></label><label>Activo <input data-k="asset" value="NKE" maxlength="24" list="dev-registered-assets"></label><datalist id="dev-registered-assets"></datalist><a href="#dev-assets">Gestionar activos de Devs</a>
 <label>Género <select data-k="genre"></select></label><label><input type="checkbox" data-k="synthetic"> Experimento sintético (sin órdenes)</label>
 <label>Precio sintético inicial <input data-k="price" type="number" min="0.01" value="100"></label>
 <label>Tesis <textarea data-k="thesis" placeholder="Investigación y tesis del activo"></textarea></label>
 <label>Decisión <select data-k="action"><option>WATCH</option><option>BUY</option><option>SELL</option><option>HOLD</option><option>ABSTAIN</option></select></label>
 <label>Riesgo 0..1 <input data-k="risk" type="number" min="0" max="1" step="0.01" value="0.5"></label>
 <div data-k="dimensions"></div>
 <button data-k="create">Crear proyecto</button><label>Proyecto <select data-k="project"></select></label><button data-k="advance">Avanzar una etapa</button>
 <label>Precio de resultado sintético <input data-k="resultPrice" type="number" min="0.01" value="101"></label><button data-k="result">Registrar resultado posterior a COMMIT</button>
 </details><details><summary>Traza del proyecto y memoria</summary><pre data-k="status" style="white-space:pre-wrap;max-height:380px;overflow:auto">Conectando...</pre></details>`;
 container.append(panel);const assetEditor=mountDevAssetsPanel(panel.querySelector('[data-dev-assets-manager]'),bridge,{temporary:false});const lights=mountStatusLights(panel,["gamedevs", "rct", "combined", "paperLearning"]);panel.prepend(lights.element);const q=k=>panel.querySelector(`[data-k="${k}"]`),status=q('status');let ref=null;
 const show=()=>{const s=bridge.state;if(!s)return;const memory=s.supermemoryResearch,memoryNode=panel.querySelector('[data-dev-supermemory]');if(memoryNode)memoryNode.textContent=memory?.available?'SUPERMEMORY / SOLO LECTURA · '+Number(memory.sourceRecords||0)+' registros · '+Number(memory.confirmedClosuresInScan||0)+' cierres confirmados en la lectura de investigación':'SUPERMEMORY / ESPERANDO CONEXIÓN';const selected=q('project').value;q('project').replaceChildren(...s.projects.map(p=>new Option(`${p.beeId} ${p.asset} ${p.stage}`,p.projectId)));if(s.projects.some(p=>p.projectId===selected))q('project').value=selected;status.textContent=JSON.stringify({config:s.config,memory:s.memoryPath,learningCycles:s.learningCycles,project:s.projects.find(p=>p.projectId===q('project').value)||null},null,2);};
 const refreshProjects=()=>{if(bridge.state)renderDevProjects(panel.querySelector('[data-dev-projects]'),bridge.state.projects||[],q('project').value);};
 const refreshAssets=()=>{panel.querySelector('#dev-registered-assets').replaceChildren(...(bridge.state?.config?.assetUniverse??DEFAULT_DEV_ASSETS).map(symbol=>new Option(devAssetName(symbol),symbol)));};
 bridge.addEventListener('helix:gamedevs:state',refreshAssets);refreshAssets();
 panel.addEventListener('click',event=>{const button=event.target.closest('[data-dev-project-open]');if(!button)return;q('project').value=button.dataset.devProjectOpen;show();refreshProjects();panel.querySelector('[data-dev-project-editor]').open=true;status.closest('details').open=true;});
 const run=fn=>async()=>{try{await fn();await bridge.refresh();show();refreshProjects();refreshSystemStatus();}catch(e){status.textContent=e.message;}};
 q('save').onclick=run(()=>bridge.configure({rctEnabled:q('rct').checked,gameDevsEnabled:q('enabled').checked,engine:q('engine').value,useEconomy:q('economy').checked,beeIds:bridge.policy.bees.slice(0,Number(q('cohort').value)).map(b=>b.id)}));
 q('create').onclick=run(()=>bridge.project({projectId:crypto.randomUUID(),beeId:q('bee').value,asset:q('asset').value,genre:q('genre').value,context:{source:q('synthetic').checked?'synthetic':'market',price:Number(q('price').value)}}));
 const project=()=>{const p=bridge.state?.projects.find(p=>p.projectId===q('project').value);if(!p)throw Error('Selecciona un proyecto');return p;};
 q('advance').onclick=run(()=>bridge.advance(project(),{thesis:q('thesis').value,action:q('action').value,risk:Number(q('risk').value),dimensions:Object.fromEntries((ref?.dimensions||[]).map(d=>[d.id,Number(panel.querySelector(`[data-dimension="${d.id}"]`).value)]))}));
 q('result').onclick=run(()=>{const p=project();return bridge.result(p,{source:p.context.source,price:Number(q('resultPrice').value),observedAt:Date.now()});});q('project').onchange=show;
 (async()=>{try{ref=await bridge.request('reference');q('bee').replaceChildren(...bridge.policy.bees.slice(0,7).map(b=>new Option(b.id,b.id)));q('genre').replaceChildren(...Object.keys(ref.genreWeights).map(g=>new Option(g,g)));for(const [i,d] of ref.dimensions.entries()){const label=document.createElement('label');label.textContent=`Fase ${Math.floor(i/3)+1} · ${d.helix} `;const input=document.createElement('input');input.type='number';input.min='0';input.max='100';input.value='65';input.dataset.dimension=d.id;label.append(input);q('dimensions').append(label);}await bridge.refresh();const c=bridge.state.config;q('rct').checked=c.rctEnabled;q('enabled').checked=c.gameDevsEnabled;q('engine').value=c.engine;q('economy').checked=c.useEconomy===true;q('cohort').value=String(c.beeIds.length);show();}catch(e){status.textContent=e.message;}})();
 refreshProjects();
 bridge.refresh().then(()=>{show();refreshProjects();}).catch(e=>{status.textContent='GAME-DEVS: '+e.message;});
 const timer=setInterval(()=>bridge.refresh().then(()=>{show();refreshProjects();}).catch(e=>{status.textContent='GAME-DEVS: '+e.message;}),10000);
 return {element:panel,destroy(){assetEditor.destroy();bridge.removeEventListener('helix:gamedevs:state',refreshAssets);lights.destroy();clearInterval(timer);panel.remove();}};
}
