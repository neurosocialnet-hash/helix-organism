import {EAGLE_PIES} from './eaglePiePromotions.js';
export function newsImageUrl(o={}){
 const m=o.metadata||{},raw=m.imageUrl||m.image||m.thumbnail||m.socialimage||o.imageUrl;
 if(typeof raw!=='string'||!raw.trim())return null;
 try{const u=new URL(raw,m.url||undefined);return ['http:','https:'].includes(u.protocol)&&!u.username&&!u.password?u.href:null}catch{return null}
}
export function createPiePromotion(index=0){
 const pie=EAGLE_PIES[index%EAGLE_PIES.length],ad=document.createElement('a');ad.className='economy-pie-ad';ad.dataset.pie=pie.id;ad.href=pie.url;ad.target='_blank';ad.rel='noopener noreferrer';ad.title=pie.title+' / '+pie.description;
 const label=document.createElement('small');label.textContent='PUBLICIDAD / OJO DE ÁGUILA';
 const name=document.createElement('strong');name.textContent=pie.id;
 const brand=document.createElement('span');brand.textContent='Trading 212 / Ver cartera compartida';
 ad.append(label,name,brand);return ad;
}
export function createNewsMedia(o,index=0){
 const frame=document.createElement('div');frame.className='economy-news-media';const url=newsImageUrl(o);
 if(!url){frame.append(createPiePromotion(index));return frame}
 const image=document.createElement('img');image.className='economy-news-image';image.src=url;image.alt='';image.loading='lazy';image.decoding='async';image.referrerPolicy='no-referrer';image.addEventListener('error',()=>frame.replaceChildren(createPiePromotion(index)),{once:true});frame.append(image);return frame;
}
