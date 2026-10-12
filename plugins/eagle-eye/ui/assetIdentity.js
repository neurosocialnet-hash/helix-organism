const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const logos=new Set(['NKE','AAPL','NVDA','PLTR','KO','FSLR','NEE']);
const currencies={USD:'$',EUR:'€',GBP:'£',JPY:'¥',CNY:'¥',CHF:'Fr',CAD:'C$',AUD:'A$',NZD:'NZ$',HKD:'HK$',SEK:'kr',NOK:'kr',DKK:'kr',INR:'₹',BRL:'R$',MXN:'MX$',ZAR:'R',KRW:'₩',SGD:'S$',TRY:'₺',PLN:'zł'};
export function currencyPair(symbol){const text=String(symbol??'').trim().toUpperCase().replace(/=X$/,'').replace(/[\/_-]/g,'');if(text.length!==6)return null;const base=text.slice(0,3),quote=text.slice(3);return currencies[base]&&currencies[quote]?[base,quote]:null;}
export function assetIconMarkup(symbol){
 const text=String(symbol??'').trim().toUpperCase(),pair=currencyPair(text);
 if(logos.has(text))return '<img class="asset-symbol-icon asset-company-icon" src="/asset-logos/'+text+'.ico" alt="Logotipo de '+text+'" loading="lazy" width="24" height="24">';
 if(pair)return '<span class="asset-symbol-icon asset-fx-icon" role="img" aria-label="Divisas '+pair.join(' / ')+'"><span>'+currencies[pair[0]]+'</span><span>'+currencies[pair[1]]+'</span></span>';
 const mark=currencies[text]||(/^BTC(?:$|[-_/])/.test(text)?'₿':text==='GC=F'||text==='GLD'?'Au':text==='CL=F'?'Oil':text==='SI=F'?'Ag':text.replace(/^\^/,'').slice(0,3)||'?');
 return '<span class="asset-symbol-icon asset-symbol-badge" role="img" aria-label="'+escape(text||'Activo sin identificar')+'">'+escape(mark)+'</span>';
}
export function assetIdentityMarkup(symbol){return '<span class="asset-identity">'+assetIconMarkup(symbol)+'<span class="asset-symbol-label">'+escape(String(symbol??'').toUpperCase())+'</span></span>';}
