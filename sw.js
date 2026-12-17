// Only cache the static gallery document. Share parameters and hash routes are
// interpreted by the page, so they never need separate copies in Cache Storage.
const home = self.registration.scope
const index = new URL('index.html', home).href
const cacheName = 'lucky-web-lab:gallery:' + home

async function loadGallery(cacheMode) {
  const page = await fetch(home, {
    cache: cacheMode, credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'error',
  })
  if (page.status !== 200 || !page.headers.get('content-type')?.includes('text/html')) {
    throw new Error('Gallery unavailable')
  }
  // A connection can drop after the headers arrive. Keep the last complete page.
  const html = await page.clone().text()
  if (!html.includes('id="arriving"') || !html.trimEnd().endsWith('</html>')) {
    throw new Error('Incomplete gallery')
  }
  return page
}

async function save(page) {
  const cache = await caches.open(cacheName)
  await cache.put(home, page)
}

self.addEventListener('install', event => {
  // Reuse the browser's HTTP cache after the first visit when possible.
  event.waitUntil(loadGallery('force-cache').then(save).then(() => self.skipWaiting()))
})
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()))

self.addEventListener('fetch', event => {
  const request = event.request
  if (request.method !== 'GET' || request.mode !== 'navigate') return
  const url = new URL(request.url)
  const path = url.origin + url.pathname
  if (path !== home && path !== index) return

  const network = loadGallery('no-cache')
  // Keep refreshing in the background even if the cached page wins the race.
  event.waitUntil(network.then(page => save(page.clone())).catch(() => {}))
  const saved = caches.match(home, { cacheName }).catch(() => undefined)
  const timeout = new Promise(resolve => setTimeout(resolve, 2500))
  event.respondWith(Promise.race([network, timeout]).catch(() => undefined)
    .then(async page => page || await saved || network))
})
