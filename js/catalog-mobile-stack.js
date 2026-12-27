const catalogPage=document.body?.dataset.catalogMode==='all';
if(catalogPage){
  const mount=card=>{
    if(card.dataset.simpleMounted==='1')return;
    const source=[...card.querySelectorAll('.slide img')].map(img=>({src:img.currentSrc||img.src,alt:img.alt})).filter(item=>item.src);
    if(!source.length)return;
    const banner=card.querySelector('.is-banner-carousel')!==null;
    const title=card.querySelector('.block-title')?.textContent?.trim()||'';
    const count=card.querySelector('.slide-count b')?.textContent?.trim()||'';
    const icon=card.querySelector('.photo-count-icon')?.getAttribute('src')||'assets/photo-icon.png';
    card.dataset.simpleMounted='1';
    card.className=`simple-project-card${banner?' is-banner-card':''}`;
    card.innerHTML=`<div class="simple-project-viewport"><div class="simple-project-track">${source.map((item,i)=>`<div class="simple-project-slide"><img src="${item.src}" alt="${item.alt||title}" draggable="false" loading="${i?'lazy':'eager'}"></div>`).join('')}</div></div><div class="simple-project-caption"><h2>${title}</h2><span class="simple-project-count"><b>${count}</b><img src="${icon}" alt="" aria-hidden="true"></span></div>`;
    const viewport=card.querySelector('.simple-project-viewport');
    const track=card.querySelector('.simple-project-track');
    const slides=[...track.children];
    let index=0,startX=0,dragging=false,moved=false;
    const step=()=>{const slide=slides[0];return (slide?.getBoundingClientRect().width||285)+18;};
    const render=(animate=true)=>{track.classList.toggle('is-animating',animate);track.style.transform=`translate3d(${-index*step()}px,0,0)`;};
    const finish=e=>{if(!dragging)return;dragging=false;const dx=e.clientX-startX;if(Math.abs(dx)>45){moved=true;index=Math.max(0,Math.min(slides.length-1,index+(dx<0?1:-1)));render(true);}};
    viewport.addEventListener('pointerdown',e=>{startX=e.clientX;dragging=true;moved=false;viewport.setPointerCapture?.(e.pointerId);});
    viewport.addEventListener('pointermove',e=>{if(!dragging)return;const dx=e.clientX-startX;if(Math.abs(dx)>8){moved=true;e.preventDefault();}},{passive:false});
    viewport.addEventListener('pointerup',finish);viewport.addEventListener('pointercancel',()=>{dragging=false;});
    viewport.addEventListener('touchstart',e=>{startX=e.changedTouches[0].clientX;dragging=true;moved=false;},{passive:true});
    viewport.addEventListener('touchmove',e=>{if(dragging&&Math.abs(e.changedTouches[0].clientX-startX)>8)e.preventDefault();},{passive:false});
    viewport.addEventListener('touchend',e=>finish({clientX:e.changedTouches[0].clientX}),{passive:true});
    viewport.addEventListener('click',e=>{if(moved){e.preventDefault();e.stopImmediatePropagation();moved=false;}},true);
    render(false);
  };
  const grid=document.querySelector('#workGrid');
  if(grid){const observer=new MutationObserver(()=>grid.querySelectorAll('.work-block').forEach(mount));observer.observe(grid,{childList:true,subtree:true});grid.querySelectorAll('.work-block').forEach(mount);}
}
