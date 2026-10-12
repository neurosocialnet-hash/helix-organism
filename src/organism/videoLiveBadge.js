export function mountVideoLiveBadges(container){
 for(const video of container.querySelectorAll('iframe')){
  const host=video.closest('.temperature-media-frame,.global-media-card');
  if(!host||host.querySelector('.video-live-badge'))continue;
  const badge=document.createElement('span');badge.className='video-live-badge';badge.setAttribute('aria-label','Canal LIVE');badge.innerHTML='<i aria-hidden="true"></i>LIVE';host.append(badge);
 }
}
