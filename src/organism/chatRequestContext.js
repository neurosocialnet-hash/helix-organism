// Bound transport data before the server guard; keep the full local context intact.
export function chatRequestContext(context,budget=12000){
  let truncated=false;
  const compact=(value,depth=0)=>{
    if(typeof value==='string'&&value.length>400){truncated=true;return value.slice(0,400)}
    if(value===null||typeof value!=='object')return value;
    if(depth>=5){truncated=true;return {omitted:true}}
    if(Array.isArray(value)){if(value.length>6)truncated=true;return value.slice(-6).map(v=>compact(v,depth+1))}
    const entries=Object.entries(value);if(entries.length>24)truncated=true;
    return Object.fromEntries(entries.slice(0,24).map(([k,v])=>[k,compact(v,depth+1)]));
  };
  const result={transport:{truncated:false,omittedKeys:[]}},priority=['mode','tick','dataQuality','market','portfolio','system','directive','strategy','hive','recentOrders','learning','technical','externalKnowledge'];
  const keys=[...priority.filter(k=>k in context),...Object.keys(context).filter(k=>!priority.includes(k))];
  for(const key of keys){result[key]=compact(context[key]);if(JSON.stringify(result).length>budget-1000){delete result[key];result.transport.omittedKeys.push(key.slice(0,80));truncated=true}}
  result.transport.truncated=truncated;
  return result;
}
