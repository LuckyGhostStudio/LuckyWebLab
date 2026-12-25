import { useEffect, useLayoutEffect, useState } from 'react'

const modes = [
  ['system', '跟随系统'], ['light', '浅色'], ['dark', '暗色'],
] as const
type Mode = typeof modes[number][0]
const storageKey = 'luckyweblab.studio.appearance'
const system = matchMedia('(prefers-color-scheme: dark)')

function preference(): Mode {
  try {
    const value = localStorage.getItem(storageKey)
    if (value === 'dark' || value === 'light') return value
  } catch { /* Storage may be unavailable in embedded browsers. */ }
  return 'system'
}

export function useAppearance() {
  const [mode, setMode] = useState(preference)
  const [systemDark, setSystemDark] = useState(system.matches)
  const dark = mode === 'system' ? systemDark : mode === 'dark'

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#161f34' : '#fffcf3')
  }, [dark])

  useEffect(() => {
    const sync = () => setSystemDark(system.matches)
    const restore = (event: StorageEvent) => {
      if (event.key === storageKey || event.key === null) setMode(preference())
    }
    sync()
    system.addEventListener('change', sync)
    window.addEventListener('storage', restore)
    return () => {
      system.removeEventListener('change', sync)
      window.removeEventListener('storage', restore)
    }
  }, [])

  function choose(value: Mode) {
    setMode(value)
    try {
      if (value === 'system') localStorage.removeItem(storageKey)
      else localStorage.setItem(storageKey, value)
    } catch { /* Keep the current choice in memory. */ }
  }
  return { mode, dark, choose }
}

export type Appearance = ReturnType<typeof useAppearance>

export function ThemeOptions({ appearance, id }: { appearance: Appearance; id?: string }) {
  return <div className="looks" role="group" aria-label="网站外观" id={id}>
    <strong>网站外观</strong>
    <div>{modes.map(([value, title]) =>
      <button key={value} aria-pressed={appearance.mode === value}
        onClick={() => appearance.choose(value)}>{title}</button>
    )}</div>
  </div>
}
