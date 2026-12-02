/** Route fragments stay relative to the PWA's deployment directory. */
export function readRoute(hash = location.hash) {
  const [path, query = ''] = hash.replace(/^#/, '').split('?');
  return { path: path || '/', params: new URLSearchParams(query) };
}

export function navigate(route) {
  const path = String(route).replace(/^#/, '');
  location.hash = path.startsWith('/') ? path : '/' + path;
}

export function watchRoutes(onChange) {
  const handle = () => onChange(readRoute());
  window.addEventListener('hashchange', handle);
  handle();
  return () => window.removeEventListener('hashchange', handle);
}
