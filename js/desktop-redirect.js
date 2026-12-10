if (window.top === window.self && window.matchMedia('(min-width: 900px)').matches) {
  const page = location.pathname + location.search + location.hash;
  location.replace('/desktop.html?page=' + encodeURIComponent(page));
}
