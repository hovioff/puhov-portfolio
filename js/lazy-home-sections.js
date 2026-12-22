const sections = [
  { selector: '#reviewsRoot', load: () => import('./reviews.bundle.js?v=4') },
  { selector: '[data-reels]', load: () => import('./reels.js?v=20261222-18') },
];

if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const section = sections.find(item => item.element === entry.target);
      if (!section || section.loaded) continue;
      section.loaded = true;
      observer.unobserve(entry.target);
      section.load().catch(error => console.error('Не удалось загрузить блок главной страницы:', error));
    }
  }, { rootMargin: '1500px 0px' });
  for (const section of sections) {
    section.element = document.querySelector(section.selector);
    if (section.element) observer.observe(section.element);
  }
} else {
  for (const section of sections) section.load();
}
