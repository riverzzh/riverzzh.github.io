'use strict';
(() => {
  function legacy(){
    if(!/^#story-[\w-]{11}$/.test(location.hash))return false;
    location.replace('highlights.html'+location.search+location.hash);
    return true;
  }
  if(legacy())return;
  addEventListener('hashchange',legacy);

  const links=all('.inline-film,.inline-social'),clips=all('.print-frame video,.social-frames');
  let hover=null,focus=null,visible=true,preview=null;
  function sync(){
    const enabled=visible&&!document.hidden&&!reduced.matches&&!navigator.connection?.saveData
      &&!theater.open&&toggle.getAttribute('aria-expanded')==='false';
    preview=enabled&&(hover||focus);
    for(const clip of clips){
      if(clip.classList.contains('social-frames')){
        clip.classList.toggle('show',clip===preview);
        continue;
      }
      if(clip!==preview){
        clip.classList.remove('show');
        clip.pause();
        continue;
      }
      if(!clip.hasAttribute('src'))clip.src=clip.dataset.clip;
      if(clip.paused)clip.play().catch(()=>{if(clip.paused)clip.classList.remove('show')});
    }
  }
  links.forEach((link,i)=>{
    const clip=clips[i];
    if(clip.matches('video')){
      clip.muted=true;
      clip.onplaying=()=>clip.classList.toggle('show',clip===preview);
      clip.onerror=()=>clip.classList.remove('show');
    }
    link.onpointerenter=e=>{if(e.pointerType==='mouse'){hover=clip;sync()}};
    link.onpointerleave=()=>{hover=null;sync()};
    link.onfocus=()=>{if(link.matches(':focus-visible')){focus=clip;sync()}};
    link.onblur=()=>{focus=null;sync()};
    link.addEventListener('click',reset);
  });
  function reset(){hover=focus=null;sync()}
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape')reset();
    if(e.key==='Tab'){hover=null;sync()}
  });
  for(const [el,attr] of [[theater,'open'],[toggle,'aria-expanded']]){
    new MutationObserver(sync).observe(el,{attributes:true,attributeFilter:[attr]});
  }
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()}).observe($('.print-frame'));
  theater.addEventListener('close',reset);
  reduced.addEventListener('change',sync);
  document.addEventListener('visibilitychange',sync);
  addEventListener('pagehide',reset);
})();
