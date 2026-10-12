import {canOperateAsset} from './assetOwnership.js';
export const DEFAULT_DEV_ASSETS=Object.freeze(['NKE','AAPL','NVDA','PLTR','KO']);
export const devAssetName=symbol=>({NKE:'Nike',AAPL:'Apple',NVDA:'Nvidia',PLTR:'Palantir',KO:'Coca-Cola'})[symbol]||symbol;
export function validateDevAssets(input){
 if(!Array.isArray(input)||input.length>32)throw Error('La lista admite hasta 32 activos.');
 if(input.some(symbol=>typeof symbol!=='string'))throw Error('Cada activo debe tener un símbolo de texto; no se admiten valores nulos.');
 const assets=input.map(symbol=>String(symbol).trim().toUpperCase());
 if(assets.some(symbol=>! /^[A-Z][A-Z0-9.-]{0,23}$/.test(symbol)))throw Error('Introduce un símbolo bursátil válido, por ejemplo AAPL.');
 if(assets.some(symbol=>!canOperateAsset('HELIX',symbol)))throw Error('BTC pertenece exclusivamente a 7Bee.');
 if(new Set(assets).size!==assets.length)throw Error('El activo ya está incluido.');
 return assets;
}
