export function installImmersiveUI({idleMs=3000,requestOnInteraction=true}={}){
 const root=document.documentElement;let timer;const button=document.createElement('button');button.type='button';button.className='helix-fullscreen-button';button.textContent='PANTALLA COMPLETA';button.title='Pantalla completa / Esc para salir';document.body.append(button);
 const enter=()=>document.documentElement.requestFullscreen?.().catch(()=>{button.title='Pulsa para activar pantalla completa; el navegador requiere un gesto';});
 button.onclick=()=>document.fullscreenElement?document.exitFullscreen():enter();
 const wake=()=>{root.classList.remove('helix-menus-idle');clearTimeout(timer);timer=setTimeout(()=>{const editing=document.activeElement?.matches('input,textarea,select,[contenteditable=true]');if(!editing)root.classList.add('helix-menus-idle');},idleMs);};
 for(const event of ['pointermove','pointerdown','wheel','keydown','focusin'])document.addEventListener(event,wake,{passive:true});
 if(requestOnInteraction)document.addEventListener('pointerdown',()=>enter(),{once:true});
 document.addEventListener('fullscreenchange',()=>{button.textContent=document.fullscreenElement?'SALIR PANTALLA COMPLETA':'PANTALLA COMPLETA';wake();});wake();return {wake,button,destroy(){clearTimeout(timer);for(const event of ['pointermove','pointerdown','wheel','keydown','focusin'])document.removeEventListener(event,wake);root.classList.remove('helix-menus-idle');button.remove();}};
}
