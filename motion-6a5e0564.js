'use strict';
(() => {
  const feed=$('.feed');
  const deck=$('.desk');
  const projects=all(feed?'.story':'.slide');
  const captions=all('.caption');
  const links=all(feed?'.story [data-highlight]':'.caption .launch');
  const picks=all('[data-to]');
  const pauseButton=$('.pause'),soundButton=$('.audio');
  const surfaces=all('.reel-toggle');
  const reels=all('.story .reel');
  const credits=all('.storycopy');
  const status=$('.status');
  let active=-1, userPaused=reduced.matches, muted=true, currentPlayer=null;
  let loadTimer,hoverTimer,lock=0,scrollFrame=0,autoScroll=false;
  const total=projects.length;
  const cycle=i=>(i+total)%total;
  let needsActivation=false;
  let youtube,vimeo;
  function script(src,resolve,reject){
    const s=document.createElement('script');
    s.src=src;s.async=true;s.onload=resolve;s.onerror=reject;
    document.head.append(s);
  }
  function readyYT(){
    return youtube ||= new Promise((resolve,reject)=>{
      window.onYouTubeIframeAPIReady=resolve;
      script('https://www.youtube.com/iframe_api',null,reject);
    });
  }
  function readyVimeo(){
    return vimeo ||= new Promise((resolve,reject)=>{
      script('https://player.vimeo.com/api/player.js',resolve,reject);
    });
  }
  function hidden(){
    return document.hidden||!!$('dialog[open]')||toggle.getAttribute('aria-expanded')==='true';
  }
  function controls(){
    const stopped=userPaused||needsActivation;
    document.body.classList.toggle('paused',stopped);
    document.body.classList.toggle('sound',!muted);
    pauseButton.setAttribute('aria-label',stopped?'Play video':'Pause video');
    surfaces[active]?.setAttribute('aria-label',pauseButton.getAttribute('aria-label'));
    soundButton.setAttribute('aria-label',muted?'Turn sound on':'Mute video');
    for(const button of [pauseButton,soundButton])button.title=button.getAttribute('aria-label');
  }
  function dispose(){
    clearTimeout(loadTimer);
    const old=currentPlayer;
    currentPlayer=null;
    if(!old)return;
    clearTimeout(old.timeout);
    old.box.classList.remove('ready');
    if(old.destroy)old.destroy();
    $('.mount',old.box).replaceChildren();
  }
  const useBackup=new Set();
  function failed(p,msg){
    // Keep the original source links and audience data for the same AP story.
    if(p===currentPlayer&&p.social&&!p.started&&!useBackup.has(active)){
      useBackup.add(active);
      dispose();
      load(active);
      return;
    }
    if(p!==currentPlayer)return;
    clearTimeout(p.timeout);
    needsActivation=true;controls();
    status.textContent=msg||'Preview unavailable. Use the original post link.';
  }
  function playing(p){
    if(p!==currentPlayer)return;
    if(hidden()||userPaused){p.pause();return}
    clearTimeout(p.timeout);
    status.textContent='';
    needsActivation=false;controls();
    p.started=true; p.box.classList.add('ready');
  }
  function permit(p){
    if(p!==currentPlayer)return;
    p.ready=true;
    p.volume();
    if(!userPaused&&!hidden())p.play();
  }
  function ended(p){
    if(p!==currentPlayer||hidden())return;
    if(feed && active<total-1 && !document.activeElement?.closest('.community') && !$('.responses:hover'))go(active+1);
    else{userPaused=true;p.finished=true;if(p.social)p.box.classList.remove('ready');controls()}
  }
  async function load(i){
    if(i!==active||hidden()||userPaused||currentPlayer)return;
    const box=$('.moving',projects[i]);
    const {highlight:media,key,title}=links[i].dataset;
    const p={box,ready:false};
    currentPlayer=p;
    p.timeout=setTimeout(()=>failed(p,'Press play or use the original post link.'),9500);
    const mount=$('.mount',box);
    const target=document.createElement('div');
    mount.replaceChildren(target);
    const problem=()=>failed(p);
    try{
      if(links[i].dataset.tiktok&&!useBackup.has(i)){
        p.social=true;
        const video=socialPlayer(mount,links[i],{
          ready:()=>permit(p),playing:()=>playing(p),ended:()=>ended(p),failed:problem
        });
        p.volume=()=>video.mute(muted);
        p.pause=video.pause;
        p.play=video.play;
        p.destroy=video.destroy;
      }else if(key){
        await readyVimeo();
        if(p!==currentPlayer)return;
        const instance=new Vimeo.Player(target,{
          url:'https://vimeo.com/'+media+'/'+key,
          autoplay:false,muted:true,dnt:true,controls:false,
          playsinline:true,keyboard:false,portrait:false,byline:false,title:false
        });
        p.volume=()=>instance.setMuted(muted).catch(()=>{});
        p.pause=()=>instance.pause().catch(()=>{});
        p.play=()=>instance.play().catch(()=>failed(p,'Press play to start.'));
        p.destroy=()=>instance.destroy().catch(()=>{});
        instance.on('playing',()=>playing(p));
        instance.on('ended',()=>ended(p));instance.on('error',problem);
        await instance.ready();
        if(p!==currentPlayer)return;
        const iframe=$('iframe',mount);
        iframe.title=title;iframe.tabIndex=-1;
        permit(p);
      }else{
        await readyYT();
        if(p!==currentPlayer)return;
        const instance=new YT.Player(target,{
          width:'100%',height:'100%',videoId:media,host:'https://www.youtube-nocookie.com',
          playerVars:{playsinline:1,controls:0,rel:0,disablekb:1,origin:location.origin},
          events:{
            onReady:()=>{
              if(p!==currentPlayer)return;
              instance.getIframe().title=title;
              instance.getIframe().tabIndex=-1;
              permit(p);
            },
            onStateChange:e=>{
              if(e.data===1)playing(p);
              if(e.data===0)ended(p);
            },
            onAutoplayBlocked:()=>failed(p,'Press play to start.'),
            onError:problem
          }
        });
        p.volume=()=>muted?instance.mute():instance.unMute();
        p.play=()=>instance.playVideo();
        p.pause=()=>instance.pauseVideo();
        p.destroy=()=>instance.destroy();
      }
    }catch{problem()}
  }
  function sync(){
    const p=currentPlayer;
    if(userPaused||hidden()){
      if(p?.ready)p.pause();
      if(p?.social)p.box.classList.remove('ready');
      clearTimeout(p?.timeout);
    }else if(p?.ready){
      p.volume();
      p.play();
    }else if(!p)load(active);
    controls();
  }
  function refresh(){
    if(!currentPlayer?.ready&&needsActivation)dispose();
    needsActivation=false;
    status.textContent='';
    sync();
  }
  pauseButton.onclick=()=>{
    userPaused=needsActivation?false:!userPaused;
    refresh();
  };
  // The video surface mirrors the existing keyboard-accessible transport.
  surfaces.forEach((surface,i)=>{
    surface.onclick=()=>{
      if(i===active)pauseButton.click();
      else if(i===active+1)go(i);
    };
  });
  soundButton.onclick=()=>{
    muted=!muted;
    if(!muted)userPaused=false;
    refresh();
  };
  function select(n,fast=false){
    if(!Number.isInteger(n)||n===active||n<0||n>=total)return;
    clearTimeout(hoverTimer);
    dispose();
    if(feed&&!fast&&document.activeElement?.closest('.story'))feed.focus({preventScroll:true});
    active=n;status.textContent='';needsActivation=false;
    userPaused=reduced.matches;
    picks.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===n)));
    for(const node of all('.count'))node.textContent=String(n+1).padStart(2,'0')+' / '+String(total).padStart(2,'0');
    projects.forEach((el,j)=>{
      if(feed){
        // Keep the exposed strip of the next poster tappable without
        // starting a second player or exposing its links in the tab order.
        const next=j===n+1;
        el.inert=j!==n&&!next;
        credits[j].inert=j!==n;
        surfaces[j].classList.toggle('next-reel',next);
        if(next)surfaces[j].setAttribute('aria-label','Next story, '+links[j].dataset.title);
      }else{
        let offset=cycle(j-n);
        if(offset>total/2)offset-=total;
        el.dataset.slot=offset;
        el.inert=Math.abs(offset)>1;
        captions[j].hidden=j!==n;
      }
    });
    if(feed){
      if(document.activeElement===($('.back'))&&n===0)feed.focus({preventScroll:true});
      if(document.activeElement===($('.forward'))&&n===total-1)feed.focus({preventScroll:true});
      if(n===total-1&&document.activeElement===$('.scroll-cue'))feed.focus({preventScroll:true});
      $('.back').disabled=n===0;
      $('.forward').disabled=n===total-1;
    }
    if(feed && !fast)history.replaceState(null,'','#'+projects[n].id);
    if(feed)document.dispatchEvent(new CustomEvent('storychange',{detail:n}));
    controls();
    if(!userPaused)loadTimer=setTimeout(()=>load(n),fast?0:feed?175:275);
  }
  function go(n){
    if(deck){select(cycle(n));return}
    if(!Number.isInteger(n)||n<0||n>=total)return;
    const jump=Math.abs(n-active)>1;
    select(n);
    autoScroll=true;
    feed.scrollTo({top:projects[n].offsetTop,behavior:reduced.matches||jump?'instant':'smooth'});
    clearTimeout(lock);
    lock=setTimeout(()=>{autoScroll=false;detect()},600);
  }
  // Scale the picture, never its snap target. The two edges facing the gap
  // stay in place so the incoming poster is still visible and tappable.
  function frameReels(position){
    reels.forEach((reel,i)=>{
      const distance=position-i;
      const t=Math.min(1,Math.max(0,(Math.abs(distance)-.01)/.63));
      const shrink=.20*t*t*(3-2*t);
      const lift=distance>0?shrink*100:0;
      const frame=shrink?`translateY(${lift.toFixed(2)}%) scale(${(1-shrink).toFixed(4)})`:'none';
      if(reel.style.getPropertyValue('--framing')!==frame)reel.style.setProperty('--framing',frame);
    });
  }
  function detect(){
    scrollFrame=0;
    if(!feed.clientHeight)return;
    // Each snap interval is shorter than the viewport by the exposed strip.
    const step=projects[0].getBoundingClientRect().height;
    if(!step)return;
    const position=feed.scrollTop/step;
    frameReels(position);
    if(!autoScroll)select(Math.round(position));
  }
  if(feed){
    let quiet;
    feed.addEventListener('scroll',()=>{
      if(!scrollFrame)scrollFrame=requestAnimationFrame(detect);
      feed.classList.add('moving-feed');
      clearTimeout(quiet);
      quiet=setTimeout(()=>feed.classList.remove('moving-feed'),145);
    },{passive:true});
    feed.onwheel=()=>{autoScroll=false};
    for(const name of ['touchstart','touchend','touchcancel']){
      feed.addEventListener(name,()=>feed.classList.toggle('touching',name==='touchstart'),{passive:true});
    }
    // The playlist and controls sit beside the scroll container on large screens.
    let lastStep=-Infinity;
    document.addEventListener('wheel',e=>{
      if(hidden()||e.ctrlKey||e.metaKey||feed.contains(e.target)||e.target.closest('.community,footer')||!e.deltaY)return;
      e.preventDefault();
      if(performance.now()-lastStep<590)return;
      lastStep=performance.now();
      go(active+Math.sign(e.deltaY));
    },{passive:false});
    feed.ontouchstart=()=>{autoScroll=false};
    const resize=new ResizeObserver(()=>{
      if(feed.clientHeight&&active>=0)feed.scrollTo({top:projects[active].offsetTop,behavior:'instant'});
    });
    resize.observe(feed);
  }else{
    let last=0,drift=0;
    deck.addEventListener('wheel',e=>{
      if(e.ctrlKey||e.metaKey||hidden())return;
      e.preventDefault();
      const d=Math.abs(e.deltaY)>Math.abs(e.deltaX)?e.deltaY:e.deltaX;
      if(performance.now()-last<540)return;
      drift+=d*(e.deltaMode===1?20:1);
      if(Math.abs(drift)>26){
        go(active+Math.sign(drift));last=performance.now();drift=0;
      }
    },{passive:false});
    let start;
    deck.addEventListener('touchstart',e=>{start=e.touches[0]},{passive:true});
    deck.addEventListener('touchend',e=>{
      if(!start)return;
      const x=start.clientX-e.changedTouches[0].clientX,y=start.clientY-e.changedTouches[0].clientY;
      const d=Math.abs(y)>Math.abs(x)?y:x;
      if(Math.abs(d)>45)go(active+Math.sign(d));
      start=null;
    },{passive:true});
    const cancel=()=>clearTimeout(hoverTimer);
    let px=-100,py=-100;
    function hover(el,i,e){
      if(e.pointerType==='touch'||reduced.matches||i===active)return;
      if(Math.abs(e.clientX-px)+Math.abs(e.clientY-py)<5)return;
      px=e.clientX;py=e.clientY;cancel();
      hoverTimer=setTimeout(()=>{
        if(!hidden()&&el.matches(':hover'))go(i);
      },260);
    }
    projects.forEach((el,i)=>{
      $('.peek',el).onclick=()=>go(i);
      el.onpointermove=e=>hover(el,i,e);
      el.onpointerleave=cancel;
    });
    picks.forEach((el,i)=>{
      el.onpointermove=e=>hover(el,i,e);
      el.onpointerleave=cancel;
    });
  }
  picks.forEach((btn,i)=>btn.onclick=()=>go(i));
  $('.back').onclick=()=>go(active-1);
  $('.forward').onclick=()=>go(active+1);
  addEventListener('keydown',e=>{
    if(hidden()||e.altKey||e.ctrlKey||e.metaKey||e.target.closest('input,textarea,.responses'))return;
    if(['ArrowUp','PageUp','k'].includes(e.key)){go(active-1);e.preventDefault()}
    if(['ArrowDown','PageDown','j'].includes(e.key)){go(active+1);e.preventDefault()}
    if(e.key===' '&&!e.target.closest('button,a')){pauseButton.click();e.preventDefault()}
    if(e.key==='m')soundButton.click();
  });
  for(const dialog of all('dialog'))new MutationObserver(sync).observe(dialog,{attributes:true,attributeFilter:['open']});
  new MutationObserver(sync).observe(toggle,{attributes:true,attributeFilter:['aria-expanded']});
  document.addEventListener('visibilitychange',sync);
  reduced.addEventListener('change',()=>{if(reduced.matches){userPaused=true;sync()}});
  window.addEventListener('pagehide',dispose);
  window.addEventListener('pageshow',e=>{if(e.persisted)sync()});
  // Position from the exact snapped offset, including fractional viewport sizes.
  const first=projects.findIndex(el=>'#'+el.id===location.hash);
  select(Math.max(0,first),true);
  if(feed)frameReels(active);
  if(first>0)feed.scrollTo({top:projects[first].offsetTop,behavior:'instant'});
})();
