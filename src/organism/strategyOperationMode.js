import {MICRO_STRATEGY_ID} from './microInvestment.js';
export const STRATEGY_OPERATION_MODE='STRATEGY_DEVS_ECONOMY';
import {CANDLE_MEMORY_DIRECTIVE,candleStrategy} from './candleStrategies.js';
const storageKey='helix.strategy-operation-mode.v1';
export function strategyModeActive(snapshot){return snapshot.executionMode==='PAPER'&&snapshot.state?.strategyOperationMode===STRATEGY_OPERATION_MODE;}
export function strategyOperationContext(snapshot,references=[],asset=null,now=Date.now(),strategyId=null){
 const memory=snapshot.confidenceCalibration;
 const memoryReady=memory?.source==='C_CONSOLIDATED_MEMORY'&&memory.access==='READ_ONLY'&&memory.sourceWrites===0&&Number.isFinite(memory.checkedAt)&&now-memory.checkedAt>=-60000&&now-memory.checkedAt<900000;
 const economyTime=Number(snapshot.economy?.timestamp)||Date.parse(snapshot.economy?.timestamp||'');
 const economyReady=snapshot.economy?.enabled===true&&Number.isFinite(economyTime)&&now-economyTime>=-60000&&now-economyTime<900000;
 const projects=references.filter(r=>r.asset&&r.projectId&&(!asset||r.asset===asset));
 const optionalMemory=strategyModeActive(snapshot)&&!!candleStrategy(strategyId);
 if(strategyId===MICRO_STRATEGY_ID)return {mode:'MICRO_FRACTIONAL_PAPER',scope:'PAPER_ONLY',memoryDirective:CANDLE_MEMORY_DIRECTIVE,memoryRequired:false,memoryReady,economyReady,ready:true,reason:'MICRO_INDEPENDENT_PAPER',confidenceValidated:false};
 return {mode:STRATEGY_OPERATION_MODE,scope:'PAPER_ONLY',memoryDirective:optionalMemory?CANDLE_MEMORY_DIRECTIVE:null,memoryRequired:!optionalMemory,memorySource:memory?.source||null,memoryCheckedAt:memory?.checkedAt||null,memoryReady,economyReady,economyRegime:snapshot.economy?.regime||null,projectIds:projects.map(p=>p.projectId),ready:(optionalMemory||memoryReady)&&economyReady&&projects.length>0,reason:!optionalMemory&&!memoryReady?'STRATEGY_SUPERMEMORY_UNAVAILABLE':!economyReady?'STRATEGY_ECONOMY_UNAVAILABLE':!projects.length?'STRATEGY_DEV_ASSET_UNAVAILABLE':'STRATEGY_CONTEXT_READY',confidenceValidated:false};
}
export function mountStrategyOperationMode(organism){
 const button=document.createElement('button');button.type='button';button.className='strategy-operation-toggle';
 button.title='ON: selecciona activos de proyectos Devs y los contrasta con Economy y Supermemory. OFF: seleccion adaptativa. Para iniciar o pausar compras y ventas utiliza AUTO PAPER en la pestana Paper Trading.';
 const parent=document.querySelector('.automatic-paper .paper-head');if(!parent)return null;parent.append(button);
 const render=()=>{const enabled=organism.state.strategyOperationMode===STRATEGY_OPERATION_MODE;button.dataset.state=enabled?'on':'off';button.innerHTML='<span class="strategy-mode-label">PAPER | DEV + ECONOMY</span><strong class="strategy-mode-state"><i aria-hidden="true"></i>'+(enabled?'ACTIVADO':'DESACTIVADO')+'</strong>';button.setAttribute('aria-label','Modo paper con activos Devs y contexto Economy '+(enabled?'activado':'desactivado'));button.setAttribute('aria-pressed',String(enabled));button.style.color=enabled?'#39ff8a':'#ffcc55';};
 try{if(localStorage.getItem(storageKey)===STRATEGY_OPERATION_MODE)organism.state.strategyOperationMode=STRATEGY_OPERATION_MODE;}catch{}
 button.onclick=()=>{const enabled=organism.state.strategyOperationMode!==STRATEGY_OPERATION_MODE;organism.state.strategyOperationMode=enabled?STRATEGY_OPERATION_MODE:'ADAPTIVE';if(enabled){for(const bee of organism.bee.bees)if(bee.active!==false&&bee.sessionMode==='LEARNING')bee.sessionMode='OPERATING';}try{localStorage.setItem(storageKey,organism.state.strategyOperationMode);}catch{}render();};
 render();return button;
}
