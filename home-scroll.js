const film=document.querySelector('#scrollFilm');
const video=document.querySelector('#scrollFilmVideo');
const mobileCanvas=document.querySelector('#scrollFilmMobileCanvas');
const touchDevice=window.matchMedia('(pointer: coarse)').matches||window.matchMedia('(max-width:600px)').matches;

if(film&&video){
  let progress=0;
  let targetProgress=0;
  let frame=0;
  let lastFrameTime=0;
  let lastTouchY=null;
  let touchGestureScrubbed=false;
  let wheelGestureScrubbed=false;
  let wheelGestureTimer=0;
  let wheelGestureDirection=0;
  let mobileCanvasContext=null;
  let mobileFrameSheets=[];
  const MOBILE_FRAME_COUNT=100;
  const FRAMES_PER_SHEET=20;
  const FRAME_COLUMNS=5;
  const FRAME_WIDTH=360;
  const FRAME_HEIGHT=640;
  const drawMobileFrame=amount=>{
    if(!touchDevice||!mobileCanvasContext||!mobileFrameSheets.length)return;
    const frameIndex=Math.min(MOBILE_FRAME_COUNT-1,Math.max(0,Math.round(amount*(MOBILE_FRAME_COUNT-1))));
    const sheetIndex=Math.floor(frameIndex/FRAMES_PER_SHEET);
    const sheet=mobileFrameSheets[sheetIndex];
    if(!sheet?.complete||!sheet.naturalWidth)return;
    const localIndex=frameIndex%FRAMES_PER_SHEET;
    const sx=(localIndex%FRAME_COLUMNS)*FRAME_WIDTH;
    const sy=Math.floor(localIndex/FRAME_COLUMNS)*FRAME_HEIGHT;
    mobileCanvasContext.drawImage(sheet,sx,sy,FRAME_WIDTH,FRAME_HEIGHT,0,0,mobileCanvas.width,mobileCanvas.height);
  };
  if(touchDevice&&mobileCanvas){
    video.pause();
    video.removeAttribute('src');
    video.querySelector('source')?.remove();
    video.load();
    mobileCanvasContext=mobileCanvas.getContext('2d',{alpha:false});
    mobileFrameSheets=Array.from({length:5},(_,index)=>{
      const image=new Image();
      image.onload=()=>drawMobileFrame(progress);
      image.src=`assets/home-scroll-frames-${String(index+1).padStart(2,'0')}.webp?v=20261207-01`;
      return image;
    });
  }
  let autoScrollToProjects=false;
  const revealLines=[...film.querySelectorAll('[data-scroll-reveal]')];
  const scrubDistance=()=>touchDevice?Math.max(280,Math.min(420,window.innerHeight*.48)):Math.max(1400,window.innerHeight*2.6);

  const settleVideoProgress=now=>{
    frame=0;
    if(!touchDevice&&(!Number.isFinite(video.duration)||video.duration<=0))return;
    const elapsed=lastFrameTime?Math.min(64,now-lastFrameTime):16;
    lastFrameTime=now;
    const blend=1-Math.exp(-elapsed/180);
    progress+=(targetProgress-progress)*blend;
    if(Math.abs(targetProgress-progress)<.0008)progress=targetProgress;

    const targetTime=touchDevice?0:progress*Math.max(0,video.duration-1/60);
    if(touchDevice)drawMobileFrame(progress);
    else if(!video.seeking&&Math.abs(video.currentTime-targetTime)>1/120)video.currentTime=targetTime;
    revealLines.forEach((line,index)=>{
      const start=index*.1;
      const amount=Math.max(0,Math.min(1,(progress-start)/.08));
      line.style.opacity=String(amount);
      line.style.transform=`translateY(${(1-amount)*9}px)`;
    });

    const timeIsSettled=touchDevice||(!video.seeking&&Math.abs(video.currentTime-targetTime)<1/30);
    if(progress!==targetProgress||!timeIsSettled){
      frame=requestAnimationFrame(settleVideoProgress);
      return;
    }

    lastFrameTime=0;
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

  const scrubBy=pixels=>{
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
    const direction=Math.sign(delta);
    const atTop=window.scrollY<=1;
    const scrubbingForward=delta>0&&(targetProgress<1||progress<1);
    const scrubbingBackward=delta<0&&atTop&&targetProgress>0;
    const continuingScrub=wheelGestureScrubbed&&direction===wheelGestureDirection;
    if(!scrubbingForward&&!scrubbingBackward&&!continuingScrub)return;
    event.preventDefault();
    if(scrubbingForward||scrubbingBackward)scrubBy(delta);
    wheelGestureScrubbed=true;
    wheelGestureDirection=direction;
    clearTimeout(wheelGestureTimer);
    wheelGestureTimer=window.setTimeout(()=>{wheelGestureScrubbed=false;wheelGestureDirection=0;},220);
  },{passive:false});

  window.addEventListener('touchstart',event=>{
    lastTouchY=event.touches[0]?.clientY??null;
    touchGestureScrubbed=false;
  },{passive:true});

  window.addEventListener('touchmove',event=>{
    const y=event.touches[0]?.clientY;
    if(y==null||lastTouchY==null)return;
    const delta=lastTouchY-y;
    lastTouchY=y;
    const atTop=window.scrollY<=1;
    const scrubbingForward=delta>0&&(targetProgress<1||progress<1);
    const scrubbingBackward=delta<0&&atTop&&targetProgress>0;
    if(!scrubbingForward&&!scrubbingBackward&&!touchGestureScrubbed)return;
    event.preventDefault();
    if(scrubbingForward||scrubbingBackward)scrubBy(delta);
    touchGestureScrubbed=true;
  },{passive:false});

  window.addEventListener('touchend',()=>{lastTouchY=null;touchGestureScrubbed=false;},{passive:true});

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
