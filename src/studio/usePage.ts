import { useLayoutEffect, useRef, useState } from 'react'

export type Comparison = { pair: number[]; split: number; mode: 'slide' | 'pair' | 'all' }

function page(path: string, visit = 0) {
  return { path, visit, top: 0, focus: '', comparison: { current: null as Comparison | null } }
}

// Only the entry key is stored in browser history. Keep each visit's position
// and drawing comparison in this tab, independent of the URL and other visits.
export function usePage(readPath: () => string) {
  const [current, setCurrent] = useState(() => page(readPath()))
  const initial = useRef(true)
  useLayoutEffect(() => {
    const restoration = history.scrollRestoration
    history.scrollRestoration = 'manual'
    const visits = new Map<string, ReturnType<typeof page>>()
    let active = current
    const keyFor = (visit: number) => performance.timeOrigin + ':' + visit
    function remember() {
      const key = keyFor(active.visit)
      history.replaceState({ ...history.state, studioVisit: key }, '')
      visits.set(key, active)
    }
    remember()
    function navigate() {
      const link = document.activeElement?.closest('main a')
      visits.set(keyFor(active.visit), { ...active, top: window.scrollY, focus: link?.getAttribute('href') ?? '' })
      const previous = visits.get(history.state?.studioVisit)
      // The viewer and picker may replace their sample ID without a hashchange.
      const path = readPath()
      active = previous ? { ...previous, path } : page(path, visits.size)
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
    const link = current.focus && Array.from(main?.querySelectorAll('a') ?? [])
      .find(item => item.getAttribute('href') === current.focus)
    const target = link || main
    target?.focus({ preventScroll: true })
    window.scrollTo(0, current.top)
  }, [current])
  return current
}
