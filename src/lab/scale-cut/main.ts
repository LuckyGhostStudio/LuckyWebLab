import './style.css'
import { distance, labels, shift, type Line, type Point } from './geometry'
import type { Frame, renderer as terrain } from './render'
import { effects } from './sound'
import { pose, separate, stroke, whole, type Piece } from './pieces'
import { inspection } from './view'

const container = document.querySelector<HTMLElement>('#scale-cut')!
const spark = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 0 Q22 18 40 20 Q22 22 20 40 Q18 22 0 20 Q18 18 20 0" fill="currentColor"/></svg>'

type Stage = {
  id: Frame['kind']
  title: string
  subject: string
  size: string
  origin?: string
  outline: Point[]
  retry?: string
  locate?: (piece:Piece, aim?:Point, avoid?:Point[])=>{point:Point, mineral:boolean}
}
export type Chapter = {
  space: boolean
  stages: Stage[]
  backdrop: (canvas:HTMLCanvasElement, second:boolean,kind:Frame['kind'])=>void
  renderer: (canvas:HTMLCanvasElement, surface:HTMLCanvasElement)=>ReturnType<typeof terrain>
}

export function launch(chapter:Promise<Chapter[]>) {
  let disposed = false
  let unmount: (()=>void) | undefined
  if (import.meta.hot) import.meta.hot.dispose(()=>{ disposed=true; unmount?.() })
  chapter.then(data=>{ if (!disposed) unmount=mount(container,data) })
}

