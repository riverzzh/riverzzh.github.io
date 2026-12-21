'use strict';
// Text and navigation use CSS cursors. Only the moving media controls
// replace the pointer, and only while a mouse is over a playable surface.
(() => {
  const enabled=matchMedia('(any-hover:hover) and (any-pointer:fine) and (prefers-reduced-motion:no-preference) and (forced-colors:none)');
  const cue=document.createElement('div');
  cue.id='media-cursor';
  cue.setAttribute('aria-hidden','true');
  cue.innerHTML=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2">
    <path class="symbol-play" d="M7 4.5 20 12 7 19.5Z" fill="currentColor"/>
    <path class="symbol-pause" d="M8 5v14m8-14v14" stroke-width="3.8"/>
    <path class="symbol-zoom" d="M4 12h16M12 4v16"/>
    <path class="symbol-next" d="M3 12h18m-8-8 8 8-8 8"/>
    <path class="symbol-flip" d="M3 18Q5 4 21 9M16 3l5 6-7 4"/>
  </svg>`;
  document.body.append(cue);
  let active, idle;
  function clear(){
    if(!active)return;
    clearTimeout(idle);
    active.classList.remove('media-hover');
    active=null;
    cue.removeAttribute('data-action');
    cue.classList.remove('rest');
  }
  function move(event,action){
    const surface=event.currentTarget;
    if(event.pointerType!=='mouse'||!enabled.matches||surface.disabled||document.querySelector('dialog[open]')){
      clear();return;
    }
    if(active!==surface){
      clear();
      active=surface;
      active.classList.add('media-hover');
    }
    if(surface.classList.contains('next-reel'))action='play';
    if(cue.dataset.action!==action)cue.dataset.action=action;
    cue.style.transform='translate3d('+event.clientX+'px,'+event.clientY+'px,0) translate(-50%,-50%)';
    clearTimeout(idle);
    cue.classList.remove('rest');
    if(action==='reel')idle=setTimeout(()=>cue.classList.add('rest'),1100);
  }
  for(const [selector,action] of [
    ['.panorama,.report-image','play'],['.reel-toggle','reel'],
    ['.enlarge,.print','zoom'],['.turnback','prev'],['.advance','next'],['.turn-print','flip']
  ]){
    for(const surface of document.querySelectorAll(selector)){
      surface.addEventListener('pointermove',e=>move(e,action),{passive:true});
      surface.addEventListener('pointerleave',()=>{if(active===surface)clear()});
    }
  }
  document.addEventListener('pointercancel',clear);
  document.addEventListener('keydown',clear,true);
  document.addEventListener('visibilitychange',clear);
  window.addEventListener('blur',clear);
  window.addEventListener('pagehide',clear);
  enabled.addEventListener('change',clear);
  const dialogs=new MutationObserver(clear);
  for(const dialog of document.querySelectorAll('dialog'))dialogs.observe(dialog,{attributes:true,attributeFilter:['open']});
})();
