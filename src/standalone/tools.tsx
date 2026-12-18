import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Compare, Concepts } from '../studio/Arcade'
import { Palette } from '../studio/Palette'
import '../studio/studio.css'

// Keep the comparison tool's artwork viewer and sample picker local.
function Viewer() {
  const [hash, update] = useState(location.hash)
  useEffect(() => {
    const sync = () => update(location.hash)
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [])
  const [, page, item, id] = hash.split('/')
  if (page === 'arcade' && item === 'gold') return <Concepts key={hash} initial={id} standalone/>
  if (page === 'tools') return <Palette key={hash} initial={item} standalone/>
  return <Compare key={hash} initial={item} standalone/>
}

const palette = import.meta.env.VITE_WORK === 'Palette'
document.title = palette ? '图片取色器' : '画风对照镜'
createRoot(document.getElementById('root')!).render(<main>
  {palette ? <Palette standalone/> : <Viewer/>}
</main>)