export function mount(root:HTMLElement, chapters:Chapter[]) {
  const sequence=chapters.flatMap(chapter=>chapter.stages.map(stage=>({chapter,stage})))
  const home=chapters[0].space ? '宇宙' : '小岛'
  let index=0
  const current=()=>sequence[index].stage
  const atEnd=()=>index===sequence.length-1
  root.innerHTML = `
    <canvas class="sea" aria-hidden="true"></canvas>
    <canvas class="closeup" aria-hidden="true"></canvas>
    <header>
      <div class="brand"><svg viewBox="0 0 40 40" aria-hidden="true">
        <path d="M5 29A17 17 0 0 1 28 5ZM35 11A17 17 0 0 1 12 35Z" fill="currentColor"/>
        <path d="M2 38 38 2" stroke="currentColor" stroke-width="1.8"/></svg>一刀两半</div>
      <nav aria-label="画面控制">
        <button class="fit" hidden title="还原视图，保留切痕" aria-label="还原视图，保留切痕">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5"/><circle cx="12" cy="12" r="3"/></svg>
          <span></span>
        </button>
        <button class="sound" aria-label="切割音效" aria-pressed="true">
          <svg viewBox="0 0 24 24"><path d="M3 9h4l5-4v14l-5-4H3z"/><path class="waves" d="M16 8a6 6 0 0 1 0 8M19 5a10 10 0 0 1 0 14"/></svg>
        </button>
        <button class="reset" title="从${home}重新开始" aria-label="从${home}重新开始">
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
      <span id="keys" hidden>方向键旋转或平移切线，回车落刀，退出键取消。可连续划过碎块。切开后按数字键选择前九块，也可用左右方括号切换碎块，回车放大。</span>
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
  const surface=el<HTMLCanvasElement>('.closeup')
  const renderers=new Map<Chapter,ReturnType<typeof terrain>>()
  function active() {
    const {chapter}=sequence[index]
    if(!renderers.has(chapter))renderers.set(chapter,chapter.renderer(canvas,surface))
    return renderers.get(chapter)!
  }
  const pick=(parts:Piece[],p:Point)=>active().pick(parts,p)
  const height=(p:Point)=>active().height(p)
  const backdrop=()=>sequence[index].chapter.backdrop(sea,state.kind==='galaxy'||state.kind==='grain',state.kind)
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const listeners = new AbortController()
  const options = { signal: listeners.signal }
  // Programmatic focus on arrival should only show a ring after keyboard input.
  root.addEventListener('keydown',()=>root.classList.remove('pointer-input'),options)
  root.addEventListener('pointerdown',()=>root.classList.add('pointer-input'),options)
  const state: Frame = { kind:current().id, pieces:[], open:1, progress:1, lift:0, flash:0 }
  const paint = () => active().draw(state)
  const percent = (n: number) => (n / 10).toFixed(1) + '%'
  const subject = () => current().subject
  const sound = effects()
  const audio = el<HTMLButtonElement>('.sound')
  function soundState() {
    audio.hidden = !window.AudioContext
    audio.title = sound.enabled ? '关闭音效' : '开启音效'
    audio.setAttribute('aria-pressed',String(sound.enabled))
    el('.waves').setAttribute('d',sound.enabled
      ? 'M16 8a6 6 0 0 1 0 8M19 5a10 10 0 0 1 0 14' : 'M16 9l6 6m0-6-6 6')
  }
  audio.addEventListener('click',()=>{ sound.toggle(); soundState() },options)
  soundState()
  let mineral = false, fromIsland=false
  let labelsUntil = 0, hideLabels = 0, lastRelease = -Infinity
  let cutting = false
  let pointer: number | null = null
  let down: Point | undefined
  let selection: Piece | undefined
  let atShare = false
  let animation = 0
  let angle = 0, offset = 0
  const busy = () => animation !== 0
  const outline = () => current().outline
  const scale = () => canvas.getBoundingClientRect().width / 400
  const view=inspection(root,canvas,el('.fit'),motion,()=>{
    if(pointer!==null || (busy() && !cutting))return false
    finishCut()
    return true
  },positionResults,paint,listeners.signal)
  function place(item: HTMLElement, [x, y]: Point) {
    item.style.left = 50 + x / 4 + '%'
    item.style.top = 50 + y / 4 + '%'
  }
  function hint(message?: string) {
    const previous = state.prior?.shares
    el('.hint strong').textContent = message || (previous ? '沿着虚线，调整这一刀' : '划过' + subject() + '，试着平分它')
    el('.hint p').textContent = previous
      ? '上一刀　' + previous.map(percent).join('  /  ')
      : state.kind==='grain' && !fromIsland ? (atEnd() ? '按住拖动，松手落刀' : '试着找到沙粒里的晶格')
      : state.kind==='grain' ? mineral ? '刚才岩层里的那一点光' : '刚才海滩上的那一点光'
      : current().origin ?? '按住拖动，松手落刀'
  }
  function theme(i:number) {
    const {chapter,stage}=sequence[i]
    root.classList.toggle('space',chapter.space)
    root.classList.toggle('grain',stage.id==='galaxy' || stage.id==='grain')
    root.classList.toggle('planet',stage.id==='planet')
    root.classList.toggle('micro',stage.id==='quartz'||stage.id==='atom')
    root.classList.toggle('atom',stage.id==='atom')
  }
  function scene() {
    theme(index)
    root.dataset.stage=state.kind
    el('h1').textContent=current().title
    canvas.setAttribute('aria-label', '划过' + subject() + '，试着平分它')
    el('.retry').textContent=current().retry ?? '重新切割'
    el('.next').innerHTML=atEnd() ? '回到'+home : spark + '继续'
    if (sea.dataset.scene !== subject()) backdrop()
    sea.dataset.scene = subject()
    hint()
  }
  const pair = () => state.last?.splits[0].pair ?? state.pieces
  const repeated = () => state.pieces.length>2
  const total = () => '已切成 ' + state.pieces.length + ' 块'
  function title() {
    if (state.journey) return
    let text = current().size
    if (state.first) text = atEnd() ? '划过碎块，继续切' : '轻点放大，划过再切'
    el('.size').textContent = text
  }
  function reveal(show: boolean) {
    clearTimeout(hideLabels)
    el('.hint').hidden = show
    el('.score').hidden = !show
    const results = el('.results')
    results.hidden = true
    highlight()
    root.classList.toggle('revealed', show)
    root.dataset.pieces = String(state.pieces.length)
    if (!show || !state.first || !state.last) return
    title()
    const remaining = labelsUntil - performance.now()
    const again = repeated()
    if (again && (state.last.splits.length>1 || remaining<=0)) {
      el('.score p').textContent = total()
      return
    }
    const cut = state.last.splits[0].cut
    // On a small chip a label would cover its neighbours and steal taps.
    const compact = again && pair().some(p=>p.area*scale()**2 < 3300)
    results.hidden = compact
    results.classList.toggle('brief',again)
    if (again) hideLabels = window.setTimeout(()=>{
      if (results.contains(document.activeElement)) canvas.focus({preventScroll:true})
      results.hidden = true
      el('.score p').textContent = total()
    },remaining)
    const delta = Math.abs(cut.shares[0] - 500)
    const change = state.prior && Math.abs(state.prior.shares[0] - 500) - delta
    let message = delta ? '距平分差 ' + (delta / 10).toFixed(1) + ' 个百分点' : '正好平分！'
    if (again) message = !delta ? '这一块正好平分！' : compact ? '刚切的这块　' + cut.shares.map(percent).join('  /  ') : total()
    else if (delta && change === 0) message = '和上一刀一样接近平分'
    else if (delta && change) message = '偏差比上一刀' + (change > 0 ? '小' : '大') + '了 ' + (Math.abs(change) / 10).toFixed(1) + ' 个百分点'
    el('.score p').textContent = message
    shares.forEach((item, i) => {
      const value = percent(cut.shares[i])
      item.textContent = value
      item.disabled = atEnd()
      item.setAttribute('aria-label', atEnd() ? value : '放大占 ' + value + ' 的碎块')
    })
    positionResults()
  }
  function positionResults() {
    if (!state.last || el('.results').hidden) return
    const w = Math.max(...shares.map(o => o.offsetWidth)) / 2 + 3
    const h = shares[0].offsetHeight / 2 + 3
    const [a,b] = pair()
    const cut = state.last.splits[0].cut
    const from = view.project(state.last.line.from)
    const center=(p:Piece)=>view.project(pose(p).project(p.center))
    const centers: [Point,Point] = [center(a),center(b)]
    const unit=field.getBoundingClientRect().width/400
    const positions = labels({from,normal:cut.normal,centers},0,w/unit,h/unit)
    shares.forEach((item,i) => place(item,positions[i]))
  }
  function highlight(piece?: Piece) {
    canvas.style.cursor = piece ? 'pointer' : ''
    shares.forEach((item,i) => item.classList.toggle('aimed',!!piece && piece === pair()[i]))
  }
  // A single, interruptible hint. Never advance or occupy the input animation.
  let cueTimer = 0, cueFrame = 0
  let hinted: {piece:Piece,point:Point} | undefined
  function stopCue() {
    clearTimeout(cueTimer)
    cancelAnimationFrame(cueFrame)
    cueTimer = cueFrame = 0
    state.cue = undefined
  }
  function scheduleCue() {
    stopCue()
    if (state.kind==='island' || atEnd() || motion.matches) return
    cueTimer=window.setTimeout(()=>{
      cueTimer=0
      if (pointer!==null || state.preview || busy() || state.focus) return
      const piece=state.pieces.reduce((a,b)=>a.area>=b.area ? a : b)
      const box=canvas.getBoundingClientRect()
      const avoid=shares.filter(s=>s.offsetWidth).map(s=>{
        const r=s.getBoundingClientRect()
        return [(r.left+r.width/2-box.left)/scale()-200,(r.top+r.height/2-box.top)/scale()-200] as Point
      })
      const {point}=current().locate!(piece,undefined,avoid)
      hinted={piece,point}
      const start=performance.now()
      function pulse(now:number) {
        const t=Math.max(0,(now-start)/1750)
        if (t>=1) stopCue()
        else {
          state.cue={piece,point,t}
          cueFrame=requestAnimationFrame(pulse)
        }
        paint()
      }
      cueFrame=requestAnimationFrame(pulse)
    },repeated() ? 1550 : 630)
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
  function clearLine(redraw=true) {
    if (pointer !== null && root.hasPointerCapture(pointer)) root.releasePointerCapture(pointer)
    pointer = null
    down = selection = state.preview = undefined
    atShare = false
    angle = offset = 0
    root.classList.remove('aiming')
    state.focus = undefined
    if (!redraw) return
    if (state.first) reveal(true)
    else { title(); hint() }
    paint()
  }
  function reset(step=0, fromRock=false) {
    stopCue()
    hinted=undefined
    fromIsland=state.kind==='island' && !!state.journey
    mineral = fromRock
    sound.stop()
    cutting = false
    lastRelease = -Infinity
    cancelAnimationFrame(animation)
    animation = 0
    index=step
    state.kind=current().id
    state.journey = state.first = state.last = state.prior = undefined
    state.open = state.progress = 1
    state.lift = state.flash = 0
    state.pieces = [whole(outline())]
    root.classList.remove('diving')
    reveal(false)
    view.reset()
    scene()
    clearLine()
  }
  function retry() {
    finishCut()
    if (!state.first || busy() || pointer !== null) return
    view.stop()
    stopCue()
    if (state.preview || state.focus) clearLine(false)
    reveal(false)
    hinted=undefined
    state.prior = state.first
    lastRelease = -Infinity
    hint()
    animate(motion.matches ? 1 : 285,t => {
      state.open = (1-t)**2
    },() => {
      state.first = state.last = undefined
      state.open = state.progress = 1
      state.pieces = [whole(outline())]
      root.dataset.pieces = '1'
      clearLine()
      canvas.focus({preventScroll:true})
    })
  }
  function next(piece?: Piece, aim?: Point) {
    finishCut()
    if (!state.first || busy() || pointer !== null) return
    view.stop()
    if (atEnd()) { reset(); return }
    const chosen = piece ?? state.pieces.reduce((a,b) => a.area>=b.area ? a : b)
    const follow = hinted?.piece===chosen && (!aim ||
      distance(aim,pose(chosen).project(hinted.point,height(hinted.point)))<22)
    const source = follow && hinted ? {point:hinted.point,mineral:false} : current().locate!(chosen,aim)
    stopCue()
    const reduced = motion.matches
    const journey = { piece:chosen, ...source, height:state.kind!=='island' || source.mineral ? height(source.point) : 1.6, t:0, reduced }
    state.journey = journey
    state.preview = undefined
    root.classList.remove('aiming')
    root.classList.add('diving')
    reveal(false)
    paint()
    animate(reduced ? 850 : state.kind==='galaxy' ? 3400 : 2850,t => {
      journey.t = t
      if(!reduced)view.travel(t)
      theme(t>.6 ? index+1 : index)
    },() => {
      reset(index+1,source.mineral)
      canvas.focus({preventScroll:true})
    })
  }
  function preview(line: Line) {
    if (state.cue || cueTimer) stopCue()
    const plan = stroke(state.pieces,pointer===null ? line : view.span(line),Math.min(7,5/scale()),selection)
    const valid = !!plan.splits.length
    if (state.first) {
      root.classList.add('aiming')
      el('.size').textContent = plan.splits.length>1 ? '松手，切开 ' + plan.splits.length + ' 块'
        : valid ? '松手切开这一块' : plan.tooSmall ? '留大一点，再切' : '划过想切的那一块'
      highlight()
    } else if (!state.preview || !!state.preview.splits.length!==valid) {
      hint(valid ? '松手落刀' : '让线穿过整个' + subject())
    }
    state.preview = plan
    paint()
  }
  // A new stroke can settle the previous opening immediately. Do not block
  // input on its animation, but keep retry and travel mutually exclusive.
  function finishCut() {
    if (!cutting) return
    cutting = false
    if (animation) {
      cancelAnimationFrame(animation)
      animation = 0
      state.progress = 1
      state.lift = state.flash = 0
      paint()
    }
    reveal(true)
    scheduleCue()
  }
  function release() {
    const plan = state.preview
    if (!plan?.splits.length) {
      clearLine()
      if (!state.first) hint('从一边划到另一边，再试一次')
      else if (plan?.tooSmall) el('.score p').textContent = '这一刀太靠边了，试试大一点的块'
      return
    }
    clearLine(false)
    const now = performance.now()
    const again = !!state.first
    const rapid = now-lastRelease<590
    lastRelease = now
    labelsUntil = rapid ? 0 : now + 1800
    const cutArea = plan.splits.reduce((sum,s)=>sum+s.parent.area,0)
    const size = Math.sqrt(cutArea/state.pieces.reduce((sum,p)=>sum+p.area,0))
    sound.play(state.kind,size,plan.splits.length,plan.splits.some(s=>s.cut.shares[0]===500))
    if (!sound.enabled && audio.getAttribute('aria-pressed')==='true') soundState()
    hinted=undefined
    state.pieces = separate(state.pieces,plan)
    state.last = plan
    state.first ??= plan.splits[0].cut
    clearTimeout(hideLabels)
    root.dataset.pieces = String(state.pieces.length)
    el('.results').hidden = el('.hint').hidden = true
    if (again) el('.score p').textContent = total()
    title()
    cutting = true
    state.progress = 0
    animate(motion.matches ? 1 : again ? rapid ? 185 : 295 : 440,t => {
      state.progress = 1-(1-t)**3
      state.lift = motion.matches || t===1 ? 0 : Math.sin(Math.PI*t)
      state.flash = motion.matches ? 0 : Math.max(0,1-t*1.1)
    },finishCut)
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
    if (pointer!==null || e.button!==0 || !e.isPrimary || (e.target as Element).closest('button:not(.share)')) return
    finishCut()
    if (busy()) return
    view.stop()
    if (state.focus || state.preview) clearLine()
    down = point(e)
    atShare = !!shareAt(e.target)
    if (state.first) selection = shareAt(e.target) ?? pick(state.pieces,down)
    pointer = e.pointerId
    root.setPointerCapture(pointer)
    if (!state.first) preview({from:down,to:down})
  },options)
  function drag(to: Point) {
    if (!down) return
    if (!state.first || state.preview || distance(down,to)*scale()>8) preview({from:down,to})
  }
  root.addEventListener('pointermove', e => {
    if (!busy() && state.first && !atEnd() && e.pointerType==='mouse' && pointer===null) {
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
    if (tap && piece && !atEnd()) next(piece,aim)
  },options)
  for (const type of ['lostpointercapture', 'pointercancel'] as const) {
    root.addEventListener(type, e => { if (e.pointerId === pointer) clearLine() }, options)
  }
  window.addEventListener('blur', () => { if (pointer !== null) clearLine() }, options)
  canvas.addEventListener('keydown', e => {
    if (pointer !== null) return
    view.stop()
    if (e.key.startsWith('Arrow') || /^[1-9]$/.test(e.key) || e.key==='[' || e.key===']') finishCut()
    if (busy()) return
    if (state.first && !atEnd() && /^[1-9]$/.test(e.key)) {
      const piece = state.pieces[Number(e.key)-1]
      if (piece) next(piece)
      return
    }
    if (state.first && !atEnd() && (e.key==='[' || e.key===']')) {
      stopCue()
      const index = state.focus ? state.pieces.indexOf(state.focus) : e.key==='[' ? 0 : -1
      clearLine(false)
      state.focus = state.pieces[(index + (e.key==='[' ? -1 : 1) + state.pieces.length)%state.pieces.length]
      root.classList.add('aiming')
      el('.size').textContent = '按回车放大选中块'
      paint()
      return
    }
    if (e.key==='Enter' && state.focus) { next(state.focus); return }
    if (e.key === 'Escape') { clearLine(); return }
    if (e.key === 'Enter' && state.preview) { release(); return }
    if (!e.key.startsWith('Arrow')) return
    state.focus = undefined
    e.preventDefault()
    const sign = e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 1
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') angle += sign * Math.PI / 60
    else offset = Math.min(180, Math.max(-180, offset + sign * 2))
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
    if (!e.detail && !atEnd()) next(pair()[i])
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
    if (sea.width !== Math.floor(sea.clientWidth * 1.5) || sea.height !== Math.floor(sea.clientHeight * 1.5)) backdrop()
    positionResults()
    paint()
  })
  observer.observe(root)
  observer.observe(field)
  const start=new URLSearchParams(location.search).get('start')
  reset(Math.max(0,sequence.findIndex(({stage})=>stage.id===start)))
  return () => {
    stopCue()
    cancelAnimationFrame(animation)
    clearTimeout(hideLabels)
    sound.dispose()
    listeners.abort()
    observer.disconnect()
    root.replaceChildren()
  }
}
