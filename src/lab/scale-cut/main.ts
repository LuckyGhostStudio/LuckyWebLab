import './style.css'
import { island, sand } from './art'
import { distance, labels, shift, type Line, type Point } from './geometry'
import { backdrop, renderer, type Frame } from './render'
import { beachPoint } from './shore'
import { pose, separate, stroke, whole, type Piece } from './pieces'
import { loadMaterials, type Material } from './materials'

const container = document.querySelector<HTMLElement>('#scale-cut')!
const spark = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 0 Q22 18 40 20 Q22 22 20 40 Q18 22 0 20 Q18 18 20 0" fill="currentColor"/></svg>'

export function mount(root: HTMLElement, materials: Material[]) {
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
      <span id="keys" hidden>方向键旋转或平移切线，回车落刀，退出键取消。每幕可切两刀。切开后按数字键选择岛块放大。</span>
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
  const { draw, pick } = renderer(canvas, el<HTMLCanvasElement>('.closeup'), materials)
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const listeners = new AbortController()
  const options = { signal: listeners.signal }
  const state: Frame = { grain:false, pieces:[], open:1, extra:1, lift:0, flash:0 }
  const paint = () => draw(state)
  const percent = (n: number) => (n / 10).toFixed(1) + '%'
  const subject = () => state.grain ? '沙粒' : '小岛'
  let pointer: number | null = null
  let down: Point | undefined
  let selection: Piece | undefined
  let atShare = false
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
    el('.retry').textContent = state.grain ? '重切沙粒' : '重切整岛'
    el('.next').innerHTML = state.grain ? '回到小岛' : spark + '继续'
    if (sea.dataset.scene !== subject()) backdrop(sea, state.grain)
    sea.dataset.scene = subject()
    hint()
  }
  const pair = () => state.second?.splits[0].pair ?? state.pieces
  const four = () => state.second?.splits.length === 2
  function title() {
    if (state.journey) return
    let text = state.grain ? '约 0.4 毫米' : '约 1.2 千米'
    if (state.first) {
      if (state.grain) text = state.second ? '约 0.4 毫米' : '还能再划一刀'
      else text = state.second ? '点一块，放大沙滩' : '轻点放大，划过再切'
    }
    el('.size').textContent = text
  }
  function reveal(show: boolean) {
    el('.hint').hidden = show
    el('.score').hidden = !show
    el('.results').hidden = !show || four()
    highlight()
    root.classList.toggle('revealed', show)
    root.dataset.pieces = String(state.pieces.length)
    if (!show || !state.first) return
    title()
    if (four()) {
      el('.score p').textContent = '一刀穿过两块，切成了四块'
      return
    }
    const cut = state.second?.splits[0].cut ?? state.first
    const delta = Math.abs(cut.shares[0] - 500)
    const change = state.prior && Math.abs(state.prior.shares[0] - 500) - delta
    let message = delta ? '距平分差 ' + (delta / 10).toFixed(1) + ' 个百分点' : '正好平分！'
    if (state.second) message = '刚切的这块，' + message
    else if (delta && change === 0) message = '和上一刀一样接近平分'
    else if (delta && change) message = '偏差比上一刀' + (change > 0 ? '小' : '大') + '了 ' + (Math.abs(change) / 10).toFixed(1) + ' 个百分点'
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
    if (!state.first || el('.results').hidden) return
    const w = Math.max(...shares.map(o => o.offsetWidth)) / 2 + 3
    const h = shares[0].offsetHeight / 2 + 3
    const [a,b] = pair()
    const cut = state.second?.splits[0].cut ?? state.first
    const from = state.second ? state.second.line.from : cut.from
    const centers: [Point,Point] = [pose(a).project(a.center),pose(b).project(b.center)]
    const positions = labels({from,normal:cut.normal,centers},0,w/scale(),h/scale())
    shares.forEach((item,i) => place(item,positions[i]))
  }
  function highlight(piece?: Piece) {
    canvas.style.cursor = piece ? 'pointer' : ''
    shares.forEach((item,i) => item.classList.toggle('aimed',!!piece && piece === pair()[i]))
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
    down = selection = state.preview = undefined
    atShare = false
    angle = offset = 0
    root.classList.remove('aiming')
    if (state.first) reveal(true)
    else { title(); hint() }
    paint()
  }
  function reset(grain = false) {
    cancelAnimationFrame(animation)
    animation = 0
    state.grain = grain
    state.journey = state.first = state.second = state.prior = undefined
    state.open = state.extra = 1
    state.lift = state.flash = 0
    state.pieces = [whole(outline())]
    root.classList.remove('diving')
    reveal(false)
    scene()
    clearLine()
  }
  function retry() {
    if (!state.first || busy() || pointer !== null) return
    if (state.preview) clearLine()
    reveal(false)
    state.prior = state.first
    hint()
    animate(motion.matches ? 1 : 285,t => {
      state.open = state.extra = (1-t)**2
    },() => {
      state.first = state.second = undefined
      state.open = state.extra = 1
      state.pieces = [whole(outline())]
      root.dataset.pieces = '1'
      clearLine()
      canvas.focus({preventScroll:true})
    })
  }
  function next(piece?: Piece, aim?: Point) {
    if (!state.first || busy() || pointer !== null) return
    if (state.grain) { reset(); return }
    const chosen = piece ?? state.pieces.reduce((a,b) => a.area>=b.area ? a : b)
    const beach = beachPoint(chosen,aim && pose(chosen).local(aim))
    const reduced = motion.matches
    const journey = { piece:chosen, beach, t:0, reduced }
    state.journey = journey
    state.preview = undefined
    root.classList.remove('aiming')
    root.classList.add('diving')
    reveal(false)
    paint()
    animate(reduced ? 850 : 2850,t => {
      journey.t = t
      root.classList.toggle('grain', t > .6)
    },() => {
      reset(true)
      canvas.focus({preventScroll:true})
    })
  }
  function preview(line: Line) {
    const plan = stroke(state.pieces,line,Math.min(7,5/scale()),selection)
    const valid = !!plan.splits.length
    if (state.first) {
      root.classList.add('aiming')
      el('.size').textContent = plan.splits.length===2 ? '松手，同时切开两块' : valid ? '松手切开这一块' : '划过想切的那一块'
      highlight()
    } else if (!state.preview || !!state.preview.splits.length!==valid) {
      hint(valid ? '松手落刀' : '让线穿过整个' + subject())
    }
    state.preview = plan
    paint()
  }
  function release() {
    const plan = state.preview
    clearLine()
    if (!plan?.splits.length) {
      if (!state.first) hint('从一边划到另一边，再试一次')
      return
    }
    const extra = !!state.first
    const key = extra ? 'extra' : 'open'
    state.pieces = separate(state.pieces,plan)
    if (extra) state.second = plan
    else state.first = plan.splits[0].cut
    reveal(false)
    el('.hint').hidden = true
    state[key] = 0
    animate(motion.matches ? 1 : 505,t => {
      state[key] = 1-(1-t)**3
      state.lift = motion.matches || t===1 ? 0 : Math.sin(Math.PI*t)
      state.flash = motion.matches ? 0 : Math.max(0,1-t*1.1)
    },() => reveal(true))
  }
  function point(e: PointerEvent): Point {
    const rect = canvas.getBoundingClientRect()
    return [(e.clientX - rect.left) * 400 / rect.width - 200, (e.clientY - rect.top) * 400 / rect.height - 200]
  }
  function shareAt(target: EventTarget | null) {
    const index = shares.indexOf(target as HTMLButtonElement)
    if (index>=0) return pair()[index]
  }
  root.addEventListener('touchstart', e => {
    if (e.cancelable && !(e.target as Element).closest('button:not(.share)')) e.preventDefault()
  }, { ...options, passive: false })
  root.addEventListener('pointerdown', e => {
    if (busy() || pointer!==null || e.button!==0 || !e.isPrimary || (e.target as Element).closest('button:not(.share)')) return
    if (state.second && state.grain) return
    down = point(e)
    atShare = !!shareAt(e.target)
    if (state.first) selection = shareAt(e.target) ?? pick(state.pieces,down)
    pointer = e.pointerId
    root.setPointerCapture(pointer)
    if (!state.first) preview({from:down,to:down})
  },options)
  function drag(to: Point) {
    if (!down || state.second) return
    if (!state.first || state.preview || distance(down,to)*scale()>8) preview({from:down,to})
  }
  root.addEventListener('pointermove', e => {
    if (!busy() && state.first && !state.grain && e.pointerType==='mouse' && pointer===null) {
      highlight(shareAt(e.target) ?? pick(state.pieces,point(e)))
    }
    if (e.pointerId === pointer) drag(point(e))
  }, options)
  root.addEventListener('pointerup', e => {
    if (e.pointerId!==pointer || !down) return
    const to = point(e)
    drag(to)
    if (state.preview) { release(); return }
    const tap = distance(down,to)*scale()<=8
    const piece = selection, aim = atShare ? undefined : down
    clearLine()
    if (tap && piece && !state.grain) next(piece,aim)
  },options)
  for (const type of ['lostpointercapture', 'pointercancel'] as const) {
    root.addEventListener(type, e => { if (e.pointerId === pointer) clearLine() }, options)
  }
  window.addEventListener('blur', () => { if (pointer !== null) clearLine() }, options)
  canvas.addEventListener('keydown', e => {
    if (busy() || pointer !== null) return
    if (state.first && !state.grain && /^[1-4]$/.test(e.key)) {
      const piece = state.pieces[Number(e.key)-1]
      if (piece) next(piece)
      return
    }
    if (state.second) return
    if (e.key === 'Escape') { clearLine(); return }
    if (e.key === 'Enter' && state.preview) { release(); return }
    if (!e.key.startsWith('Arrow')) return
    e.preventDefault()
    const sign = e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 1
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') angle += sign * Math.PI / 60
    else offset = Math.min(135, Math.max(-135, offset + sign * 2))
    const center: Point = [-Math.sin(angle) * offset, Math.cos(angle) * offset]
    const dir: Point = [Math.cos(angle), Math.sin(angle)]
    preview({ from: shift(center, dir, -181), to: shift(center, dir, 181) })
    if (!state.first) hint(state.preview?.splits.length ? '按回车落刀' : '调整切线，穿过整个' + subject())
  }, options)
  el('.reset').addEventListener('click', () => reset())
  el('.retry').addEventListener('click', retry)
  el('.next').addEventListener('click', () => next())
  // Pointer gestures are owned by the surface. Preserve native keyboard clicks.
  shares.forEach((item,i) => item.addEventListener('click', e => {
    if (!e.detail && !state.grain) next(pair()[i])
  }))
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

let disposed = false
let unmount: (() => void) | undefined
if (import.meta.hot) import.meta.hot.dispose(() => { disposed = true; unmount?.() })
loadMaterials().then(materials => {
  if (!disposed) unmount = mount(container,materials)
})
