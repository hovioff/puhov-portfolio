import {previewSlides} from './catalog-preview.js?v=1';
import {escapeHTML,displayProjectImageCount} from './data.js?v=20261222-03';

const monthIndexes={января:0,январь:0,февраля:1,февраль:1,марта:2,март:2,апреля:3,апрель:3,мая:4,май:4,июня:5,июнь:5,июля:6,июль:6,августа:7,август:7,сентября:8,сентябрь:8,октября:9,октябрь:9,ноября:10,ноябрь:10,декабря:11,декабрь:11};
const projectDateValue=value=>{const raw=String(value||'').trim().toLocaleLowerCase('ru'),match=raw.match(/(\d{1,2})\s+([а-яё]+)\s+(\d{4})/);if(match&&monthIndexes[match[2]]!==undefined)return new Date(+match[3],monthIndexes[match[2]],+match[1]).getTime();const parsed=Date.parse(raw);return Number.isFinite(parsed)?parsed:0;};
const russianPlural=(value,one,few,many)=>{const n=Math.abs(value)%100,last=n%10;return n>10&&n<20?many:last===1?one:last>=2&&last<=4?few:many;};
const projectAgeLabel=value=>{const stamp=projectDateValue(value);if(!stamp)return'';const minutes=Math.max(0,Math.floor((Date.now()-stamp)/60000));if(minutes<1)return'только что';if(minutes<60)return`${minutes} ${russianPlural(minutes,'минута','минуты','минут')} назад`;const hours=Math.floor(minutes/60);if(hours<24)return`${hours} ${russianPlural(hours,'час','часа','часов')} назад`;const days=Math.floor(hours/24);if(days<30)return`${days} ${russianPlural(days,'день','дня','дней')} назад`;const months=Math.floor(days/30);if(months<12)return`${months} ${russianPlural(months,'месяц','месяца','месяцев')} назад`;const years=Math.floor(months/12);return`${years} ${russianPlural(years,'год','года','лет')} назад`;};
const network=navigator.connection;
const saveData=network?.saveData||['slow-2g','2g','3g'].includes(network?.effectiveType)||navigator.deviceMemory<=2;
const cards=new Set();
let activeCard=null,centerFrame=0;
const nearby='IntersectionObserver' in window?new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries){
    if(!target.isConnected)continue;
    if(isIntersecting){
      cards.add(target);
      target._loadSlide(0,'auto');
    }else cards.delete(target);
  }
  scheduleCenteredCard();
},{rootMargin:saveData?'220px 0px':'480px 0px'}):null;
// Release input immediately. CSS overlaps the two moves on the same frame clock.
const stopCardCarousel=card=>{
  card._returnToCover();
  card.classList.remove('is-centered','is-carousel-ready');
};
const startCardCarousel=card=>{
  card.classList.remove('is-returning');
  card.classList.add('is-centered','is-carousel-ready');
  card._loadSlide(0,'high');
  card._loadSlide(1,'auto');
  if(!saveData)card._loadSlide(2,'low');
};
const updateCenteredCard=()=>{
  centerFrame=0;
  const center=window.innerHeight/2;
  let active=null,best=Infinity;
  cards.forEach(card=>{
    const rect=card.getBoundingClientRect();
    if(rect.bottom<=0||rect.top>=window.innerHeight)return;
    const distance=Math.abs((rect.top+rect.bottom)/2-center);
    if(distance<best){best=distance;active=card;}
  });
  if(active===activeCard)return;
  const previous=activeCard;
  activeCard=active;
  if(previous)stopCardCarousel(previous);
  if(active)startCardCarousel(active);
};
const scheduleCenteredCard=()=>{if(!centerFrame)centerFrame=requestAnimationFrame(updateCenteredCard);};
window.addEventListener('scroll',scheduleCenteredCard,{passive:true});
window.addEventListener('resize',scheduleCenteredCard,{passive:true});

