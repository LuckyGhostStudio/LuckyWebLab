import { usePage } from '../studio/usePage'
import { createRoot } from 'react-dom/client'
import { Compare, Concepts } from '../studio/Arcade'
import { Palette } from '../studio/Palette'
import '../studio/studio.css'

// Keep the comparison tool's artwork viewer and sample picker local.
const localPath = () => location.hash
function Viewer() {
  const { path: hash, visit, comparison } = usePage(localPath)
  const [, page, item, id] = hash.split('/')
  if (page === 'arcade' && item === 'gold') return <Concepts key={visit} initial={id} standalone/>
  if (page === 'tools') return <Palette key={visit} initial={item} standalone/>
  return <Compare key={visit} initial={item} standalone memory={comparison}/>
}

const palette = import.meta.env.VITE_WORK === 'Palette'
document.title = palette ? '图片取色器' : '画风对照镜'
createRoot(document.getElementById('root')!).render(<main tabIndex={-1}>
  {palette ? <Palette standalone/> : <Viewer/>}
</main>)
