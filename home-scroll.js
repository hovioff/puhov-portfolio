const film=document.querySelector('#scrollFilm');
const video=document.querySelector('#scrollFilmVideo');
const mobileCanvas=document.querySelector('#scrollFilmMobileCanvas');
const mobileLoader=document.querySelector('#scrollFilmLoader');
const mobileLoaderLabel=mobileLoader?.querySelector('.scroll-film-loader__label');
const touchDevice=window.matchMedia('(pointer: coarse)').matches||window.matchMedia('(max-width:600px)').matches;
if(video)video.preload='auto';

if(film&&video){
  let progress=0;
  let targetProgress=0;
  let frame=0;
  let lastFrameTime=0;
  let lastVideoSeekAt=0;
  let lastTouchY=null;
  let touchGestureScrubbed=false;
  let wheelGestureScrubbed=false;
  let wheelGestureTimer=0;
  let wheelGestureDirection=0;
  let mobileCanvasContext=null;
  const mobileFrameSheets=new Map();
  let mobileFrameWarmupStarted=false;
  let mobileFramesReady=!touchDevice;
  const MOBILE_FRAME_COUNT=100;
  const FRAMES_PER_SHEET=10;
  const MOBILE_FRAME_SHEET_COUNT=10;
  const FRAME_COLUMNS=5;
  const FRAME_WIDTH=720;
  const FRAME_HEIGHT=1278;
  const loadMobileFrameSheet=index=>{
    if(index<0||index>=MOBILE_FRAME_SHEET_COUNT)return null;
    let image=mobileFrameSheets.get(index);
    if(image)return image;
    image=new Image();
    mobileFrameSheets.set(index,image);
    image.onload=()=>{
      const decoded=typeof image.decode==='function'?image.decode().catch(()=>{}):Promise.resolve();
      image._ready=decoded;
      decoded.then(()=>drawMobileFrame(progress));
    };
    image.onerror=()=>{if(mobileFrameSheets.get(index)===image)mobileFrameSheets.delete(index);};
    image.src=`assets/home-scroll-frames-${String(index+1).padStart(2,'0')}.webp?v=20261227-03`;
    return image;
  };
  const warmMobileFrames=()=>{
    if(!touchDevice||mobileFrameWarmupStarted)return;
    mobileFrameWarmupStarted=true;
    const readySheets=[];
    const updateLoader=()=>{
      if(!mobileLoaderLabel)return;
      mobileLoaderLabel.textContent='Страница загружается…';
    };
    for(let index=0;index<MOBILE_FRAME_SHEET_COUNT;index++){
      const image=loadMobileFrameSheet(index);
      if(!image)continue;
      const ready=image.complete
        ?(image.naturalWidth?(image._ready||Promise.resolve()):Promise.resolve())
        :new Promise(resolve=>{
          const finish=()=>resolve(image._ready||Promise.resolve());
          image.addEventListener('load',finish,{once:true});
          image.addEventListener('error',finish,{once:true});
        });
      readySheets.push(ready.then(updateLoader));
    }
    updateLoader();
    Promise.all(readySheets).then(()=>{
      mobileFramesReady=true;
      mobileLoader?.classList.add('is-ready');
      drawMobileFrame(progress);
      window.setTimeout(()=>{
        document.documentElement.classList.remove('scroll-film-loading');
        document.body.classList.remove('scroll-film-loading');
        mobileLoader?.remove();
      },500);
    });
  };
  const trimMobileFrameSheets=(currentIndex,nextIndex)=>{
    if(mobileFrameWarmupStarted)return;
    mobileFrameSheets.forEach((image,index)=>{
      if(index===currentIndex||index===nextIndex||index===currentIndex-1)return;
      mobileFrameSheets.delete(index);
      image.src='';
    });
  };
  const drawMobileFrame=amount=>{
    if(!touchDevice||!mobileCanvasContext)return;
    const frameIndex=Math.min(MOBILE_FRAME_COUNT-1,Math.max(0,Math.round(amount*(MOBILE_FRAME_COUNT-1))));
    const sheetIndex=Math.floor(frameIndex/FRAMES_PER_SHEET);
    const sheet=loadMobileFrameSheet(sheetIndex);
    const nextSheetIndex=sheetIndex+1<MOBILE_FRAME_SHEET_COUNT?sheetIndex+1:-1;
    trimMobileFrameSheets(sheetIndex,nextSheetIndex);
    if(sheet?.complete&&sheet.naturalWidth){
      const localIndex=frameIndex%FRAMES_PER_SHEET;
      const sx=(localIndex%FRAME_COLUMNS)*FRAME_WIDTH;
      const sy=Math.floor(localIndex/FRAME_COLUMNS)*FRAME_HEIGHT;
      mobileCanvasContext.drawImage(sheet,sx,sy,FRAME_WIDTH,FRAME_HEIGHT,0,0,mobileCanvas.width,mobileCanvas.height);
    }
    if(nextSheetIndex>=0)loadMobileFrameSheet(nextSheetIndex);
  };
  if(touchDevice&&mobileCanvas){
    document.documentElement.classList.add('scroll-film-loading');
    document.body.classList.add('scroll-film-loading');
    video.pause();
    video.removeAttribute('src');
    video.querySelector('source')?.remove();
    video.load();
    mobileCanvasContext=mobileCanvas.getContext('2d',{alpha:false});
    drawMobileFrame(progress);
    warmMobileFrames();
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
    const step=(targetProgress-progress)*blend;
    const maxStep=elapsed/1500;
    progress+=Math.max(-maxStep,Math.min(maxStep,step));
    if(Math.abs(targetProgress-progress)<.0008)progress=targetProgress;

    const targetTime=touchDevice?0:progress*Math.max(0,video.duration-1/60);
    if(touchDevice)drawMobileFrame(progress);
    else if(video.readyState>=2&&!video.seeking&&now-lastVideoSeekAt>=1000/30&&Math.abs(video.currentTime-targetTime)>1/120){
      const seekDistance=Math.abs(video.currentTime-targetTime);
      if(typeof video.fastSeek==='function'&&seekDistance>.18)video.fastSeek(targetTime);
      else video.currentTime=targetTime;
      lastVideoSeekAt=now;
    }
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
  video.addEventListener('canplay',()=>{
    if(touchDevice)return;
    video.play().then(()=>{video.pause();video.currentTime=0;scheduleSeek();}).catch(scheduleSeek);
  },{once:true});

  document.querySelector('.scroll-film-project-link')?.addEventListener('click',event=>{
    event.preventDefault();
    if(autoScrollToProjects)return;
    autoScrollToProjects=true;
    targetProgress=1;
    scheduleSeek();
  });

  window.addEventListener('wheel',event=>{
    if(touchDevice&&!mobileFramesReady){
      event.preventDefault();
      return;
    }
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
    if(touchDevice&&!mobileFramesReady&&window.scrollY<=1){
      event.preventDefault();
      return;
    }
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
