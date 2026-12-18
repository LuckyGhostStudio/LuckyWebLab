import { Suspense, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Volume2, VolumeX } from 'lucide-react'
import { labs } from '../catalog'
import { read, setSound } from '../shared'
import '../style.css'

const id = (import.meta.env.VITE_WORK ?? 'Orbit').toLowerCase()
const lab = labs.find(item => item.id === id)
if (!lab) throw new Error('Unknown archive work ' + id)
const Work = lab.component
const title = lab.title
document.title = title

function Standalone() {
  const [sound, change] = useState(() => read('sound', true))
  const [hash, update] = useState(location.hash)
  useEffect(() => {
    const sync = () => update(location.hash)
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [])
  return <main className="wrap detail">
    <div className="lab-bar">
      <h1>{title}</h1>
      {id !== 'light' && id !== 'pixels' && <button className="button compact" aria-label={sound ? '静音' : '开启声音'} onClick={() => {
        setSound(!sound)
        change(!sound)
      }}>{sound ? <Volume2/> : <VolumeX/>}</button>}
    </div>
    <Suspense><Work key={hash} sound={sound}/></Suspense>
  </main>
}

createRoot(document.getElementById('root')!).render(<Standalone/>)
