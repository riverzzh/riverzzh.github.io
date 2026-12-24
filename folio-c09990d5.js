'use strict';
(() => {
  const inquiry=$('#inquiry');
  for(const button of all('.inquire,.notes-link')){
    const modal=document.getElementById(button.getAttribute('aria-controls'));
    button.onclick=()=>{
      if(toggle.getAttribute('aria-expanded')==='true')menu(false);
      modal.showModal();
      modal.scrollTop=0;
      if(modal===inquiry)$('input',modal).focus({preventScroll:true});
    };
    $('.paper-close',modal).onclick=()=>modal.close();
    modal.onclick=e=>{
      if(e.target!==modal)return;
      const box=modal.getBoundingClientRect();
      if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)modal.close();
    };
    const playFilm=$('.note-watch',modal);
    if(playFilm)playFilm.onclick=()=>{
      modal.close();
      $('#film-'+playFilm.dataset.film+' .screening').click();
    };
  }
})();
