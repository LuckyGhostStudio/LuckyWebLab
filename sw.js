const version = "caa0982cef3d1077162e"
const files = {
  "index.html": "sha256-6TAZqZz4ALdmvGk231QgdEEUKSsShsLhbuU4C5Xm+dM=",
  "koi.html": "sha256-zZnc2W3+1IF5iZZDrlypY0Wh/cGapR/Bp/+QjdHM3dk=",
  "low-tide.html": "sha256-g6akGxsrmcVM5O7WmE9rExY9H34IeXG/aueRKjwRUno=",
  "assets/breeze-CCqzJ_td.webp": "sha256-6/6BWPObDhMc+9oFTlj76Eubbm/YINKvFZGGOSWTRIw=",
  "assets/catch-BL_ETyTc.webp": "sha256-WiQIKYBRFiEQulT/qsFIN8ddURLJOchso6jw2+QcQo0=",
  "assets/controls-Dm1j5dNY.webp": "sha256-djl2BjGb+jKl7G7voFXmGYjfK6+JLxwDR0hHFZq2fXY=",
  "assets/ending-D7kY0v0h.webp": "sha256-Tvcazo6ktZ9np+nUNvwXgZByf5klU/r4CVuxFw3TlOY=",
  "assets/girl-pW9hR_4N.webp": "sha256-4HM4Ul66hdGRnBXyt7IPGUbUyJqjcglXjL8/WhGm9Xc=",
  "assets/goods-CbCUGV7M.webp": "sha256-gwNZWvqhGJxiyPv4Coz4/NXYRpZLFF889LtfrtOHpVI=",
  "assets/gull-8-zaNjeb.webp": "sha256-kJAjDSpp/N875aus2ms0wO/ZQ6RB6bYmYi8Tc2LfH+A=",
  "assets/heading-CqX1oclm.woff2": "sha256-5dhkiURriASRDbuCi85nwFDbhlbO2pRxn8KLii3V6HA=",
  "assets/nunito-latin-wght-normal-BzFMHfZw.woff2": "sha256-ujREUeqyWyF6FlNjsZggSKXlgwoNrzZXeXOVWgTKx5M=",
  "assets/pier-CUhCDJNB.webp": "sha256-PzF2LO+U83cWEktmpsFxiHYCxWI4nwQa03TwM1eDKO0=",
  "assets/pond-z9QyCp86.webp": "sha256-U/k5skDkevlf3JOooeW2sCFwDk4HMV9eo0xgzb26U7A=",
  "assets/sections-YHoZUs9X.webp": "sha256-GOlzQRv9w6Yd1pIMaaXS0GFDPm3uXi4Mw/qVJx2zD7o=",
  "assets/shop-DAfgOyRi.webp": "sha256-d2RpUe/R+GDM6UQqcgnjNGhSaesLYjh8ov9EqFvG5nM=",
  "assets/signs-1mRdNVDT.webp": "sha256-J+I5qUQZeECwETU+BEU8WuGf0fv10Y0QBy0jLZB7I9E=",
  "assets/sky-wind-CXZmE2jS.webp": "sha256-I3GYBTOJhAK2BJq225HyA6ox++rM3QG1Kjcm6wrO7gY=",
  "assets/tickets-B1Bu6IjY.webp": "sha256-y3IatCkqM8OK2XBj9rWQBPfdOwFRxqULJXZajzSJmUs=",
  "assets/title-Cw6idfK-.webp": "sha256-lDdw9GTLvQeP9lKWt+RYI5HekFHVQVkDQRtkXRHebdo=",
  "assets/wind-Beq8EOUE.webp": "sha256-ReUz6hJOdCuGbyXFPKLAM+10mFn5hAyvy02IW7Nn34c="
}
const htmlRoutes = {}
// Only the migration build prepends version, files and htmlRoutes.
const home = self.registration.scope
const prefix = 'lucky-web-lab:studio:' + home + '|'
const cacheName = prefix + version
const index = new URL('index.html', home).href
const cacheURL = file => new URL(htmlRoutes[file] ?? file, home).href
const entry = cacheURL('index.html')
const filesByURL = new Map()
for (const file of Object.keys(files)) {
  if (file === 'index.html') continue
  // Both the copied .html address and the clean address use the same entry.
  filesByURL.set(cacheURL(file), file)
  if (htmlRoutes[file]) filesByURL.set(new URL(file, home).href, file)
}

self.addEventListener('install', event => {
  // An incomplete rollout (including a 200 HTML fallback in place of an image)
  // must not activate. Cache.addAll commits the entire batch atomically.
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName)
    const requests = Object.entries(files).map(([file, integrity]) =>
      new Request(cacheURL(file), {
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
  const installed = await caches.match(entry, { cacheName })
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
  const file = filesByURL.get(path)
  if (request.mode === 'navigate' && (path === home || path === index)) {
    event.respondWith(navigate())
  } else if (file && (!url.search || (request.mode === 'navigate' && file.endsWith('.html')))) {
    // Tracking parameters do not change the destination of a static share card.
    event.respondWith(caches.match(cacheURL(file), { cacheName }).then(hit => hit || fetch(request)))
  }
})
