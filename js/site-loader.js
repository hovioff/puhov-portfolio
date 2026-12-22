(() => {
  // Feature switch: keep the complete loader implementation below so it can be
  // turned back on later without restoring files or rebuilding the pages.
  const DISABLE_SITE_LOADER = true;
  if (DISABLE_SITE_LOADER) return;

  const RETURN_TO_CATALOG_KEY = 'puhov-portfolio:return-to-catalog';
  const SUPPRESS_INTRO_ON_RETURN_KEY = 'puhov-portfolio:suppress-intro-on-return';
  let returningFromProject = false;
  let suppressIntroOnReturn = false;
  try {
    returningFromProject = sessionStorage.getItem(RETURN_TO_CATALOG_KEY) === '1';
    suppressIntroOnReturn = sessionStorage.getItem(SUPPRESS_INTRO_ON_RETURN_KEY) === '1';
    if (document.body.classList.contains('home-page') && suppressIntroOnReturn) {
      sessionStorage.removeItem(SUPPRESS_INTRO_ON_RETURN_KEY);
    }
  } catch {}
  const isHomePage = document.body.classList.contains('home-page');
  const showFirstVisitIntro = isHomePage && !returningFromProject && !suppressIntroOnReturn;

  if (isHomePage) {
    document.addEventListener('click', event => {
      const target = event.target instanceof Element ? event.target : null;
      const link = target?.closest('a[href]');
      const opensAllProjects = target?.closest('.all-projects-tile');
      if (!link && !opensAllProjects) return;
      if (link) {
        const destination = new URL(link.href, location.href);
        if (destination.origin !== location.origin || destination.pathname === location.pathname) return;
      }
      try { sessionStorage.setItem(SUPPRESS_INTRO_ON_RETURN_KEY, '1'); } catch {}
    }, true);
  }

  const startedAt = performance.now();
  const loader = document.createElement('div');
  loader.className = showFirstVisitIntro ? 'site-loader site-loader--intro' : 'site-loader';
  loader.setAttribute('role', 'status');
  loader.setAttribute('aria-label', 'Загрузка сайта');
  if (showFirstVisitIntro) {
    loader.innerHTML = '<video class="site-loader-intro-video" muted playsinline preload="auto" aria-hidden="true"><source src="assets/first-visit-intro.mp4?v=20261207-02" type="video/mp4"></video><p class="site-loader-intro-copy" aria-label="Подождите, портфолио загружается"><span>Подождите,</span><span>портфолио</span><span>загружается...</span></p>';
  } else {
    loader.innerHTML = '<div class="site-loader-orbit" aria-hidden="true"><span></span><span></span><span></span></div><strong class="site-loader-label">Загрузка</strong>';
  }
  document.body.prepend(loader);

  let catalogReady = false;
  let pageLoaded = document.readyState === 'complete';
  let introStopped = !showFirstVisitIntro;
  let finished = false;
  let finishScheduled = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    loader.querySelector('.site-loader-intro-video')?.pause();
    loader.classList.add('is-done');
    setTimeout(() => loader.remove(), 520);
  };
  const finishWhenReady = () => {
    if (finished || finishScheduled || !catalogReady || !pageLoaded || !introStopped) return;
    finishScheduled = true;
    const minimumVisibleTime = showFirstVisitIntro ? 4000 : 1400;
    const delay = Math.max(0, minimumVisibleTime - (performance.now() - startedAt));
    setTimeout(finish, delay);
  };
  window.addEventListener('portfolio:catalog-ready', () => { catalogReady = true; finishWhenReady(); }, { once: true });
  window.addEventListener('load', () => { pageLoaded = true; finishWhenReady(); }, { once: true });

  if (showFirstVisitIntro) {
    const video = loader.querySelector('.site-loader-intro-video');
    const freezeOnFinalFrame = () => {
      if (introStopped) return;
      introStopped = true;
      video.pause();
      if (Number.isFinite(video.duration) && video.duration > 0) {
        video.currentTime = Math.max(0, video.duration - 1 / 24);
      }
      finishWhenReady();
    };
    video.addEventListener('loadeddata', () => video.classList.add('is-ready'), { once: true });
    video.addEventListener('ended', freezeOnFinalFrame, { once: true });
    video.addEventListener('error', freezeOnFinalFrame, { once: true });
    video.play().catch(() => {
      introStopped = true;
      finishWhenReady();
    });
  } else {
    setTimeout(finish, 3500);
  }
})();
