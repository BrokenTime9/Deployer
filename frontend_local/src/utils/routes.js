/** Tiny hash-based routing: works with any static host and survives browser refreshes. */
export const hrefs = {
  dashboard: '#/',
  new: '#/new',
  details: (id) => `#/deployments/${encodeURIComponent(id)}`,
};

export function matchRoute(path) {
  const clean = path.split('?')[0].replace(/\/+$/, '') || '/';
  if (clean === '/') return { name: 'dashboard' };
  if (clean === '/new') return { name: 'new' };
  const details = clean.match(/^\/deployments\/([^/]+)$/);
  if (details) return { name: 'details', id: decodeURIComponent(details[1]) };
  return { name: 'notfound' };
}

export function navigateTo(href) {
  window.location.hash = href.replace(/^#/, '');
}
