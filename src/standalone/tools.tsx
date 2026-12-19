import '../studio/studio.css'
import { usePage } from '../studio/usePage'
import { createRoot } from 'react-dom/client'
import { ArrowLeft } from 'lucide-react'
import { Compare, Concepts, type Comparison } from './Compare'
import { reviewSamples } from './concepts'
import { Palette } from '../studio/Palette'

// Keep the comparison tool's artwork viewer and sample picker local.
const localPath = () => location.hash
function Viewer() {
  const { path: hash, visit, memory } = usePage<Comparison>(localPath)
  const [, page, item, id] = hash.split('/')
  if (page === 'arcade' && item === 'gold') return <Concepts key={visit} initial={id}/>
  if (page === 'tools') return <Palette key={visit} initial={item} standalone samples={reviewSamples}
    backLink={sample => sample === 'sky'
      ? <a className="text-link back" href="#/lab"><ArrowLeft/>画风对照镜</a>
      : <a className="text-link back" href={'#/arcade/gold/' + sample}><ArrowLeft/>返回画册</a>}/>
  return <Compare key={visit} initial={item} memory={memory}/>
}

document.title = '画风对照镜'
createRoot(document.getElementById('root')!).render(<main tabIndex={-1}><Viewer/></main>)
