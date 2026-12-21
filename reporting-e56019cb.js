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
  // Keep the focused story under the centre frame. One title on either
  // side remains visible, even at the beginning and end of the collection.
  function makeRail(set,monitor,buttons,select){
    const line=$('.lineup',set);
    const n=buttons.length, wrap=i=>(i+n)%n;
    const rail=document.createElement('div'),seek=document.createElement('input');
    rail.className='report-rail';
    seek.type='range';seek.min=0;seek.max=n-1;seek.step=1;seek.value=0;
    seek.setAttribute('aria-label','Browse stories');
    seek.style.setProperty('--part',100/n+'%');
    rail.append(line,seek);monitor.append(rail);
    // Two visual copies at each edge let the native scroll view snap across
    // the seam. The original buttons are the only keyboard stops.
    const tiles=all('.report',line);
    function echo(i){
      const copy=tiles[i].cloneNode(true);
      copy.removeAttribute('id');
      copy.setAttribute('aria-hidden','true');
      const button=$('.cue',copy);
      button.tabIndex=-1;
      button.onmousedown=e=>e.preventDefault();
      button.onclick=()=>select(i,'click');
      return copy;
    }
    line.prepend(echo(n-2),echo(n-1));
    line.append(echo(0),echo(1));
    const labels=all('.cue',line);
    let goal=null,settling,active=0;
    const width=()=>line.getBoundingClientRect().width/3;
    const index=()=>wrap(Math.round(line.scrollLeft/width())-1);
    function jump(i,animate){
      if(!line.clientWidth)return;
      const unit=width(),pos=line.scrollLeft/unit;
      let target=i+1;
      if(animate&&i===0&&pos>n-.5)target=n+1;
      if(animate&&i===n-1&&pos<1.5)target=0;
      goal=target*unit;
      line.scrollTo({left:goal,behavior:animate&&!reduced.matches?'smooth':'instant'});
      settleSoon();
    }
    function settleSoon(){
      clearTimeout(settling);
      settling=setTimeout(()=>{
        if(!line.clientWidth||line.classList.contains('dragging'))return;
        const i=goal===null?index():active;
        goal=null;
        if(i!==active)select(i,'scroll');
        if(Math.abs(line.scrollLeft-(i+1)*width())>1)jump(i,false);
      },130);
    }
    line.onscroll=()=>{
      if(!line.clientWidth)return;
      if(goal===null&&index()!==active)select(index(),'scroll');
      settleSoon();
    };
    let drag;
    line.onpointerdown=e=>{
      goal=null;
      if(e.pointerType==='mouse'&&e.button===0)drag={id:e.pointerId,x:e.clientX,left:line.scrollLeft};
    };
    line.onpointermove=e=>{
      if(!drag||e.pointerId!==drag.id||!e.buttons)return;
      const dx=drag.x-e.clientX;
      if(!line.classList.contains('dragging')){
        if(Math.abs(dx)<6)return;
        line.setPointerCapture(e.pointerId);
        line.classList.add('dragging');
      }
      line.scrollLeft=drag.left+dx;
    };
    line.onpointerup=line.onpointercancel=line.onlostpointercapture=()=>{
      drag=null;
      if(!line.classList.contains('dragging'))return;
      const target=index();
      line.classList.remove('dragging');
      if(target!==active)select(target,'scroll');
      jump(target,true);
    };
    // Use native horizontal scrolling on the labels. A wheel notch over
    // the gallery advances one story, even on high-resolution trackpads.
    let distance=0,locked=false,rearm;
    function wheel(e,delta){
      if(!delta||e.ctrlKey||e.metaKey)return;
      e.preventDefault();
      clearTimeout(rearm);
      rearm=setTimeout(()=>{distance=0;locked=false},145);
      if(locked)return;
      distance+=delta*(e.deltaMode===1?30:e.deltaMode===2?100:1);
      if(Math.abs(distance)<23)return;
      locked=true;
      select(wrap(active+Math.sign(distance)),'wheel');
    }
    monitor.onwheel=e=>{
      if(!e.target.closest('.report-window,.step-report'))return;
      if(Math.abs(e.deltaX)>Math.abs(e.deltaY))wheel(e,e.deltaX);
      else if(document.documentElement.scrollHeight<=innerHeight+2)wheel(e,e.deltaY);
    };
    line.onwheel=e=>{
      if(e.ctrlKey)return;
      if(e.deltaX||e.shiftKey){goal=null;return}
      wheel(e,e.deltaY);
    };
    seek.oninput=()=>select(+seek.value,'seek');
    seek.onkeydown=e=>e.stopPropagation();
    labels.forEach((b,j)=>{
      b.onpointerenter=()=>{
        const d=wrap(j-2-active);
        if(d===1||d===n-1)monitor.dataset.hint=d===1?'after':'before';
      };
      b.onpointerleave=()=>delete monitor.dataset.hint;
    });
    return (i,source)=>{
      active=i;
      delete monitor.dataset.hint;
      seek.value=i;
      seek.setAttribute('aria-valuetext',buttons[i].textContent.trim()+', '+(i+1)+' of '+n);
      labels.forEach((b,j)=>{
        const current=wrap(j-2)===i;
        if(j<2||j>=n+2){
          b.removeAttribute('aria-pressed');
          b.classList.toggle('aligned',current);
        }else{
          b.setAttribute('aria-pressed',String(current));
          b.tabIndex=current?0:-1;
        }
      });
      if(source!=='scroll')jump(i,source!=='init'&&source!=='seek');
    };
  }
  const galleries=new Map();
  function setUp(set){
    const monitor=$('.monitor',set),status=$('[role=status]',set);
    const before=$('.previous',monitor),after=$('.following',monitor);
    const buttons=all('.cue',set),views=all('.report-view',set);
    const count=views.length,wrap=i=>(i+count)%count;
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
      align(i,source);
      if(source!=='init'){
        status.textContent=buttons[i].textContent.trim()+', '+(i+1)+' of '+count;
        preview(views[i]);
      }
    }
    const step=(delta,source='step')=>show(selected+delta,source);
    before.onclick=()=>step(-1);
    after.onclick=()=>step(1);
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
      b.onclick=()=>show(i,'click');
      b.onkeydown=e=>{
        if(!['ArrowRight','ArrowLeft','Home','End'].includes(e.key))return;
        e.preventDefault();e.stopPropagation();
        const to=e.key==='Home'?0:e.key==='End'?count-1:wrap(i+(e.key==='ArrowRight'?1:-1));
        buttons[to].focus({preventScroll:true});
        show(to,'key');
      };
    });
    const align=makeRail(set,monitor,buttons,show);
    set.classList.add('enhanced');
    show(0,'init');
    galleries.set(set,{step,show,play:()=>preview(views[selected]),align:()=>align(selected,'init')});
  }
  function choose(hash){
    stop();
    if(hash==='#social'||hash==='#checkpoint')hash='#assignment';
    if(hash==='#digital')hash='#producing';
    currentSet=sets.find(s=>'#'+s.id===hash)||sets[0];
    sets.forEach((s,i)=>{
      s.hidden=s!==currentSet;
      if(s===currentSet)formats[i].setAttribute('aria-current','true');
      else formats[i].removeAttribute('aria-current');
    });
    const gallery=galleries.get(currentSet);
    if(location.hash==='#checkpoint')gallery.show(all('.report:not([aria-hidden])',currentSet).indexOf($('#checkpoint')),'init');
    gallery.align();gallery.play();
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
       toggle.getAttribute('aria-expanded')==='true'||e.target.closest('header'))return;
    if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;
    e.preventDefault();galleries.get(currentSet).step(e.key==='ArrowRight'?1:-1,'key');
  });
  addEventListener('hashchange',()=>choose(location.hash));
  addEventListener('resize',()=>galleries.get(currentSet).align());
  addEventListener('pagehide',stop);
  document.addEventListener('visibilitychange',()=>document.hidden?stop():galleries.get(currentSet).play());
  reduced.addEventListener('change',stop);
  new MutationObserver(stop).observe(toggle,{attributes:true,attributeFilter:['aria-expanded']});
})();
