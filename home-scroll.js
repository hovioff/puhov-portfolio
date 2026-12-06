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
  let sharpFrameTimer=0;
  let mobileCanvasContext=null;
  const mobileFrameSheets=new Map();
  const sharpFrameSheets=new Map();
  const MOBILE_FRAME_COUNT=100;
  const PREVIEW_FRAMES_PER_SHEET=10;
  const PREVIEW_SHEET_COUNT=10;
  const SHARP_FRAMES_PER_SHEET=4;
  const SHARP_SHEET_COUNT=25;
  const loadFrameSheet=(index,sharp=false)=>{
    const sheets=sharp?sharpFrameSheets:mobileFrameSheets;
    const sheetCount=sharp?SHARP_SHEET_COUNT:PREVIEW_SHEET_COUNT;
    if(index<0||index>=sheetCount)return null;
    let image=sheets.get(index);
    if(image)return image;
    image=new Image();
    image.decoding='async';
    sheets.set(index,image);
    image.onload=async()=>{
      try{await image.decode();}catch{}
      if(sheets.get(index)!==image)return;
      if(sharp){if(progress===targetProgress)drawSharpFrame(progress);}
      else drawMobileFrame(progress);
    };
    image.onerror=()=>{if(sheets.get(index)===image)sheets.delete(index);};
    image.src=sharp
      ?`assets/home-scroll-1080-${String(index+1).padStart(2,'0')}.webp?v=20261207-03`
      :`assets/home-scroll-frames-${String(index+1).padStart(2,'0')}.webp?v=20261207-02`;
    return image;
  };
  const trimFrameSheets=(sheets,currentIndex,nextIndex)=>{
    sheets.forEach((image,index)=>{
      if(index===currentIndex||index===nextIndex)return;
      sheets.delete(index);
      image.src='';
    });
  };
  const drawFrame=(amount,sharp=false)=>{
    if(!touchDevice||!mobileCanvasContext)return;
    const frameIndex=Math.min(MOBILE_FRAME_COUNT-1,Math.max(0,Math.round(amount*(MOBILE_FRAME_COUNT-1))));
    const framesPerSheet=sharp?SHARP_FRAMES_PER_SHEET:PREVIEW_FRAMES_PER_SHEET;
    const columns=sharp?2:5;
    const width=sharp?1080:720;
    const height=sharp?1916:1278;
    const sheets=sharp?sharpFrameSheets:mobileFrameSheets;
    const sheetIndex=Math.floor(frameIndex/framesPerSheet);
    const sheet=loadFrameSheet(sheetIndex,sharp);
    const sheetCount=sharp?SHARP_SHEET_COUNT:PREVIEW_SHEET_COUNT;
    const nextSheetIndex=sheetIndex+1<sheetCount?sheetIndex+1:-1;
    trimFrameSheets(sheets,sheetIndex,nextSheetIndex);
    if(sheet?.complete&&sheet.naturalWidth){
      const localIndex=frameIndex%framesPerSheet;
      const sx=(localIndex%columns)*width;
      const sy=Math.floor(localIndex/columns)*height;
      mobileCanvasContext.drawImage(sheet,sx,sy,width,height,0,0,mobileCanvas.width,mobileCanvas.height);
    }
    if(nextSheetIndex>=0)loadFrameSheet(nextSheetIndex,sharp);
  };
  const drawMobileFrame=amount=>drawFrame(amount,false);
  const drawSharpFrame=amount=>drawFrame(amount,true);
  const scheduleSharpFrame=amount=>{
    window.clearTimeout(sharpFrameTimer);
    sharpFrameTimer=window.setTimeout(()=>{
      if(progress===targetProgress)drawSharpFrame(progress);
    },120);
  };
  if(touchDevice&&mobileCanvas){
    video.pause();
    video.removeAttribute('src');
    video.querySelector('source')?.remove();
    video.load();
    mobileCanvasContext=mobileCanvas.getContext('2d',{alpha:false});
    drawMobileFrame(progress);
  }
  let autoScrollToProjects=false;
  const revealLines=[...film.querySelectorAll('[data-scroll-reveal]')];
  const scrubDistance=()=>touchDevice?Math.max(120,Math.min(180,window.innerHeight*.22)):Math.max(1400,window.innerHeight*2.6);

  const settleVideoProgress=now=>{
    frame=0;
    if(!touchDevice&&(!Number.isFinite(video.duration)||video.duration<=0))return;
    const elapsed=lastFrameTime?Math.min(64,now-lastFrameTime):16;
    lastFrameTime=now;
    const blend=1-Math.exp(-elapsed/(touchDevice?190:180));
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
    if(touchDevice)scheduleSharpFrame(progress);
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
