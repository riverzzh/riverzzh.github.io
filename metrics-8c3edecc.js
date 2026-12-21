'use strict';
(() => {
  const modal=$('#metrics');
  for(const trigger of all('button.reach')){
    trigger.onclick=()=>{
      const rows=JSON.parse(trigger.dataset.views);
      $('#metric-heading').textContent=$('strong',trigger).textContent+' combined views';
      $('.metric-story',modal).textContent=$('h2',trigger.closest('.storycopy,.report-info')).textContent;
      const list=$('dl',modal);
      list.replaceChildren();
      for(const [platform,count] of rows){
        const name=document.createElement('dt'),value=document.createElement('dd');
        name.textContent=platform;
        value.textContent=count;
        list.append(name,value);
      }
      modal.showModal();
    };
  }
  $('button',modal).onclick=()=>modal.close();
  modal.onclick=e=>{
    if(e.target!==modal)return;
    const r=modal.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close();
  };
})();
