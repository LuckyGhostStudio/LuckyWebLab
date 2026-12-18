import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, ArrowDown, RotateCcw, Play, Pause, Volume2, VolumeX, Waves } from 'lucide-react'
import { Round, stages, shopAfter, type Phase } from './game'
import { Shop, type Stop } from './Shop'
import type { Loadout } from './supplies'
import { paint } from './art'
import { Sound } from './sound'
import './low-tide.css'

function best(index: number, earnings?: number) {
  const key = 'lucky.tide.earnings.' + index
  try {
    const old = Number(localStorage.getItem(key))
    if (earnings && earnings > old) {
      localStorage.setItem(key, String(earnings))
      return earnings
    }
    return old
  } catch { return earnings ?? 0 }
}

function snapshot(r: Round) {
  return {
    level: r.index, score: r.score, phase: r.phase, paused: r.paused, shots: r.throws,
    seconds: Math.ceil(r.remaining), landed: r.landed,
    powder: r.powder, canBlast: r.canBlast, met: r.qualified,
    earned: r.score - r.loadout.cash,
  }
}

function hint(phase: Phase, shots: number, seconds: number) {
  if (!shots) return '看准方向再出钩，第一钩开始计时。'
  if (!seconds && phase !== 'won' && phase !== 'lost') return '最后一钩，收回来也算分！'
  if (phase === 'out' || phase === 'grip') return '钩子会抓住最先碰到的东西。'
  if (phase === 'reel' || phase === 'reset') return '东西越重，收线越慢。'
  return '瞄准金块，小心挡路的石头。'
}

