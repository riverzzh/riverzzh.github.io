'use strict';
(() => {
  const formats=all('.formats a');
  const sets=all('.report-set');
  // One muted AP player. On supporting browsers the iframe moves with its
  // playback state intact, so browsing doesn't bootstrap YouTube each time.
  let currentSet,api,session,timer,request;
  const host=document.createElement('div');
  host.className='mount';
  host.inert=true;
  host.setAttribute('aria-hidden','true');
  function stop(){
    clearTimeout(timer);
    if(!request)return;
    request.box.classList.remove('ready');
    request=null;
    if(session?.ready)session.player.pauseVideo();
  }
  function youtube(){
    if(window.YT?.Player)return Promise.resolve();
    if(!api)api=new Promise((resolve,reject)=>{
      window.onYouTubeIframeAPIReady=resolve;
      const script=document.createElement('script');
      script.src='https://www.youtube.com/iframe_api';
      script.onerror=()=>{api=null;reject()};
      document.head.append(script);
    });
    return api;
  }
  function unavailable(){
    return reduced.matches||theater.open||document.hidden||navigator.connection?.saveData||
      !!$('.story-picker[open]')||
      toggle.getAttribute('aria-expanded')==='true';
  }
  function playCurrent(){
    if(!request||unavailable())return;
    const player=session.player;
    player.mute();
    player.getIframe().title=request.title;
    if(player.getVideoData()?.video_id===request.id&&Math.abs(player.getCurrentTime()-request.start)<.15)player.playVideo();
    else player.loadVideoById({videoId:request.id,startSeconds:request.start});
  }
  function mountPlayer(id){
    const slot=document.createElement('div');
    host.replaceChildren(slot);
    const instance=session={ready:false};
    const finish=()=>{if(session===instance)stop()};
    instance.player=new YT.Player(slot,{
      host:'https://www.youtube-nocookie.com',videoId:id,width:'100%',height:'100%',
      playerVars:{start:request.start,autoplay:1,mute:1,playsinline:1,controls:0,rel:0,disablekb:1,origin:location.origin},
      events:{
        onReady:({target})=>{
          if(session!==instance)return;
          instance.ready=true;
          target.getIframe().tabIndex=-1;
          if(!request||unavailable()){target.pauseVideo();return}
          playCurrent();
        },
        onStateChange:({target,data})=>{
          if(session!==instance||!request||target.getVideoData()?.video_id!==request.id)return;
          if(data===0||unavailable()){finish();return}
          if(data!==1||request.box.classList.contains('ready'))return;
          request.box.classList.add('ready');
          clearTimeout(timer);timer=setTimeout(finish,4800);
        },
        onError:finish,onAutoplayBlocked:finish
      }
    });
  }
  async function preview(view){
    if(view.inert||view.closest('[hidden]')||unavailable()||request?.view===view)return;
    stop();
    const box=$('.moving',view),link=$('.report-image',view);
    const next=request={view,box,id:link.dataset.media,title:link.dataset.title,start:+link.dataset.previewStart||0};
    timer=setTimeout(stop,12000);
    try{
      await youtube();
      if(next!==request||unavailable())return;
      if(host.parentElement!==box){
        if(host.isConnected&&box.moveBefore)box.moveBefore(host,null);
        else{
          session?.player.destroy();session=null;
          box.append(host);
        }
      }
      if(!session)mountPlayer(next.id);
      else if(session.ready)playCurrent();
    }catch{
      if(request===next){stop();session?.player?.destroy();session=null}
    }
  }
  // The preview and its caption share one-step wheel and drag navigation.
  function browse(monitor,step){
    let distance=0,locked=false,rearm;
    monitor.onwheel=e=>{
      if(!e.target.closest('.report-window,.step-report,.story-nav')||e.ctrlKey||e.metaKey)return;
      const horizontal=Math.abs(e.deltaX)>Math.abs(e.deltaY);
      if(!horizontal&&!e.shiftKey&&document.documentElement.scrollHeight>innerHeight+2)return;
      const delta=horizontal?e.deltaX:e.deltaY;
      if(!delta)return;
      e.preventDefault();
      clearTimeout(rearm);
      rearm=setTimeout(()=>{distance=0;locked=false},145);
      if(locked)return;
      distance+=delta*(e.deltaMode===1?30:e.deltaMode===2?100:1);
      if(Math.abs(distance)<23)return;
      locked=true;
      step(Math.sign(distance),'wheel');
    };
    const nav=$('.story-nav',monitor);
    let drag,swiped=false;
    nav.onpointerdown=e=>{
      swiped=false;
      if(e.isPrimary&&e.button===0)drag={x:e.clientX,y:e.clientY,id:e.pointerId};
    };
    nav.onpointermove=e=>{
      if(!drag||e.pointerId!==drag.id||swiped)return;
      const dx=e.clientX-drag.x;
      if(Math.abs(dx)<36||Math.abs(dx)<Math.abs(e.clientY-drag.y)*1.4)return;
      nav.setPointerCapture(e.pointerId);
      swiped=true;
      step(dx<0?1:-1,'swipe');
    };
    nav.onpointerup=nav.onpointercancel=()=>{drag=null};
    nav.addEventListener('click',e=>{
      if(swiped&&e.detail){e.preventDefault();e.stopPropagation()}
    },true);
  }
  const galleries=new Map();
  function setUp(set){
    const monitor=$('.monitor',set),status=$('[role=status]',set);
    const before=$('.previous',monitor),after=$('.following',monitor);
    const buttons=all('.cue',set),views=all('.report-view',set);
    const picker=$('.story-picker',set),list=$('.story-list',set);
    const prev=$('.story-prev',set),next=$('.story-next',set);
    const count=views.length,wrap=i=>(i+count)%count;
    const names=views.map(view=>$('h2',view).textContent.trim());
    let selected=-1;
    function show(i,source){
      i=wrap(i);
      if(i===selected){if(source!=='init')preview(views[i]);return}
      stop();
      const last=views[selected],focus=last?.contains(document.activeElement)?document.activeElement:null;
      selected=i;
      monitor.toggleAttribute('data-wide',views[i].dataset.format==='digital');
      views.forEach((view,n)=>{
        const d=wrap(n-i);
        view.dataset.place=d===0?'center':d===1?'after':d===count-1?'before':d<=count/2?'right':'left';
        view.inert=n!==i;
        view.setAttribute('aria-hidden',String(n!==i));
      });
      if(source==='key'&&focus){
        $(focus.matches('.report-image')?'.report-image':'.watch-report',views[i]).focus({preventScroll:true});
      }
      buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)));
      $('strong',prev).textContent=names[wrap(i-1)];
      $('strong',next).textContent=names[wrap(i+1)];
      if(source!=='init'){
        status.textContent=names[i]+', '+(i+1)+' of '+count;
        preview(views[i]);
      }
    }
    const step=(delta,source='step')=>show(selected+delta,source);
    before.onclick=prev.onclick=()=>step(-1);
    after.onclick=next.onclick=()=>step(1);
    browse(monitor,step);
    list.onclick=()=>{
      stop();
      picker.showModal();
      buttons[selected].focus({preventScroll:true});
      buttons[selected].scrollIntoView({block:'nearest',behavior:'instant'});
    };
    $('.picker-head button',picker).onclick=()=>picker.close();
    picker.onclick=e=>{if(e.target===picker)picker.close()};
    [before,after].forEach(el=>swipe(el,d=>step(d,'swipe')));
    buttons.forEach((b,i)=>{
      const view=views[i],link=$('.report-image',view);
      monitor.insertBefore(view,before);
      $('.watch-report',view).onclick=()=>link.click();
      link.addEventListener('click',stop);
      swipe(link,d=>step(d,'swipe'));
      link.onpointerenter=e=>{
        if(e.pointerType==='mouse'&&i===selected)preview(view);
      };
      b.onclick=()=>{
        picker.close();
        show(i,'click');
      };
      b.onkeydown=e=>{
        if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
        e.preventDefault();
        const delta=e.key==='ArrowDown'||e.key==='ArrowRight'?1:-1;
        const to=e.key==='Home'?0:e.key==='End'?count-1:wrap(i+delta);
        buttons[to].focus();
      };
    });
    picker.append($('.lineup',set));
    set.classList.add('enhanced');
    show(0,'init');
    galleries.set(set,{step,show,play:()=>preview(views[selected])});
  }
  function choose(hash){
    stop();
    $('.story-picker[open]')?.close();
    if(hash==='#social'||hash==='#checkpoint')hash='#assignment';
    if(hash==='#digital')hash='#producing';
    currentSet=sets.find(s=>'#'+s.id===hash)||sets[0];
    sets.forEach((s,i)=>{
      s.hidden=s!==currentSet;
      if(s===currentSet)formats[i].setAttribute('aria-current','true');
      else formats[i].removeAttribute('aria-current');
    });
    const gallery=galleries.get(currentSet);
    if(location.hash==='#checkpoint')gallery.show(all('.report',currentSet).indexOf($('#checkpoint')),'init');
    gallery.play();
  }
  for(const set of sets)setUp(set);
  // A click or Enter selects a collection. Left and right always browse
  // its stories, including while a collection link still has focus.
  formats.forEach(a=>{
    a.onclick=e=>{
      if(!unmodified(e))return;
      e.preventDefault();
      history.replaceState(null,'',a.hash);
      choose(a.hash);
    };
  });
  choose(location.hash);
  addEventListener('keydown',e=>{
    if(e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||theater.open||
       toggle.getAttribute('aria-expanded')==='true'||e.target.closest('header,dialog'))return;
    if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;
    e.preventDefault();galleries.get(currentSet).step(e.key==='ArrowRight'?1:-1,'key');
  });
  addEventListener('hashchange',()=>choose(location.hash));
  addEventListener('pagehide',stop);
  document.addEventListener('visibilitychange',()=>document.hidden?stop():galleries.get(currentSet).play());
  reduced.addEventListener('change',stop);
  new MutationObserver(stop).observe(toggle,{attributes:true,attributeFilter:['aria-expanded']});
})();
