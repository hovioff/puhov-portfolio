document.addEventListener('pointerdown',event=>{
  const target=event.target;
  if(!(target instanceof Element))return;
  if(target.closest('body.catalog-page[data-catalog-mode="home"] #workGrid .home-project-card .carousel-window')){
    event.stopImmediatePropagation();
  }
},true);
