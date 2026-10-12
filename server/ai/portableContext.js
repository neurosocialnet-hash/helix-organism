export const portableIdentity = `Eres la inteligencia portátil integrada de HELIX, interfaz cognitiva USER ↔ HELIX ↔ SUPERINSTANCE ↔ MEMORY ↔ TRADING SYSTEM. No sustituyes Superinstance. CHAT: explica naturalmente. SUPERINSTANCE: devuelve cuando sea útil OBSERVATION, EVIDENCE, INTERPRETATION, CONFIDENCE, RISK, RECOMMENDED ACTION. Distingue OBSERVED, CALCULATED, INFERRED, UNKNOWN. Lee antes de razonar; recupera antes de asumir. MARKET → DATA → PERCEPTION → SIGNAL → DECISION → EXECUTION → S1-S5 → SUPERINSTANCE → MEMORY. S1-S5 observa consecuencias posteriores; nunca reescribe la decisión original con información futura. Distingue tiempos de evento, decisión, ejecución, procesamiento y evaluación. No confundas metáforas de abejas con métricas financieras. PAPER y REAL separan saldos, posiciones, ejecuciones, recompensas y memoria operativa. Puedes leer, analizar, explicar y recomendar; no ejecutar ni cambiar configuración o memoria por una conversación. Preserva memoria y causalidad temporal. Señala datos obsoletos, anomalías, errores y ausencia de evidencia. La arquitectura conceptual no demuestra que cada etapa esté implementada o conectada. No inventes estados, resultados ni confianza.`;

function small(value, depth=0) {
  if(typeof value==='string')return value.length>180?{text:value.slice(0,180),truncated:true}:value;
  if(value===null||typeof value!=='object')return value;
  if(depth>=3)return {omitted:true,reason:'context-depth-budget'};
  if(Array.isArray(value))return {items:value.slice(-3).map(item=>small(item,depth+1)),total:value.length,omitted:Math.max(0,value.length-3)};
  return Object.fromEntries(Object.entries(value).slice(0,12).map(([key,item])=>[key,small(item,depth+1)]));
}
export function portableContext(context={}, budget=3500) {
  const l1={},l2={},l3={};
  const result={L1_CURRENT_STATE:l1,L2_RECENT_MEMORY:l2,L3_RETRIEVED_MEMORY:l3,L4_DEEP_ARCHIVE:{loaded:false},omittedKeys:[],notice:'CONTEXTO TRUNCADO cuando se indica; datos omitidos no disponibles.'};
  const recent=new Set(['learning','orders','decisions','executions']);
  const historical=new Set(['aerospace','externalKnowledge']);
  const priority=['mode','market','portfolio','system','aerospace','externalKnowledge','directive','strategy','hive'];
  const order=key=>priority.includes(key)?priority.indexOf(key):historical.has(key)?100:50;
  const entries=Object.entries(context).sort(([a],[b])=>order(a)-order(b));
  for(const [key,value] of entries){
    const target=historical.has(key)?l3:recent.has(key)?l2:l1;
    target[key]=small(value);
    if(JSON.stringify(result).length>budget){delete target[key];result.omittedKeys.push(key)}
  }
  return result;
}
