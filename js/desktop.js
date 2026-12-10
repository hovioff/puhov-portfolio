const page = new URLSearchParams(location.search).get('page') || '/';
let target = '/';
try {
  const url = new URL(page, location.origin);
  if (url.origin === location.origin && ['/', '/index.html', '/projects/', '/projects.html', '/project/', '/project.html', '/contact/', '/contact.html'].includes(url.pathname)) target = url.pathname + url.search + url.hash;
} catch {}
document.querySelector('iframe').src = target;
if (window.matchMedia('(min-width: 900px) and (pointer: fine)').matches) history.replaceState(history.state, '', target);
if (!window.matchMedia('(min-width: 900px) and (pointer: fine)').matches) location.replace(target);
