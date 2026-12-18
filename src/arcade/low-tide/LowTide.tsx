import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { Round, stages, shopAfter } from './game'
import { Shop, type Stop } from './Shop'
import { Title, Ticket, Help } from './Screens'
import { Digits } from './Digits'
import type { Loadout } from './supplies'
import { paint } from './art'
import { Sound } from './sound'
import controls from './art/controls.webp'
import './low-tide.css'

function snapshot(r: Round) {
  return {
    level: r.index, score: r.score, phase: r.phase, paused: r.paused,
    seconds: Math.ceil(r.remaining), powder: r.powder, canBlast: r.canBlast,
  }
}

function SymbolInk({ box }: { box: string }) {
  return <svg className="tide-symbol" viewBox={box} aria-hidden="true">
    <image href={controls} width="432" height="200"/>
  </svg>
}

export default function LowTide() {
  const root = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [audio] = useState(() => new Sound())
  const [initial] = useState(() => new Round(0, cue => audio.play(cue)))
  const round = useRef(initial)
  const [state, setState] = useState(() => snapshot(initial))
  const [muted, setMuted] = useState(false)
  const [menu, setMenu] = useState<'title' | 'help' | null>('title')
  const [stop, setStop] = useState<Stop | null>(null)
  const previous = useRef<Stop | null>(null)
  const lastFrame = useRef<number | null>(null)
  const current = stages[state.level]
  const result = state.phase === 'won' || state.phase === 'lost' ? state.phase : null
  const ticket = state.paused ? 'pause' : result
  const scene = menu ?? (stop ? 'shop' : ticket ?? 'play')
  const playing = scene === 'play'
  const sound = {
    muted, toggle() {
      audio.muted = !muted
      setMuted(!muted)
      if (muted) { audio.unlock(); audio.play('clink') }
    },
  }

  function sync() {
    setState(snapshot(round.current))
  }
  function start(index: number, loadout?: Loadout) {
    audio.unlock()
    setMenu(null)
    setStop(null)
    if (index === 0) previous.current = null
    round.current = new Round(index, cue => audio.play(cue), loadout)
    lastFrame.current = null
    sync()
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
    lastFrame.current = null
    sync()
  }
  function fire() {
    const r = round.current
    if (r.paused || r.phase !== 'aim') return
    audio.unlock()
    // Lock the last painted direction on contact, not on pointer release.
    r.fire()
    sync()
    canvas.current?.focus({ preventScroll: true })
  }
  function onCast(e: PointerEvent) {
    if (e.isPrimary && e.button === 0) { e.preventDefault(); fire() }
  }

  // Keyboard ownership stays with the focused surface. In particular,
  // the site's navigation and About dialog must retain Space and Escape.
  function key(e: KeyboardEvent<HTMLDivElement>) {
    if (e.metaKey || e.ctrlKey || e.altKey || e.nativeEvent.isComposing) return
    const target = e.target as HTMLElement
    if (stop) return
    if (menu === 'help') {
      if (e.code === 'Escape') setMenu('title')
      return
    }
    if (menu === 'title') {
      if (target.hasAttribute('data-entry') && (e.code === 'Enter' || e.code === 'Space')) {
        e.preventDefault()
        if (!e.repeat) start(0)
      }
      return
    }
    if (ticket && e.code === 'Enter' && target.hasAttribute('data-entry')) {
      if (!e.repeat) {
        if (state.paused) togglePause()
        else advance()
      }
      return
    }
    if (e.code === 'Space' && target.closest('button')) {
      if (e.repeat) e.preventDefault()
      return
    }
    if (!['Space', 'ArrowDown', 'ArrowUp', 'Escape', 'KeyP', 'KeyR'].includes(e.code)) return
    e.preventDefault()
    if (e.repeat) return
    if (e.code === 'KeyR') retry()
    else if (e.code === 'ArrowUp') { if (playing) blast() }
    else if (e.code === 'Escape' || e.code === 'KeyP' || state.paused) togglePause()
    else if (result) advance()
    else fire()
  }

  useLayoutEffect(() => {
    const focused = document.activeElement
    if (scene === 'pause' && focused && focused !== document.body && !root.current?.contains(focused)) return
    const entry = root.current?.querySelector<HTMLElement>('[data-entry]')
    entry?.focus({ preventScroll: true })
  }, [scene])

  useLayoutEffect(() => {
    if (!playing) return
    const node = canvas.current!
    const ctx = node.getContext('2d', { alpha: false })!
    function resize() {
      const { width: w, height: h } = node.getBoundingClientRect()
      const ratio = Math.min(devicePixelRatio || 1, 2.5)
      node.width = Math.round(w * ratio)
      node.height = Math.round(h * ratio)
      paint(ctx, round.current, w < 600)
    }
    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(node)
    let raf = 0
    function frame(now: number) {
      const r = round.current
      if (r.paused || r.done) return
      const before = r.phase
      const time = Math.ceil(r.remaining)
      if (lastFrame.current !== null) r.advance((now - lastFrame.current) / 1000)
      lastFrame.current = now
      paint(ctx, r, node.clientWidth < 600)
      if (before !== r.phase || time !== Math.ceil(r.remaining)) sync()
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    function hide() {
      const r = round.current
      if (document.hidden && r.throws && !r.paused && !r.done) togglePause()
      lastFrame.current = null
    }
    document.addEventListener('visibilitychange', hide)
    return () => {
      cancelAnimationFrame(raf)
      observer.disconnect()
      document.removeEventListener('visibilitychange', hide)
    }
  }, [playing])

  useEffect(() => () => audio.close(), [audio])

  const status = '余额 ' + state.score + '，目标 ' + current.target + '，剩余 ' + state.seconds + ' 秒'
  return <div className="tide-board" ref={root} role="region" aria-label="退潮以后" onKeyDown={key}
    onBlur={e => {
      if (playing && e.relatedTarget instanceof Element && !e.currentTarget.contains(e.relatedTarget)
        && round.current.throws && !round.current.paused) togglePause()
    }}>
    {menu === 'title' ? <Title start={() => start(0)} help={() => setMenu('help')} sound={sound}/>
      : menu === 'help' ? <Help close={() => setMenu('title')}/>
      : stop ? <Shop shop={stop.shop} depart={loadout => {
        previous.current = stop
        start(stop.index, loadout)
      }}/>
      : <>
        <div className="tide-stage" inert={!playing}>
          <canvas ref={canvas} role="button" aria-label={'出钩，' + status}
            tabIndex={0} data-phase={state.phase} data-entry={playing ? '' : undefined}
            onPointerDown={onCast} onClick={e => { if (!e.detail) fire() }}
            onKeyDown={e => { if (e.key === 'Enter' && !e.repeat) fire() }}
            onContextMenu={e => e.preventDefault()}/>
          <div className="tide-balances" aria-hidden="true">
            <SymbolInk box="0 96 90 90"/>
            <div><Digits value={state.score}/><Digits value={current.target}/></div>
          </div>
          <div className="tide-time" aria-hidden="true">
            <Digits value={state.seconds}/><SymbolInk box="110 96 55 54"/>
          </div>
          <button className="tide-pause" aria-label="暂停" onClick={togglePause}><SymbolInk box="175 96 44 50"/></button>
          <div className="tide-controls">
            {state.powder > 0 && <button className="tide-powder" disabled={!state.canBlast} aria-label={'炸药 ×' + state.powder}
              onClick={blast}><SymbolInk box="0 0 96 66"/><span>×</span><Digits value={state.powder}/></button>}
            <button className="tide-cast" disabled={state.phase !== 'aim'} aria-label="出钩" onPointerDown={onCast}
              onClick={e => { if (!e.detail) fire() }}><SymbolInk box="105 0 192 76"/></button>
          </div>
        </div>
        {ticket && <Ticket kind={ticket} score={state.score} final={state.level === stages.length - 1}
          sound={sound} home={() => setMenu('title')} accept={state.paused ? togglePause : advance}
          reselect={result === 'lost' && previous.current ? () => setStop(previous.current) : undefined}/>}
      </>}
  </div>
}
