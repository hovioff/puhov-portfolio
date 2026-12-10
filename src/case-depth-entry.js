import {gsap} from 'gsap';

export function initDepthCarousels(root){
  root.querySelectorAll('.case-slider').forEach(slider=>{
    const windowEl=slider.querySelector('.case-slide-window'),track=slider.querySelector('.case-slide-track');
    const cards=[...slider.querySelectorAll('.case-slide')],dots=[...slider.querySelectorAll('[data-slide-to]')],count=slider.querySelector('.case-slider-count');
    if(!windowEl||!track||cards.length<2)return;
    slider.classList.add('depth-case');windowEl.setAttribute('role','group');windowEl.setAttribute('aria-label','Карусель изображений');windowEl.tabIndex=0;
    let index=0,pos={value:0},drag=null,suppress=false,tween=null;
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    const layout=()=>{const width=windowEl.clientWidth,spread=width*.17,depth=width*.38,n=cards.length;
      cards.forEach((card,i)=>{let d=((i-pos.value)%n+n)%n;if(d>n/2)d-=n;const back=Math.max(0,d),shown=Math.abs(d)<=4.5,opacity=shown?(d<0?Math.max(0,1+d):1):0;
        card.style.transform=`translate(-50%,-50%) translateX(${spread*d}px) translateZ(${-depth*d}px) rotateY(${22*Math.min(1,back)}deg)`;
        card.style.opacity=opacity;card.style.filter=`brightness(${Math.max(.15,1-back*.2)}) blur(${Math.min(6,back*1.5)}px)`;card.style.zIndex=String(Math.round(2000-d*20));card.style.pointerEvents=opacity>.05?'auto':'none';
      });
    };
    const go=(raw,animate=true)=>{const n=cards.length,next=((raw%n)+n)%n;let delta=((next-pos.value)%n+n)%n;if(delta>n/2)delta-=n;index=next;tween?.kill();tween=gsap.to(pos,{value:pos.value+delta,duration:animate&&!reduced.matches?.7:0,ease:'power3.out',onUpdate:layout,onComplete:()=>{pos.value=((pos.value%n)+n)%n;layout();}});dots.forEach((dot,i)=>{dot.classList.toggle('is-active',i===index);dot.setAttribute('aria-current',String(i===index));});if(count)count.textContent=`${index+1} из ${n}`;};
    windowEl.addEventListener('pointerdown',e=>{if(e.button!==0)return;tween?.kill();drag={x:e.clientX,y:e.clientY,start:pos.value,moved:false};if(e.pointerType==='mouse')e.preventDefault();});
    windowEl.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!drag.moved&&Math.abs(dx)>8&&Math.abs(dx)>Math.abs(dy)){drag.moved=true;windowEl.setPointerCapture(e.pointerId);}if(drag.moved){pos.value=drag.start-dx/Math.max(80,windowEl.clientWidth*.55);layout();}});
    const end=()=>{if(!drag)return;if(drag.moved){suppress=true;const delta=pos.value-drag.start;go(Math.abs(delta)>.12?index+Math.sign(delta):index);setTimeout(()=>{suppress=false},400);}drag=null;};windowEl.addEventListener('pointerup',end);windowEl.addEventListener('pointercancel',end);
    slider.addEventListener('click',e=>{const dot=e.target.closest('[data-slide-to]');if(dot){e.stopImmediatePropagation();go(Number(dot.dataset.slideTo));return;}const card=e.target.closest('.case-slide');if(!card)return;if(suppress){e.preventDefault();e.stopImmediatePropagation();return;}const i=cards.indexOf(card);if(i!==index){e.preventDefault();e.stopImmediatePropagation();go(i);}},true);
    slider.addEventListener('touchstart',e=>e.stopPropagation(),true);slider.addEventListener('touchend',e=>e.stopPropagation(),true);
    windowEl.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();go(index+(e.key==='ArrowRight'?1:-1));}});
    if(typeof ResizeObserver!=='undefined')new ResizeObserver(layout).observe(windowEl);else addEventListener('resize',layout,{passive:true});layout();
  });
}
