'use strict';
// Use TikTok's official vertical player. The external link and engagement
// figures are independent and follow the platform with the larger audience.
function tiktokURL(id,full=false){
  const url=new URL('https://www.tiktok.com/player/v1/'+id);
  url.search=new URLSearchParams({
    autoplay:'1',muted:full?'0':'1',controls:full?'1':'0',description:'0',music_info:'0',rel:'0'
  });
  return url.href;
}
function socialPlayer(host,link,{ready,playing,ended,failed}){
  const frame=document.createElement('iframe');
  const origin='https://www.tiktok.com';
  frame.title=link.dataset.title;
  frame.src=tiktokURL(link.dataset.tiktok);
  frame.tabIndex=-1;
  frame.allow='autoplay; fullscreen; picture-in-picture';
  frame.referrerPolicy='strict-origin-when-cross-origin';
  function send(type,value){
    frame.contentWindow?.postMessage({'x-tiktok-player':true,type,value},origin);
  }
  let finished=false,started=false;
  function receive(e){
    if(e.origin!==origin||e.source!==frame.contentWindow||!e.data?.['x-tiktok-player'])return;
    const {type,value}=e.data;
    if(!started&&(type==='onPlayerReady'||type==='onStateChange'&&value===1)){
      started=true;ready();
    }
    if(type==='onPlayerError')failed();
    if(type==='onStateChange'){
      if(value===1){finished=false;playing()}
      if(value===0&&!finished){finished=true;ended()}
    }
  }
  addEventListener('message',receive);
  host.replaceChildren(frame);
  return {
    play(){if(finished)send('seekTo',0);send('play')},
    pause(){send('pause')},
    mute(on){send(on?'mute':'unMute')},
    destroy(){removeEventListener('message',receive);frame.remove()}
  };
}
