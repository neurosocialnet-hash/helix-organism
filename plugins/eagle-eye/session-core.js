import {newAccounting,applyAccounting,paperPerformance} from './paper-performance.js';
import {canOperateAsset} from '../../src/organism/assetOwnership.js';
import {longTermDevAnalysis} from './long-term-dev.js';

import {randomUUID} from 'node:crypto';
import {DEFAULT_CONFIG,validateConfig,analyzeSymbol,newsSentiment} from './signal-core.js';
export class EagleSession{
 constructor({market,connector,resources=null,getCompletedResearch=null,getCredentials=()=>({})}={}){
  this.getCompletedResearch=getCompletedResearch;this.devResearch={entries:[],available:false};
  this.positionResearch={};
  this.market=market;this.connector=connector;this.resources=resources;this.experiments=[];this.restoredRunOffset=0;this.getCredentials=getCredentials;
  this.config={...DEFAULT_CONFIG,enabled:true,autoSend:false,symbols:[...DEFAULT_CONFIG.symbols],autoPaper:true};
  this.accounting=newAccounting();this.valuationQuotes={};this.markJob=null;this.lastMarkedAt=0;
  this.signals=new Map();this.runs=[];this.paper={currency:'USD',initialCash:100,cash:100,positions:{},orders:[],feeRate:.001};
  this.createdAt=new Date().toISOString();this.scanJob=null;this.timer=null;this.error=null;this.channel={configured:false,connected:false};this.generation=0;
 }
 schedule(){clearTimeout(this.timer);if(this.config.enabled){this.timer=setTimeout(()=>{this.startScan();this.schedule()},this.config.intervalSeconds*1000);this.timer.unref?.()}}
 configure(input){
  const validated=validateConfig({...input,autoSend:false});
  if(typeof input.autoPaper!=='boolean')throw Error('autoPaper debe ser booleano');
  this.generation++;this.config={...validated,autoPaper:input.autoPaper};this.schedule();return this.state();
 }
 state(){
  const credentials=this.getCredentials();
  return {id:'eagle-eye',name:'OJO DE AGUILA',version:'1.1.0-session-only',config:this.config,createdAt:this.createdAt,
   memory:{persistent:false,storage:'RAM_SESSION_ONLY',databaseCreated:false,resetOnRestart:true,sharedWithHelix:false,sharedWithSevenBee:false},
   counts:{signals:this.signals.size,runs:this.runs.length+this.restoredRunOffset},signals:[...this.signals.values()].slice(-100).reverse(),lastRun:this.runs.at(-1)||null,
   paper:{...this.paper,positions:{...this.paper.positions},orders:this.paper.orders.slice(-100).reverse()},scanning:!!this.scanJob,error:this.error,
   performance:paperPerformance(this.paper,this.accounting,this.valuationQuotes),paperAccounting:structuredClone(this.accounting),valuationQuotes:structuredClone(this.valuationQuotes),
   resources:this.resources?.state()||null,entryPolicy:this.getCompletedResearch?{source:'COMPLETED_DEV_EXPERIMENTS',horizon:'LONG_TERM',interval:'1d',experimental:true}:null,devResearch:structuredClone(this.devResearch),positionResearch:structuredClone(this.positionResearch),experiments:this.experiments.slice(-100).reverse(),
   channel:{...this.channel,provider:'telegram',configured:!!(credentials.botToken&&credentials.chatId),automaticSending:false},
   real:{mode:'INFORMATION_ONLY',executionEnabled:false,autonomous:false,ordersSent:0},
   capabilities:{signals:true,paperBuy:true,paperSell:true,telegram:true,persistentMemory:false,realOrders:false}};
 }
 restoreTransfer(saved){
  const config=validateConfig({...saved.config,autoSend:false});this.config={...config,autoPaper:!!saved.config.autoPaper};
  const p=saved.paper;if(!p||!Number.isFinite(p.cash)||p.cash<0||p.currency!=='USD'||Object.values(p.positions||{}).some(v=>!Number.isFinite(v)||v<0))throw Error('Invalid RAM session transfer');
  this.paper={currency:'USD',initialCash:p.initialCash,cash:p.cash,feeRate:p.feeRate,positions:structuredClone(p.positions),orders:structuredClone(p.orders).reverse()};
  if(saved.paperAccounting)this.accounting=structuredClone(saved.paperAccounting);else{this.accounting=newAccounting();for(const order of this.paper.orders)applyAccounting(this.accounting,order);for(const [symbol,quantity] of Object.entries(this.paper.positions))if(Math.abs((this.accounting.quantities[symbol]||0)-quantity)>1e-8)this.accounting.complete=false}
  this.valuationQuotes=structuredClone(saved.valuationQuotes||{});
  this.positionResearch=structuredClone(saved.positionResearch||{});
  this.signals=new Map((saved.signals||[]).reverse().map(s=>[s.id,structuredClone(s)]));this.runs=saved.lastRun?[structuredClone(saved.lastRun)]:[];this.restoredRunOffset=Math.max(0,(saved.counts?.runs||0)-this.runs.length);this.channel={...saved.channel};this.createdAt=saved.createdAt;this.experiments=(saved.experiments||[]).slice().reverse();
 }
 startScan(){
  if(!this.config.enabled)throw Error('OJO DE AGUILA esta OFF');
  if(this.scanJob)return;
  this.scanJob=this.scan().catch(e=>{this.error=e.message}).finally(()=>{this.scanJob=null});
 }
 async scan(){
  const token=this.generation,config={...this.config,symbols:[...this.config.symbols]},startedAt=new Date().toISOString(),analyses=[],diagnostics=[];
  if(this.getCompletedResearch){
   try{this.devResearch={...await this.getCompletedResearch(),available:true,error:null};}catch(error){this.devResearch={entries:[],available:false,error:error.message};}
   config.symbols=[...new Set([...this.devResearch.entries.map(entry=>entry.asset),...Object.entries(this.paper.positions).filter(([,quantity])=>quantity>0).map(([symbol])=>symbol)])];
   if(!this.devResearch.entries.length)diagnostics.push({status:'WAIT_COMPLETED_DEV_EXPERIMENTS',error:this.devResearch.error||null});
  }
  const sentiment=newsSentiment([]);
  for(const symbol of config.symbols){
   if(token!==this.generation||!this.config.enabled)throw Error('Analisis cancelado');
   try{
    const rows=await this.market.history(symbol);let analysis=analyzeSymbol(symbol,rows,{config,sentiment});
    if(this.resources&&(!this.getCompletedResearch||Number(this.paper.positions[symbol]||0)>0&&!this.positionResearch[symbol]))analysis=await this.resources.evaluate({symbol,rows,analysis,heldQuantity:Number(this.paper.positions[symbol]||0),entryPrice:this.paper.orders.filter(o=>o.symbol===symbol&&o.side==='BUY').at(-1)?.price||0,minScore:config.minScore});
    if(this.getCompletedResearch){
     const research=this.devResearch.entries.find(entry=>entry.asset===symbol);
     const held=Number(this.paper.positions[symbol]||0),position=this.positionResearch[symbol];
     if(position||!held)analysis=longTermDevAnalysis(symbol,rows,analysis,research||position?.devResearch,held);
     if(!held&&!research)analysis={...analysis,side:'WATCH',directive:{...analysis.directive,newEntryReady:false,reason:'WAIT_COMPLETED_DEV_EXPERIMENTS'}};
    }
    this.experiments.push({id:randomUUID(),symbol,at:new Date().toISOString(),side:analysis.side,directive:analysis.directive||null,scope:'OJO_ONLY',executionMode:'PAPER'});this.experiments=this.experiments.slice(-200);
    if(token!==this.generation||!this.config.enabled)throw Error('Analisis cancelado');
    analyses.push(analysis);diagnostics.push({symbol,status:analysis.side==='WATCH'?'WATCH':'SIGNAL',marketDate:analysis.marketDate});
    if(analysis.side!=='WATCH'){
     if(!this.signals.has(analysis.id))this.signals.set(analysis.id,{...analysis,delivery:{status:'PENDING'},scope:'OJO_ONLY',informationalModes:['PAPER','REAL']});
     if(config.autoPaper&&!this.paper.orders.some(o=>o.signalId===analysis.id)){
      try{
       const quote=await this.market.quote(symbol);
       if(token!==this.generation||!this.config.enabled||!this.config.autoPaper)break;
       const quantity=analysis.side==='SELL'?Number(this.paper.positions[symbol]||0):(this.paper.cash*(analysis.directive?.allocationFraction??.02))/(quote.price*(1+this.paper.feeRate));
       if(quantity>0)this.fillPaper({symbol,side:analysis.side,quantity,quote,signalId:analysis.id});
      }catch(e){diagnostics.push({symbol,status:'PAPER_NOT_EXECUTED',error:String(e.message).slice(0,180)})}
     }
    }
   }catch(e){diagnostics.push({symbol,status:'ERROR',error:String(e.message).slice(0,180)})}
  }
  while(this.signals.size>200)this.signals.delete(this.signals.keys().next().value);
  this.runs.push({id:randomUUID(),startedAt,finishedAt:new Date().toISOString(),status:analyses.length?diagnostics.some(d=>d.status==='ERROR')?'PARTIAL':'OK':'NO_DATA',analyzed:analyses.length,signals:analyses.filter(a=>a.side!=='WATCH').length,diagnostics,analyses});
  this.runs=this.runs.slice(-20);this.error=null;return this.state();
 }
 fillPaper({symbol,side,quantity,quote,signalId=null}){
  if(!canOperateAsset('OJO_DE_AGUILA',symbol))throw Error('BTC_EXCLUSIVE_SEVENBEE');
  if(!this.config.enabled)throw Error('Plugin OFF');
  if(!['BUY','SELL'].includes(side)||!Number.isFinite(quantity)||quantity<=0)throw Error('Orden PAPER invalida');
  const researchSignal=signalId?this.signals.get(signalId):null;
  if(side==='BUY'&&this.getCompletedResearch&&!(researchSignal?.symbol===symbol&&researchSignal.directive?.horizon==='LONG_TERM'&&researchSignal.directive?.newEntryReady===true&&this.devResearch.entries.some(entry=>entry.reportId===researchSignal.directive.devResearch?.reportId&&entry.asset===symbol)))throw Error('Entrada requiere experimento Dev concluido y señal de largo plazo');
  if(!quote||!Number.isFinite(quote.price)||quote.price<=0||!Number.isFinite(quote.timestamp)||Date.now()-quote.timestamp>900000||quote.timestamp>Date.now()+300000)throw Error('Cotizacion no actualizada; PAPER espera datos recientes');
  if(quote.currency!=='USD')throw Error('PAPER usa USD; no se simula una conversion de divisas inexistente');
  const value=quantity*quote.price,fee=value*this.paper.feeRate,held=Number(this.paper.positions[symbol]||0);
  if(side==='BUY'&&value+fee>this.paper.cash+1e-8)throw Error('Saldo PAPER insuficiente');
  if(side==='SELL'&&quantity>held+1e-8)throw Error('Posicion PAPER insuficiente');
  this.paper.cash+=side==='BUY'?-(value+fee):value-fee;this.paper.positions[symbol]=Math.max(0,held+(side==='BUY'?quantity:-quantity));
  const order={id:randomUUID(),mode:'PAPER',symbol,side,quantity,price:quote.price,currency:quote.currency,fee,at:new Date().toISOString(),quoteTime:new Date(quote.timestamp).toISOString(),source:quote.source,marketState:quote.marketState,signalId,status:'SIMULATED',realMoney:false};
  applyAccounting(this.accounting,order);this.valuationQuotes[symbol]={...quote};
  if(side==='BUY'&&researchSignal?.directive?.horizon==='LONG_TERM'){this.positionResearch[symbol]={horizon:'LONG_TERM',devResearch:structuredClone(researchSignal.directive.devResearch),entryLogic:researchSignal.directive.entryLogic,exitLogic:researchSignal.directive.exitLogic};order.devResearch=structuredClone(this.positionResearch[symbol]);}
  if(side==='SELL'&&this.paper.positions[symbol]===0)delete this.positionResearch[symbol];
  this.paper.orders.push(order);this.paper.orders=this.paper.orders.slice(-200);return order;
 }
 refreshPaperMarks(){
  if(this.markJob||Date.now()-this.lastMarkedAt<30000)return;this.lastMarkedAt=Date.now();
  this.markJob=Promise.all(Object.entries(this.paper.positions).filter(([,q])=>q>0).map(async([symbol])=>{try{const q=await this.market.quote(symbol);if(q.currency==='USD'&&q.price>0&&Number.isFinite(q.timestamp))this.valuationQuotes[symbol]=q}catch{}})).finally(()=>{this.markJob=null});
 }
 async tradePaper(input){
  const symbol=String(input.symbol||'').toUpperCase();
  if(!this.config.symbols.includes(symbol)&&!(Number(this.paper.positions[symbol])>0))throw Error('Activo fuera del universo configurado');
  const quote=await this.market.quote(symbol);
  return this.fillPaper({symbol,side:input.side,quantity:input.quantity,quote});
 }
 async testChannel(){
  this.channel=await this.connector.status(this.getCredentials());
  try{await this.connector.call('getChat',this.getCredentials(),{chat_id:this.getCredentials().chatId});this.channel.destinationVerified=true}
  catch{this.channel.destinationVerified=false}
  return this.state();
 }
 async sendSignal(id){
  if(!this.config.enabled)throw Error('Plugin OFF');
  const item=this.signals.get(id);if(!item)throw Error('Senal no encontrada');
  if(!['PENDING','FAILED'].includes(item.delivery.status))throw Error('Envio ya realizado o sin confirmacion; comprueba Telegram');
  const token=this.generation;item.delivery={status:'SENDING'};
  try{
   if(token!==this.generation)throw Error('Envio cancelado');
   const value=number=>Number.isFinite(number)?number.toFixed(4):'Sin dato';
   const text='OJO DE AGUILA | INFORMACION PAPER / REAL\n'+item.side+' '+item.symbol+'\nEntrada '+value(item.entry)+' | Stop '+value(item.stop)+' | Objetivo '+value(item.target)+'\nDatos '+item.marketDate+' / '+item.source+'\nSenal informativa. No es una orden ejecutada.';
   const receipt=await this.connector.send(this.getCredentials(),text);item.delivery={status:'SENT',receipt};return this.state();
  }catch(e){item.delivery={status:e.ambiguous?'UNKNOWN':'FAILED'};throw e}
 }
 close(){this.generation++;clearTimeout(this.timer)}
}
