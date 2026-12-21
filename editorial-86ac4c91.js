'use strict';
(() => {
  const fine=matchMedia('(hover:hover) and (pointer:fine)');
  const compact=matchMedia('(max-width:820px)');
  const stack=$('.turn-print');
  if(stack){
    const prints=all('.keepsake',stack);
    let active=0;
    function turn(n){
      const next=(n+prints.length)%prints.length;
      const old=active;
      active=next;
      prints.forEach((el,i)=>{
        const layer=(i-active+prints.length)%prints.length;
        const before=getComputedStyle(el).transform;
        el.getAnimations().forEach(a=>a.cancel());
        el.dataset.layer=layer;
        el.setAttribute('aria-hidden',String(layer!==0));
        if(!reduced.matches && next!==old){
          const end=getComputedStyle(el).transform;
          if(i===old){
            el.animate([{transform:before,zIndex:6},{transform:'translate(-42%,5%) rotate(-16deg)',opacity:0,zIndex:6}],
              {duration:300,easing:'cubic-bezier(.25,.7,.35,1)'});
          }else{
            el.animate([{transform:before},{transform:end}],{duration:490,easing:'cubic-bezier(.2,.7,.2,1)'});
          }
        }
      });
      const caption=$('.inscription span',prints[next]).textContent;
      const desc=$('img',prints[next]).alt;
      stack.setAttribute('aria-label',desc+'. Show next photograph');
      $('.photographs [role=status]').textContent=caption+', '+(active+1)+' of '+prints.length;
    }
    stack.onclick=()=>turn(active+1);
    stack.onkeydown=e=>{
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
        e.preventDefault();turn(active+(e.key==='ArrowRight'?1:-1));
      }
    };
    swipe(stack,step=>turn(active+step));
    for(const link of all('[data-photo]')){
      link.onpointerenter=e=>{if(e.pointerType==='mouse'&&fine.matches)turn(+link.dataset.photo)};
      link.onfocus=()=>turn(+link.dataset.photo);
    }
    turn(0);
    return;
  }

  const formats=all('.formats a');
  const sets=all('.report-set');
  let currentSet,player,api,previewTimer,hoverTimer,stopTimer;
  // The original poster stays visible until a muted clip actually starts.
  function stop(){
    clearTimeout(hoverTimer);clearTimeout(previewTimer);clearTimeout(stopTimer);
    if(!player)return;
    const old=player;
    player=null;
    old.box.classList.remove('ready');
    old.yt?.destroy();
    old.social?.destroy();
    $('.mount',old.box).replaceChildren();
  }
  function youtube(){
    if(!api)api=new Promise((resolve,reject)=>{
      window.onYouTubeIframeAPIReady=resolve;
      const script=document.createElement('script');
      script.src='https://www.youtube.com/iframe_api';
      script.onerror=reject;document.head.append(script);
    });
    return api;
  }
  function unavailable(){
    return reduced.matches||compact.matches||!fine.matches||!!$('dialog[open]')||document.hidden||
      toggle.getAttribute('aria-expanded')==='true'||navigator.connection?.saveData;
  }
  async function preview(view){
    if(unavailable()||view.hidden||view.closest('[hidden]'))return;
    if(player?.view===view)return;
    stop();
    const box=$('.moving',view),link=$('.report-image',view);
    const token={box,view};
    player=token;
    stopTimer=setTimeout(stop,15000);
    try{
      const finish=()=>{if(token===player)stop()};
      const reveal=()=>{
        if(token!==player)return;
        if(unavailable()){finish();return}
        box.classList.add('ready');
        clearTimeout(stopTimer);stopTimer=setTimeout(finish,4800);
      };
      if(link.dataset.tiktok){
        token.social=socialPlayer($('.mount',box),link,{
          ready:()=>{
            if(token!==player||unavailable()){finish();return}
            token.social.mute(true);
            token.social.play();
          },
          playing:reveal,ended:finish,failed:finish
        });
        return;
      }
      await youtube();
      if(player!==token||unavailable())return;
      const slot=document.createElement('div');
      $('.mount',box).replaceChildren(slot);
      token.yt=new YT.Player(slot,{
        host:'https://www.youtube-nocookie.com',videoId:link.dataset.media,width:'100%',height:'100%',
        playerVars:{playsinline:1,controls:0,rel:0,disablekb:1,origin:location.origin},
        events:{
          onReady:({target})=>{
            if(token!==player||unavailable())return;
            target.getIframe().tabIndex=-1;
            target.getIframe().title=link.dataset.title;
            target.mute();target.playVideo();
          },
          onStateChange:({data})=>{
            if(token!==player)return;
            if(data===1)reveal();
            else if(data===0)finish();
          },
          onError:finish,onAutoplayBlocked:finish
        }
      });
    }catch{if(token===player)stop()}
  }
  function queuePreview(view){
    clearTimeout(previewTimer);
    if(!unavailable())previewTimer=setTimeout(()=>preview(view),500);
  }
  function setUp(set){
    const monitor=$('.monitor',set);
    const entries=all('.report',set);
    const buttons=entries.map(row=>$('.cue',row));
    const views=entries.map(row=>$('.report-view',row));
    let selected=0;
    function display(i){
      if(i!==selected)stop();
      selected=i;
      views.forEach((view,n)=>{
        const active=i===n;
        view.hidden=!active;
        buttons[n].setAttribute('aria-expanded',String(active));
        if(active&&!compact.matches){
          if(view.parentNode!==monitor)monitor.append(view);
        }else if(view.parentNode!==entries[n])entries[n].append(view);
      });
    }
    function layout(){
      stop();
      display(selected<0?0:selected);
      buttons.forEach((b,i)=>{
        if(compact.matches)b.removeAttribute('aria-label');
        else b.setAttribute('aria-label','Play '+b.children[1].textContent);
      });
    }
    layout();
    if(location.hash==='#checkpoint' && set.id==='assignment'){
      const target=views.findIndex(v=>v.id==='view-q0wT-Wp7oU8');
      display(target);
      if(compact.matches)requestAnimationFrame(()=>buttons[target].scrollIntoView({block:'start',behavior:'instant'}));
    }
    compact.addEventListener('change',layout);
    set.classList.add('enhanced');
    set.onpointerleave=stop;
    buttons.forEach((b,i)=>{
      const view=views[i],link=$('.report-image',view);
      b.onpointerenter=e=>{
        if(e.pointerType!=='mouse'||compact.matches)return;
        clearTimeout(hoverTimer);clearTimeout(previewTimer);
        hoverTimer=setTimeout(()=>{display(i);queuePreview(view)},80);
      };
      b.onpointerleave=()=>clearTimeout(hoverTimer);
      b.onfocus=()=>{if(!compact.matches)display(i)};
      b.onclick=()=>{
        if(!compact.matches){display(i);stop();link.click();return}
        const above=b.getBoundingClientRect().top;
        display(i===selected?-1:i);
        const top=b.getBoundingClientRect().top;
        if(top<0 || top>innerHeight-60 || (above!==top && selected===i)){
          b.scrollIntoView({block:'start',behavior:'instant'});
        }
      };
      b.onkeydown=e=>{
        if(!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return;
        e.preventDefault();
        const to=e.key==='Home'?0:e.key==='End'?buttons.length-1:
          (i+buttons.length+(e.key==='ArrowDown'?1:-1))%buttons.length;
        buttons[to].focus();
      };
      link.onpointerenter=e=>{if(e.pointerType==='mouse')queuePreview(view)};
      link.addEventListener('click',stop);
    });
  }
  function choose(hash){
    stop();
    if(hash==='#social')hash='#assignment';
    if(hash==='#digital')hash='#producing';
    currentSet=sets.find(s=>'#'+s.id===hash)||sets[0];
    sets.forEach((s,i)=>{
      s.hidden=s!==currentSet;
      if(s===currentSet)formats[i].setAttribute('aria-current','true');
      else formats[i].removeAttribute('aria-current');
    });
  }
  for(const set of sets)setUp(set);
  formats.forEach((a,i)=>{
    a.onclick=e=>{
      if(!unmodified(e))return;
      e.preventDefault();
      history.replaceState(null,'',a.hash);
      choose(a.hash);
    };
    a.onkeydown=e=>{
      if(!['ArrowRight','ArrowLeft','Home','End'].includes(e.key))return;
      e.preventDefault();
      const target=e.key==='Home'?0:e.key==='End'?formats.length-1:
        (i+formats.length+(e.key==='ArrowRight'?1:-1))%formats.length;
      formats[target].focus();
      formats[target].click();
    };
  });
  choose(location.hash);
  addEventListener('hashchange',()=>choose(location.hash));
  addEventListener('pagehide',stop);
  document.addEventListener('visibilitychange',stop);
  reduced.addEventListener('change',stop);
  new MutationObserver(stop).observe(toggle,{attributes:true,attributeFilter:['aria-expanded']});
})();
