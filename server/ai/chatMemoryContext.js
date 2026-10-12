// Bound the read-only transport, never mutate or rewrite the memory itself.
export function chatMemoryContext(state, limit=6000) {
  const serialized=JSON.stringify(state);
  if(serialized.length<=limit)return state;
  return {truncated:true,originalCharacters:serialized.length,
    format:'JSON_EXCERPT_NOT_COMPLETE_STATE',excerpt:serialized.slice(0,limit),
    notice:'Partial memory excerpt. Omitted data is unavailable; do not infer it.'};
}

export async function readChatMemory(read, timeoutMs=5000) {
  let timer;
  try {
    return await Promise.race([Promise.resolve().then(read),new Promise((_,reject)=>{
      timer=setTimeout(()=>reject(new Error('memory-context-timeout')),timeoutMs);
    })]);
  } finally { clearTimeout(timer) }
}
