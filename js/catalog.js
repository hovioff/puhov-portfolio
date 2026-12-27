import {previewSlides} from './catalog-preview.js?v=1';
import {getPortfolio,escapeHTML,displayProjectImageCount,countProjectImages} from './data.js?v=20261222-03';
import {polishTypography} from './typography.js?v=20261115-01';
// The dedicated feed does not mount the home page's React effects.
const isProjectFeed=document.body.hasAttribute('data-project-feed');
let renderProjectFeed,renderPromoCards,mountDriftWall,mountGradientBlinds;
if(isProjectFeed){
  ({renderProjectFeed}=await import('./catalog-mobile-stack-v2.js?v=20261227-17'));
}else{
  [{renderPromoCards},{mountDriftWall},{mountGradientBlinds}]=await Promise.all([
    import('./promo-cards.js?v=20261121-02'),
    import('./drift-wall.bundle.js?v=20261206-19'),
    import('./gradient-blinds.bundle.js?v=20261207-02')
  ]);
}

const grid=document.querySelector('#workGrid');
const filters=document.querySelector('#filters');
const filtersPanel=document.querySelector('#catalogFiltersPanel');
const tabs=document.querySelector('#typeTabs');
const empty=document.querySelector('#emptyState');
const searchInput=document.querySelector('#projectSearch');
const loadingMessage=document.querySelector('#catalogLoading');
const isHomeCatalog=document.body.dataset.catalogMode==='home';
let searchToggle=null;
const searchPanel=document.querySelector('#catalogSearchPanel');
const portfolioHeading=document.querySelector('[data-read-along="portfolio"]');
function russianPlural(value,one,few,many){
  const n=Math.abs(Number(value))%100,unit=n%10;
  return n>10&&n<20?many:unit===1?one:unit>=2&&unit<=4?few:many;
}
function animatePortfolioCount(caseCount,slideCount){
  if(!portfolioHeading)return;
  const cases=Math.max(0,Number(caseCount)||0),slides=Math.max(0,Number(slideCount)||0);
  portfolioHeading.textContent=`В портфолио уже ${cases} ${russianPlural(cases,'кейс','кейса','кейсов')},\nв которых ${slides} ${russianPlural(slides,'слайд','слайда','слайдов')}!`;
  window.readAlong?.refresh(portfolioHeading);
}

const CATALOG_STATE_KEY='puhov-portfolio:catalog-state';
const RETURN_TO_CATALOG_KEY='puhov-portfolio:return-to-catalog';
function readCatalogState(){try{return JSON.parse(sessionStorage.getItem(CATALOG_STATE_KEY)||'{}');}catch{return{};}}
const savedCatalogState=readCatalogState();
let activeType=isHomeCatalog?'all':savedCatalogState.activeType||'all';const activeCategories=new Set(isHomeCatalog?[]:savedCatalogState.categories||[]);let restoreCatalogSearch=false;try{restoreCatalogSearch=!isHomeCatalog&&sessionStorage.getItem(RETURN_TO_CATALOG_KEY)==='1';}catch{}let activeSearch=restoreCatalogSearch?(savedCatalogState.search||''):'';let data;
function saveCatalogState(){try{sessionStorage.setItem(CATALOG_STATE_KEY,JSON.stringify({activeType,categories:[...activeCategories],search:activeSearch,scrollY:window.scrollY}));}catch{}}
const typeName=id=>data.types.find(type=>type.id===id)?.name||({products:'Карточки товаров',banners:'Экспресс-баннеры','vk-groups':'Группы ВК'}[id]||id);
const categoryName=id=>data.categories.find(category=>category.id===id)?.name||id;
const threeDSkeleton='<span class="carousel-loading-skeleton" aria-hidden="true"></span>';

function observeScrollImage(){}
const veil=document.querySelector('.site-scroll-veil');let veilFrame=0,veilY=50,veilTarget=50,lastScrollY=window.scrollY,veilRestTimer=0;
function updateScrollVeil(){if(!veil)return;veilY+=(veilTarget-veilY)*.2;veil.style.setProperty('--veil-y',`${veilY.toFixed(2)}%`);if(Math.abs(veilTarget-veilY)>.06)veilFrame=requestAnimationFrame(updateScrollVeil);else veilFrame=0;}
if(veil)window.addEventListener('scroll',()=>{const y=window.scrollY,delta=y-lastScrollY;lastScrollY=y;veilTarget=Math.max(8,Math.min(92,veilTarget+delta/Math.max(1,window.innerHeight)*70));clearTimeout(veilRestTimer);veilRestTimer=setTimeout(()=>{veilTarget=50;if(!veilFrame)veilFrame=requestAnimationFrame(updateScrollVeil);},240);if(!veilFrame)veilFrame=requestAnimationFrame(updateScrollVeil);},{passive:true});

