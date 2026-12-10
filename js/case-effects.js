export function initCaseEffects(root){
  const progress=document.createElement('div');progress.className='case-progress';progress.setAttribute('aria-hidden','true');document.body.append(progress);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const photos=[...root.querySelectorAll('.article-image-open img,.gallery-item img')];
  photos.forEach(img=>img.parentElement.classList.add('case-parallax-frame'));
  let frame=0;
  function update(){frame=0;const max=document.documentElement.scrollHeight-innerHeight;progress.style.transform=`scaleX(${max>0?Math.min(1,Math.max(0,scrollY/max)):0})`;if(reduced.matches)return;photos.forEach(img=>{const rect=img.parentElement.getBoundingClientRect();if(rect.bottom<0||rect.top>innerHeight)return;const p=Math.max(-1,Math.min(1,(rect.top+rect.height/2-innerHeight/2)/(innerHeight/2+rect.height/2)));img.style.transform=`scale(1.12) translateY(${p*4}%)`;});}
  const schedule=()=>{if(!frame)frame=requestAnimationFrame(update)};addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule,{passive:true});schedule();

}
