// Only generated for the studio migration build. The build prepends version and files.
const home = self.registration.scope
const prefix = 'lucky-web-lab:studio:' + home + '|'
const cacheName = prefix + version
const index = new URL('index.html', home).href
const urls = new Set(Object.keys(files).map(file => new URL(file, home).href))

self.addEventListener('install', event => {
  // An incomplete rollout (including a 200 HTML fallback in place of an image)
  // must not activate. Cache.addAll commits the entire batch atomically.
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName)
    const requests = Object.entries(files).map(([file, integrity]) =>
      new Request(new URL(file, home), {
        integrity, cache: file.endsWith('.html') ? 'no-cache' : 'default', priority: 'low',
        credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'error',
      }))
    await cache.addAll(requests)
    await self.skipWaiting()
  })())
})

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    await self.clients.claim()
    // Keep the old gallery cache for rollback. Never purge other projects on the origin.
    for (const name of await caches.keys()) {
      if (name.startsWith(prefix) && name !== cacheName) await caches.delete(name)
    }
  })())
})

async function navigate() {
  // No attribution parameters or fragments in network requests or cache keys.
  // A restored gallery can take control again without forcing open tabs to reload.
  const installed = await caches.match(index, { cacheName })
  try {
    const response = await fetch(home, {
      cache: 'no-cache', credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'error',
      signal: AbortSignal.timeout(3500),
    })
    if (response.status === 200 && response.headers.get('content-type')?.includes('text/html')) {
      const html = await response.clone().text()
      if (html.includes('id="arriving"') && html.trimEnd().endsWith('</html>')) {
        // A newer studio must finish its own integrity-checked install first.
        // Legacy gallery rollbacks have no studio marker and are already standalone.
        if (installed && html.includes('name="studio-shell"')) return installed
        return response
      }
    }
  } catch { /* Use the last fully installed version. */ }
  return installed || Response.error()
}

self.addEventListener('fetch', event => {
  const request = event.request
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  const path = url.origin + url.pathname
  if (request.mode === 'navigate' && (path === home || path === index)) {
    event.respondWith(navigate())
  } else if (urls.has(path) && path !== index && !url.search) {
    event.respondWith(caches.match(path, { cacheName }).then(hit => hit || fetch(request)))
  }
})