const sizeObserver=new ResizeObserver(entries=>{
  for(const {target,contentRect} of entries)target.closest('.simple-project-card')?._resizeTrack(contentRect.width+18);
});
// Create the final row directly. Empty slots keep the swipe distances stable.
function mount(project,source,category){
  const card=document.createElement('a');
  card.className='simple-project-card'+(project.type==='banners'?' is-banner-card':'');
  card.href='/project/?id='+encodeURIComponent(project.id)+'&from=projects';
  card.setAttribute('aria-label','Открыть проект «'+project.title+'»');
  const age=projectAgeLabel(project.date);
  const meta=[category,age].filter(Boolean).map(text=>`<span>${escapeHTML(text)}</span>`).join('');
  card.innerHTML=`<div class="simple-project-viewport"><div class="simple-project-track">${'<div class="simple-project-slide"></div>'.repeat(Math.max(1,source.length))}</div></div><div class="simple-project-caption"><div class="simple-project-meta"><h2>${escapeHTML(project.title)}</h2><div class="simple-project-subline">${meta}<span class="simple-project-slides"><img src="assets/photo-icon.png" alt="" aria-hidden="true" width="13" height="13">${displayProjectImageCount(project)}</span></div></div><span class="case-open-arrow" title="Открыть проект" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14m-7-7 7 7-7 7"/></svg></span></div>`;
  const viewport=card.querySelector('.simple-project-viewport');
  const track=card.querySelector('.simple-project-track');
  const slides=[...track.children];
  card._loadSlide=(i,priority)=>{
    const slide=slides[i],item=source[i];
    if(!item||!slide)return;
    if(slide.firstChild){
      if(priority==='high'&&slide.firstChild.fetchPriority!=='high')slide.firstChild.fetchPriority='high';
      return;
    }
    const img=new Image();
    img.alt=item.alt||project.title;
    img.draggable=false;
    img.decoding='async';
    img.fetchPriority=priority;
    if(/^data:image\/(webp|png);base64,[a-z0-9+/=]+$/i.test(item.placeholder)){
      slide.style.setProperty('background-image','url('+item.placeholder+')','important');
      img.onload=()=>{slide.style.removeProperty('background-image');img.onload=null;};
    }
    img.onerror=()=>{
      if(item.previewSrc&&item.src&&img.getAttribute('src')!==item.src){
        img.src=item.src;
      }else{
        img.onerror=null;
        img.style.setProperty('visibility','hidden','important');
      }
    };
    slide.append(img);
    img.src=item.previewSrc||item.src;
  };
  const prepareAhead=i=>{
    if(activeCard!==card)return;
    card._loadSlide(i,'high');
    card._loadSlide(i+1,'auto');
    if(!saveData)card._loadSlide(i+2,'low');
  };
  let index=0,offset=0,stride=0,wheelTimer=0,frame=0;
  let pointer=null,startX=0,startY=0,origin=0,moved=false;
  let sampleX=0,sampleTime=0,velocity=0;
  const last=slides.length-1;
  let hint=null,pull=0,threshold=0,canPull=false,notified=false;
  let wheelX=0,lastWheel=-Infinity,gestureY=0,startedOnHint=false;
  const canInteract=()=>activeCard===card&&source.length>0;
  function ensureHint(){
    if(hint)return;
    hint=document.createElement('span');
    hint.className='case-pull';
    hint.setAttribute('aria-hidden','true');
    hint.innerHTML=`<span class="case-pull-disc">
      <svg class="case-pull-ring" viewBox="0 0 48 48"><circle cx="24" cy="24" r="22" pathLength="1"/></svg>
      <svg class="case-pull-arrow" viewBox="0 0 24 24"><path d="M5 12h14m-7-7 7 7-7 7"/></svg>
    </span><span class="case-pull-label">Открыть<br>проект</span>`;
    track.append(hint);
  }
  function updateHint(){
    if(index===last&&(last>0||pull>0))ensureHint();
    if(!hint)return;
    const progress=pull?Math.min(1,pull/threshold):0;
    const ready=progress===1;
    hint.classList.toggle('is-visible',index===last&&(last>0||pull>0));
    hint.style.setProperty('--pull',progress);
    hint.style.setProperty('--stretch',Math.max(0,-last*stride-offset)/2+'px');
    if(ready!==hint.classList.contains('is-ready')){
      hint.classList.toggle('is-ready',ready);
      hint.lastElementChild.innerHTML=ready?'Отпустите,<br>чтобы открыть':'Открыть<br>проект';
      if(ready&&!notified){notified=true;window.portfolioHaptic?.('selection');}
    }
  }
  const measure=()=>slides[0].getBoundingClientRect().width+18;
  const draw=(animate)=>{
    track.classList.toggle('is-dragging',!animate);
    updateHint();
    track.style.setProperty('--simple-track-transform','translate3d('+offset+'px,0,0)');
  };
  const moveTo=x=>{
    const edge=-last*stride;
    pull=canPull?Math.max(0,edge-x):0;
    // Measure the full gesture, but give the end of the track elastic resistance.
    const stretch=pull?threshold*(1-Math.exp(-pull/threshold)):0;
    offset=Math.max(edge,Math.min(0,x))-stretch;
    if(!frame)frame=requestAnimationFrame(()=>{frame=0;draw(false);});
  };
  const snap=next=>{
    cancelAnimationFrame(frame);
    frame=0;
    canPull=false;
    pull=0;
    index=Math.max(0,Math.min(last,next));
    prepareAhead(index);
    offset=-index*stride;
    draw(true);
  };
  const begin=(wheel=false,fresh=true)=>{
    // Resume at the displayed position if a new gesture interrupts a snap.
    stride=measure();
    offset=new DOMMatrixReadOnly(getComputedStyle(track).transform).m41;
    const edge=-last*stride;
    // Only a new gesture starting on the last image may open the project.
    canPull=fresh&&index===last&&offset<=edge+stride*.12;
    origin=Math.max(edge,offset);
    index=Math.min(last,Math.round(-origin/stride));
    threshold=Math.max(104,(stride-18)*.44)*(wheel?1.6:1);
    pull=0;
    notified=false;
    gestureY=window.scrollY;
    if(saveData)card._loadSlide(index+2,'low');
  };
  const releasePull=()=>{
    if(!canPull||pull<threshold||!canInteract()||!card.isConnected||
       document.hidden||Math.abs(window.scrollY-gestureY)>8)return false;
    snap(last);
    // Reuse the card link so Back restores the filtered catalog and scroll position.
    card.click();
    return true;
  };
  card._returnToCover=()=>{
    clearTimeout(wheelTimer);
    wheelTimer=0;
    pointer=null;
    const x=new DOMMatrixReadOnly(getComputedStyle(track).transform).m41;
    card.classList.toggle('is-returning',x < -1);
    snap(0);
  };
  card._resizeTrack=width=>{
    if(stride&&Math.abs(width-stride)>.1){stride=width;snap(index);}
  };
  sizeObserver.observe(slides[0]);
  card.draggable=false;
  viewport.addEventListener('pointerdown',event=>{
    if(!event.isPrimary||event.button!==0)return;
    moved=false;
    startedOnHint=!!hint?.contains(event.target);
    if(!canInteract())return;
    if(wheelTimer){
      clearTimeout(wheelTimer);
      wheelTimer=0;
      snap(Math.round(-offset/stride));
    }
    pointer=event.pointerId;
    startX=event.clientX;
    startY=event.clientY;
    sampleX=startX;
    sampleTime=event.timeStamp;
    velocity=0;
    viewport.setPointerCapture(pointer);
  });
  viewport.addEventListener('pointermove',event=>{
    if(pointer!==event.pointerId)return;
    const dx=event.clientX-startX;
    if(!moved){
      if(Math.abs(dx)<6||Math.abs(dx)<Math.abs(event.clientY-startY))return;
      moved=true;
      begin();
    }
    const dt=event.timeStamp-sampleTime;
    if(dt>=8){
      velocity=(event.clientX-sampleX)/dt;
      sampleTime=event.timeStamp;
      sampleX=event.clientX;
    }
    moveTo(origin+dx);
  });
  const finishPointer=event=>{
    if(pointer!==event.pointerId)return;
    pointer=null;
    if(!moved)return;
    const dx=event.clientX-startX;
    if(event.type==='pointerup'&&-dx>=threshold&&-dx>Math.abs(event.clientY-startY)*1.5&&releasePull())return;
    const flick=event.timeStamp-sampleTime<80 && Math.abs(dx)>14 && velocity*Math.sign(dx)>.45;
    const advance=event.type==='pointerup'&&(Math.abs(dx)>45||flick);
    snap(advance?index-Math.sign(dx):Math.round(-offset/stride));
  };
  viewport.addEventListener('pointerup',finishPointer);
  viewport.addEventListener('pointercancel',finishPointer);
  viewport.addEventListener('lostpointercapture',finishPointer);
  viewport.addEventListener('wheel',event=>{
    if(!canInteract()||pointer!==null||event.ctrlKey)return;
    const delta=event.deltaX||(event.shiftKey?event.deltaY:0);
    if(!delta||(!event.shiftKey&&Math.abs(delta)<=Math.abs(event.deltaY))){
      if(wheelTimer&&pull>0){
        clearTimeout(wheelTimer);
        wheelTimer=0;
        snap(last);
      }
      return;
    }
    event.preventDefault();
    // Momentum following a normal trackpad swipe is not a second gesture.
    if(!wheelTimer){
      begin(true,event.timeStamp-lastWheel>220);
      wheelX=origin;
    }
    lastWheel=event.timeStamp;
    clearTimeout(wheelTimer);
    const unit=event.deltaMode===1?16:event.deltaMode===2?stride:1;
    const x=(canPull?wheelX:offset)-delta*unit;
    wheelX=Math.max(-(index+1)*stride,Math.min(-(index-1)*stride,x));
    moveTo(wheelX);
    wheelTimer=setTimeout(()=>{
      wheelTimer=0;
      if(!canInteract()||releasePull())return;
      const dx=offset+index*stride;
      snap(index+(Math.abs(dx)>stride*.18?-Math.sign(dx):0));
    },pull>0?160:70);
  },{passive:false});
  viewport.addEventListener('click',event=>{
    if(moved||startedOnHint){
      event.preventDefault();
      event.stopImmediatePropagation();
      moved=startedOnHint=false;
    }
  },true);
  return card;
}

export function renderProjectFeed(grid,projects,general,typeName){
  nearby?.disconnect();
  sizeObserver.disconnect();
  cards.clear();
  activeCard=null;
  const rows=projects.map(project=>mount(project,previewSlides(project),general?typeName(project.type):''));
  grid.replaceChildren(...rows);
  rows.forEach((row,i)=>{
    if(!i&&window.scrollY<innerHeight)row._loadSlide(0,'high');
    if(nearby)nearby.observe(row);
    else {cards.add(row);row._loadSlide(0,'auto');}
  });
  scheduleCenteredCard();
}
