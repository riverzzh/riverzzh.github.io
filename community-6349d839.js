'use strict';
(() => {
  const source=JSON.parse($('#public-reactions').textContent);
  const dateLabel=value=>new Date(value+'T12:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});
  const stories=all('.expand'),panel=$('.community'),host=$('.panelhost'),sheet=$('.socialSheet');
  const rail=$('.playlist'),queue=$('#queue'),teaser=$('.teaser'),episodes=all('.episode',rail);
  const list=$('.responses'),input=$('.write input'),post=$('.post');
  const message=$('#local-notice'),standard=message.textContent,items=new Map(),drafts=new Map();
  const key=id=>'river.watch.v1.'+id;
  // Keep abbreviated totals exactly as displayed by the publisher.
  const count=n=>typeof n==='number'?n.toLocaleString('en-US'):n;
  let id,story,local,tip,platform,permalink;
  function note(str){
    clearTimeout(tip);
    message.textContent=str;
    tip=setTimeout(()=>message.textContent=standard,3600);
  }
  function read(id){
    if(!items.has(id)){
      let record;
      try{record=JSON.parse(localStorage.getItem(key(id)))}catch{}
      const comments=Array.isArray(record?.comments)?record.comments.filter(x=>typeof x==='string'):[];
      items.set(id,{liked:record?.liked===true,comments});
    }
    return items.get(id);
  }
  function save(){
    try{localStorage.setItem(key(id),JSON.stringify(local))}
    catch{note('Temporary only. This browser blocked local storage.')}
  }
  function element(tag,cls,value){
    const out=document.createElement(tag);
    out.className=cls;out.textContent=value;return out;
  }
  function row(name,body,likes,link,origin,index){
    const line=element('div','response','');
    const avatar=element('span','avatar',name.charAt(0).toUpperCase());
    avatar.setAttribute('aria-hidden','true');
    line.append(avatar);
    const content=element('div','words','');
    const author=element(link?'a':'strong','author',link?'@'+name:'You · Local');
    if(link){
      author.href=origin==='TikTok'?permalink:origin==='Instagram'?'https://www.instagram.com/p/'+story.code+'/c/'+link+'/':
        'https://www.youtube.com/watch?v='+id+'&lc='+link;
      author.target='_blank';author.rel='noopener';
      author.title=origin==='TikTok'?'View discussion on TikTok':'View original comment on '+origin;
      author.setAttribute('aria-label','@'+name+' on '+origin+'. '+author.title);
    }
    const heading=element('div','comment-by','');
    heading.append(author);
    if(link)heading.append(element('span','comment-origin',origin));
    content.append(heading,element('p','',body));
    if(!link){
      const remove=element('button','remove','Delete');
      remove.onclick=()=>{local.comments.splice(index,1);save();render();input.focus()};
      content.append(remove);
    }
    line.append(content);
    if(likes){
      const tally=element('span','hearts','');
      const glyph=$('.like svg').cloneNode(true);
      tally.append(glyph,count(likes));
      tally.setAttribute('aria-label',likes+' '+origin+(likes===1?' like':' likes'));
      line.append(tally);
    }
    list.append(line);
  }
  function reactions(){
    for(const like of all('.like')){
      like.setAttribute('aria-pressed',String(local.liked));
      like.setAttribute('aria-label',(local.liked?'Remove local like':'Like video locally')+'. '+count(story.likes)+' likes on '+platform);
      $('b',like).textContent=count(story.likes);
    }
    for(const b of all('.open-comments b,.reply b'))b.textContent=count(story.count);
    $('.open-comments').setAttribute('aria-label','Open comments. '+count(story.count)+' comments on '+platform);
    $('.reply').setAttribute('aria-label','Add a local comment. '+count(story.count)+' comments on '+platform);
  }
  function render(){
    reactions();
    $('.attribution').textContent=platform+' totals · '+dateLabel(story.asOf||source.asOf);
    const share=$('.share');
    share.title='Copy a link to this highlight';
    share.setAttribute('aria-label',share.title);
    list.replaceChildren();
    local.comments.forEach((body,i)=>row('You',body,null,null,null,i));
    for(const record of story.tiktokComments||[])row(...record,permalink,'TikTok');
    const youtube=story.youtubeComments||[];
    // After any TikTok highlights, interleave two YouTube replies per Instagram reaction.
    for(let i=0;i<story.comments.length || 2*i<youtube.length;i++){
      for(const record of youtube.slice(2*i,2*i+2))row(...record,'YouTube');
      if(story.comments[i])row(...story.comments[i],story.code?'Instagram':'YouTube');
    }
    list.scrollTop=0;
    const more=$('.source-comments');
    more.href=story.code?permalink:'https://www.youtube.com/watch?v='+id+'#comments';
    more.textContent='View all '+count(story.count)+' comments on '+platform+' ↗';
    post.disabled=!input.value.trim();
  }
  function select(n){
    if(id)drafts.set(id,input.value);
    id=stories[n].dataset.media;
    story=source.videos[id];local=read(id);
    platform=story.platform||(story.code?'Instagram':'YouTube');
    permalink=stories[n].href;
    input.value=drafts.get(id)||'';
    clearTimeout(tip);message.textContent=standard;
    render();
    const next=episodes[(n+1)%episodes.length];
    $('img',teaser).src=$('img',next).src;
    $('.next-title',teaser).textContent=$('.short',next).textContent;
    $('.next-label',teaser).textContent=n===episodes.length-1?'Start again':'Up next';
    teaser.onclick=()=>next.click();
  }
  function showQueue(){
    queue.showModal();
    const current=$('.episode[aria-pressed=true]',rail);
    current.focus({preventScroll:true});
    current.scrollIntoView({block:'center',behavior:'instant'});
  }
  for(const trigger of all('[aria-controls="queue"]'))trigger.onclick=showQueue;
  $('.fold',queue).onclick=()=>queue.close();
  queue.onclick=e=>{
    if(e.target.closest('.episode'))queue.close();
    if(e.target!==queue)return;
    const r=queue.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)queue.close();
  };
  rail.onkeydown=e=>{
    if(!['Home','End','ArrowDown','ArrowUp'].includes(e.key))return;
    e.preventDefault();
    const i=episodes.indexOf(e.target);
    const j=e.key==='Home'?0:e.key==='End'?episodes.length-1:i+(e.key==='ArrowDown'?1:-1);
    episodes[(j+episodes.length)%episodes.length].focus();
  };
  for(const b of all('.like'))b.onclick=()=>{
    local.liked=!local.liked;reactions();
    note(local.liked?'Liked on this device. '+platform+' totals stay unchanged.':standard);
    save();
  };
  $('.reply').onclick=()=>input.focus();
  input.oninput=()=>{post.disabled=!input.value.trim()};
  input.onkeydown=e=>{
    if(e.key==='Enter'&&!e.isComposing){e.preventDefault();post.click()}
  };
  post.onclick=()=>{
    if(!input.value.trim())return;
    local.comments.unshift(input.value.trim());input.value='';
    drafts.delete(id);note('Saved in this browser only.');save();render();input.focus();
  };
  $('.share').onclick=async()=>{
    const current=id;
    try{const link=new URL('./',location.href);link.hash='story-'+current;
      await navigator.clipboard.writeText(link.href);if(current===id)note('Highlight link copied.')}
    catch{if(current===id)note('Copy the portfolio link from your address bar.')}
  };
  function collapse(){
    if(sheet.open)sheet.close();
    host.append(panel);
  }
  $('.open-comments').onclick=()=>{
    sheet.append(panel);sheet.showModal();
  };
  $('.fold',panel).onclick=collapse;
  sheet.onclose=()=>host.append(panel);
  sheet.onclick=e=>{if(e.target===sheet)collapse()};
  matchMedia('(max-width:1000px)').addEventListener('change',collapse);
  document.addEventListener('storychange',e=>select(e.detail));
  // The player may have selected a deep link before this script loaded.
  select(Math.max(0,episodes.findIndex(button=>button.getAttribute('aria-pressed')==='true')));
})();
