const cleanPaths = {'/index.html':'/', '/project.html':'/project/', '/projects.html':'/projects/', '/contact.html':'/contact/'};
const cleanPath = cleanPaths[location.pathname];
if (cleanPath) history.replaceState(history.state, '', cleanPath + location.search + location.hash);

if (window.top === window.self && window.matchMedia('(min-width: 900px) and (pointer: fine)').matches) {
  const page = location.pathname + location.search + location.hash;
  location.replace('/desktop.html?page=' + encodeURIComponent(page));
}
