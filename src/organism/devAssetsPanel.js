import {DEFAULT_DEV_ASSETS,validateDevAssets,devAssetName} from './devAssetUniverse.js';
import {assetLogoPath} from './assetLogos.js';
import './devAssetsPanel.css';
export function mountDevAssetsPanel(container,bridge,{temporary=true}={}){
 const panel=document.createElement('article');panel.className='bio-card dev-assets-panel';
 panel.innerHTML='<h2>ACTIVOS DEV · PREPARACIÓN TEMPORAL</h2><p>Activos para los experimentos de Devs. La lista se conserva cuando retiremos esta pestaña.</p><form><label>Símbolo bursátil <input name="symbol" required maxlength="24" placeholder="Ejemplo: MSFT" autocomplete="off"></label><button type="submit">Añadir activo</button></form><output role="status">Conectando con Devs…</output><ul></ul><p>La inclusión registra el activo para investigación; no confirma cotizaciones ni abre operaciones.</p><a href="#gamedevs">Abrir experimentos de Devs</a>';
 if(!temporary){panel.querySelector('h2').textContent='ACTIVOS DEV · PROYECTOS Y EXPERIMENTOS';panel.querySelector('p').textContent='Lista de activos compartida con los experimentos de Devs y la pestaña temporal.';panel.querySelector('a').remove();}
 container.append(panel);const list=panel.querySelector('ul'),output=panel.querySelector('output'),form=panel.querySelector('form');let busy=false;
 const assets=()=>bridge.state?.config?.assetUniverse??DEFAULT_DEV_ASSETS;
 let renderedKey=null;
 const render=()=>{const key=JSON.stringify([assets(),busy,Boolean(bridge.state)]);if(key===renderedKey)return;renderedKey=key;list.replaceChildren();for(const symbol of assets()){const row=document.createElement('li'),label=document.createElement('span'),button=document.createElement('button');label.textContent=symbol+' · '+devAssetName(symbol);const path=assetLogoPath(symbol);if(path){const image=document.createElement('img');image.src=path;image.alt='Logotipo de '+devAssetName(symbol);image.className='dev-asset-logo';image.width=48;image.height=48;row.append(image);}button.type='button';button.textContent='Retirar';button.setAttribute('aria-label','Retirar '+symbol);button.disabled=busy;button.onclick=()=>save(assets().filter(asset=>asset!==symbol));row.append(label,button);list.append(row);}form.querySelectorAll('input,button').forEach(node=>node.disabled=busy||!bridge.state);};
 const accept=result=>{bridge.state={projects:[],...bridge.state,...result};bridge.applyConfig?.();};
 const save=async input=>{if(busy)return;try{const selected=validateDevAssets(input);busy=true;render();output.textContent='Guardando en la memoria de Devs…';accept(await bridge.request('assets','PUT',{assets:selected}));output.textContent='Guardado en Devs · '+assets().length+' activos.';}catch(error){output.textContent='No guardado: '+error.message;}finally{busy=false;render();}};
 form.onsubmit=async event=>{event.preventDefault();const input=form.elements.symbol;await save([...assets(),input.value]);if(!output.textContent.startsWith('No guardado:'))input.value='';};
 bridge.addEventListener('helix:gamedevs:state',render);render();
 bridge.request('assets').then(result=>{accept(result);output.textContent='Lista conectada a Devs · '+assets().length+' activos.';render();}).catch(error=>{output.textContent='Sin conexión: '+error.message;render();});
 return {element:panel,destroy(){bridge.removeEventListener('helix:gamedevs:state',render);panel.remove();}};
}
