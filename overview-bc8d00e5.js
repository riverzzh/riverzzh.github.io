'use strict';
(() => {
  function legacy(){
    if(!/^#story-[\w-]{11}$/.test(location.hash))return false;
    location.replace('highlights.html'+location.search+location.hash);
    return true;
  }
  if(legacy())return;
  addEventListener('hashchange',legacy);

  const stack=$('.field-print'),turn=$('.turn-print'),open=$('.open-print'),pause=$('.pause-print');
  const frames=all('.print-frame'),picks=all('.print-pick'),links=all('.inline-film,.inline-social');
  const hint=$('.preview-hint'),status=$('.print-status');
  const autoplay=()=>!reduced.matches&&!navigator.connection?.saveData;
  const actions=['','Watch film','Watch trailer','Watch socials'];
  let at=0,stopped=!autoplay(),inView=false;
  const count=frames.length;
  const wrap=i=>(i+count)%count;

  // Keep the paper print in place when motion is off, playback is blocked,
  // or a clip is buffering. Only the front print can use its video.
  function sync(){
    const current=$('video',frames[at]);
    const playing=inView&&!document.hidden&&!stopped&&!theater.open&&
      toggle.getAttribute('aria-expanded')==='false';
    for(const clip of all('video',stack)){
      if(clip!==current||!playing){
        clip.pause();
        if(clip!==current)clip.classList.remove('running');
        continue;
      }
      if(!clip.hasAttribute('src'))clip.src=clip.dataset.clip;
      if(clip.paused)clip.play().catch(error=>{
        if(error.name==='AbortError'||clip!==$('video',frames[at]))return;
        stopped=true;
        clip.classList.remove('running');
        sync();
      });
    }
    pause.hidden=!current||!!current.error;
    pause.classList.toggle('stopped',stopped);
    pause.setAttribute('aria-label',stopped?'Play preview':'Pause preview');
  }
  function select(i,announce=true){
    at=wrap(i);
    stack.dataset.active=String(at);
    frames.forEach((frame,j)=>{
      frame.dataset.depth=String(wrap(j-at));
      frame.setAttribute('aria-hidden',String(j!==at));
      const material=$('video,.social-frames',frame);
      if(material)material.classList.toggle('show',j===at);
      picks[j].setAttribute('aria-pressed',String(j===at));
    });
    const link=links[at-1];
    open.hidden=!link;
    if(link){
      open.setAttribute('aria-label',link.getAttribute('aria-label'));
      $('span',open).textContent=actions[at];
    }
    turn.setAttribute('aria-label','Turn to '+picks[wrap(at+1)].getAttribute('aria-label'));
    if(announce)status.textContent=picks[at].getAttribute('aria-label');
    sync();
  }
  for(const clip of all('video',stack)){
    clip.muted=true;
    clip.onplaying=()=>clip.classList.toggle('running',clip.classList.contains('show'));
    clip.onerror=()=>{clip.classList.remove('running');sync()};
  }
  turn.onclick=()=>select(at+1);
  $('.print-prev').onclick=()=>select(at-1);
  $('.print-next').onclick=()=>select(at+1);
  picks.forEach((p,i)=>p.onclick=()=>select(i));
  // Share the original film dialogs, credits and Highlights destination.
  open.onclick=()=>{
    const link=links[at-1];
    if(!link)return;
    link.click();
    if(theater.open)theater.addEventListener('close',()=>open.focus({preventScroll:true}),{once:true});
  };
  pause.onclick=()=>{stopped=!stopped;sync()};
  stack.addEventListener('keydown',e=>{
    if(e.altKey||e.metaKey||e.ctrlKey||e.shiftKey)return;
    if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
    e.preventDefault();
    const next={ArrowLeft:at-1,ArrowRight:at+1,Home:0,End:count-1}[e.key];
    select(next,false);
    picks[at].focus({preventScroll:true});
  });
  let start;
  turn.addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null},{passive:true});
  turn.addEventListener('touchcancel',()=>{start=null});
  turn.addEventListener('touchend',e=>{
    if(!start)return;
    const end=e.changedTouches[0],dx=end.clientX-start.clientX,dy=end.clientY-start.clientY;
    start=null;
    if(Math.abs(dx)<38||Math.abs(dx)<=Math.abs(dy))return;
    if(e.cancelable)e.preventDefault();
    select(at+(dx<0?1:-1));
  },{passive:false});

  // A title brings its print forward and leaves it there to be played.
  [$('#hello em'),...links].forEach((link,i)=>{
    link.onpointerenter=e=>{if(e.pointerType==='mouse'&&autoplay())select(i,false)};
    link.onfocus=()=>{if(link.matches(':focus-visible')&&autoplay())select(i,false)};
  });
  document.addEventListener('keydown',e=>{
    if(e.key!=='Escape'||theater.open||toggle.getAttribute('aria-expanded')==='true')return;
    if(document.activeElement===pause||document.activeElement===open)turn.focus({preventScroll:true});
    select(0);
  });
  for(const [el,attr] of [[theater,'open'],[toggle,'aria-expanded']]){
    new MutationObserver(sync).observe(el,{attributes:true,attributeFilter:[attr]});
  }
  new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;sync()}).observe(stack);
  function preferences(){stopped=!autoplay();hint.hidden=stopped;sync()}
  reduced.addEventListener('change',preferences);
  navigator.connection?.addEventListener('change',preferences);
  document.addEventListener('visibilitychange',sync);
  addEventListener('pagehide',()=>all('video',stack).forEach(clip=>clip.pause()));
  addEventListener('pageshow',sync);
  hint.hidden=!autoplay();
  turn.disabled=false;
  $('.print-tools').hidden=false;
  select(0,false);
})();