export default function LowTide({ inStudio = false }: { inStudio?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [audio] = useState(() => new Sound())
  const [initial] = useState(() => new Round(0, cue => audio.play(cue)))
  const round = useRef(initial)
  const [state, setState] = useState(() => snapshot(round.current))
  const [muted, setMuted] = useState(false)
  const [record, setRecord] = useState(0)
  const [stop, setStop] = useState<Stop | null>(null)
  const previous = useRef<Stop | null>(null)
  const lastFrame = useRef(0)
  const current = stages[state.level]
  const won = state.phase === 'won'
  const finished = won || state.phase === 'lost'
  const final = state.level === stages.length - 1

  function sync() {
    setState(snapshot(round.current))
  }
  function start(index: number, loadout?: Loadout) {
    setStop(null)
    if (index === 0) previous.current = null
    round.current = new Round(index, cue => audio.play(cue), loadout)
    lastFrame.current = 0
    setRecord(best(index))
    sync()
    canvas.current?.focus({ preventScroll: true })
  }
  function retry() {
    start(round.current.index, round.current.loadout)
  }
  function advance() {
    const r = round.current
    if (r.phase === 'lost') retry()
    else if (r.index === stages.length - 1) start(0)
    else setStop({ index: r.index + 1, shop: shopAfter(r.index, r.score, r.powder) })
  }
  function blast() {
    round.current.detonate()
    sync()
    canvas.current?.focus({ preventScroll: true })
  }
  function togglePause() {
    const r = round.current
    if (r.done) return
    r.paused = !r.paused
    lastFrame.current = 0
    sync()
    if (!r.paused) canvas.current?.focus({ preventScroll: true })
  }
  function fire() {
    const r = round.current
    if (r.paused || r.phase !== 'aim') return
    audio.unlock()
    // Lock the last painted direction before the next animation frame.
    r.fire()
    sync()
    canvas.current?.focus({ preventScroll: true })
  }

  useEffect(() => {
    const node = canvas.current!
    const ctx = node.getContext('2d', { alpha: false })!
    setRecord(best(0))
    function resize() {
      const w = node.getBoundingClientRect().width
      node.width = Math.round(w * Math.min(devicePixelRatio || 1, 2.5))
      node.height = Math.round(node.width * .75)
      paint(ctx, round.current, w < 600)
    }
    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(node)
    let raf = 0
    function frame(now: number) {
      const r = round.current
      if (!r.paused && !r.done) {
        const before = r.phase
        const time = Math.ceil(r.remaining)
        if (lastFrame.current) r.advance((now - lastFrame.current) / 1000)
        paint(ctx, r, node.clientWidth < 600)
        if (r.done) setRecord(best(r.index, r.score - r.loadout.cash))
        if (before !== r.phase || time !== Math.ceil(r.remaining)) sync()
      }
      lastFrame.current = now
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    function key(e: KeyboardEvent) {
      if (e.metaKey || e.ctrlKey || e.altKey || e.isComposing) return
      const r = round.current
      const target = e.target as HTMLElement
      if (target.closest('.tide-shop')) return
      if (e.code === 'Space' && target.closest('button,a')) return
      if (!['Space', 'ArrowDown', 'ArrowUp', 'Escape', 'KeyP', 'KeyR'].includes(e.code)) return
      e.preventDefault()
      if (e.repeat) return
      if (e.code === 'KeyR') retry()
      else if (e.code === 'ArrowUp') blast()
      else if (e.code === 'Escape' || e.code === 'KeyP') togglePause()
      else if (r.paused) togglePause()
      else if (r.done) advance()
      else fire()
    }
    function hide() {
      const r = round.current
      if (document.hidden && r.throws && !r.paused && !r.done) togglePause()
      lastFrame.current = 0
    }
    document.addEventListener('visibilitychange', hide)
    window.addEventListener('keydown', key)
    return () => {
      audio.close()
      cancelAnimationFrame(raf)
      observer.disconnect()
      document.removeEventListener('visibilitychange', hide)
      window.removeEventListener('keydown', key)
    }
  }, [])

  const unavailable = state.phase !== 'aim' || state.paused
  const status = '余额 ' + state.score + '，目标 ' + current.target + '，剩余 ' + state.seconds + ' 秒'
  const summary = won ? (final ? '八关全过！' : '顺利过关！') : '还差 ' + (current.target - state.score) + ' 元'
  const extras = [round.current.loadout.gear && '快卷轴', round.current.loadout.ore && '选矿册',
    round.current.loadout.glass && '放大镜'].filter(Boolean).join(' · ')
  const feedback = state.paused ? '计时已暂停。' : finished ? summary :
    state.met && state.seconds ? final ? '已达标！继续捞，争取更高收入。' : '已达标！继续捞，钱能留到下关。' :
    state.canBlast && round.current.held?.rock ? '按 ↑ 或点炸药，丢掉这块石头。' :
    state.phase === 'aim' && round.current.miss ? '空钩了，换个时机再试一次。' :
    hint(state.phase, state.shots, state.seconds)
  return <div className="tide">
    <div className="tide-game">
      <div className="tide-top">
        {inStudio && <a href="#/arcade" aria-label="返回童年游戏厅"><ArrowLeft/></a>}
        <h1>退潮以后<Waves aria-hidden="true"/></h1>
        <span className="tide-level">0{state.level + 1} <span>· {current.name}</span></span>
        <div className="tide-actions">
          <button type="button" title={muted ? '打开声音' : '静音'} aria-label={muted ? '打开声音' : '静音'}
            onClick={e => {
              audio.muted = !muted
              setMuted(!muted)
              if (muted) { audio.unlock(); audio.play('clink') }
              e.currentTarget.blur()
            }}>{muted ? <VolumeX/> : <Volume2/>}</button>
          <button type="button" aria-label={state.paused ? '继续' : '暂停'} title="暂停或继续 (P)"
            disabled={finished} onClick={togglePause}>{state.paused ? <Play/> : <Pause/>}</button>
          <button type="button" title="重来 (R)" aria-label="重来" onClick={retry}><RotateCcw/></button>
        </div>
      </div>
      <div className="tide-board">
        <canvas ref={canvas} role="button" aria-label={'出钩，' + status}
          tabIndex={state.paused || finished ? -1 : 0} data-phase={state.phase}
          onPointerDown={e => { if (e.isPrimary && e.button === 0) { e.preventDefault(); fire() } }}
          onClick={e => { if (e.detail === 0) fire() }}
          onKeyDown={e => { if (e.key === 'Enter' && !e.repeat) fire() }}
          onContextMenu={e => e.preventDefault()} />
        {(state.paused || finished) && <div className="tide-shade">
          <section className="tide-ticket" aria-live="polite">
            <span>{current.name}　/　{state.paused ? '已暂停' : won ? '过关' : '时间到'}</span>
            <h2>{state.paused ? '歇一会儿' : summary}</h2>
            <p>余额 <strong>{state.score}</strong>　目标 {current.target}</p>
            <p>本关赚了 {state.earned} 元　{state.paused ? '剩余 ' + state.seconds + ' 秒' :
              '捞回 ' + state.landed + ' 件'}</p>
            <div>
              {state.paused || won ? <>
                <button onClick={retry}>重试本关</button>
                <button className="tide-primary" onClick={state.paused ? togglePause : advance}>
                  {state.paused ? '继续' : final ? '从头再玩' : '去小卖部'} <ArrowRight/>
                </button>
              </> : <>
                {previous.current && <button onClick={() => setStop(previous.current)}>重选道具</button>}
                <button className="tide-primary" onClick={retry}><RotateCcw/>再来一次</button>
              </>}
            </div>
          </section>
        </div>}
      </div>
      <div className="tide-controls">
        <div>
          <p className={state.met ? 'tide-met' : undefined}>{feedback}</p>
          <small>{extras || (record ? '本关最高收入 ' + record + ' 元' : '抓金块，避开石头')}<span> · 点画面或按空格、↓ 出钩</span></small>
        </div>
        {state.powder > 0 && <button className="tide-powder" disabled={!state.canBlast}
          title="炸掉钩上的物品 (↑)" onClick={blast}>炸药 ×{state.powder}</button>}
        <button className="tide-primary" disabled={unavailable}
          onPointerDown={e => { if (e.isPrimary && e.button === 0) { e.preventDefault(); fire() } }}
          onClick={e => { if (e.detail === 0) fire() }}>
          <ArrowDown/>{finished || state.paused || !unavailable ? '出钩' : state.phase === 'out' ? '出钩中' : '收线中'}
        </button>
      </div>
    </div>
    {stop && <Shop {...stop} depart={loadout => {
      previous.current = stop
      start(stop.index, loadout)
    }}/>}
  </div>
}
