const known=new Set(['NKE','AAPL','NVDA','PLTR','KO','FSLR','NEE']);
export const assetLogoPath=symbol=>known.has(String(symbol).toUpperCase())?'/asset-logos/'+String(symbol).toUpperCase()+'.ico':null;
export function assetLogoMarkup(symbol){const path=assetLogoPath(symbol);return path?'<img class="dev-asset-logo" src="'+path+'" alt="Logotipo de '+symbol+'" loading="lazy" width="48" height="48">':'';}
