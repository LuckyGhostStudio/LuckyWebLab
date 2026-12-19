import { createRoot } from 'react-dom/client'
import Studio from './Studio'

createRoot(document.getElementById('root')!).render(<Studio/>)

// The migration build alone owns the former gallery's scope. Never interrupt a round.
if (import.meta.env.STUDIO_RELEASE && 'serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).catch(() => {
      // The inline studio still runs when the browser disallows offline storage.
    })
  }, { once: true })
}
