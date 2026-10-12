export function installMenuKeyboardNavigation(root=document){
 const doc=root.ownerDocument||root,html=doc.documentElement;
 const wake=()=>html.classList.remove('helix-menus-idle');
 const onKey=event=>{
  if(event.key!=='Tab'||event.altKey||event.ctrlKey||event.metaKey)return;
  wake();html.classList.add('helix-keyboard-navigation');
  const target=event.target;
  if(target?.matches?.('input,textarea,select,[contenteditable=true],button,a,[tabindex]'))return;
  if(event.shiftKey)return;
  const deck=doc.querySelector('.grid-control-deck:not(.closed)');
  const menu=deck?.querySelector('[data-deck-tab]')||doc.querySelector('.main-tabs .main-tab');
  if(menu){event.preventDefault();menu.focus();}
 };
 const onPointer=()=>html.classList.remove('helix-keyboard-navigation');
 doc.addEventListener('keydown',onKey,true);doc.addEventListener('pointerdown',onPointer,true);
 return ()=>{doc.removeEventListener('keydown',onKey,true);doc.removeEventListener('pointerdown',onPointer,true);html.classList.remove('helix-keyboard-navigation');};
}
