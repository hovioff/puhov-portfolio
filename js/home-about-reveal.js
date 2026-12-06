(() => {
  const rows = [...document.querySelectorAll('.home-about-stat')];
  if (!rows.length) return;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let frame = 0;
  const clamp = value => Math.max(0, Math.min(1, value));
  const update = () => {
    frame = 0;
    const height = window.innerHeight || 1;
    const section = rows[0].closest('.home-gradient-band');
    const sectionTop = section?.getBoundingClientRect().top ?? height;
    const sectionHeight = section?.getBoundingClientRect().height ?? height * 0.45;
    const centerTop = (height - sectionHeight) / 2;
    const progress = clamp((height - sectionTop) / Math.max(1, height - centerTop));
    const eased = progress * progress * (3 - 2 * progress);
    rows.forEach(row => {
      const metric = row.querySelector('[data-count]');
      if (reduceMotion) {
        row.style.opacity = '1';
        row.style.transform = 'none';
        if (metric) metric.textContent = `${metric.dataset.count}${metric.dataset.suffix || ''}`;
        return;
      }
      row.style.opacity = String(eased);
      row.style.transform = `translateY(${(1 - eased) * 16}px)`;
      if (metric) {
        const value = Math.round(Number(metric.dataset.count) * eased);
        const text = `${value}${metric.dataset.suffix || ''}`;
        if (metric.textContent !== text) metric.textContent = text;
      }
    });
  };
  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(update);
  };
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule, { passive: true });
  update();
})();
