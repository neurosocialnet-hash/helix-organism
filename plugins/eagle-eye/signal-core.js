import {createHash} from 'node:crypto';
import {analyzeEagleMarket} from '../../src/organism/eagleActionLogic.js';
export const DEFAULT_SYMBOLS=['NVDA','ASML','AVGO','AMD','TSM','FSLR','NEE','REP.MC','SAN.MC','BBVA.MC','IBE.MC','ITX.MC','EURUSD=X','GBPUSD=X','USDJPY=X','EURJPY=X','GC=F','BTC-USD'];
export const DEFAULT_CONFIG={enabled:false,intervalSeconds:900,symbols:DEFAULT_SYMBOLS,minScore:8,maxDataAgeDays:5,autoSend:false};
const mean=a=>a.reduce((s,n)=>s+n,0)/a.length;
export function validateConfig(input){
 if(!input||typeof input.enabled!=='boolean'||typeof input.autoSend!=='boolean')throw Error('enabled y autoSend deben ser booleanos');
 if(input.autoSend&&!input.enabled)throw Error('Activa el plugin antes de activar el envio automatico');
 if(!Number.isInteger(input.intervalSeconds)||input.intervalSeconds<300||input.intervalSeconds>86400)throw Error('Intervalo permitido: 300..86400 segundos');
 if(!Number.isFinite(input.minScore)||input.minScore<1||input.minScore>20)throw Error('Puntuacion minima permitida: 1..20');
 if(!Number.isInteger(input.maxDataAgeDays)||input.maxDataAgeDays<1||input.maxDataAgeDays>7)throw Error('Antiguedad permitida: 1..7 dias');
 if(!Array.isArray(input.symbols)||!input.symbols.length||input.symbols.length>200||input.symbols.some(s=>typeof s!=='string'||! /^[A-Z0-9][A-Z0-9.^=\-]{0,23}$/.test(s)))throw Error('Introduce entre 1 y 200 simbolos de mercado validos');
 return {...DEFAULT_CONFIG,enabled:input.enabled,autoSend:input.autoSend,intervalSeconds:input.intervalSeconds,minScore:input.minScore,maxDataAgeDays:input.maxDataAgeDays,symbols:[...new Set(input.symbols)]};
}
export function newsSentiment(news=[]){
 let bullish=0,bearish=0;
 for(const item of news.slice(0,10)){const title=String(item.title||'').toLowerCase();if(['surge','beat','growth','bull'].some(w=>title.includes(w)))bullish++;if(['crash','fear','drop','bear'].some(w=>title.includes(w)))bearish++;}
 return bullish-bearish;
}
export function analyzeSymbol(symbol,raw,{now=Date.now(),config=DEFAULT_CONFIG,sentiment=0}={}){
 const analysis=analyzeEagleMarket(symbol,raw,{now,config,sentiment});
 const id=createHash('sha256').update(JSON.stringify([symbol,analysis.marketDate,analysis.side,'legacy-valid-rules-v1'])).digest('hex');
 return {...analysis,id};
}
export function formatSignal(signal){
 return ['OJO DE AGUILA | '+signal.side+' CFD',signal.symbol,'Entrada: '+signal.entry.toFixed(4),'Objetivo: '+signal.target.toFixed(4),'Stop: '+signal.stop.toFixed(4),'RSI: '+signal.metrics.rsi.toFixed(2),'Momentum: '+signal.metrics.momentum.toFixed(2)+'%','Macro: '+signal.metrics.macro.toFixed(2)+'%','Puntuacion de reglas: '+signal.score.toFixed(2),'Datos: '+signal.marketDate+' | '+signal.source,'Señal informativa; no representa una orden ejecutada.'].join('\n');
}
