'use strict';
// One silent local film supplies both the cover and the filmstrip. Neither
// a provider SDK nor a second stream is needed until the full film opens.
function filmPreviews(films,buttons,blocked){
  const control=$('.motion-toggle');
  let active=-1,hover=-1,focused=-1;
  let paused=reduced.matches||!!navigator.connection?.saveData;
  const movies=films.map((film,i)=>{
    const v=$('video',film),canvas=$('canvas',buttons[i]),pen=canvas.getContext('2d',{alpha:false});
    v.muted=true;
    let handle;
    function paint(){
      if(v.paused)return;
      if(v.readyState>=2){
        pen.drawImage(v,0,0,canvas.width,canvas.height);
        canvas.classList.add('show');
        v.classList.add('show');
      }
      handle=v.requestVideoFrameCallback?v.requestVideoFrameCallback(paint):requestAnimationFrame(paint);
    }
    function cancel(){
      if(handle==null)return;
      if(v.cancelVideoFrameCallback)v.cancelVideoFrameCallback(handle);
      else cancelAnimationFrame(handle);
      handle=null;
    }
    v.onplaying=()=>{cancel();paint()};
    v.onpause=cancel;
    v.onerror=()=>{cancel();v.classList.remove('show');canvas.classList.remove('show')};
    return play=>{
      if(!play){
        if(!v.paused)v.pause();
        if(i!==active)canvas.classList.remove('show');
        return;
      }
      if(!v.hasAttribute('src')){v.autoplay=true;v.preload='auto';v.src=film.dataset.clip}
      if(v.paused)v.play().catch(e=>{if(e.name==='NotAllowedError'){paused=true;refresh()}});
    };
  });
  function refresh(){
    const enabled=!paused&&!blocked();
    const secondary=hover>=0?hover:focused;
    movies.forEach((set,i)=>set(enabled&&(i===active||i===secondary)));
    control.title=paused?'Play previews':'Pause previews';
    control.setAttribute('aria-label',control.title);
    control.classList.toggle('stopped',paused);
  }
  control.hidden=false;
  control.onclick=()=>{paused=!paused;refresh()};
  buttons.forEach((b,i)=>{
    b.onpointerenter=e=>{if(e.pointerType==='mouse'){hover=i;refresh()}};
    b.onpointerleave=()=>{hover=-1;refresh()};
    b.onfocus=()=>{focused=i;refresh()};
    b.onblur=()=>{focused=-1;refresh()};
  });
  reduced.addEventListener('change',()=>{paused=reduced.matches;refresh()});
  for(const dialog of all('dialog'))new MutationObserver(refresh).observe(dialog,{attributes:true,attributeFilter:['open']});
  new MutationObserver(refresh).observe(toggle,{attributes:true,attributeFilter:['aria-expanded']});
  document.addEventListener('visibilitychange',refresh);
  addEventListener('pageshow',refresh);
  return n=>{active=n;refresh()};
}
