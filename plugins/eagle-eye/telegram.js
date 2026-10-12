export class TelegramDeliveryError extends Error{
 constructor(message,ambiguous=false){super(message);this.ambiguous=ambiguous;}
}
export class TelegramConnector{
 constructor({fetchImpl=fetch}={}){this.fetchImpl=fetchImpl;}
 async call(method,credentials,payload,signal){
  if(!credentials.botToken||!credentials.chatId)throw new TelegramDeliveryError('Configura el bot y el destino de Telegram');
  let response,body;
  try{
   response=await this.fetchImpl('https://api.telegram.org/bot'+credentials.botToken+'/'+method,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:signal?AbortSignal.any([signal,AbortSignal.timeout(15000)]):AbortSignal.timeout(15000)});
   body=await response.json();
  }catch{throw new TelegramDeliveryError('Sin confirmacion de Telegram; comprueba el destino antes de reintentar',method==='sendMessage');}
  if(!response.ok||body.ok!==true)throw new TelegramDeliveryError('Telegram rechazo la solicitud (HTTP '+response.status+')',response.status>=500&&method==='sendMessage');
  return body.result;
 }
 async status(credentials,signal){const bot=await this.call('getMe',credentials,{},signal);return {connected:true,botId:bot.id,username:bot.username};}
 async send(credentials,text,signal){const receipt=await this.call('sendMessage',credentials,{chat_id:credentials.chatId,text,link_preview_options:{is_disabled:true}},signal);return {messageId:receipt.message_id,sentAt:new Date(receipt.date*1000).toISOString()};}
}
