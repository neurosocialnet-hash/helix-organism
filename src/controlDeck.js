import {openPaperDirectivePanel} from './paperDirectivePanel.js';
import {mountControlSwitches} from './controlSwitches.js';

import './controlDeck.css';
import template from './controlDeckReference.html?raw';
import {watchSystemStatus} from './systemStatus.js';
export const DECK_MODULES=[
 {name:'HELIX',tab:'helix',status:'helix'},
 {name:'TEMPERATURE',tab:'temperature',status:'market'},
 {name:'GLOBAL',tab:'global',status:'economy'},
 {name:'MULTIDIMENSIONAL',tab:'multidimensional',status:'helix'},
 {name:'PAPER TRADING',tab:'autotrade',status:'paper'},
 {name:'LA COLMENA',tab:'hive',status:'rct'},
 {name:'SUPERINSTANCE',tab:'superinstance',status:'helix'},
 {name:'MARKET',tab:'market',status:'market'},
 {name:'ORGANISM',tab:'organism',status:'helix'},
 {name:'BRAIN',tab:'brain',status:'helix'},
 {name:'CONNECTOME',tab:'connectome',status:'vfb'},
 {name:'FULL CONNECTOME',tab:'full-connectome',status:'memory'},
 {name:'LIFE',tab:'life',status:'helix'},
 {name:'MEMORY',tab:'memory',status:'memory'},
 {name:'LAB',tab:'lab',status:'paperLearning'},
 {name:'SYSTEMS',tab:'systems',status:'helix'},
 {name:'ADMIN',tab:'admin',status:'broker'},
 {name:'OPPORTUNITIES',tab:'opportunities',status:'market'},
 {name:'GAME-DEVS',tab:'gamedevs',status:'gamedevs'},
 {name:'ECONOMY',tab:'economy',status:'economy'},
 {name:'OJO DE AGUILA',tab:'eagle-eye',status:'eagleeye'},
 {name:'FINANCE',tab:'autotrade',status:'finance'},
 {name:'7BEE',href:'http://127.0.0.1:8787/',status:'sevenbee'},
 {name:'CONEXIONES',action:'connections',status:'helix'},
 {name:'MARKET INPUT',tab:'market',status:'market'},
 {name:'NEWS / FEEDS',tab:'systems',status:'news'},
 {name:'LEARNING',tab:'memory',status:'learning'},
 {name:'CEREBRO EXTERIOR / AUTO',tab:'connectome',status:'vfb'},
 {name:'BROKER',tab:'admin',status:'broker'},
 {name:'LIVE / ESTADO',tab:'admin',status:'live'},
 {name:'PANTALLA COMPLETA',action:'fullscreen',status:'helix'},
 {name:'DIRECTIVA PAPER',action:'paper-directive',status:'paperdirective'},
 {name:'ACTIVOS DEV · TEMPORAL',tab:'dev-assets',status:'gamedevs'}
];
const PLUGINS=[
 {name:'GAME-DEVS',tab:'gamedevs',status:'gamedevs'},
 {name:'ECONOMY',tab:'economy',status:'economy'},
 {name:'OJO DE AGUILA',tab:'eagle-eye',status:'eagleeye'},
 {name:'7BEE CRYPTO',href:'http://127.0.0.1:8787/',status:'sevenbee'},
 {name:'FINANCE',tab:'autotrade',status:'finance'},
 {name:'SUPERINSTANCE',tab:'superinstance',status:'helix'}
];
const icon='<svg viewBox="0 0 26 20" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><path d="M1 4h8l2 2h14v12H1z"/></svg>';
const pad=n=>String(n).padStart(2,'0'),deckState=s=>s==='on'?'on':['idle','connecting'].includes(s)?'standby':'off';
export function mountControlDeck(openTab,{strategyLabButton,openFloating,getSnapshot=()=>null,toggleFullscreen,getGameDevs,getEconomy}={}){
 const deck=document.createElement('section');deck.className='grid-control-deck deck-v3';deck.setAttribute('aria-label','Portada Helix / Control Deck');deck.innerHTML=template;
 document.body.append(deck);
 const switches=mountControlSwitches(deck,{getGameDevs,getEconomy});
 const q=id=>deck.querySelector('#'+id),calendar=q('calGrid'),folders=q('folders'),readout=deck.querySelector('.cal-foot i');
 deck.querySelector('.titlebar small').textContent='DNA MARKET HELIX / MODULOS Y PLUGINS';
 const heading=calendar.closest('.panel').querySelector('h2');heading.firstChild.textContent='HELIX .APP ';
 const central=folders.closest('.panel');central.querySelector('h2').firstChild.textContent='PLUGINS / LAUNCH GRID ';
 const terminal=central.querySelector('.term');terminal.innerHTML='<div data-runtime-line>Conectando servicios de Helix...</div><div class="cmd">HELIX / MODULOS INTEGRADOS</div><div data-system-line>Esperando estados confirmados</div><div class="cmd">OJO DE AGUILA / SESION RAM INDEPENDIENTE</div>';
 const legend=document.createElement('div');legend.className='legend';legend.innerHTML='<span style="--legend:#39ff8a">ON</span><span style="--legend:#e45d76">OFF</span><span style="--legend:#ffcc55">STANDBY</span>';calendar.after(legend);
 let directive={state:'connecting',detail:'COMPROBANDO'},statuses={},currentTab='organism',eagle={state:'connecting',detail:'COMPROBANDO'};
 const activate=(item,event)=>{
  if(item.href){window.open(item.href,'_blank','noopener,noreferrer');return}
  if(item.action==='paper-directive'){openPaperDirectivePanel(checkDirective);return}
  if(item.action==='fullscreen'){toggleFullscreen?.();return}
  deck.classList.add('closed');
  if(item.action==='connections'){const console=document.querySelector('.helix-connection-console');if(console){console.open=true;console.style.visibility='visible';console.style.opacity='1'}return}
  currentTab=item.tab;deck.querySelectorAll('[data-deck-tab]').forEach(b=>b.setAttribute('aria-current',b.dataset.deckTab===currentTab?'page':'false'));
  history.pushState({helixTab:item.tab},'', '#'+item.tab);
  openTab?.(item.tab);if(event?.shiftKey&&['gamedevs','economy','eagle-eye'].includes(item.tab))openFloating?.(item.tab);
 };
 for(const [index,item] of DECK_MODULES.entries()){
  const button=document.createElement('a');button.href=item.href||'#'+(item.tab||item.action);if(item.href){button.target='_blank';button.rel='noopener noreferrer'}button.innerHTML='<b class="deck-number"></b><span class="deck-name"></span><small class="deck-availability">COMPROBANDO</small>';button.querySelector('.deck-number').textContent=String(index+1);button.querySelector('.deck-name').textContent=({MULTIDIMENSIONAL:'MULTI DIMENSIONAL',SUPERINSTANCE:'SUPER INSTANCE',OPPORTUNITIES:'OPORTUNIDADES'})[item.name]||item.name;button.dataset.deckNumber=String(index+1);button.dataset.statusKey=item.status;
  if(item.tab)button.dataset.deckTab=item.tab;
  button.dataset.deckState='standby';button.title=pad(index+1)+' / '+item.name+' / STANDBY';button.setAttribute('aria-label',button.title);
  button.onclick=e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;e.preventDefault();activate(item,e)};button.onpointerenter=button.onfocus=()=>{readout.textContent=pad(index+1)+' / '+item.name;deck.querySelector('.cal-foot i:last-child').textContent=(item.status==='paperdirective'?directive:item.status==='eagleeye'?eagle:statuses[item.status])?.detail||'COMPROBANDO'};
  calendar.append(button);
 }
 for(const item of PLUGINS){
  const button=document.createElement('a');button.href=item.href||'#'+item.tab;if(item.href){button.target='_blank';button.rel='noopener noreferrer'}button.className='folder';button.dataset.statusKey=item.status;button.dataset.plugin=item.tab||'sevenbee';button.dataset.deckState='standby';
  button.innerHTML=icon+'<span></span><small>STANDBY</small>';button.querySelector('span').textContent=item.name;
  button.onclick=e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;e.preventDefault();activate(item,e)};button.title='Abrir '+item.name+' / Shift + clic: ventana flotante';folders.append(button);
 }
 if(strategyLabButton){
  const launchArea=document.createElement('div');launchArea.className='deck-folder-launch-area';folders.before(launchArea);launchArea.append(folders);
  strategyLabButton.className='folder deck-strategy-lab-launch';strategyLabButton.title='Abrir Strategy Lab';strategyLabButton.innerHTML=icon+'<span>STRATEGY LAB</span><small>ABRIR LABORATORIO</small>';launchArea.append(strategyLabButton);
 }
 const now=new Date(),months=['ENE','FEB','MAR','ABR','MAY','JUN','JUL','AGO','SEP','OCT','NOV','DIC'];
 q('calmonth').textContent=months[now.getMonth()]+' '+now.getFullYear();q('diaCount').textContent=String(Math.ceil((now-new Date(now.getFullYear(),0,0))/86400000)).padStart(3,'0');q('osv').textContent='HELIX';
 const renderStatuses=()=>{
  for(const button of deck.querySelectorAll('[data-status-key]')){
   const s=button.dataset.statusKey==='paperdirective'?directive:button.dataset.statusKey==='eagleeye'?eagle:statuses[button.dataset.statusKey];const state=deckState(s?.state);
   button.dataset.deckState=state;const item=button.dataset.deckNumber?DECK_MODULES[Number(button.dataset.deckNumber)-1]:PLUGINS.find(i=>(i.tab||'sevenbee')===button.dataset.plugin);
   const name=item?.name||'',label=(button.dataset.deckNumber?pad(Number(button.dataset.deckNumber))+' / ':'')+name+' / '+state.toUpperCase()+' / '+(s?.detail||'SIN CONFIRMACION');
   button.title=label;button.setAttribute('aria-label',label);if(button.querySelector('small'))button.querySelector('small').textContent=state==='on'?'DISPONIBLE':state==='standby'?(s?.state==='connecting'?'COMPROBANDO':'EN ESPERA'):s?.state==='locked'?'BLOQUEADO':s?.state==='error'?'SIN CONEXION':'DESACTIVADO';
  }
  const counts={on:0,standby:0,off:0};for(const s of Object.values(statuses))counts[deckState(s.state)]++;
  terminal.querySelector('[data-system-line]').textContent=counts.on+' ON / '+counts.standby+' STANDBY / '+counts.off+' OFF';
  terminal.querySelector('[data-runtime-line]').textContent='HELIX API / '+(statuses.helix?.detail||'COMPROBANDO')+' / '+new Date().toLocaleTimeString();
 };
 const unwatch=watchSystemStatus(s=>{statuses=s;renderStatuses()});
 const checkEagle=async()=>{try{const r=await fetch('http://127.0.0.1:8789/api/health',{signal:AbortSignal.timeout(4000)});if(!r.ok)throw Error();const s=await r.json();eagle={state:s.status==='PASS'?'on':'error',detail:s.persistentMemory?'REVISAR MEMORIA':'RAM / AISLADO'}}catch{eagle={state:'off',detail:'PROCESO NO DISPONIBLE'}}renderStatuses()};
 checkEagle();const eagleTimer=setInterval(checkEagle,10000);
 const checkDirective=async()=>{try{const r=await fetch('http://127.0.0.1:3001/hive/paper-directive',{signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error();const d=await r.json();if(d.error)throw Error(d.error);directive={state:d.enabled?'on':'off',detail:d.enabled?'PAPER EXPERIMENTAL / '+(d.maxOrderFraction*100).toFixed(2)+'% POR ORDEN':'DIRECTIVA DESACTIVADA'}}catch{directive={state:'error',detail:'DIRECTIVA SIN CONEXION'}}renderStatuses()};
 checkDirective();const directiveTimer=setInterval(checkDirective,10000);
 const keyboard=q('keyboard'),rows=[['ESC','1','2','3','4','5','6','7','8','9','0','-','BACK'],['TAB','Q','W','E','R','T','Y','U','I','O','P','(',')'],['CAPS','A','S','D','F','G','H','J','K','L',';','ENTER'],['SHIFT','Z','X','C','V','B','N','M','.','/','SHIFT']];
 for(const row of rows){const line=document.createElement('div');line.className='kb-row';for(const key of row){const button=document.createElement('button');button.type='button';button.className='key'+(key.length>3?' wide':'');button.textContent=key;button.onclick=()=>{const n=Number(key);if(n>0&&n<=9)activate(DECK_MODULES[n-1]);else if(key==='ESC')deck.classList.add('closed');else if(key==='ENTER')activate(DECK_MODULES[8]);};line.append(button)}keyboard.append(line)}
 const bars=q('corpBars');for(let i=0;i<48;i++){const b=document.createElement('i');b.style.height='0px';bars.append(b)}
 const svg=q('bandwidth'),wave=document.createElementNS('http://www.w3.org/2000/svg','polyline');wave.setAttribute('fill','none');wave.setAttribute('stroke','#38f6ff');wave.setAttribute('stroke-width','1.4');svg.append(wave);let latency=[];
 svg.closest('.panel').querySelector('h2').lastElementChild.textContent='LATENCIA / ms';
 const update=()=>{
  const d=new Date();q('clock').textContent=pad(d.getHours())+':'+pad(d.getMinutes())+':'+pad(d.getSeconds());
  if(deck.classList.contains('closed'))return;
  const snapshot=getSnapshot(),values=Object.values(snapshot?.brain||{}).filter(Number.isFinite);
  [...bars.children].forEach((b,i)=>{const v=values[i%Math.max(1,values.length)];b.style.height=Number.isFinite(v)?Math.round(Math.max(0,Math.min(1,v))*58)+'px':'0px';b.title=Number.isFinite(v)?'Actividad '+v.toFixed(3):'Sin dato'});
  const value=snapshot?.telemetry?.latencyMs;if(Number.isFinite(value)){latency.push(value);latency=latency.slice(-50);const max=Math.max(1,...latency);wave.setAttribute('points',latency.map((v,i)=>((i/49)*300).toFixed(1)+','+(60-v/max*52).toFixed(1)).join(' '));svg.setAttribute('aria-label','Latencia '+value.toFixed(2)+' ms')}
 };
 update();const updateTimer=setInterval(update,1000);
 const launcher=document.createElement('button');launcher.type='button';launcher.className='grid-deck-launcher';launcher.textContent='GRID';launcher.title='Volver a la portada';launcher.onclick=()=>{deck.classList.remove('closed');update()};document.body.append(launcher);
 const onKey=e=>{
  if(e.target.matches('input,textarea,select,[contenteditable=true]'))return;
  if(e.key==='Escape'){deck.classList.toggle('closed');return}
  if(deck.classList.contains('closed'))return;
  const n=Number(e.key);if(n>0&&n<=9){e.preventDefault();activate(DECK_MODULES[n-1]);return}
  if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();const cells=[...calendar.children],i=Math.max(0,cells.indexOf(document.activeElement)),delta={ArrowLeft:-1,ArrowRight:1,ArrowUp:-6,ArrowDown:6}[e.key];cells[(i+delta+cells.length)%cells.length].focus()}
 };
 addEventListener('keydown',onKey);
 deck.destroy=()=>{switches.destroy();unwatch();clearInterval(updateTimer);clearInterval(eagleTimer);clearInterval(directiveTimer);removeEventListener('keydown',onKey);launcher.remove();deck.remove()};
 return deck;
}
