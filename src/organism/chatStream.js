export async function readChatResponse(response,onUpdate=()=>{}) {
  if(!response.headers?.get('content-type')?.includes('text/event-stream')){
    const result=await response.json();
    if(!response.ok||!result.answer)throw Error(result.error||`AI_HTTP_${response.status}`);
    return result;
  }
  const reader=response.body.getReader(),decoder=new TextDecoder();let buffer='',result=null;
  try{
    while(true){
      const {value,done}=await reader.read();buffer+=done?decoder.decode():decoder.decode(value,{stream:true});
      const lines=buffer.split('\n');buffer=done?'':lines.pop();
      for(const line of lines){
        if(!line.startsWith('data:'))continue;
        const event=JSON.parse(line.slice(5).trim());
        if(event.type==='error')throw Error(event.error||'AI_STREAM_ERROR');
        if(event.type==='done')result=event;
        else onUpdate(event);
      }
      if(done)break;
    }
  }finally{reader.releaseLock()}
  if(!result?.answer)throw Error('AI_STREAM_INTERRUPTED');
  return result;
}