const monthNames={января:0,январь:0,янв:0,февраля:1,февраль:1,фев:1,марта:2,март:2,мар:2,апреля:3,апрель:3,апр:3,мая:4,май:4,июня:5,июнь:5,июн:5,июля:6,июль:6,июл:6,августа:7,август:7,авг:7,сентября:8,сентябрь:8,сен:8,октября:9,октябрь:9,окт:9,ноября:10,ноябрь:10,ноя:10,декабря:11,декабрь:11,дек:11};
function dateValue(value=''){
  const raw=String(value).trim(),lower=raw.toLocaleLowerCase('ru');
  const numeric=raw.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})(?:\D|$)/);
  if(numeric)return new Date(+numeric[3],+numeric[2]-1,+numeric[1]).getTime();
  const iso=raw.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if(iso)return new Date(+iso[1],+iso[2]-1,+iso[3]).getTime();
  const dayMonth=lower.match(/(\d{1,2})\s+([а-яё]+)\s+(\d{4})/);
  if(dayMonth&&monthNames[dayMonth[2]]!==undefined)return new Date(+dayMonth[3],monthNames[dayMonth[2]],+dayMonth[1]).getTime();
  const monthYear=lower.match(/([а-яё]+)\s+(\d{4})/);
  if(monthYear&&monthNames[monthYear[1]]!==undefined)return new Date(+monthYear[2],monthNames[monthYear[1]],1).getTime();
  const parsed=Date.parse(raw);if(Number.isFinite(parsed))return parsed;
  const year=raw.match(/(?:19|20)\d{2}/);return year?new Date(+year[0],0,1).getTime():0;
}
let sortedProjects=[];let catalogProjects=[];let projectsById=new Map();let catalogHasDrawn=false;let portfolioBootstrapped=false;let pendingPortfolioRefresh=null;
let driftWallUnmount=null;
let allProjectsGradientUnmount=null;
const trackRuns=new WeakMap();const imageObservers=new WeakMap();const activeImageObservers=new Set();const imageLoadGuards=new WeakMap();
let carouselActivityFrame=0;
const carouselSpeeds=new WeakMap();
const reduceCarouselMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
let carouselScrollPaused=false;
let carouselScrollPauseTimer=0;
function pauseCarouselsDuringScroll(){
  carouselScrollPaused=true;
  document.querySelectorAll('.carousel-window').forEach(viewport=>viewport.classList.add('is-scroll-paused'));
  clearTimeout(carouselScrollPauseTimer);
  carouselScrollPauseTimer=setTimeout(()=>{
    carouselScrollPaused=false;
    document.querySelectorAll('.carousel-window.is-scroll-paused').forEach(viewport=>viewport.classList.remove('is-scroll-paused'));
    scheduleCatalogCarouselActivity();
  },180);
}
function setCarouselActivity(viewport,active){
  if(viewport.querySelector('[data-drift-wall],.drift-wall')||reduceCarouselMotion.matches){viewport.classList.toggle('is-carousel-active',active);return;}
  let state=carouselSpeeds.get(viewport);
  if(!state){state={speed:0,target:0,frame:0,last:0};carouselSpeeds.set(viewport,state);}
  const target=active?1:0;if(state.target===target&&(state.frame||viewport.classList.contains('is-carousel-active')===active))return;
  if(window.matchMedia('(pointer:fine)').matches){
    if(state.frame)cancelAnimationFrame(state.frame);
    state.target=target;state.speed=target;state.frame=0;
    viewport.classList.toggle('is-carousel-active',active);
    viewport.querySelectorAll('.track,.slide').forEach(element=>{
      element.style.animationPlayState=target?'running':'paused';
      element.getAnimations().forEach(animation=>{if(animation instanceof CSSAnimation)animation.playbackRate=target;});
    });
    return;
  }
  state.target=target;viewport.classList.add('is-carousel-active');
  if(state.frame)return;
  state.last=performance.now();
  const tick=now=>{
    const step=Math.min((now-state.last)/700,1);state.last=now;
    state.speed=state.target?Math.min(1,state.speed+step):Math.max(0,state.speed-step);
    const speed=state.speed*state.speed*(3-2*state.speed);
    viewport.querySelectorAll('.track,.slide').forEach(element=>element.getAnimations().forEach(animation=>{if(animation instanceof CSSAnimation)animation.playbackRate=speed;}));
    if(state.speed===state.target){state.frame=0;if(!state.target)viewport.classList.remove('is-carousel-active');return;}
    state.frame=requestAnimationFrame(tick);
  };
  state.frame=requestAnimationFrame(tick);
}
function updateCatalogCarouselActivity(){
  carouselActivityFrame=0;
  const candidates=[...grid.querySelectorAll('.carousel-window')].filter(viewport=>viewport.querySelector('[data-carousel],[data-drift-wall],.drift-wall'));
  if(document.hidden){candidates.forEach(viewport=>viewport.classList.remove('is-carousel-active'));return;}
  const center=window.innerHeight/2;let active=null,best=Infinity,visibleWall=null;
  for(const viewport of candidates){const rect=viewport.getBoundingClientRect();if(rect.bottom<=0||rect.top>=window.innerHeight)continue;if(viewport.querySelector('[data-drift-wall],.drift-wall')){visibleWall=viewport;break;}const distance=Math.abs((rect.top+rect.bottom)/2-center);if(distance<best){best=distance;active=viewport;}}
  if(visibleWall)active=visibleWall;
  candidates.forEach(viewport=>setCarouselActivity(viewport,viewport===active));
}
function scheduleCatalogCarouselActivity(){if(!carouselActivityFrame)carouselActivityFrame=requestAnimationFrame(updateCatalogCarouselActivity);}
if(!isProjectFeed){
window.addEventListener('scroll',()=>{pauseCarouselsDuringScroll();scheduleCatalogCarouselActivity();},{passive:true});
window.addEventListener('resize',scheduleCatalogCarouselActivity,{passive:true});
document.addEventListener('visibilitychange',scheduleCatalogCarouselActivity);
}
function drawTypes(){
  // Count visible projects before applying search or subcategory filters.
  let types=data.types;
  if(isProjectFeed){
    const populated=new Set(catalogProjects.map(project=>project.type));
    types=types.filter(type=>populated.has(type.id));
  }
  if(activeType!=='all'&&!types.some(type=>type.id===activeType)){
    activeType='all';
    activeCategories.clear();
  }
  tabs.innerHTML='<span class="segment-indicator" aria-hidden="true"></span><button type="button" class="segment search-toggle" id="searchToggle" aria-label="Открыть поиск" aria-expanded="false" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.3"></circle><path d="m16 16 4.2 4.2"></path></svg></button>'+[{id:'all',name:'Общая лента'},...types].map(type=>`<button type="button" class="segment${type.id===activeType?' is-active':''}" data-type="${escapeHTML(type.id)}" aria-pressed="${String(type.id===activeType)}">${escapeHTML(type.name)}</button>`).join('');
  searchToggle=tabs.querySelector('#searchToggle');
  const indicator=tabs.querySelector('.segment-indicator');indicator?.classList.add('is-initializing');
  requestAnimationFrame(()=>{
    moveTypeIndicator(true);
    requestAnimationFrame(()=>indicator?.classList.remove('is-initializing'));
  });
}
function moveTypeIndicator(center=false){
  const active=tabs.querySelector('.segment.is-active'),indicator=tabs.querySelector('.segment-indicator');if(!active||!indicator)return;
  if(center)active.scrollIntoView({behavior:'smooth',block:'nearest',inline:'center'});
  const tabsRect=tabs.getBoundingClientRect(),activeRect=active.getBoundingClientRect();
  const x=activeRect.left-tabsRect.left+tabs.scrollLeft-tabs.clientLeft;
  indicator.style.width=`${activeRect.width}px`;
  indicator.style.setProperty('--indicator-x',`${x}px`);
}
function setFiltersOpen(open){
  if(!filtersPanel){
    filters.hidden=!open;
    return;
  }
  filtersPanel.classList.toggle('is-open',open);
  filtersPanel.inert=!open;
  filtersPanel.setAttribute('aria-hidden',String(!open));
}
function drawFilters(){
  const available=activeType==='all'?[]:[...new Set(catalogProjects.filter(project=>project.type===activeType&&previewSlides(project).length).map(project=>project.category).filter(Boolean))];
  for(const key of activeCategories)if(!available.includes(key))activeCategories.delete(key);
  if(!available.length){
    // Keep the previous row in place until the panel has collapsed.
    if(!filtersPanel)filters.replaceChildren();
    setFiltersOpen(false);
    return;
  }
  const sameRow=filters.dataset.type===activeType&&available.length===filters.children.length&&available.every((key,i)=>{
    const button=filters.children[i];
    return button.dataset.filter===key&&button.textContent===categoryName(key);
  });
  if(sameRow){
    for(const button of filters.children)button.setAttribute('aria-pressed',String(activeCategories.has(button.dataset.filter)));
  }else{
    const switching=filtersPanel?.classList.contains('is-open')&&filters.dataset.type!==activeType;
    filters.dataset.type=activeType;
    filters.innerHTML=available.map(key=>`<button class="category-chip" type="button" data-filter="${escapeHTML(key)}" aria-pressed="${String(activeCategories.has(key))}">${escapeHTML(categoryName(key))}</button>`).join('');
    filters.scrollLeft=0;
    if(switching&&!reduceCarouselMotion.matches){
      filters.animate?.([{opacity:0,transform:'translateY(-8px)'},{opacity:1,transform:'translateY(0)'}],
        {duration:360,easing:'cubic-bezier(.2,.8,.2,1)'});
    }
  }
  setFiltersOpen(!searchPanel?.classList.contains('is-open'));
}
function productWallItems(){return sortedProjects.filter(project=>project.type==='products').flatMap(project=>(project.slides||[]).map(slide=>({image:slide.previewSrc||slide.src,title:slide.alt||project.title,href:`/project/?id=${encodeURIComponent(project.id)}&from=projects`}))).filter(item=>item.image);}
function fillProductWall(){const source=productWallItems();if(!source.length)return[];const uniqueCount=Math.min(18,source.length),pool=uniqueCount===source.length?source:Array.from({length:uniqueCount},(_,i)=>source[Math.round(i*(source.length-1)/(uniqueCount-1))]);return Array.from({length:Math.max(45,pool.length)},(_,i)=>pool[i%pool.length]);}
function allProjectsTile(stackIndex=0){
  const stackTop=10+Math.min(stackIndex,7)*9;
  return `<article class="work-block all-projects-tile" style="--stack-index:${stackIndex};--stack-top:${stackTop}px" role="link" tabindex="0" aria-label="Посмотреть все проекты"><div class="all-projects-gradient" data-all-projects-gradient aria-hidden="true"></div><div class="carousel-window all-projects-preview"><div class="drift-wall-mount" data-drift-wall></div></div><div class="all-projects-copy"><h2>Посмотрите все проекты</h2><a class="all-projects-link" href="/projects/" aria-label="Посмотреть все проекты">Все проекты <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13m-5-5 5 5-5 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></a></div></article>`;
}
function safePlaceholder(value=''){return /^data:image\/(?:webp|png);base64,[A-Za-z0-9+/=]+$/.test(value)?escapeHTML(value):'';}
const SEARCH_GROUPS=[['карточка','карточки','товар','товары','маркетплейс','wildberries','ozon'],['баннер','баннеры','экспресс','авито','avito'],['группа','группы','сообщество','вк','vk'],['сайт','лендинг','веб','web','website'],['дизайн','дизайнер','оформление','визуал']];
const SEARCH_STOP=new Set(['для','это','как','что','при','над','под','про','из','на','по','в','и','с','к','от']);
const KEYBOARD_LAYOUTS=[["qwertyuiop[]asdfghjkl;'zxcvbnm,./","йцукенгшщзхъфывапролджэячсмитьбю."],["йцукенгшщзхъфывапролджэячсмитьбю.","qwertyuiop[]asdfghjkl;'zxcvbnm,./"]];
function normalizeSearch(value=''){return String(value).toLocaleLowerCase('ru').replace(/ё/g,'е').replace(/[^a-zа-я0-9]+/gi,' ').trim();}
function stemSearchToken(token){return token.replace(/(иями|ями|ами|ией|ого|ему|ыми|ими|ая|яя|ое|ее|ые|ие|ой|ый|ий|ом|ем|ам|ям|ах|ях|ов|ев|ей|ы|и|а|я|у|ю|е|о)$/,'').slice(0,3)||token;}
function keyboardVariant(value){return KEYBOARD_LAYOUTS.map(([from,to])=>[...value].map(char=>{const i=from.indexOf(char);return i<0?char:to[i];}).join(''));}
function tokenDistanceOne(a,b){if(a===b)return true;if(Math.abs(a.length-b.length)>1||Math.min(a.length,b.length)<5)return false;let i=0,j=0,edits=0;while(i<a.length&&j<b.length){if(a[i]===b[j]){i++;j++;continue;}if(++edits>1)return false;if(a.length>b.length)i++;else if(b.length>a.length)j++;else{i++;j++;}}return edits+(i<a.length||j<b.length?1:0)<=1;}
function expandSearchTerm(token){const variants=new Set([token,stemSearchToken(token),...keyboardVariant(token)]);for(const group of SEARCH_GROUPS)if(group.includes(token)||group.some(item=>stemSearchToken(item)===stemSearchToken(token)))for(const item of group)variants.add(item);return [...variants].filter(Boolean);}
function searchScore(project,query){if(!query)return 1;const fields=[project.title,categoryName(project.category),typeName(project.type)].map(normalizeSearch).join(' '),haystack=normalizeSearch(fields),words=[...new Set(haystack.split(/\s+/).filter(Boolean))],terms=normalizeSearch(query).split(/\s+/).filter(word=>word&&!SEARCH_STOP.has(word));if(!terms.length)return haystack.includes(normalizeSearch(query))?1:0;let score=0;for(const term of terms){const expanded=expandSearchTerm(term);let best=0;for(const word of words){if(expanded.includes(word)){best=Math.max(best,word===term?8:5);continue;}if(expanded.some(candidate=>candidate.length>=3&&word.startsWith(candidate)))best=Math.max(best,4);else if(expanded.some(candidate=>tokenDistanceOne(candidate,word)))best=Math.max(best,2);}if(!best)return 0;score+=best;}if(haystack.includes(normalizeSearch(query)))score+=8;return score;}
function trackSlides(project){
  const slides=previewSlides(project);
  // The angled track places its first item off the left edge and focuses the second.
  if(project.catalogPreview?.length&&slides.length>1)slides.unshift(slides.pop());
  return slides;
}
function card(project,cardIndex=0){
  const homeProjectClass=isHomeCatalog?' home-project-card':'';
  const slides=trackSlides(project);
  const projectHref=`/project/?id=${encodeURIComponent(project.id)}${isHomeCatalog?'':'&from=projects'}`;
  const badge=activeType==='all'?`<span class="work-type-badge" data-work-type="${escapeHTML(project.type)}">${escapeHTML(typeName(project.type))}</span>`:'';
  const mainCarousel=project.blocks?.find(block=>block.type==='carousel'),isSquare=mainCarousel?.format==='square'||mainCarousel?.format==='avito';
  const aspect=isSquare?'1 / 1':project.type==='banners'?'1280 / 920':'808 / 632';
  const orderedSlides=slides;
  if(!slides.length)return `<a class="work-block${homeProjectClass}" data-project-date="${escapeHTML(project.date||'')}" style="--card-index:${Math.min(cardIndex,8)};--stack-index:${cardIndex};--stack-top:${10+Math.min(cardIndex,7)*9}px}" href="${projectHref}"><div class="carousel-window catalog-static-window" style="--carousel-aspect:${aspect}"></div><div class="block-caption"><div class="block-copy"><h2 class="block-title">${escapeHTML(project.title)}</h2></div><span class="slide-count"><b>${displayProjectImageCount(project)}</b></span></div></a>`;
  const group=(duplicate=false)=>`<div class="track-set${duplicate?' track-set-repeat':''}"${duplicate?' aria-hidden="true"':''}>${orderedSlides.map((slide,index)=>{const near=index%2===1,wide=project.type==='banners',progress=index/Math.max(1,orderedSlides.length-1),drift=wide?(near?'-5px':'8px'):`-${2+progress*16}px`,cycle=54-progress*48,floatDelay=catalogHasDrawn?-(performance.now()/1000%cycle):0,loading=duplicate||index>0?'lazy':'eager',priority=!duplicate&&cardIndex===0&&index===0?'high':'auto',imageSrc=escapeHTML(slide.previewSrc||slide.src),sourceAttribute=!isHomeCatalog&&index>0&&!duplicate?`data-src="${imageSrc}"`:`src="${imageSrc}"`;return`<div class="slide${(orderedSlides.length===1||index===1)?' is-focus':''}" style="--depth:${index+1};--reveal-order:${index+(duplicate?slides.length:0)};--depth-z:${wide?(near?'12px':'-7px'):(near?'16px':'-9px')};--depth-yaw:${near?'-1.4deg':'1deg'};--depth-scale:${wide?(near?'1.012':'.994'):(near?'1.022':'.986')};--shadow-y:${wide?(near?'4px':'1px'):(near?'5px':'2px')};--shadow-blur:${wide?(near?'9px':'4px'):(near?'11px':'6px')};--shadow-alpha:${wide?(near?'.15':'.08'):(near?'.18':'.11')};--float-duration:${cycle}s;--float-delay:${floatDelay.toFixed(2)}s;animation-duration:${cycle}s!important;--drift-x:${drift};--drift-y:${wide?(near?'-0.8px':'0.7px'):`${.4+progress*3.6}px`}"><img ${sourceAttribute} data-placeholder="${safePlaceholder(slide.placeholder)}" alt="${duplicate?'':escapeHTML(slide.alt||project.title)}" loading="${loading}" fetchpriority="${priority}" decoding="async"></div>`;}).join('')}</div>`;
  return `<a class="work-block${homeProjectClass}" data-project-date="${escapeHTML(project.date||'')}" style="--card-index:${Math.min(cardIndex,8)};--stack-index:${cardIndex};--stack-top:${10+Math.min(cardIndex,7)*9}px}" href="${projectHref}" aria-label="Открыть проект «${escapeHTML(project.title)}"><div class="carousel-window${project.type==='banners'?' is-banner-carousel':''}${isSquare?' is-square-carousel':''}" style="--carousel-aspect:${aspect}">${threeDSkeleton}<div class="track${slides.length<2?' is-static':''}" data-carousel="${escapeHTML(project.id)}">${group()}</div>${badge}</div><div class="block-caption"><div class="block-copy"><h2 class="block-title">${escapeHTML(project.title)}</h2></div><span class="slide-count"><b>${displayProjectImageCount(project)}</b><img class="photo-count-icon" src="assets/photo-icon.png" alt="" aria-hidden="true" width="14" height="14" loading="eager" decoding="async"></span></div></a>`;
}
const cardAngle=-Math.PI*8/180,pixelsPerSecond=34;
const revealedCarousels=new WeakSet();
function revealCarouselOnEntry(viewport){if(!viewport||viewport.dataset.noReveal==='true'||revealedCarousels.has(viewport)||!viewport.classList.contains('carousel-ready'))return;revealedCarousels.add(viewport);viewport.classList.add('is-scroll-revealing');}
function watchCatalogImage(img){observeScrollImage(img);if(img.dataset.catalogImageWatched==='true')return;img.dataset.catalogImageWatched='true';img.classList.add('is-image-loading');const media=img.closest('.catalog-static-window'),host=img.parentElement,placeholder=img.dataset.placeholder;if(host&&/^data:image\/(?:webp|png);base64,[A-Za-z0-9+/=]+$/.test(placeholder||'')){host.style.backgroundImage=`url(\"${placeholder}\")`;host.style.backgroundSize='cover';host.style.backgroundPosition='center';img.closest('.carousel-window,.hero3d-window,.case-slide-window,.article-image-open,.gallery-item')?.classList.add('has-lqip');}let timer=0;const finish=()=>{clearTimeout(timer);timer=0;img.classList.remove('is-image-loading','is-image-error');img.classList.add('image-ready');if(host)host.style.backgroundImage='';if(media&&img.matches('.catalog-static-preview'))media.classList.add('carousel-ready');},fail=()=>{clearTimeout(timer);timer=0;img.classList.remove('is-image-loading');img.classList.add('is-image-error');if(media&&img.matches('.catalog-static-preview'))media.classList.add('carousel-failed');},armTimeout=()=>{if(!timer&&!img.complete)timer=setTimeout(()=>{timer=0;img.naturalWidth?finish():fail();},30000);};imageLoadGuards.set(img,armTimeout);if(img.complete&&img.naturalWidth){finish();return;}if(img.complete&&img.loading!=='lazy'){fail();return;}if(img.loading!=='lazy')armTimeout();img.addEventListener('load',finish,{once:true});img.addEventListener('error',fail,{once:true});}
function requestCatalogImage(img){img.loading='eager';imageLoadGuards.get(img)?.();}
function bindTrackParallax(viewport,track){if(!viewport||!track||track.dataset.parallaxBound==='true')return;track.dataset.parallaxBound='true';let active=false;const reset=()=>{active=false;viewport.classList.remove('is-pointer-active');};viewport.addEventListener('pointerdown',event=>{if(event.button!==undefined&&event.button!==0)return;active=true;viewport.classList.add('is-pointer-active');viewport.setPointerCapture?.(event.pointerId);});viewport.addEventListener('pointerup',()=>{if(active)reset();});viewport.addEventListener('pointercancel',reset);viewport.addEventListener('lostpointercapture',()=>{if(active)reset();});}
async function prepareTrack(track,project){
  const run=(trackRuns.get(track)||0)+1;trackRuns.set(track,run);
  const ordered=trackSlides(project);
  if(!ordered.length){track.closest('.carousel-window')?.classList.add('carousel-ready');return;}
  const viewport=track.parentElement,isBanner=project.type==='banners',isSquare=project.blocks?.some(block=>block.type==='carousel'&&(block.format==='square'||block.format==='avito')),overlap=isBanner?46:32,overscan=isBanner?54:18,viewportWidth=viewport.clientWidth,viewportHeight=viewport.clientHeight;
  // Every portfolio preview uses the agreed 808:632 canvas; object-fit:cover fills it without gaps.
  const h=viewportHeight+viewportWidth*Math.tan(Math.abs(cardAngle))+18;
  const widths=ordered.map((slide,index)=>{const image=track.querySelectorAll('.slide img')[index];const w=Number(slide.width)||image?.naturalWidth||808;const h0=Number(slide.height)||image?.naturalHeight||632;return h*(isSquare?1:w/h0);});
  const advances=widths.map(width=>Math.max(1,width-overlap)),stepX=advances.map(advance=>advance*Math.cos(cardAngle)),stepY=advances.map(advance=>advance*Math.sin(cardAngle));
  const groupX=stepX.reduce((sum,step)=>sum+step,0),groupY=stepY.reduce((sum,step)=>sum+step,0);
  const base=track.querySelector('.track-set');
  const startX=ordered.length>1?(isBanner?-12:35)-widths[0]*Math.cos(cardAngle):20;
  const copies=ordered.length>1?Math.max(1,Math.ceil(viewportWidth/Math.max(1,groupX))+1):0;
  while(track.querySelectorAll('.track-set').length<copies+1){const clone=base.cloneNode(true);clone.classList.add('track-set-repeat');clone.setAttribute('aria-hidden','true');clone.querySelectorAll('img').forEach(img=>{img.alt='';img.loading='lazy';img.fetchPriority='low';img.classList.remove('is-image-loading','is-image-error');delete img.dataset.catalogImageWatched;});track.append(clone);}
  while(track.querySelectorAll('.track-set').length>copies+1)track.lastElementChild?.remove();
  track.querySelectorAll('.track-set').forEach((set,setIndex)=>{
    let rise=0;set.querySelectorAll('.slide').forEach((node,index)=>{
      const width=widths[index],advance=advances[index];
      node.style.setProperty('--slide-width',`${width}px`);node.style.setProperty('--slide-height',`${h}px`);node.style.setProperty('--slide-advance',`${stepX[index]}px`);node.style.setProperty('--rise',`${rise}px`);rise+=stepY[index];
    });
    if(setIndex)set.style.setProperty('--set-rise',`${setIndex*groupY}px`);
  });
  // One full loop moves opposite to the repeated group's offset, exactly along the card's rotated edge.
  const travelY=-groupY,distance=Math.hypot(groupX,travelY);
  const baseY=-overscan/2+10+startX*Math.tan(cardAngle);
  track.style.setProperty('--card-angle','-8deg');track.style.setProperty('--travel-x',`${groupX}px`);track.style.setProperty('--travel-y',`${travelY}px`);track.style.setProperty('--base-y',`${baseY}px`);track.style.setProperty('--duration',`${distance/pixelsPerSecond}s`);if(catalogHasDrawn)track.style.setProperty('animation-delay',`-${(performance.now()/1000%(distance/pixelsPerSecond)).toFixed(2)}s`,'important');else track.style.removeProperty('animation-delay');track.style.left=`${startX}px`;
  imageObservers.get(track)?.disconnect();
  const imageObserver=new IntersectionObserver(entries=>entries.forEach(entry=>{if(!entry.isIntersecting)return;requestCatalogImage(entry.target);imageObserver.unobserve(entry.target);}),{root:viewport,rootMargin:'180px 0px'});
  imageObservers.set(track,imageObserver);activeImageObservers.add(imageObserver);
  const allImages=[...track.querySelectorAll('.slide img')];allImages.forEach(img=>{watchCatalogImage(img);if(!img.complete||!img.naturalWidth)imageObserver.observe(img);});
  const baseImages=[...base.querySelectorAll('.slide img')],visibleCount=Math.min(baseImages.length,Math.max(3,Math.ceil(viewportWidth/Math.max(1,widths[0]*.75))+1));
  baseImages.forEach((img,index)=>{if(index<visibleCount)requestCatalogImage(img);else img.loading='lazy';});
  const criticalImages=baseImages.slice(0,visibleCount);
  await Promise.all(criticalImages.map(img=>new Promise(resolve=>{if(img.complete){resolve();return;}const timer=setTimeout(resolve,6000);const done=()=>{clearTimeout(timer);resolve();};img.addEventListener('load',done,{once:true});img.addEventListener('error',done,{once:true});})));
  await Promise.all(criticalImages.map(img=>typeof img.decode==='function'?img.decode():Promise.resolve()));
  if(trackRuns.get(track)!==run||!track.isConnected)return;
  const window=track.closest('.carousel-window');window.classList.add('carousel-ready');revealCarouselOnEntry(window);bindTrackParallax(window,track);
}
let trackObserver,visibilityObserver;const trackQueue=[];let preparingTracks=0;
function enqueueTrack(track,project){if(track.dataset.preparing==='true'||track.closest('.carousel-window')?.classList.contains('carousel-ready'))return;track.dataset.preparing='true';trackQueue.push({track,project});pumpTrackQueue();}
function pumpTrackQueue(){while(preparingTracks<2&&trackQueue.length){const {track,project}=trackQueue.shift();if(!track.isConnected){continue;}preparingTracks++;prepareTrack(track,project).catch(error=>{if(track.isConnected){console.warn('Карусель переключена на упрощённый показ:',error);track.classList.add('is-static');track.closest('.carousel-window')?.classList.add('carousel-failed');}}).finally(()=>{preparingTracks--;if(track.isConnected)delete track.dataset.preparing;pumpTrackQueue();});}}
function draw(){
  const isCatalogRedraw=catalogHasDrawn;if(isCatalogRedraw)grid.classList.add('has-rendered');
  driftWallUnmount?.();driftWallUnmount=null;
  allProjectsGradientUnmount?.();allProjectsGradientUnmount=null;
  trackObserver?.disconnect();visibilityObserver?.disconnect();trackQueue.length=0;activeImageObservers.forEach(observer=>observer.disconnect());activeImageObservers.clear();
  const query=activeSearch.trim().toLocaleLowerCase('ru');
  const shown=catalogProjects.filter(project=>{
    if(query&&!searchScore(project,query))return false;
    if(activeType!=='all'&&project.type!==activeType)return false;
    if(!activeCategories.size)return true;
    return activeType==='all'?activeCategories.has(project.type):activeCategories.has(project.category);
  });
  if(isProjectFeed){
    renderProjectFeed(grid,shown,activeType==='all',typeName);
    polishTypography(grid);
    catalogHasDrawn=true;
    grid.hidden=!shown.length;
    empty.hidden=!!shown.length;
    empty.textContent=query?'По этому запросу ничего не найдено.':'В этой категории пока нет проектов.';
    return;
  }
  grid.innerHTML=shown.map((project,index)=>card(project,index)).join('')+(isHomeCatalog?allProjectsTile(shown.length):'');if(isHomeCatalog){const allProjects=grid.querySelector('.all-projects-tile');allProjects?.addEventListener('click',event=>{event.preventDefault();window.location.href='/projects/';});allProjects?.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();window.location.href='/projects/';}});}if(isCatalogRedraw)grid.querySelectorAll('.carousel-window').forEach(viewport=>{viewport.dataset.noReveal='true';});catalogHasDrawn=true;grid.hidden=!shown.length;empty.hidden=!!shown.length;scheduleCatalogCarouselActivity();
  if(isHomeCatalog){const wall=grid.querySelector('[data-drift-wall]'),items=fillProductWall();if(wall&&items.length)driftWallUnmount=mountDriftWall(wall,items);const gradient=grid.querySelector('[data-all-projects-gradient]');if(gradient)allProjectsGradientUnmount=mountGradientBlinds(gradient,{gradientColors:["#55575c","#777a80","#484a4f"],lightColor:"#999ca2",angle:0,blindCount:16,blindMinWidth:42,spotlightRadius:.58,spotlightOpacity:.38,shine:.2,relief:.24,glow:.14,sway:.2,speed:1.1,hoverTilt:.45,clickEffect:"none",interactive:false,idle:"drift",noise:.025,className:"all-projects-gradient-effect"});}
  polishTypography(grid);
  if(portfolioHeading){const total=sortedProjects.reduce((sum,item)=>sum+countProjectImages(item),0);animatePortfolioCount(sortedProjects.length,total);}
  grid.querySelectorAll('.catalog-static-preview,.photo-count-icon,.track img').forEach(watchCatalogImage);
  const tracks=[...grid.querySelectorAll('[data-carousel]')];
  if('IntersectionObserver'in window){visibilityObserver=new IntersectionObserver(entries=>entries.forEach(entry=>{entry.target.classList.toggle('is-carousel-in-view',entry.isIntersecting);if(entry.isIntersecting)revealCarouselOnEntry(entry.target);}),{rootMargin:'0px'});tracks.forEach(track=>visibilityObserver.observe(track.closest('.carousel-window')));}else tracks.forEach(track=>{track.closest('.carousel-window')?.classList.add('is-carousel-in-view');revealCarouselOnEntry(track.closest('.carousel-window'));});
  const startTrack=track=>{const project=projectsById.get(track.dataset.carousel);if(project&&track.isConnected)enqueueTrack(track,project);};
  if('IntersectionObserver'in window){trackObserver=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){trackObserver.unobserve(entry.target);startTrack(entry.target);}}),{rootMargin:'480px 0px'});tracks.forEach(track=>trackObserver.observe(track));}else tracks.forEach(startTrack);
  scheduleCatalogCarouselActivity();
  empty.textContent=query?'По этому запросу ничего не найдено.':'В этой категории пока нет проектов.';
}
function setCatalogLoading(loading){grid.classList.toggle('is-loading',loading);grid.setAttribute('aria-busy',String(loading));if(loadingMessage)loadingMessage.hidden=true;}
function applyPortfolioData(next){data=next;window.portfolioVisibilitySettings=data.siteSettings||{};const developmentNotice=document.querySelector('#developmentNotice');if(developmentNotice)developmentNotice.hidden=data.siteSettings?.developmentNotice!==true;sortedProjects=data.projects.filter(project=>project.visible!==false).sort((a,b)=>dateValue(b.date)-dateValue(a.date)||String(a.id).localeCompare(String(b.id)));catalogProjects=isHomeCatalog?sortedProjects.slice(0,3):sortedProjects;projectsById=new Map(sortedProjects.map(project=>[project.id,project]));if(isProjectFeed)animatePortfolioCount(sortedProjects.length,sortedProjects.reduce((sum,item)=>sum+countProjectImages(item),0));
drawTypes();drawFilters();draw();setCatalogLoading(false);if(!sortedProjects.length){empty.textContent=fallbackError?'Не удалось загрузить проекты. Проверьте подключение и попробуйте ещё раз.':'Проекты скоро появятся.';empty.hidden=false;grid.hidden=true;}}
let filterFrame=0;
function redrawFiltered(){cancelAnimationFrame(filterFrame);filterFrame=requestAnimationFrame(()=>{drawFilters();draw();});}
function selectSearchTab(selected){tabs.querySelectorAll('[data-type]').forEach(button=>{const active=!selected&&button.dataset.type===activeType;button.classList.toggle('is-active',active);button.setAttribute('aria-pressed',String(active));});searchToggle?.classList.toggle('is-active',selected);searchToggle?.setAttribute('aria-pressed',String(selected));searchToggle?.setAttribute('aria-expanded',String(selected));searchToggle?.setAttribute('aria-label',selected?'Закрыть поиск':'Открыть поиск');setFiltersOpen(!selected&&activeType!=='all'&&(!filtersPanel||filters.dataset.type===activeType)&&filters.children.length>0);moveTypeIndicator();}
tabs.addEventListener('click',event=>{const searchButton=event.target.closest('#searchToggle');if(searchButton){const opening=!searchPanel.classList.contains('is-open');setSearchOpen(opening);selectSearchTab(opening);return;}const button=event.target.closest('[data-type]');if(!button)return;if(searchPanel.classList.contains('is-open')){setSearchOpen(false);selectSearchTab(false);}if(button.dataset.type===activeType)return;activeType=button.dataset.type;activeCategories.clear();saveCatalogState();tabs.querySelectorAll('[data-type]').forEach(segment=>{const selected=segment===button;segment.classList.toggle('is-active',selected);segment.setAttribute('aria-pressed',String(selected));});moveTypeIndicator();redrawFiltered(false);});
tabs.addEventListener('scroll',()=>moveTypeIndicator(),{passive:true});
window.addEventListener('resize',()=>moveTypeIndicator(),{passive:true});
filters.addEventListener('click',event=>{const button=event.target.closest('[data-filter]');if(!button)return;const key=button.dataset.filter;if(activeCategories.has(key))activeCategories.delete(key);else activeCategories.add(key);saveCatalogState();redrawFiltered(true);});
function setSearchOpen(open,focus=true){if(!searchPanel)return;searchPanel.classList.toggle('is-open',open);searchPanel.inert=!open;searchPanel.setAttribute('aria-hidden',String(!open));if(open&&focus)searchInput?.focus({preventScroll:true});else if(!open&&activeSearch){activeSearch='';if(searchInput)searchInput.value='';saveCatalogState();redrawFiltered();}}
let searchTimer=0;if(searchInput){searchInput.value=activeSearch;searchInput.addEventListener('input',()=>{activeSearch=searchInput.value;saveCatalogState();clearTimeout(searchTimer);searchTimer=setTimeout(()=>redrawFiltered(),110);});}
window.addEventListener('keydown',event=>{if((event.metaKey||event.ctrlKey)&&event.key.toLowerCase()==='k'){event.preventDefault();setSearchOpen(true);selectSearchTab(true);}if(event.key==='Escape'&&searchPanel?.classList.contains('is-open')){setSearchOpen(false);selectSearchTab(false);}});
grid.addEventListener('click',event=>{if(!event.target.closest('.work-block[href],.simple-project-card[href]'))return;saveCatalogState();try{sessionStorage.setItem(RETURN_TO_CATALOG_KEY,'1');}catch{}});
window.addEventListener('pagehide',saveCatalogState);
setCatalogLoading(true);
if(!isProjectFeed)renderPromoCards().catch(error=>console.error('Не удалось показать промокарты:',error));
let fallbackError=null;const portfolioRequest=getPortfolio({preferCache:true,onFallback:error=>fallbackError=error,onRefresh:fresh=>{if(portfolioBootstrapped)applyPortfolioData(fresh);else pendingPortfolioRefresh=fresh;}});window.portfolioDataPromise=portfolioRequest;try{data=await portfolioRequest;}catch(error){console.error('Не удалось загрузить портфолио:',error);fallbackError=error;data={types:[],categories:[],projects:[]};}
applyPortfolioData(data);portfolioBootstrapped=true;if(pendingPortfolioRefresh){applyPortfolioData(pendingPortfolioRefresh);pendingPortfolioRefresh=null;}if(searchInput){searchInput.value=activeSearch;if(activeSearch){setSearchOpen(true,false);selectSearchTab(true);requestAnimationFrame(()=>moveTypeIndicator(true));}}
window.dispatchEvent(new Event('portfolio:catalog-ready'));
// The local fallback is already a usable render, so it should not trigger an
// error toast asking the visitor to reload the page.
try{if(sessionStorage.getItem(RETURN_TO_CATALOG_KEY)==='1'){sessionStorage.removeItem(RETURN_TO_CATALOG_KEY);const saved=readCatalogState();requestAnimationFrame(()=>requestAnimationFrame(()=>window.scrollTo({top:Number(saved.scrollY)||0,behavior:'auto'})));}}catch{}
let resizeTimer;if(!isProjectFeed)window.addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{
  grid.querySelectorAll('[data-carousel]').forEach(track=>{const project=projectsById.get(track.dataset.carousel),viewport=track.closest('.carousel-window');if(!project||!viewport?.classList.contains('is-carousel-in-view'))return;viewport.classList.remove('carousel-failed');enqueueTrack(track,project);});
},180);},{passive:true});
