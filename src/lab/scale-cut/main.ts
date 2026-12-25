import './style.css'
import { island, sand } from './art'
import { distance, labels, shift, slice, type Line, type Point } from './geometry'
import { backdrop, renderer, type Frame } from './render'
import { beachPoint, gap, hitIsland } from './shore'

const container = document.querySelector<HTMLElement>('#scale-cut')!
const spark = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 0 Q22 18 40 20 Q22 22 20 40 Q18 22 0 20 Q18 18 20 0" fill="currentColor"/></svg>'

export function mount(root: HTMLElement) {
  root.innerHTML = `
    <canvas class="sea" aria-hidden="true"></canvas>
    <canvas class="closeup" aria-hidden="true"></canvas>
    <header>
      <div class="brand"><svg viewBox="0 0 40 40" aria-hidden="true">
        <path d="M5 29A17 17 0 0 1 28 5ZM35 11A17 17 0 0 1 12 35Z" fill="currentColor"/>
        <path d="M2 38 38 2" stroke="currentColor" stroke-width="1.8"/></svg>一刀两半</div>
      <nav aria-label="画面控制">
        <button class="reset" title="从小岛重新开始" aria-label="从小岛重新开始">
          <svg viewBox="0 0 24 24"><path d="M3 4v6h6M4 10a8.5 8.5 0 1 1 1 7"/></svg>
        </button>
        <button class="full" title="全屏" aria-label="全屏">
          <svg viewBox="0 0 24 24"><path d="M3 9V4h5m8 0h5v5m0 6v5h-5m-8 0H3v-5"/></svg>
        </button>
      </nav>
    </header>
    <div class="subject" aria-live="polite">
      <h1></h1><div class="size"></div>
    </div>
    <div class="field">
      <canvas class="dial" tabindex="0" aria-describedby="keys"></canvas>
      <span id="keys" hidden>方向键旋转或平移切线，回车落刀，退出键取消。</span>
      <div class="results" hidden><button class="share"></button><button class="share"></button></div>
    </div>
    <footer>
      <div class="hint" role="status">
        <svg viewBox="0 0 44 30" aria-hidden="true"><circle cx="6" cy="24" r="4"/><path d="M10 22 34 8"/><circle cx="38" cy="6" r="4"/></svg>
        <strong></strong><p></p>
      </div>
      <div class="score" hidden>
        <p role="status"></p>
        <div class="actions"><button class="retry">再切一次</button><button class="next"></button></div>
      </div>
    </footer>`
  const el = <E extends HTMLElement = HTMLElement>(selector: string) => root.querySelector<E>(selector)!
  const canvas = el<HTMLCanvasElement>('.dial')
  const sea = el<HTMLCanvasElement>('.sea')
  const field = el('.field')
  const shares = Array.from(root.querySelectorAll<HTMLButtonElement>('.share'))
  const draw = renderer(canvas, el<HTMLCanvasElement>('.closeup'))
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const listeners = new AbortController()
  const options = { signal: listeners.signal }
  const state: Frame = { grain: false, valid: false, splitAmount: 0 }
  const paint = () => draw(state)
  const percent = (n: number) => (n / 10).toFixed(1) + '%'
  const subject = () => state.grain ? '沙粒' : '小岛'
  let pointer: number | null = null
  let selection: ReturnType<typeof hitIsland>
  let animation = 0
  let angle = 0, offset = 0
  const busy = () => animation !== 0
  const outline = () => state.grain ? sand : island
  const scale = () => canvas.getBoundingClientRect().width / 400
  function place(item: HTMLElement, [x, y]: Point) {
    item.style.left = 50 + x / 4 + '%'
    item.style.top = 50 + y / 4 + '%'
  }
  function hint(message?: string) {
    const previous = state.prior?.shares
    el('.hint strong').textContent = message || (previous ? '沿着虚线，调整这一刀' : '划过' + subject() + '，试着平分它')
    el('.hint p').textContent = previous
      ? '上一刀　' + previous.map(percent).join('  /  ')
      : state.grain ? '刚才海滩上的那一点光' : '按住拖动，松手落刀'
  }
  function scene() {
    root.classList.toggle('grain', state.grain)
    el('h1').textContent = state.grain ? '一粒沙' : '一座小岛'
    canvas.setAttribute('aria-label', '划过' + subject() + '，试着平分它')
    el('.next').innerHTML = state.grain ? '回到小岛' : spark + '继续'
    if (sea.dataset.scene !== subject()) backdrop(sea, state.grain)
    sea.dataset.scene = subject()
    hint()
  }
  function reveal(show: boolean) {
    el('.hint').hidden = show
    el('.score').hidden = el('.results').hidden = !show
    if (!state.journey) {
      el('.size').textContent = state.grain ? '约 0.4 毫米' : show ? '选一半，放大沙滩' : '约 1.2 千米'
    }
    highlight()
    root.classList.toggle('revealed', show)
    if (!show || !state.cut) return
    const cut = state.cut
    const delta = Math.abs(cut.shares[0] - 500)
    const change = state.prior && Math.abs(state.prior.shares[0] - 500) - delta
    let message = '距平分差 ' + (delta / 10).toFixed(1) + ' 个百分点'
    if (!delta) message = '正好平分！'
    else if (change === 0) message = '和上一刀一样接近平分'
    else if (change) message = '偏差比上一刀' + (change > 0 ? '小' : '大') + '了 ' + (Math.abs(change) / 10).toFixed(1) + ' 个百分点'
    el('.score p').textContent = message
    shares.forEach((item, i) => {
      const value = percent(cut.shares[i])
      item.textContent = value
      item.disabled = state.grain
      item.setAttribute('aria-label', state.grain ? value : '放大占 ' + value + ' 这边的沙滩')
    })
    positionResults()
  }
  function positionResults() {
    if (!state.cut || el('.results').hidden) return
    const w = Math.max(...shares.map(o => o.offsetWidth)) / 2 + 3
    const h = shares[0].offsetHeight / 2 + 3
    const positions = labels(state.cut, gap, w / scale(), h / scale())
    shares.forEach((item, i) => place(item, positions[i]))
  }
  function highlight(side?: number) {
    canvas.style.cursor = side ? 'pointer' : ''
    shares[0].classList.toggle('aimed', side === -1)
    shares[1].classList.toggle('aimed', side === 1)
  }
  function animate(duration: number, step: (t: number) => void, done: () => void) {
    const start = performance.now()
    const frame = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - start) / duration))
      step(t)
      paint()
      if (t < 1) animation = requestAnimationFrame(frame)
      else { animation = 0; done() }
    }
    animation = requestAnimationFrame(frame)
  }
  function clearLine() {
    if (pointer !== null && root.hasPointerCapture(pointer)) root.releasePointerCapture(pointer)
    pointer = null
    selection = undefined
    state.line = undefined
    angle = offset = 0
    if (!state.cut) hint()
    paint()
  }
  function reset(grain = false) {
    cancelAnimationFrame(animation)
    animation = 0
    state.grain = grain
    state.journey = state.cut = state.prior = undefined
    state.splitAmount = 0
    root.classList.remove('diving')
    reveal(false)
    scene()
    clearLine()
  }
  function retry() {
    if (!state.cut || busy() || pointer !== null) return
    reveal(false)
    state.prior = state.cut
    hint()
    animate(motion.matches ? 1 : 245, t => { state.splitAmount = (1 - t) ** 2 }, () => {
      state.cut = undefined
      clearLine()
      canvas.focus({ preventScroll: true })
    })
  }
  function next(side?: number, aim?: Point) {
    if (!state.cut || busy() || pointer !== null) return
    if (state.grain) { reset(); return }
    const chosen = side ?? (state.cut.shares[0] >= 500 ? -1 : 1)
    const beach = beachPoint(state.cut, chosen, aim)
    const reduced = motion.matches
    const journey = { side: chosen, beach, t: 0, reduced }
    state.journey = journey
    root.classList.add('diving')
    reveal(false)
    paint()
    animate(reduced ? 850 : 2850, t => {
      journey.t = t
      root.classList.toggle('grain', t > .6)
    }, () => {
      reset(true)
      canvas.focus({ preventScroll: true })
    })
  }
  function canSlice(line: Line) {
    return distance(line.from, line.to) > 18 ? slice(outline(), line, Math.min(7, 5 / scale())) : null
  }
  function preview(line: Line) {
    const valid = Boolean(canSlice(line))
    if (!state.line || state.valid !== valid) hint(valid ? '松手落刀' : '让线穿过整个' + subject())
    state.line = line
    state.valid = valid
    paint()
  }
  function release() {
    const cut = state.line && canSlice(state.line)
    clearLine()
    if (!cut) {
      hint('从一边划到另一边，再试一次')
      return
    }
    el('.hint').hidden = true
    state.cut = cut
    animate(motion.matches ? 1 : 335, t => { state.splitAmount = 1 - (1 - t) ** 3 }, () => reveal(true))
  }
  function point(e: PointerEvent): Point {
    const rect = canvas.getBoundingClientRect()
    return [(e.clientX - rect.left) * 400 / rect.width - 200, (e.clientY - rect.top) * 400 / rect.height - 200]
  }
  // Only the play surface owns swipe gestures. Suppress emulated mouse/fling
  // handling so the first tap on a freshly revealed button is delivered.
  root.addEventListener('touchstart', e => {
    if (e.cancelable && !(e.target as Element).closest('button')) e.preventDefault()
  }, { ...options, passive: false })
  root.addEventListener('pointerdown', e => {
    if (busy() || pointer !== null || e.button !== 0 || !e.isPrimary || (e.target as Element).closest('button')) return
    const from = point(e)
    if (state.cut) {
      if (state.grain) return
      selection = hitIsland(state.cut, from)
      if (!selection) return
    }
    pointer = e.pointerId
    root.setPointerCapture(pointer)
    if (!state.cut) preview({ from, to: from })
  }, options)
  root.addEventListener('pointermove', e => {
    if (!busy() && state.cut && !state.grain && e.pointerType === 'mouse') {
      highlight(hitIsland(state.cut, point(e))?.side)
    }
    if (e.pointerId === pointer && state.line) preview({ from: state.line.from, to: point(e) })
  }, options)
  root.addEventListener('pointerup', e => {
    if (e.pointerId !== pointer) return
    if (selection && state.cut) {
      const up = hitIsland(state.cut, point(e))
      const down = selection
      clearLine()
      if (up?.side === down.side) next(down.side, down.point)
    } else if (state.line) {
      state.line.to = point(e)
      release()
    }
  }, options)
  for (const type of ['lostpointercapture', 'pointercancel'] as const) {
    root.addEventListener(type, e => { if (e.pointerId === pointer) clearLine() }, options)
  }
  window.addEventListener('blur', () => { if (pointer !== null) clearLine() }, options)
  canvas.addEventListener('keydown', e => {
    if (busy() || state.cut || pointer !== null) return
    if (e.key === 'Escape') { clearLine(); return }
    if (e.key === 'Enter' && state.line) { release(); return }
    if (!e.key.startsWith('Arrow')) return
    e.preventDefault()
    const sign = e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 1
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') angle += sign * Math.PI / 60
    else offset = Math.min(135, Math.max(-135, offset + sign * 2))
    const center: Point = [-Math.sin(angle) * offset, Math.cos(angle) * offset]
    const dir: Point = [Math.cos(angle), Math.sin(angle)]
    preview({ from: shift(center, dir, -181), to: shift(center, dir, 181) })
    hint(state.valid ? '按回车落刀' : '调整切线，穿过整个' + subject())
  }, options)
  el('.reset').addEventListener('click', () => reset())
  el('.retry').addEventListener('click', retry)
  el('.next').addEventListener('click', () => next())
  shares.forEach((item, i) => item.addEventListener('click', () => next(i ? 1 : -1)))
  const full = el<HTMLButtonElement>('.full')
  full.hidden = !document.fullscreenEnabled
  full.addEventListener('click', async () => {
    try {
      if (document.fullscreenElement === root) await document.exitFullscreen()
      else await root.requestFullscreen()
    } catch { full.hidden = true }
  })
  document.addEventListener('fullscreenchange', () => {
    const active = document.fullscreenElement === root
    full.title = active ? '退出全屏' : '全屏'
    full.setAttribute('aria-label', full.title)
    full.querySelector('path')!.setAttribute('d', active ? 'M3 9h5V4m8 0v5h5m0 6h-5v5m-8 0v-5H3' : 'M3 9V4h5m8 0h5v5m0 6v5h-5m-8 0H3v-5')
  }, options)
  const observer = new ResizeObserver(() => {
    if (pointer !== null) clearLine()
    if (sea.width !== Math.floor(sea.clientWidth * 1.5) || sea.height !== Math.floor(sea.clientHeight * 1.5)) backdrop(sea, state.grain)
    positionResults()
    paint()
  })
  observer.observe(root)
  observer.observe(field)
  reset()
  return () => {
    cancelAnimationFrame(animation)
    listeners.abort()
    observer.disconnect()
    root.replaceChildren()
  }
}

const unmount = mount(container)
if (import.meta.hot) import.meta.hot.dispose(unmount)
