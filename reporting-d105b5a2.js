'use strict';
(() => {
  // One muted AP player. On supporting browsers the iframe moves with its
  // playback state intact, so browsing doesn't bootstrap YouTube each time.
  let api,session,timer,request;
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
      !!$('dialog[open]')||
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
  // One ordered strip for browsing, with a separate index for each collection.
  // The same controls and player stay mounted when a story crosses a tab.
  const root=$('.reporting'),monitor=$('.monitor',root),status=$('[role=status]',root);
  const before=$('.previous',monitor),after=$('.following',monitor);
  const prev=$('.story-prev',monitor),next=$('.story-next',monitor),list=$('.story-list',monitor);
  const stories=[];
  const groups=all('.formats a',root).map(tab=>{
    const set=$(tab.hash),picker=$('.story-picker',set),lineup=$('.lineup',set);
    const buttons=all('.cue',lineup);
    const group={tab,picker,buttons,label:tab.textContent.trim(),first:stories.length,last:stories.length};
    tab.setAttribute('aria-controls',monitor.id);
    set.removeAttribute('aria-label');
    buttons.forEach((button,offset)=>{
      const view=$('.report-view',button.closest('.report')),link=$('.report-image',view);
      const index=stories.length;
      stories.push({group,view,button,name:$('h2',view).textContent.trim()});
      monitor.insertBefore(view,before);
      $('.watch-report',view).onclick=()=>link.click();
      link.addEventListener('click',stop);
      swipe(link,d=>step(d,'swipe'));
      link.onpointerenter=e=>{
        if(e.pointerType==='mouse'&&index===selected)preview(view);
      };
      button.onclick=()=>{
        picker.close();
        show(index,'list');
      };
      // Arrow keys inside the dialog explore only the visible list.
      button.onkeydown=e=>{
        if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
        e.preventDefault();
        const delta=e.key==='ArrowDown'||e.key==='ArrowRight'?1:-1;
        const n=buttons.length;
        const to=e.key==='Home'?0:e.key==='End'?n-1:(offset+delta+n)%n;
        buttons[to].focus();
      };
    });
    picker.append(lineup);
    $('.picker-head button',picker).onclick=()=>picker.close();
    picker.onclick=e=>{if(e.target===picker)picker.close()};
    tab.onclick=e=>{
      if(!unmodified(e))return;
      e.preventDefault();
      show(group.last,'tab');
    };
    return group;
  });

  const count=stories.length,wrap=i=>(i+count)%count;
  let selected=-1;
  function show(index,source){
    const i=wrap(index);
    const current=stories[i],last=stories[selected],{group,view}=current;
    const changed=last?.group!==group;
    const focus=document.activeElement;
    if(source!=='url'&&(changed||source==='tab'||location.hash==='#checkpoint')){
      history.replaceState(null,'',group.tab.hash);
    }
    if(selected===i){preview(view);return}
    stop();
    selected=i;
    group.last=i;
    if(changed){
      for(const g of groups){
        if(g===group)g.tab.setAttribute('aria-current','true');
        else g.tab.removeAttribute('aria-current');
      }
      monitor.setAttribute('aria-label',group.label);
      list.setAttribute('aria-controls',group.picker.id);
      list.title=$('span',list).textContent='All '+group.buttons.length+' stories';
    }
    monitor.toggleAttribute('data-wide',view.dataset.format==='digital');
    stories.forEach((story,n)=>{
      const d=wrap(n-i);
      story.view.dataset.place=d===0?'center':d===1?'after':d===count-1?'before':d<=count/2?'right':'left';
      story.view.inert=n!==i;
      story.view.setAttribute('aria-hidden',String(n!==i));
      story.button.setAttribute('aria-pressed',String(n===i));
    });
    $('strong',prev).textContent=stories[wrap(i-1)].name;
    $('strong',next).textContent=stories[wrap(i+1)].name;
    if(source==='key'&&last?.view.contains(focus)){
      $(focus.matches('.report-image')?'.report-image':'.watch-report',view).focus({preventScroll:true});
    }else if(changed&&focus.closest('.formats')){
      group.tab.focus({preventScroll:true});
    }
    status.textContent=(changed?group.label+', ':'')+current.name+', '+(i-group.first+1)+' of '+group.buttons.length;
    preview(view);
  }
  function step(delta,source='step'){show(selected+delta,source)}
  before.onclick=prev.onclick=()=>step(-1);
  after.onclick=next.onclick=()=>step(1);
  browse(monitor,step);
  [before,after].forEach(el=>swipe(el,d=>step(d,'swipe')));
  list.onclick=()=>{
    stop();
    const {group,button}=stories[selected];
    group.picker.showModal();
    button.focus({preventScroll:true});
    button.scrollIntoView({block:'nearest',behavior:'instant'});
  };
  function fromURL(){
    $('.story-picker[open]')?.close();
    const hash=location.hash;
    if(hash==='#checkpoint'){
      const i=stories.findIndex(s=>s.button.closest('#checkpoint'));
      if(i!==-1){show(i,'url');return}
    }
    const target=hash==='#digital'?'#producing':hash==='#social'?'#assignment':hash;
    const group=groups.find(g=>g.tab.hash===target)||groups[0];
    show(group.first,'url');
  }
  root.classList.add('enhanced');
  monitor.hidden=false;
  fromURL();
  addEventListener('keydown',e=>{
    if(e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||theater.open||
       toggle.getAttribute('aria-expanded')==='true'||e.target.closest('header,dialog'))return;
    if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;
    e.preventDefault();step(e.key==='ArrowRight'?1:-1,'key');
  });
  addEventListener('hashchange',fromURL);
  addEventListener('pagehide',stop);
  document.addEventListener('visibilitychange',()=>document.hidden?stop():preview(stories[selected].view));
  reduced.addEventListener('change',stop);
  const inquiry=$('#inquiry');
  if(inquiry){
    inquiry.addEventListener('close',()=>preview(stories[selected].view));
    new MutationObserver(()=>{if(inquiry.open)stop()}).observe(inquiry,{attributes:true,attributeFilter:['open']});
  }
  new MutationObserver(stop).observe(toggle,{attributes:true,attributeFilter:['aria-expanded']});
})();
