'use strict';
const $ = (selector,root=document) => root.querySelector(selector);
const all = (selector,root=document) => Array.from(root.querySelectorAll(selector));
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

const toggle = $('.toggle'), nav=$('#menu');
function menu(open){
  toggle.setAttribute('aria-expanded',String(open));
  toggle.firstChild.nodeValue=open?'Close ':'Menu ';
  for(const region of all('main,footer'))region.inert=open;
}
toggle.onclick=()=>menu(toggle.getAttribute('aria-expanded')==='false');
nav.addEventListener('click',()=>menu(false));
addEventListener('keydown',e=>{
  if(e.key==='Escape'&&toggle.getAttribute('aria-expanded')==='true'){
    menu(false);toggle.focus();
  }
});
matchMedia('(min-width:1081px)').addEventListener('change',()=>menu(false));

const theater=$('.theater'), viewer=$('.zoom');
for(const modal of [theater,viewer]){
  $('.dismiss',modal).onclick=()=>modal.close();
  modal.onclick=e=>{
    if(e.target!==modal)return;
    const r=modal.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom) modal.close();
  };
}
function unmodified(e){return !(e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||e.button>0)}
for(const link of all('[data-media]'))link.addEventListener('click',e=>{
  if(!unmodified(e))return;
  e.preventDefault();
  const {media,key,category,title,role}=link.dataset;
  const player=document.createElement('iframe');
  player.title=title;
  player.allow='autoplay; fullscreen; picture-in-picture; encrypted-media';
  player.referrerPolicy='strict-origin-when-cross-origin';
  player.src=link.dataset.tiktok&&link.dataset.player!=='youtube'?tiktokURL(link.dataset.tiktok,true):key?'https://player.vimeo.com/video/'+media+'?h='+key+'&autoplay=1&dnt=1':
    'https://www.youtube-nocookie.com/embed/'+media+'?autoplay=1&playsinline=1&rel=0';
  theater.classList.toggle('portrait',category==='Social');
  $('#player-title').textContent=title;
  $('#format').textContent=category;
  $('.dialogcaption p',theater).textContent=role;
  $('.direct',theater).href=link.href;
  const platform=link.hostname==='www.tiktok.com'?'TikTok':link.hostname==='www.instagram.com'?'Instagram':key?'Vimeo':'YouTube';
  $('.direct',theater).textContent='Open on '+platform+' ↗';
  $('.screen').replaceChildren(player);
  theater.showModal();
});
theater.onclose=()=>$('.screen').replaceChildren();

const pictures=all('.print');
let current=0;
function photo(i){
  current=(i+pictures.length)%pictures.length;
  const a=pictures[current], image=$('img',viewer);
  image.src=a.href; image.alt=$('img',a).alt;
  $('p',viewer).textContent=a.dataset.group;
  const status=$('[aria-live]',viewer);
  const album=!!a.closest('.album');
  status.classList.toggle('sr',album);
  status.textContent=album?image.alt:(current+1)+' / '+pictures.length;
}
pictures.forEach((a,i)=>a.onclick=e=>{
  if(!unmodified(e))return;
  e.preventDefault();photo(i);viewer.showModal();
});
$('[aria-label="Next photo"]').onclick=()=>photo(current+1);
$('[aria-label="Previous photo"]').onclick=()=>photo(current-1);
viewer.onkeydown=e=>{
  if(e.key==='ArrowRight')photo(current+1);
  if(e.key==='ArrowLeft')photo(current-1);
};
function swipe(node,action){
  let start;
  node.addEventListener('touchstart',e=>{start=e.touches[0]},{passive:true});
  node.addEventListener('touchend',e=>{
    if(!start)return;
    const x=e.changedTouches[0].clientX-start.clientX;
    const y=e.changedTouches[0].clientY-start.clientY;
    if(Math.abs(x)>45&&Math.abs(x)>Math.abs(y)*1.4)action(x<0?1:-1);
    start=null;
  },{passive:true});
}
swipe(viewer,step=>photo(current+step));
