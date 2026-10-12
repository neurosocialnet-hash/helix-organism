
export function mountEagleEyePanel(container){
 const element=document.createElement('article');element.className='bio-card eagle-eye-plugin-panel';
 element.innerHTML='<h2>OJO DE ÁGUILA / PLUGIN INDEPENDIENTE</h2><p>Sesión temporal propia · señales y PAPER exclusivos de Ojo de Águila.</p><a href="http://127.0.0.1:8789/" target="_blank" rel="noopener">Abrir Ojo de Águila en otra ventana</a><iframe title="Ojo de Águila · sesión independiente" src="http://127.0.0.1:8789/" sandbox="allow-scripts allow-same-origin allow-forms" style="width:100%;height:75vh;min-height:600px;border:1px solid #175363;margin-top:12px"></iframe>';
 const frame=element.querySelector('iframe');const onHeight=event=>{if(event.origin!=='http://127.0.0.1:8789'||event.source!==frame.contentWindow||event.data?.type!=='HELIX_EAGLE_UI_HEIGHT')return;const height=event.data.height;if(typeof height!=='number'||!Number.isFinite(height)||height<0)return;frame.style.height=Math.max(600,Math.min(250000,Math.ceil(height)+8))+'px';};window.addEventListener('message',onHeight);container.append(element);return {element,destroy(){window.removeEventListener('message',onHeight);element.remove()}};
}
