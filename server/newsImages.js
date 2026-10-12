function safe(value,base){try{const url=new URL(String(value).replace(/&amp;/g,'&'),base);return ['http:','https:'].includes(url.protocol)&&!url.username&&!url.password?url.href:null}catch{return null}}
export function extractFeedImage(xml,base){
 for(const match of xml.matchAll(/<(media:thumbnail|media:content|enclosure)\b([^>]*)>/gi)){
  const attrs=Object.fromEntries([...match[2].matchAll(/([\w:]+)\s*=\s*["']([^"']*)["']/g)].map(x=>[x[1].toLowerCase(),x[2]]));
  if(match[1].toLowerCase()==='enclosure'&&!String(attrs.type||'').startsWith('image/'))continue;
  if(attrs.medium&&attrs.medium!=='image')continue;if(attrs.type&&!attrs.type.startsWith('image/'))continue;
  const url=safe(attrs.url,base);if(url)return url;
 }
 const html=xml.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"');
 const src=html.match(/<img\b[^>]*\bsrc\s*=\s*["']([^"']+)["']/i)?.[1];return src?safe(src,base):null;
}
