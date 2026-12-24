'use strict';
(() => {
  const cinema=$('.cinematheque'),album=$('.album');
  const numbers=(i,n)=>[i+1,n].map(x=>String(x).padStart(2,'0')).join(' / ');
  const blocked=()=>!!$('dialog[open]')||document.hidden||toggle.getAttribute('aria-expanded')==='true';
  function shortcuts(step){
    addEventListener('keydown',e=>{
      if(blocked()||e.defaultPrevented||e.altKey||e.metaKey||e.ctrlKey||e.shiftKey||
         e.target.closest('input,textarea,select,[contenteditable],iframe,video[controls]'))return;
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
        e.preventDefault();
        step(e.key==='ArrowLeft'?-1:1);
      }
    });
  }
  if(cinema){
    const films=all('.feature'),buttons=all('.program button');
    const counter=$('.switcher .count');
    let pos=0;
    const preview=filmPreviews(films,buttons,blocked);
    function show(index,update=true){
      const keepPlayFocus=document.activeElement.matches('.screening,.notes-link');
      pos=(index+films.length)%films.length;
      films.forEach((film,i)=>{
        film.inert=i!==pos;
        buttons[i].setAttribute('aria-pressed',String(i===pos));
      });
      preview(pos);
      if(counter)counter.textContent=numbers(pos,films.length);
      if(update)history.replaceState(null,'','#'+films[pos].id);
      if(document.activeElement.closest('.program'))buttons[pos].focus({preventScroll:true});
      if(keepPlayFocus)$('.screening',films[pos]).focus({preventScroll:true});
    }
    const move=step=>show(pos+step);
    films.forEach(film=>{
      const cover=$('.panorama',film),watch=$('.screening',film);
      cover.onclick=e=>{
        if(!unmodified(e))return;
        e.preventDefault();
        watch.click();
      };
    });
    buttons.forEach((b,i)=>b.onclick=()=>show(i));
    // Earlier layouts also have navigation buttons beside the pause control.
    $('.switcher [aria-label="Previous film"]')?.addEventListener('click',()=>move(-1));
    $('.switcher [aria-label="Next film"]')?.addEventListener('click',()=>move(1));
    function fromURL(){show(Math.max(0,films.findIndex(el=>'#'+el.id===location.hash)),false)}
    fromURL();
    cinema.classList.add('live');
    addEventListener('hashchange',fromURL);
    shortcuts(move);
    swipe($('.features'),move);
    return;
  }

  // Both the single image and the full-screen viewer use the filtered order.
  const prints=[...pictures],rail=$('.negatives'),stage=$('.stage');
  const frames=$('.frames'),proofs=$('.proofs'),layout=$('.layout'),run=$('.run');
  const filters=all('.series button'),enlarge=$('.enlarge');
  const thumbs=prints.map(a=>{
    const b=document.createElement('button');
    const img=$('img',a).cloneNode();
    img.alt='';b.append(img);
    b.setAttribute('aria-label','Show '+$('img',a).alt);
    b.onclick=()=>select(pictures.indexOf(a));
    return b;
  });
  let index=0,playing=false,timer,group='all',scrubbing=false;
  function center(instant){
    const b=$('[aria-pressed=true]',rail);
    rail.scrollTo({left:b.offsetLeft+b.offsetWidth/2-rail.clientWidth/2,behavior:instant||reduced.matches?'instant':'smooth'});
  }
  function show(i,instant=false){
    const n=pictures.length;
    const at=j=>pictures[(j+n)%n];
    const a=at(i);
    index=pictures.indexOf(a);
    const before=$('.turnback img'),after=$('.advance img');
    before.src=$('img',at(index-1)).src;after.src=$('img',at(index+1)).src;
    const image=$('img',enlarge);
    image.alt=$('img',a).alt;image.src=a.href;
    enlarge.setAttribute('aria-label','Enlarge '+image.alt);
    if(!reduced.matches&&!instant)image.animate([{opacity:.55,transform:'scale(.984)'},{opacity:1,transform:'none'}],{duration:340,easing:'ease-out'});
    const caption=$('.frameid');
    caption.textContent=caption.classList.contains('sr')?image.alt:a.dataset.group;
    for(const b of rail.children){
      const on=b===thumbs[prints.indexOf(a)];
      b.setAttribute('aria-pressed',String(on));
      b.tabIndex=on?0:-1;
    }
    if(rail.contains(document.activeElement))$('[aria-pressed=true]',rail).focus({preventScroll:true});
    if(!scrubbing)center(instant);
  }
  function schedule(){
    clearTimeout(timer);
    if(playing&&!blocked())timer=setTimeout(()=>{show(index+1);schedule()},4600);
  }
  function autoplay(on){
    if(!run)return;
    playing=on;
    run.setAttribute('aria-pressed',String(on));
    run.setAttribute('aria-label',on?'Pause slideshow':'Play slideshow');
    $('span',run).textContent=on?'Pause':'Slideshow';
    schedule();
  }
  function select(i){autoplay(false);show(i)}
  function grid(on){
    autoplay(false);
    layout.setAttribute('aria-pressed',String(on));
    layout.setAttribute('aria-label',on?'Single photo view':'Grid view');
    $('span',layout).textContent=on?'Single':'Grid';
    frames.hidden=on;proofs.hidden=!on;
    if(run)run.hidden=on;
    if(!on)show(index,true);
  }
  function filter(key){
    group=key;
    autoplay(false);
    filters.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===group)));
    for(const el of prints)el.hidden=group!=='all'&&el.dataset.series!==group;
    pictures.splice(0,pictures.length,...prints.filter(el=>!el.hidden));
    rail.replaceChildren(...pictures.map(a=>thumbs[prints.indexOf(a)]));
    show(0,true);
  }
  prints.forEach(a=>a.onclick=e=>{
    if(!unmodified(e))return;
    e.preventDefault();
    index=pictures.indexOf(a);
    photo(index);viewer.showModal();
  });
  enlarge.onclick=()=>{autoplay(false);photo(index);viewer.showModal()};
  viewer.addEventListener('close',()=>show(current,true));
  filters.forEach(b=>b.onclick=()=>filter(b.dataset.filter));
  layout.onclick=()=>grid(proofs.hidden);
  // Keep the contact strip still during a mouse drag. On touch it scrolls natively.
  rail.addEventListener('pointerdown',e=>{
    if(e.pointerType!=='mouse'||e.button!==0||!e.target.closest('button'))return;
    scrubbing=true;
    rail.setPointerCapture(e.pointerId);
    select([...rail.children].indexOf(e.target.closest('button')));
  });
  rail.addEventListener('pointermove',e=>{
    if(!scrubbing)return;
    const item=document.elementFromPoint(e.clientX,e.clientY)?.closest('.negatives button');
    if(item&&item.getAttribute('aria-pressed')!=='true')select([...rail.children].indexOf(item));
  });
  rail.addEventListener('lostpointercapture',()=>{scrubbing=false;center(false)});
  const move=step=>{if(proofs.hidden)select(index+step)};
  $('.turnback').onclick=()=>move(-1);
  $('.advance').onclick=()=>move(1);
  swipe(stage,move);
  new ResizeObserver(([entry])=>{
    stage.style.setProperty('--image-height',entry.contentRect.height+'px');
  }).observe(enlarge);
  shortcuts(move);
  // Older editions include a slideshow control. Watch is manual only.
  if(run){
    run.onclick=()=>autoplay(!playing);
    addEventListener('keydown',e=>{
      if(e.key===' '&&!blocked()&&proofs.hidden&&!e.target.closest('button,a')){
        e.preventDefault();autoplay(!playing);
      }
    });
    document.addEventListener('visibilitychange',schedule);
    new MutationObserver(schedule).observe(toggle,{attributes:true,attributeFilter:['aria-expanded']});
    reduced.addEventListener('change',()=>autoplay(false));
  }
  filter(location.hash==='#street-photography'?'s':'all');
  grid(false);
  album.classList.add('live');
  new ResizeObserver(()=>{if(proofs.hidden)center(true)}).observe(rail);
})();
