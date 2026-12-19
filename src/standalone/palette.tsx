import { createRoot } from 'react-dom/client'
import { Palette } from '../studio/Palette'
import '../studio/studio.css'

document.title = '图片取色器'
createRoot(document.getElementById('root')!).render(<main><Palette standalone/></main>)
