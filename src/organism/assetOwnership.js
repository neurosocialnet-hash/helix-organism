export const ASSET_OWNERSHIP_DIRECTIVE=Object.freeze({name:'BTC_EXCLUSIVE_SEVENBEE_V1',btcOwner:'SEVENBEE',host:'HELIX',memoryPolicy:'SEPARATE_DECISION_DOMAINS_KEEP_HISTORY'});
export const isBitcoinAsset=asset=>/^BTC(?:$|[-_/])/.test(String(asset||'').trim().toUpperCase());
export function canOperateAsset(owner,asset){return !isBitcoinAsset(asset)||owner==='SEVENBEE';}
