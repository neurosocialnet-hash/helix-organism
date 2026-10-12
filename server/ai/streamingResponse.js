export function visibleAnswer(raw){
  return raw.replace(/<think>[\s\S]*?(?:<\/think>|$)/g,'').replace(/<[^>]*$/,'').trim();
}
export async function consumeModelStream(body,onEvent,model){
  const reader=body.getReader(),decoder=new TextDecoder();let buffer='',raw='',answer='',chunks=0;
  try{
    while(true){
      const {value,done}=await reader.read();
      buffer+=done?decoder.decode():decoder.decode(value,{stream:true});
      const lines=buffer.split('\n');buffer=done?'':lines.pop();
      for(const line of lines){
        if(!line.startsWith('data:'))continue;
        const text=line.slice(5).trim();if(!text||text==='[DONE]')continue;
        const packet=JSON.parse(text),delta=packet.choices?.[0]?.delta;
        if(packet.error)throw Error(packet.error.message||'model-stream-error');
        if(!delta)continue;
        chunks++;raw+=delta.content||'';
        const visible=visibleAnswer(raw);
        onEvent({type:'progress',phase:'GENERATING',receivedChunks:chunks});
        if(visible!==answer){answer=visible;onEvent({type:'answer',answer})}
      }
      if(done)break;
    }
  }finally{reader.releaseLock()}
  if(!answer)throw Error('empty-local-model-response');
  return {answer,provider:'llamafile',model};
}
