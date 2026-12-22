(() => {
  const page = document.body;
  const root = document.documentElement;
  if (!page.classList.contains('home-page')) return;

  let frame = 0;
  const update = () => {
    frame = 0;
    const scrollElement = document.scrollingElement || root;
    const viewportHeight = Math.max(scrollElement.clientHeight, window.innerHeight);
    const atBottom = scrollElement.scrollTop + viewportHeight >= scrollElement.scrollHeight - 160;
    root.classList.toggle('home-at-bottom', atBottom);
    page.classList.toggle('home-at-bottom', atBottom);
  };
  const scheduleUpdate = () => {
    if (!frame) frame = requestAnimationFrame(update);
  };

  update();
  window.addEventListener('scroll', scheduleUpdate, { passive: true });
  window.addEventListener('resize', scheduleUpdate, { passive: true });
  window.visualViewport?.addEventListener('resize', scheduleUpdate, { passive: true });
  if ('ResizeObserver' in window) new ResizeObserver(scheduleUpdate).observe(page);
})();
