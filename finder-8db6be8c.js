'use strict';
// A point stays under the mouse. Only the viewfinder corners lock to links.
(() => {
  const allowed = matchMedia('(any-hover: hover) and (any-pointer: fine) and (prefers-reduced-motion: no-preference) and (forced-colors: none)');
  if(!CSS.supports('translate','50% 50%'))return;
  const body = document.body;
  const finder = document.createElement('div');
  finder.id = 'finder';
  finder.setAttribute('aria-hidden','true');
  finder.innerHTML = `
    <div class="finder-frame"><span></span><span></span><span></span><span></span></div>
    <div class="finder-point">
      <div class="finder-dial">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8">
          <path class="f-play" d="M7 4.5 20 12 7 19.5Z" fill="currentColor"/>
          <path class="f-pause" d="M8 5v14m8-14v14" stroke-width="3.8"/>
          <path class="f-zoom" d="M4 12h16M12 4v16"/>
          <path class="f-next" d="M3 12h18m-8-8 8 8-8 8"/>
          <path class="f-flip" d="M3 18v-3a7 7 0 0 1 7-7h10m-6-6 6 6-6 6"/>
        </svg>
      </div>
    </div>`;
  body.append(finder);
  const point = finder.querySelector('.finder-point');
  const frame = finder.querySelector('.finder-frame');
  const icons = [
    ['.next-reel','play'], ['.reel-toggle','reel'], ['.panorama,.report-image,.cinema-link,.vertical','play'],
    ['.enlarge,.print','zoom'], ['.turnback','prev'], ['.advance','next'],
    ['.turn-print','flip'], ['.stills,.on-location','next']
  ];
  let x=0,y=0,active=false,lock=null,mode='',idle,raf;
  function hide(){
    if(!active)return;
    active=false;
    clearTimeout(idle);
    cancelAnimationFrame(raf);
    raf=0;
    body.classList.remove('has-finder');
    finder.classList.remove('rest','pressed');
    frame.style.removeProperty('width');
    frame.style.removeProperty('height');
    lock=null;
    mode='';
  }
  function place(el,left,top){
    // Keep the center fixed when the focus frame changes size on press.
    el.style.translate='calc('+left+'px - 50%) calc('+top+'px - 50%)';
  }
  function follow(){
    place(point,x,y);
    if(!lock)place(frame,x,y);
  }
  function aim(target,refresh=false){
    if(!allowed.matches || !target || document.querySelector('dialog[open]') ||
       target.closest('input,textarea,select,iframe,dialog,[contenteditable],button:disabled,video[controls]') ||
       x>=document.documentElement.clientWidth || y>=document.documentElement.clientHeight){
      hide();return;
    }
    const control=target.closest('a[href],button,summary');
    let next='aim',box=null;
    if(control){
      const icon=icons.find(([selector])=>control.matches(selector));
      if(icon)next=icon[1];
      else{
        // Keep the label legible on wide list rows and wrap the image on film cards.
        box=control.querySelector('.cell,.wordmark') || control;
        if(control.matches('.cue'))box=control.children[1];
        if(control.matches('.teaser'))box=control.querySelector('img');
        next='lock';
      }
    }
    if(box && (refresh || box!==lock)){
      const r=box.getBoundingClientRect();
      const pad=box.closest('.negatives')?2:6;
      frame.style.width=(r.width+pad*2)+'px';
      frame.style.height=(Math.min(r.height,110)+pad*2)+'px';
      place(frame,r.left+r.width/2,r.top+r.height/2);
    }else if(!box && lock){
      frame.style.removeProperty('width');
      frame.style.removeProperty('height');
    }
    if(mode!==next || lock!==box){
      finder.dataset.mode=mode=next;
      lock=box;
      if(lock)frame.animate([{scale:'1.055',opacity:.6},{scale:'1',opacity:1}],{duration:170,easing:'ease-out'});
    }
    follow();
    if(!active){body.classList.add('has-finder');active=true}
  }
  function track(e){
    if(e.pointerType!=='mouse'){hide();return}
    // Animated prints can move under a stationary mouse during keyboard use.
    if(!active && e.type==='pointerover')return;
    x=e.clientX;y=e.clientY;
    if(e.type==='pointerover'||!active)aim(e.target);
    else follow();
    clearTimeout(idle);
    finder.classList.remove('rest');
    if(mode==='reel')idle=setTimeout(()=>finder.classList.add('rest'),1150);
  }
  function reposition(){
    if(!active||raf)return;
    raf=requestAnimationFrame(()=>{
      raf=0;
      if(active)aim(document.elementFromPoint(x,y),true);
    });
  }
  document.addEventListener('pointerover',track,{passive:true});
  document.addEventListener('pointermove',track,{passive:true});
  document.addEventListener('pointerdown',e=>{
    track(e);
    if(active)finder.classList.add('pressed');
  },{passive:true});
  document.addEventListener('pointerup',()=>finder.classList.remove('pressed'));
  document.addEventListener('pointerout',e=>{if(!e.relatedTarget)hide()});
  document.addEventListener('pointercancel',hide);
  document.addEventListener('keydown',hide,true);
  document.addEventListener('scroll',reposition,{capture:true,passive:true});
  document.addEventListener('visibilitychange',hide);
  window.addEventListener('blur',hide);
  window.addEventListener('pagehide',hide);
  window.addEventListener('resize',reposition);
  allowed.addEventListener('change',hide);
  const dialogs=new MutationObserver(hide);
  for(const dialog of document.querySelectorAll('dialog'))dialogs.observe(dialog,{attributes:true,attributeFilter:['open']});
})();
