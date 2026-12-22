(async()=>{
  const root=document.querySelector('[data-reels]');if(!root)return;
  const feed=root.querySelector('[data-reel-feed]'),moreButton=root.querySelector('[data-reel-more]');
  const ctaObserver=new IntersectionObserver(([entry])=>document.body.classList.toggle('reels-visible',entry.isIntersecting),{threshold:0});ctaObserver.observe(root);
  const[{getPortfolio,cloudEnabled},{SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY}]=await Promise.all([import('./data.js'),import('./supabase-config.js')]);
  const escapeHtml=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const makeReel=row=>({...row,src:row.src||`${SUPABASE_URL}/storage/v1/object/public/portfolio-videos/${String(row.video_path).split('/').map(encodeURIComponent).join('/')}`,poster:row.poster_url||row.poster||''});
  const visibleRows=(rows,settings={})=>{const hidden=new Set((settings.hiddenReels||[]).map(String));return rows.filter(row=>!hidden.has(String(row.id))).map(makeReel);};
  const makeCard=(reel,index)=>{const article=document.createElement('article');article.className='reel-feed-card';const type=String(reel.src).toLowerCase().split('?')[0].endsWith('.webm')?'video/webm':'video/mp4';article.innerHTML=`<div class="reel-feed-media"><video class="reel-video" controls playsinline preload="none"${reel.poster?` poster="${escapeHtml(reel.poster)}"`:''} aria-label="${escapeHtml(reel.title)}"><source src="${escapeHtml(reel.src)}" type="${type}">Не удалось загрузить видео. Проверьте подключение.</video></div><div class="reel-slide-caption"><h3>${escapeHtml(reel.title)}</h3>${reel.description?`<p>${escapeHtml(reel.description)}</p>`:''}</div>`;return article;};
  let reels=[],shown=0;
  const render=reset=>{if(reset){feed.replaceChildren();shown=0;}if(!reels.length){feed.innerHTML='<div class="reel-empty">Новые видео скоро</div>';moreButton.hidden=true;return;}const next=Math.min(shown+3,reels.length),fragment=document.createDocumentFragment();for(let index=shown;index<next;index++)fragment.append(makeCard(reels[index],index));feed.append(fragment);shown=next;const remaining=reels.length-shown;moreButton.hidden=remaining===0;moreButton.textContent=`Показать ещё ${Math.min(3,remaining)}`;};
  feed.addEventListener('play',event=>{if(event.target instanceof HTMLVideoElement)feed.querySelectorAll('video').forEach(video=>{if(video!==event.target)video.pause();});},true);moreButton.addEventListener('click',()=>render(false));
  if(cloudEnabled){
    let cachedRows=null;try{const value=JSON.parse(localStorage.getItem('portfolio-reels-cache')||'null');if(Array.isArray(value))cachedRows=value;}catch{}
    const currentSettings=window.portfolioVisibilitySettings;
    if(cachedRows){reels=visibleRows(cachedRows,currentSettings||{});render(true);}
    const settingsPromise=currentSettings?Promise.resolve(currentSettings):window.portfolioDataPromise?window.portfolioDataPromise.then(data=>data.siteSettings||{}):getPortfolio({preferCache:true}).then(data=>data.siteSettings||{});
    const requestURL=new URL(`${SUPABASE_URL}/rest/v1/portfolio_reels`);requestURL.searchParams.set('select','id,title,description,video_path,poster_url,position');requestURL.searchParams.set('order','position.asc');
    const headers={apikey:SUPABASE_PUBLISHABLE_KEY,Authorization:`Bearer ${SUPABASE_PUBLISHABLE_KEY}`,Accept:'application/json'};
    try{
      const response=await fetch(requestURL,{headers,cache:'no-store',signal:AbortSignal.timeout(10000)});if(!response.ok)throw Error(`Supabase read failed (${response.status})`);
      const rows=await response.json();try{localStorage.setItem('portfolio-reels-cache',JSON.stringify(rows));}catch{}
      reels=visibleRows(rows,currentSettings||{});render(true);
      const freshSettings=await settingsPromise;const freshReels=visibleRows(rows,freshSettings);
      if(JSON.stringify(freshReels)!==JSON.stringify(reels)){reels=freshReels;render(true);}
    }catch(error){console.error('Не удалось загрузить видео из Supabase',error);if(!cachedRows)feed.innerHTML='<div class="reel-empty">Не удалось загрузить видео. Обновите страницу или попробуйте позже.</div>';}
  }else{feed.innerHTML='<div class="reel-empty">Новые видео скоро</div>';}
})();
