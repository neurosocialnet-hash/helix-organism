import {createNewsMedia} from './newsMedia.js';
const cp1252={'€':128,'‚':130,'ƒ':131,'„':132,'…':133,'†':134,'‡':135,'ˆ':136,'‰':137,'Š':138,'‹':139,'Œ':140,'Ž':142,'‘':145,'’':146,'“':147,'”':148,'•':149,'–':150,'—':151,'˜':152,'™':153,'š':154,'›':155,'œ':156,'ž':158,'Ÿ':159};
export function readableNewsText(value){
 let s=String(value??'').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'');
 const entities={amp:'&',quot:'"',apos:"'",lt:'<',gt:'>',nbsp:' ',aacute:'á',eacute:'é',iacute:'í',oacute:'ó',uacute:'ú',ntilde:'ñ',uuml:'ü',rsquo:'’',lsquo:'‘',rdquo:'”',ldquo:'“',ndash:'–',mdash:'—',hellip:'…'};
 for(let pass=0;pass<3;pass++){
  s=s.replace(/&#(x[0-9a-f]+|[0-9]+);/gi,(all,n)=>{const v=n[0].toLowerCase()==='x'?parseInt(n.slice(1),16):Number(n);return v>0&&v<=0x10ffff&&!(v>=0xd800&&v<=0xdfff)?String.fromCodePoint(v):all}).replace(/&([a-z]+);/gi,(all,n)=>entities[n]??all);
  let out='';
  for(let i=0;i<s.length;i++){
   const first=s.charCodeAt(i),count=first>=0xc2&&first<=0xdf?2:first>=0xe0&&first<=0xef?3:first>=0xf0&&first<=0xf4?4:0;
   if(count){try{const chars=s.slice(i,i+count);if(chars.length!==count||[...chars].some(c=>(cp1252[c]??c.charCodeAt(0))>255))throw Error();const bytes=Uint8Array.from(chars,c=>cp1252[c]??c.charCodeAt(0));out+=new TextDecoder('utf-8',{fatal:true}).decode(bytes);i+=count-1;continue}catch{}}
   out+=s[i];
  }
  if(out===s)break;s=out;
 }
 return s;
}
export function newsProperty(o){
 const text=readableNewsText(o.metadata?.topic||o.value).toLowerCase();
 if(/inflaci|inflation|gdp|pib|employment|desempleo|interest rate|tipos de inter/.test(text))return {key:'macro',name:'MACRO',color:'#ffc969'};
 if(/tariff|arancel|export|import|trade|comercio/.test(text))return {key:'trade',name:'COMERCIO',color:'#bba1ff'};
 if(/bank|banco|finance|finanz|credit|crédito|debt|deuda/.test(text))return {key:'finance',name:'FINANZAS',color:'#00e5ff'};
 if(/market|mercado|stock|bolsa|shares|acciones|bitcoin|crypto|cripto/.test(text))return {key:'market',name:'MERCADOS',color:'#39ff8a'};
 return {key:'economy',name:'ECONOMÍA',color:'#79b9ff'};
}
export function renderEconomyNews(container,world={},enabled=true){
 container.replaceChildren();container.classList.add('economy-news-feed');
 const heading=document.createElement('h3');heading.textContent='ECONOMY / HELIX APP · NOTICIAS';container.append(heading);
 const rows=(world.news?.length?world.news:(world.observations||[]).filter(o=>o.category==='news')).slice().sort((a,b)=>Number(a.stale)-Number(b.stale)||(Date.parse(b.referencePeriod)||0)-(Date.parse(a.referencePeriod)||0)).slice(0,60);
 if(!rows.length){const p=document.createElement('p');p.textContent='Esperando titulares de las fuentes económicas.';container.append(p);return}
 const legend=document.createElement('p');legend.className='economy-news-legend';legend.textContent='Color por tema: mercados · verde / finanzas · cian / macro · ámbar / comercio · violeta / economía · azul';container.append(legend);
 if(!enabled){const p=document.createElement('p');p.textContent='Histórico conservado / Economy desactivado';container.append(p)}
 const grid=document.createElement('div');grid.className='economy-news-grid';container.append(grid);
 for(const [i,o] of rows.entries()){
  const property=newsProperty(o),card=document.createElement('article');card.className='economy-news-card';card.dataset.newsProperty=property.key;card.style.setProperty('--feed-color',property.color);
  try{const url=new URL(o.metadata?.url);if(['https:','http:'].includes(url.protocol)){card.dataset.newsUrl=url.href}}catch{}
  if(!card.dataset.newsUrl)card.setAttribute('aria-disabled','true');else card.addEventListener('click',event=>{if(!event.target.closest('a,button,input'))window.open(card.dataset.newsUrl,'_blank','noopener,noreferrer')});
  const number=document.createElement('b');number.className='economy-news-number';number.textContent=String(i+1).padStart(2,'0');
  const topic=document.createElement('span');topic.className='economy-news-topic';topic.textContent=property.name;
  const title=document.createElement('a');title.className='economy-news-title';if(card.dataset.newsUrl){title.href=card.dataset.newsUrl;title.target='_blank';title.rel='noopener noreferrer'}title.textContent=readableNewsText(o.metadata?.originalTitle||o.value);
  const meta=document.createElement('span');meta.className='economy-news-source';meta.textContent=readableNewsText(o.metadata?.domain||o.source)+' / '+readableNewsText(o.region||'GLOBAL');
  const date=document.createElement('small'),d=new Date(o.referencePeriod);date.textContent=(Number.isNaN(d.getTime())?readableNewsText(o.referencePeriod):d.toLocaleDateString('es-ES'))+(o.stale?' / HISTÓRICO':'');
  card.title=title.textContent+' / '+meta.textContent+' / '+date.textContent+' / Tema detectado: '+property.name;
  card.append(number,topic,title,createNewsMedia(o,i),meta,date);grid.append(card);
 }
}