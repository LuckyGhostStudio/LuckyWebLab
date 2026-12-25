import './style.css'
import { type Run, width, height } from '../world.ts'
import { Ink, round, sin, cos } from './ink.ts'
import { machine, operator, ordnance } from './actors.ts'
import { harbor } from './harbor.ts'
import duskUrl from './assets/A1.webp'
import mistUrl from './assets/A2.webp'
import atlasUrl from './assets/breaker.webp'

const selectHash = (): 'A1' | 'A2' => (location.hash.toUpperCase() === '#A2' ? 'A2' : 'A1')
const loading = document.getElementById('loading')!
async function asset(url: string) {
  const art = new Image()
  art.src = url
  await art.decode()
  return art
}
const [dusk, mist, atlas] = await Promise.all([asset(duskUrl), asset(mistUrl), asset(atlasUrl)]).catch(
  (err) => {
    loading.innerHTML = '<a href="">港口装载失败，点此重试</a>'
    throw err
  },
)

export function makePainter(canvas: HTMLCanvasElement) {
  const cabinet = document.getElementById('cabinet')!
  const counter = document.getElementById('counter')!
  const buttons = document.querySelectorAll<HTMLButtonElement>('#looks button')
  const scale = matchMedia('(pointer: coarse), (max-width: 980px)').matches ? 2 : 3
  const styles = {
    A1: new Ink(canvas, 1),
    A2: new Ink(canvas, scale),
  }
  const backdrops = {
    A1: harbor(styles.A1, dusk),
    A2: harbor(styles.A2, mist),
  }
  let look = selectHash()
  let lastRun: Run | undefined,
    lastFrame = 0
  let then = 0,
    paints = 0
  const resetMeter = () => {
    then = paints = 0
    counter.textContent = ''
  }
  new MutationObserver(resetMeter).observe(cabinet, { attributeFilter: ['data-mode'] })
  function draw(run: Run, t: number) {
    const b = styles[look],
      c = b.c
    const title = cabinet.dataset.mode === 'start'
    c.setTransform(b.scale, 0, 0, b.scale, 0, 0)
    c.imageSmoothingEnabled = !b.px
    c.lineJoin = 'round'
    c.save()
    if (run.shake) c.translate(round(sin(t * 7) * run.shake * 0.45), round(cos(t * 2) * run.shake * 0.36))
    backdrops[look](run, t, title)
    b.at(-run.camera, 0)
    for (const e of run.bots)
      if (e.hp && e.x > run.camera - 28 && e.x < run.camera + width + 28) machine(b, e, t, atlas)
    operator(b, run.player, t)
    ordnance(b, run, t)
    b.end()
    c.restore()
  }
  function change(id: 'A1' | 'A2') {
    look = id
    cabinet.dataset.look = look
    for (const btn of buttons) btn.setAttribute('aria-pressed', String(btn.dataset.look === look))
    canvas.width = width * styles[look].scale
    canvas.height = height * styles[look].scale
    if (location.hash !== '#' + look) history.replaceState(null, '', '#' + look)
    if (lastRun) draw(lastRun, lastFrame)
    resetMeter()
  }
  for (const btn of buttons)
    btn.onclick = () => {
      btn.blur()
      change(btn.dataset.look === 'A1' ? 'A1' : 'A2')
    }
  window.addEventListener('hashchange', () => change(selectHash()))
  window.addEventListener('keydown', (e) => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
    if (e.code === 'KeyQ') change(look === 'A1' ? 'A2' : 'A1')
    if (e.code === 'Digit1') change('A1')
    if (e.code === 'Digit2') change('A2')
  })
  change(look)
  loading.remove()
  return (run: Run, t: number) => {
    draw(run, t)
    if (cabinet.dataset.mode === 'playing') {
      const now = performance.now()
      if (!then || run !== lastRun || now - then > 2000) {
        then = now
        paints = 0
        counter.textContent = ''
      } else {
        paints++
        if (now - then >= 1000) {
          counter.textContent = round((paints * 1000) / (now - then)) + ' FPS'
          then = now
          paints = 0
        }
      }
    } else then = paints = 0
    lastRun = run
    lastFrame = t
  }
}
