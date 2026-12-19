import { useLayoutEffect, useRef, useState } from 'react'

type Focus = { key: string; index: number }

function page<T>(path: string, visit = 0) {
  return { path, visit, top: 0, focus: null as Focus | null, memory: { current: null as T | null } }
}

// A featured card and a section link can have the same destination.
function matchingLinks(key: string) {
  return Array.from(document.querySelectorAll<HTMLElement>('main a[href], main button[id]'))
    .filter(item => (item.getAttribute('href') ?? item.id) === key)
}

function activeLink() {
  const link = document.activeElement?.closest<HTMLElement>('main a[href], main button[id]')
  if (!link) return null
  const key = link.getAttribute('href') ?? link.id
  return { key, index: matchingLinks(key).indexOf(link) }
}

// A late image can make the document too short for the saved offset on the first render.
function restoreScroll(top: number) {
  window.scrollTo(0, top)
  if (window.scrollY >= top - 1 || !window.ResizeObserver) return
  const input = new AbortController()
  const observer = new ResizeObserver(() => {
    window.scrollTo(0, top)
    if (window.scrollY >= top - 1) stop()
  })
  function stop() {
    observer.disconnect()
    input.abort()
  }
  for (const event of ['pointerdown', 'wheel', 'keydown', 'touchstart']) {
    window.addEventListener(event, stop, { signal: input.signal, passive: true, capture: true })
  }
  observer.observe(document.body)
  return stop
}

// Only the entry key is stored in browser history. Keep each visit's position
// and optional work state in this tab, independent of the URL and other visits.
export function usePage<T = never>(readPath: () => string) {
  const [current, setCurrent] = useState(() => page<T>(readPath()))
  const initial = useRef(true)
  useLayoutEffect(() => {
    const restoration = history.scrollRestoration
    history.scrollRestoration = 'manual'
    const visits = new Map<string, ReturnType<typeof page<T>>>()
    let active = current
    const keyFor = (visit: number) => performance.timeOrigin + ':' + visit
    function remember() {
      const key = keyFor(active.visit)
      history.replaceState({ ...history.state, studioVisit: key }, '')
      visits.set(key, active)
    }
    remember()
    function navigate() {
      // Same-fragment history entries can send only popstate. For a regular
      // fragment change, process the popstate/hashchange pair just once.
      if (history.state?.studioVisit === keyFor(active.visit)) return
      visits.set(keyFor(active.visit), { ...active, top: window.scrollY, focus: activeLink() })
      const previous = visits.get(history.state?.studioVisit)
      // The viewer and picker may replace their sample ID without a hashchange.
      const path = readPath()
      active = previous ? { ...previous, path } : page<T>(path, visits.size)
      if (!previous) remember()
      setCurrent(active)
    }
    window.addEventListener('popstate', navigate)
    window.addEventListener('hashchange', navigate)
    return () => {
      window.removeEventListener('popstate', navigate)
      window.removeEventListener('hashchange', navigate)
      history.scrollRestoration = restoration
    }
  }, [readPath])

  useLayoutEffect(() => {
    if (initial.current) {
      initial.current = false
      return
    }
    const main = document.querySelector('main')
    const { focus } = current
    const link = focus && matchingLinks(focus.key)[focus.index]
    const target = link || main
    target?.focus({ preventScroll: true })
    return restoreScroll(current.top)
  }, [current])
  return current
}
