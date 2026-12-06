const film=document.querySelector('#scrollFilm');
const video=document.querySelector('#scrollFilmVideo');
const touchDevice=window.matchMedia('(pointer: coarse)').matches;

if(film&&video){
  if(touchDevice&&video.dataset.mobileSrc){
    video.muted=true;
    video.autoplay=true;
    video.src=video.dataset.mobileSrc;
    video.load();
  }
  let progress=0;
  let targetProgress=0;
  let frame=0;
  let lastFrameTime=0;
  let lastTouchY=null;
  let mobileGestureActive=false;
  let pauseAfterSeek=false;
  let autoScrollToProjects=false;
  const revealLines=[...film.querySelectorAll('[data-scroll-reveal]')];
  const scrubDistance=()=>touchDevice?Math.max(280,Math.min(420,window.innerHeight*.48)):Math.max(1400,window.innerHeight*2.6);

  if(touchDevice){
    video.addEventListener('playing',()=>{
      if(mobileGestureActive)return;
      const pauseInitialFrame=()=>{
        if(mobileGestureActive)return;
        video.pause();
        scheduleSeek();
      };
      if('requestVideoFrameCallback'in video)video.requestVideoFrameCallback(pauseInitialFrame);
      else setTimeout(pauseInitialFrame,80);
    },{once:true});
  }

  const settleVideoProgress=now=>{
    frame=0;
    if(!Number.isFinite(video.duration)||video.duration<=0)return;
    const elapsed=lastFrameTime?Math.min(64,now-lastFrameTime):16;
    lastFrameTime=now;
    const blend=1-Math.exp(-elapsed/180);
    progress+=(targetProgress-progress)*blend;
    if(Math.abs(targetProgress-progress)<.0008)progress=targetProgress;

    const targetTime=progress*Math.max(0,video.duration-1/60);
    if(!video.seeking&&Math.abs(video.currentTime-targetTime)>1/120)video.currentTime=targetTime;
    revealLines.forEach((line,index)=>{
      const start=index*.1;
      const amount=Math.max(0,Math.min(1,(progress-start)/.08));
      line.style.opacity=String(amount);
      line.style.transform=`translateY(${(1-amount)*9}px)`;
    });

    const timeIsSettled=!video.seeking&&Math.abs(video.currentTime-targetTime)<1/30;
    if(progress!==targetProgress||!timeIsSettled){
      frame=requestAnimationFrame(settleVideoProgress);
      return;
    }

    lastFrameTime=0;
    if(touchDevice&&pauseAfterSeek){
      video.pause();
      pauseAfterSeek=false;
    }
    if(autoScrollToProjects&&progress===1&&!video.seeking&&Math.abs(video.currentTime-targetTime)<1/60){
      autoScrollToProjects=false;
      requestAnimationFrame(()=>document.querySelector('#projects')?.scrollIntoView({
        behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',
        block:'start'
      }));
    }
  };

  const scheduleSeek=()=>{
    if(!frame)frame=requestAnimationFrame(settleVideoProgress);
  };

  const scrubBy=(pixels)=>{
    const distance=Math.abs(pixels);
    const direction=Math.sign(pixels);
    const distanceToEnd=(direction>0?1-targetProgress:targetProgress)*scrubDistance();
    const consumed=Math.min(distance,distanceToEnd);
    targetProgress=Math.max(0,Math.min(1,targetProgress+direction*consumed/scrubDistance()));
    scheduleSeek();
    return distance-consumed;
  };

  video.addEventListener('loadedmetadata',scheduleSeek,{once:true});
  video.addEventListener('loadeddata',scheduleSeek,{once:true});
  video.addEventListener('seeked',scheduleSeek);

  document.querySelector('.scroll-film-project-link')?.addEventListener('click',event=>{
    event.preventDefault();
    if(autoScrollToProjects)return;
    autoScrollToProjects=true;
    targetProgress=1;
    scheduleSeek();
  });

  window.addEventListener('wheel',event=>{
    if(event.ctrlKey)return;
    const delta=event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?window.innerHeight:1);
    const atTop=window.scrollY<=1;
    const scrubbingForward=delta>0&&(targetProgress<1||progress<1);
    const scrubbingBackward=delta<0&&atTop&&targetProgress>0;
    if(!scrubbingForward&&!scrubbingBackward)return;
    event.preventDefault();
    scrubBy(delta);
  },{passive:false});

  window.addEventListener('touchstart',event=>{
    lastTouchY=event.touches[0]?.clientY??null;
    if(touchDevice&&film.contains(event.target)){
      mobileGestureActive=true;
      pauseAfterSeek=false;
      if(video.paused)video.play().catch(()=>{});
    }
  },{passive:true});

  window.addEventListener('touchmove',event=>{
    const y=event.touches[0]?.clientY;
    if(y==null||lastTouchY==null)return;
    const delta=lastTouchY-y;
    lastTouchY=y;
    const atTop=window.scrollY<=1;
    const scrubbingForward=delta>0&&(targetProgress<1||progress<1);
    const scrubbingBackward=delta<0&&atTop&&targetProgress>0;
    if(!scrubbingForward&&!scrubbingBackward)return;
    event.preventDefault();
    scrubBy(delta);
  },{passive:false});

  const finishMobileGesture=()=>{
    lastTouchY=null;
    if(!touchDevice||!mobileGestureActive)return;
    mobileGestureActive=false;
    pauseAfterSeek=true;
    scheduleSeek();
  };
  window.addEventListener('touchend',finishMobileGesture,{passive:true});
  window.addEventListener('touchcancel',finishMobileGesture,{passive:true});

  window.addEventListener('keydown',event=>{
    const atTop=window.scrollY<=1;
    const backwards=['ArrowUp','PageUp'].includes(event.key)||(event.key===' '&&event.shiftKey);
    const forwards=['ArrowDown','PageDown'].includes(event.key)||(event.key===' '&&!event.shiftKey);
    if(forwards&&targetProgress<1&&atTop){
      event.preventDefault();
      scrubBy(scrubDistance()*.12);
    }else if(backwards&&targetProgress>0&&atTop){
      event.preventDefault();
      scrubBy(-scrubDistance()*.12);
    }
  });
}
