const api='http://127.0.0.1:3001';
export async function switchRequest(url,method='GET',body){
 const response=await fetch(url,{method,signal:AbortSignal.timeout(65000),...(body===undefined?{}:{headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})});
 const data=await response.json();if(!response.ok||data.error||data.ok===false)throw Error(data.error||'HTTP '+response.status);return data;
}
export function mountControlSwitches(deck,{getGameDevs=()=>null,getEconomy=()=>null}={}){
 const section=document.createElement('details');section.className='panel deck-switches';
 section.innerHTML='<summary>INTERRUPTORES / APLICACIÓN Y PLUGINS</summary><p>Verde: ON · rojo: OFF · ámbar: comprobando. Cada control conserva su función original.</p><div class="deck-switch-list"></div><output role="status"></output>';
 deck.querySelector('.wrap').prepend(section);
 const list=section.querySelector('.deck-switch-list'),output=section.querySelector('output'),rows=new Map();let refreshing=false;
 const add=(key,label,read,write)=>{
  if(rows.has(key))return rows.get(key);
  const button=document.createElement('button');button.type='button';button.className='deck-switch';button.dataset.switchKey=key;
  const name=document.createElement('span'),state=document.createElement('b');name.textContent=label;state.textContent='COMPROBANDO';button.append(name,state);list.append(button);
  const row={button,state,read,write,busy:false};rows.set(key,row);
  button.onclick=async()=>{if(row.busy)return;row.busy=true;button.disabled=true;output.textContent='Actualizando '+label+'…';try{const current=await read();if(typeof current!=='boolean')throw Error('Estado todavía no confirmado');await write(!current);if(await read()!==!current)throw Error('El servicio no confirmó el estado solicitado');await update(row);output.textContent=label+' actualizado.';}catch(e){button.dataset.state='error';state.textContent='ERROR';output.textContent=label+': '+e.message;}finally{row.busy=false;button.disabled=button.dataset.state==='unknown';}};
  return row;
 };
 async function update(row){try{const enabled=await row.read();row.button.dataset.state=typeof enabled==='boolean'?(enabled?'on':'off'):'unknown';row.state.textContent=typeof enabled==='boolean'?(enabled?'ON':'OFF'):'COMPROBANDO';if(typeof enabled==='boolean')row.button.setAttribute('aria-pressed',String(enabled));else row.button.removeAttribute('aria-pressed');row.button.disabled=row.busy||typeof enabled!=='boolean';}catch(e){row.button.dataset.state='unknown';row.state.textContent='SIN CONEXIÓN';row.button.disabled=true;row.button.title=e.message;}}
 const discover=()=>{
  for(const input of document.querySelectorAll('input[type="checkbox"]')){
   if(section.contains(input)||input.matches('[data-select-bee],[data-monitor-operating],#gameDevsPanel input')||input.closest('.paper-directive-dialog'))continue;
   const label=input.closest('label')?.textContent.trim()||input.getAttribute('aria-label');if(!label)continue;
   if(!input.dataset.deckSwitchId)input.dataset.deckSwitchId='control-'+rows.size;
   const context=input.dataset.temperatureLayer?'TEMPERATURE':input.dataset.globalLayer?'GLOBAL':input.closest('.automatic-paper')?'HELIX':input.dataset.layer?'DISPLAY':'APP';
   add(input.dataset.deckSwitchId,context+' / '+label,()=>input.isConnected&&!input.disabled?input.checked:null,value=>{if(input.checked!==value)input.click();});
  }
  for(const [selector,label] of [['#superinstancePower','SUPERINSTANCE'],['[data-nt-pause]','NEUROTRANSMISORES / PAUSA DE VISTA']]){
   const source=document.querySelector(selector);if(!source)continue;
   add(selector,label,()=>source.disabled||!source.hasAttribute('aria-pressed')?null:source.getAttribute('aria-pressed')==='true',async()=>{source.click();for(let i=0;i<130&&source.disabled;i++)await new Promise(r=>setTimeout(r,500));if(source.disabled)throw Error('Esperando confirmación del servicio');});
  }
 };
 add('economy-enabled','PLUGIN ECONOMY',()=>{const bridge=getEconomy();return typeof bridge?.state?.config?.enabled==='boolean'?bridge.state.config.enabled:null;},async value=>{const bridge=getEconomy();await bridge.configure(value);});
 for(const [field,label] of [['gameDevsEnabled','PLUGIN DEVS'],['rctEnabled','DEVS / COGNICIÓN RCT'],['useEconomy','DEVS / CONTEXTO ECONOMY']]){
  add('dev-'+field,label,()=>{const bridge=getGameDevs();return typeof bridge?.state?.config?.[field]==='boolean'?bridge.state.config[field]:null;},async value=>{const bridge=getGameDevs();await bridge.refresh();await bridge.configure({...bridge.state.config,[field]:value});const key={gameDevsEnabled:'enabled',rctEnabled:'rct',useEconomy:'economy'}[field];const input=document.querySelector('#gameDevsPanel [data-k="'+key+'"]');if(input)input.checked=value;});
 }
 let eagle=null,seven=null,directive=null;
 add('paper-directive','DIRECTIVA 32 / RESPALDO PAPER',()=>typeof directive?.enabled==='boolean'?directive.enabled:null,async value=>{const fresh=await switchRequest(api+'/hive/paper-directive');directive=await switchRequest(api+'/hive/paper-directive','POST',{...fresh,enabled:value});});
 for(const [field,label] of [['enabled','PLUGIN OJO DE ÁGUILA'],['autoPaper','OJO DE ÁGUILA / AUTO PAPER']]){
  add('eagle-'+field,label,()=>typeof eagle?.config?.[field]==='boolean'?eagle.config[field]:null,async value=>{const fresh=await switchRequest('http://127.0.0.1:8789/api/state');eagle=await switchRequest('http://127.0.0.1:8789/api/config','PUT',{...fresh.config,[field]:value});});
 }
 add('sevenbee-run','PLUGIN 7BEE / MOTOR PAPER',()=>seven?.mode==='PAPER'&&typeof seven.running==='boolean'?seven.running:null,async value=>{await switchRequest(api+'/sevenbee/run','POST',{running:value});seven=await switchRequest(api+'/sevenbee/paper');});
 const refresh=async()=>{if(refreshing||!section.open||document.hidden||deck.classList.contains('closed'))return;refreshing=true;try{discover();const updateKeys=keys=>Promise.allSettled(keys.map(key=>rows.get(key)).filter(r=>r&&!r.busy).map(update));await Promise.allSettled([...rows.values()].filter(r=>!r.busy).map(update));await Promise.allSettled([
  switchRequest('http://127.0.0.1:8789/api/state').then(s=>eagle=s).catch(()=>eagle=null).finally(()=>updateKeys(['eagle-enabled','eagle-autoPaper'])),
  switchRequest(api+'/sevenbee/paper').then(s=>seven=s).catch(()=>seven=null).finally(()=>updateKeys(['sevenbee-run'])),
  switchRequest(api+'/hive/paper-directive').then(s=>directive=s).catch(()=>directive=null).finally(()=>updateKeys(['paper-directive']))
 ]);}finally{refreshing=false;}};
 section.addEventListener('toggle',()=>{if(section.open){discover();for(const row of rows.values())update(row);refresh();}});
 const timer=setInterval(refresh,5000);
 return {section,refresh,destroy(){clearInterval(timer);section.remove();}};
}
