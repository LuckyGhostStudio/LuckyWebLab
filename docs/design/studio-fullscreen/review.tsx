// A ships in the studio. Keep the B comparison in this entry only.
import { createRoot } from 'react-dom/client'
import Studio from '../../../src/studio/Studio'
import './review.css'

document.documentElement.dataset.mat = new URLSearchParams(location.search).get('mat') === 'B' ? 'paper' : 'night'

createRoot(document.getElementById('root')!).render(<Studio/>)
