import { useLayoutEffect, useRef, useState } from 'react'

function page<T>(path: string, visit = 0) {
  return { path, visit, top: 0, focus: '', memory: { current: null as T | null } }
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
      const link = document.activeElement?.closest('main a, main button[id]')
      visits.set(keyFor(active.visit), { ...active, top: window.scrollY, focus: link?.getAttribute('href') ?? link?.id ?? '' })
      const previous = visits.get(history.state?.studioVisit)
      // The viewer and picker may replace their sample ID without a hashchange.
      const path = readPath()
      active = previous ? { ...previous, path } : page<T>(path, visits.size)
      if (!previous) remember()
      setCurrent(active)
    }
    window.addEventListener('hashchange', navigate)
    return () => {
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
    const link = current.focus && Array.from(main?.querySelectorAll<HTMLElement>('a, button[id]') ?? [])
      .find(item => (item.getAttribute('href') ?? item.id) === current.focus)
    const target = link || main
    target?.focus({ preventScroll: true })
    window.scrollTo(0, current.top)
  }, [current])
  return current
}
