// Isolated adapter for the private design review. No candidate controls
// or preview flags in the visitor build. Both examples run the real Studio.
import { useLayoutEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { createRoot } from 'react-dom/client'
import Studio from '../../../src/studio/Studio'
import { WorkScreen } from '../../../src/studio/WorkScreen'
import './review.css'

document.documentElement.dataset.mat = new URLSearchParams(location.search).get('mat') === 'B' ? 'paper' : 'night'

function Trial() {
  const [stage, setStage] = useState<HTMLElement | null>(null)
  useLayoutEffect(() => {
    const main = document.querySelector('main')!
    const update = () => setStage(main.querySelector<HTMLElement>('.arcade-play, .pond-preview'))
    update()
    const changes = new MutationObserver(update)
    changes.observe(main, { childList: true })
    return () => changes.disconnect()
  }, [])
  if (!stage) return null
  const fixed = stage.matches('.arcade-play')
  const slot = stage.querySelector(fixed ? '.arcade-trail' : '.preview-controls > div:last-child')
  const surface = stage.querySelector<HTMLElement>(fixed ? '.tide-board' : 'iframe')
  if (!slot || !surface) return null
  return createPortal(<WorkScreen stage={stage} surface={surface} ratio={fixed ? 4 / 3 : undefined}
    back={fixed ? { href: '#/arcade', label: '游戏厅' } : { href: '#/', label: '首页' }}/>, slot)
}

createRoot(document.getElementById('root')!).render(<><Studio/><Trial/></>)
