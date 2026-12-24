'use strict';
(() => {
  const source=JSON.parse($('#public-reactions').textContent).videos;
  const stories=all('.story [data-highlight]'),panel=$('.community'),host=$('.panelhost'),sheet=$('.socialSheet');
  const rail=$('.playlist'),queue=$('#queue'),episodes=all('.episode',rail);
  const list=$('.responses'),message=$('.share-status'),share=$('.share');
  const count=n=>typeof n==='number'?n.toLocaleString('en-US'):n;
  let id,tip;
  function element(tag,cls,value=''){
    const out=document.createElement(tag);
    out.className=cls;out.textContent=value;return out;
  }
  function row([name,body,likes,origin,url]){
    const line=element('li','response');
    // A printed initial stands in for an unavailable profile image.
    const initial=element('span','initial',(name.match(/[\p{L}\p{N}]/u)?.[0]||'•').toUpperCase());
    initial.setAttribute('aria-hidden','true');
    const author=element('a','author',name);
    const info=element('div','comment-info');
    const tally=element('span','hearts');
    tally.append($('.total-likes svg').cloneNode(true),count(likes),element('span','sr',' likes'));
    const sourceLink=element('a','comment-origin',origin);
    sourceLink.href=url;
    sourceLink.target='_blank';
    sourceLink.rel='noopener noreferrer';
    sourceLink.title=origin==='TikTok'?'Open the AP post on TikTok':'Open the comment on '+origin;
    sourceLink.setAttribute('aria-label',name+' · '+sourceLink.title);
    // Both labels point to the same source. Keep a single keyboard stop.
    author.href=url;
    author.title=sourceLink.title;
    author.target='_blank';
    author.rel='noopener noreferrer';
    author.tabIndex=-1;
    sourceLink.append($('#comment-link-arrow').content.firstElementChild.cloneNode(true));
    info.append(tally,sourceLink);
    line.append(initial,author,element('p','',body),info);
    return line;
  }
  function select(n){
    id=stories[n].dataset.highlight;
    const story=source[id];
    clearTimeout(tip);message.textContent='';
    const likes=$('.total-likes');
    $('span',likes).textContent=count(story.likes);
    likes.setAttribute('aria-label',count(story.likes)+' likes on '+story.platform);
    likes.title=likes.getAttribute('aria-label');
    list.replaceChildren(...story.comments.map(row));
    list.scrollTop=0;
    host.hidden=$('.open-comments').hidden=!story.comments.length;
    const cue=$('.scroll-cue');
    cue.hidden=n===episodes.length-1;
    cue.onclick=()=>episodes[n+1]?.click();
  }
  for(const teaser of all('.teaser')){
    teaser.onclick=()=>episodes[Number(teaser.dataset.next)].click();
  }
  // A local URL wouldn't work for anyone else. Copy the original AP post instead.
  const local=false;
  if(local){
    share.title='Copy original post link';
    share.setAttribute('aria-label',share.title);
  }
  share.onclick=async()=>{
    const current=id,link=local?stories.find(item=>item.dataset.highlight===id):new URL('highlights.html',location.href);
    if(!local)link.hash='story-'+id;
    try{await navigator.clipboard.writeText(link.href);if(id===current)message.textContent=local?'Post link copied.':'Link copied.'}
    catch{if(id===current)message.textContent=local?'Use the original post link.':'Copy this page’s address to share it.'}
    clearTimeout(tip);
    tip=setTimeout(()=>message.textContent='',2500);
  };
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
  // Desktop comments leave the video visible. On a narrow screen the same
  // thread moves into a sheet, where the existing player pauses automatically.
  const chip=$('.comment-chip'),close=$('.fold',panel);
  // Only an explicit action changes the desktop panel. Keep that choice
  // when focus moves to the player, the next story or the mobile dialog.
  function setExpanded(open){
    chip.setAttribute('aria-expanded',String(open));
    chip.setAttribute('aria-label',open?'Hide comments':'Open comments');
    document.body.classList.toggle('reading-comments',open);
    panel.hidden=!open;
    (open?close:chip).focus({preventScroll:true});
  }
  chip.onclick=()=>setExpanded(panel.hidden);
  $('.open-comments').onclick=()=>{
    sheet.append(panel);
    panel.hidden=false;
    list.scrollTop=0;
    sheet.showModal();
  };
  close.onclick=()=>sheet.open?sheet.close():setExpanded(false);
  sheet.onclose=()=>{
    if(sheet.open)return;
    host.append(panel);
    panel.hidden=chip.getAttribute('aria-expanded')!=='true';
  };
  sheet.onclick=e=>{
    if(e.target!==sheet)return;
    const r=sheet.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)sheet.close();
  };
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!$('dialog[open]')&&!panel.hidden)setExpanded(false);
  });
  matchMedia('(max-width:760px),(max-height:510px)').addEventListener('change',()=>{
    if(sheet.open)sheet.close();
    if(chip.getAttribute("aria-expanded")==="true")setExpanded(false);
  });
  document.addEventListener('storychange',e=>select(e.detail));
  // The player may have selected a deep link before this script loaded.
  select(Math.max(0,episodes.findIndex(button=>button.getAttribute('aria-pressed')==='true')));
})();
