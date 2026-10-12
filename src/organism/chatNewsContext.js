export async function refreshChatNews(previous={},fetchImpl=fetch,now=Date.now()) {
  if(now-Number(previous.fetchedAt||0)<120000)return previous;
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),5000);
  try {
    const response=await fetchImpl('http://127.0.0.1:3001/news',{signal:controller.signal});
    if(!response.ok)throw new Error(`news-${response.status}`);
    const body=await response.json();
    const allowed=new Set(['BLOOMBERG','CNBC','IMF','ECB','BANK OF ENGLAND','FINANCIAL TIMES','REUTERS']);
    const items=(body.news||[]).filter(item=>allowed.has(String(item.source||item.feedSource||'').toUpperCase())).slice(0,24).map(item=>({source:item.source||item.feedSource,title:item.title,date:item.date||item.publishedAt,url:item.url||item.link||null,assets:item.assets||[],geography:item.geography||null,economicWeight:item.economicWeight??null}));
    return {fetchedAt:now,items,sources:[...new Set(items.map(item=>item.source))],
      status:items.length?'FEED_CONTEXT_AVAILABLE':'NO_MATCHING_NEWS',error:null,
      lastAttemptAt:now,origin:'HELIX_PUBLIC_FEEDS',internetConnectionVerified:false};
  } catch(error) {
    return {...previous,status:'FEED_UNAVAILABLE',error:String(error.message||error),lastAttemptAt:now};
  } finally {clearTimeout(timer)}
}
