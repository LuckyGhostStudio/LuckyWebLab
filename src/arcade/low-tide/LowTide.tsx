import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent, type MouseEvent, type PointerEvent } from 'react'
import { Round, stages, shopAfter, trials, dayTwo, dayTwoStart, dayTwoLast, wharfIndex, wreckIndex, type Route } from './game'
import { Calendar } from './Calendar'
import { Shop, type Stop } from './Shop'
import { Title, Ticket, Ending, Help, Loading, Arrival, Mixer } from './Screens'
import { Digits } from './Digits'
import { GiftIcon } from './Parcel'
import { Journal, counter, dayOf, moonKey, readItem, routeKey, type Bookmarks, type Checkpoint, type Day } from './checkpoints'
import { gifts, checkout, type Loadout } from './supplies'
import { paint } from './art'
import { Sound, savedLevels, type Levels } from './sound'
import { sceneMusic } from './music'
import { CastSign, PowderSign, Timber } from './Paper'
import { texture, useArtwork, warmEnding } from './assets'
import './low-tide.css'

function savedMoon() {
  return readItem(moonKey) === 'complete'
}

// Both valid legacy values are written exclusively on day one's ending.
// Missing or malformed storage must not turn a first visit into a replay.
function savedRoute(): Route | null {
  const value = readItem(routeKey)
  return value === 'alternate' || value === 'original' ? value : null
}

function snapshot(r: Round) {
  return {
    level: r.index, stage: r.stage, route: r.route, score: r.score, phase: r.settling ? 'reset' as const : r.phase, paused: r.paused,
    seconds: Math.ceil(r.remaining), gift: r.gift, powder: r.powder, canBlast: r.canBlast,
  }
}

function SymbolInk({ box }: { box: string }) {
  return <svg className="tide-symbol" viewBox={box} aria-hidden="true">
    <image href={texture('controls').src} width="432" height="200"/>
  </svg>
}

// A link-only playtest, also usable in the standalone file. The public studio
// build never reads the switch. Normal navigation clears the fragment option.
function watchTrial(change: () => void) {
  window.addEventListener('hashchange', change)
  return () => window.removeEventListener('hashchange', change)
}
function trialIndex() {
  if (import.meta.env.STUDIO_RELEASE) return undefined
  switch (new URLSearchParams(location.hash.split('?')[1]).get('trial')) {
    case 'wharf': return wharfIndex
    case 'wreck': return wreckIndex
    case 'calendar': return 'calendar' as const
    case 'dusk': return 'dusk' as const
  }
}
export default function LowTide() {
  const index = useSyncExternalStore(watchTrial, trialIndex)
  return <Trip key={index ?? 'main'} preview={typeof index === 'string' ? index : undefined} trialIndex={typeof index === 'number' ? index : undefined}/>
}

function Trip({ trialIndex, preview }: { trialIndex?: number; preview?: 'calendar' | 'dusk' }) {
  const trial = trialIndex === undefined ? undefined : trials[trialIndex]
  const root = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [levels, setLevels] = useState(savedLevels)
  const [audio] = useState(() => new Sound(levels))
  const [mixing, setMixing] = useState(false)
  const returnToSettings = useRef(false)
  const [initial] = useState(() => new Round(0, (cue, detail) => audio.play(cue, detail)))
  const [finished, setFinished] = useState(savedMoon)
  const [nextRoute, setNextRoute] = useState(savedRoute)
  const round = useRef(initial)
  const [state, setState] = useState(() => snapshot(initial))
  const [menu, setMenu] = useState<'title' | 'help' | 'calendar' | null>(preview === 'calendar' ? 'calendar' : preview === 'dusk' ? null : 'title')
  const [stop, setStop] = useState<Stop | null>(() => {
    if (preview !== 'dusk') return null
    const halfway = dayTwoStart + 4
    return { index: halfway, shop: shopAfter(halfway - 1, dayTwo[3].target, 0) }
  })
  const [journal] = useState(() => new Journal(!!preview || !!trial))
  const [marks, setMarks] = useState<Bookmarks>({})
  const point = useRef<Checkpoint | null>(null)
  const [notice, setNotice] = useState('')
  const warned = useRef(false)
  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(''), 3500)
    return () => window.clearTimeout(timer)
  }, [notice])
  const lastFrame = useRef<number | null>(null)
  const current = state.stage
  const result = state.phase === 'won' || state.phase === 'lost' ? state.phase : null
  const moon = state.level === dayTwoLast
  const ending = result === 'won' && (state.level === stages.length - 1 || moon)
  function save(day: Day, next: Checkpoint | null, completed?: Route | 'complete') {
    const issue = journal.write(day, next, completed)
    if (issue === 'stale') {
      setStop(null)
      setArrival(null)
      setMixing(false)
      setMenu('title')
      setNotice('进度已在其他页面更新，请重新进入。')
      return false
    }
    point.current = next
    if (issue === 'memory' && !warned.current) {
      warned.current = true
      setNotice('只能暂存，关闭页面后进度会丢失。')
    }
    return true
  }

  // Called once at the final verdict, even if the last reward is still animating.
  function settle(r: Round) {
    if (trial) return
    const day = dayOf(r.index)
    if (r.phase === 'lost') {
      if (point.current) save(day, { ...point.current, place: 'lost' })
    } else if (r.index === dayTwoLast) {
      if (save(2, null, 'complete')) setFinished(true)
    } else if (r.index === stages.length - 1) {
      const route = r.route === 'original' ? 'alternate' : 'original'
      if (save(1, null, route)) setNextRoute(route)
    } else {
      save(day, { index: r.index + 1, wallet: { cash: r.score, powder: r.powder },
        route: r.route, basket: [], place: 'shop' })
    }
  }
  const ticket = state.paused ? 'pause' : ending ? null : result
  const scene = menu ?? (stop ? 'shop' : ending ? 'ending' : ticket ?? 'play')
  const group = menu === 'calendar' ? (nextRoute || preview ? 'ending' : 'note') : menu ? 'title' : stop ? 'shop'
    : ending ? (moon ? 'moon' : 'ending') : ticket ? 'ticket' : 'play'
  // The first calendar page uses the sunset, even when day two is on top.
  useEffect(() => {
    if (stop?.index === stages.length - 1 || stop?.index === dayTwoLast) warmEnding()
  }, [stop])
  const { ready, failed, retry: reload } = useArtwork(group, !!nextRoute)
  const playing = ready && scene === 'play'
  const [arrival, setArrival] = useState<{ brief: boolean; leaving: boolean } | null>(null)
  const opening = playing && arrival !== null
  const ignoreTapUntil = useRef(0)
  const resumeTap = useRef<{ x: number; y: number; until: number } | null>(null)

  // Start only once the artwork is ready. Both natural and skipped exits
  // keep the scene locked until the last frame of the fade.
  useLayoutEffect(() => {
    if (!playing || !arrival) return
    const ms = arrival.leaving ? (arrival.brief ? 250 : 300) : (arrival.brief ? 950 : 2150)
    const timer = window.setTimeout(() => {
      setArrival(arrival.leaving ? null : { ...arrival, leaving: true })
    }, ms)
    return () => window.clearTimeout(timer)
  }, [playing, arrival])

  function skipArrival() {
    if (arrival && !arrival.leaving) setArrival({ ...arrival, leaving: true })
    canvas.current?.focus({ preventScroll: true })
  }

  function adjust(next: Levels) {
    audio.configure(next)
    setLevels(next)
  }
  const sound = {
    muted: levels.muted, settings: () => setMixing(true),
    toggle() {
      adjust({ ...levels, muted: !levels.muted })
      if (levels.muted) audio.play('wood')
    },
  }

  function sync() {
    setState(snapshot(round.current))
  }
  function start(index: number, loadout?: Loadout, brief = false, route = round.current.route) {
    audio.unlock()
    audio.play('wood')
    ignoreTapUntil.current = 0
    resumeTap.current = null
    setArrival({ brief, leaving: false })
    setMenu(null)
    setStop(null)
    if (index === 0 || index === dayTwoStart) point.current = null
    round.current = new Round(index, (cue, detail) => audio.play(cue, detail), loadout, undefined, route)
    lastFrame.current = null
    sync()
  }
  function openCalendar(entries: Bookmarks) {
    audio.play('paper')
    setMarks(entries)
    setMenu('calendar')
  }

  function choose(day: Day, action: 'continue' | 'restart' | 'shop' = 'continue') {
    if (day === 2 && !nextRoute && !preview) return
    const mark = marks[day]
    if (menu === 'calendar' && mark) {
      const place = action === 'shop' ? 'shop' : mark.place
      if (action === 'restart') {
        if (!save(day, null)) return
      } else {
        const shop = counter(mark)
        if (place === 'shop' || place === 'read') {
          const read = place === 'read' ? mark.basket : undefined
          if (!save(day, { ...mark, place, basket: read ?? [] })) return
          setMenu(null)
          setStop({ index: mark.index, shop, read })
        } else {
          if (!save(day, { ...mark, place: 'play' })) return
          start(mark.index, checkout(shop, mark.basket)!, false, mark.route)
        }
        return
      }
    }
    if (day === 1) start(0, undefined, false, nextRoute ?? 'original')
    else start(dayTwoStart, undefined, false, 'original')
  }
  function depart() {
    if (trialIndex !== undefined) return start(trialIndex, { cash: 0, powder: 1 })
    const route = preview ? nextRoute : savedRoute()
    if (!preview) {
      setNextRoute(route)
      setFinished(savedMoon())
    }
    const entries = journal.open(route)
    if (route || preview || entries[1]) openCalendar(entries)
    else start(0, undefined, false, 'original')
  }
  function retry() {
    const p = point.current
    if (p?.place === 'lost' && !save(dayOf(p.index), { ...p, place: 'play' })) return
    start(round.current.index, round.current.loadout, true)
  }
  function reselect() {
    const p = point.current!
    if (!save(dayOf(p.index), { ...p, basket: [], place: 'shop' })) return
    setStop({ index: p.index, shop: counter(p) })
  }
  function advance() {
    const r = round.current
    if (trial || r.phase === 'lost') retry()
    else if (ending) {
      const entries = journal.open(nextRoute)
      if (moon || entries[2]) openCalendar(entries)
      else choose(2)
    } else setStop({ index: r.index + 1, shop: shopAfter(r.index, r.score, r.powder) })
  }
  function blast() {
    if (opening) return
    round.current.detonate()
    sync()
    canvas.current?.focus({ preventScroll: true })
  }
  function togglePause() {
    const r = round.current
    if (r.done) return
    if (!r.paused) audio.play('paper')
    setArrival(null)
    r.paused = !r.paused
    lastFrame.current = null
    sync()
  }
  function resume(e: MouseEvent<HTMLButtonElement>) {
    // The Continue ticket disappears under the pointer, exposing the canvas.
    if (e.detail) resumeTap.current = { x: e.clientX, y: e.clientY, until: performance.now() + 250 }
    togglePause()
  }
  function fire() {
    const r = round.current
    if (!playing || r.paused || r.phase !== 'aim') return
    if (opening) return skipArrival()
    audio.unlock()
    // Lock the last painted direction on contact, not on pointer release.
    r.fire()
    sync()
    canvas.current?.focus({ preventScroll: true })
  }
  function onCast(e: PointerEvent) {
    if (!e.isPrimary || e.button !== 0) return
    e.preventDefault()
    // Ignore a second tap in place, but allow an immediate aim elsewhere.
    const tap = resumeTap.current
    if (tap && e.currentTarget === canvas.current && performance.now() < tap.until
      && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) <= 24) return
    // A double tap straddling the natural exit must not launch the hook.
    if (opening) ignoreTapUntil.current = performance.now() + 250
    else if (performance.now() < ignoreTapUntil.current) return
    fire()
  }

  // Keyboard ownership stays with the focused surface. In particular,
  // the site's navigation and About dialog must retain Space and Escape.
  function key(e: KeyboardEvent<HTMLDivElement>) {
    if (e.metaKey || e.ctrlKey || e.altKey || e.nativeEvent.isComposing) return
    const target = e.target as HTMLElement
    if (!ready || stop || mixing || (!menu && round.current.settling)) return
    if (menu === 'calendar') return
    if (menu === 'help') {
      if (e.code === 'Escape') setMenu('title')
      return
    }
    if (menu === 'title') {
      if (target.hasAttribute('data-entry') && (e.code === 'Enter' || e.code === 'Space')) {
        e.preventDefault()
        if (!e.repeat) depart()
      }
      return
    }
    if (result === 'won' && e.code === 'KeyR') return
    if (ending && e.code === 'Escape') {
      e.preventDefault()
      setMenu('title')
      return
    }
    if ((ticket || ending) && e.code === 'Enter' && target.hasAttribute('data-entry')) {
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

  useEffect(() => {
    // A click through from the arcade can already have activated audio.
    if (navigator.userActivation?.isActive) audio.unlock()
    const update = () => audio.update()
    document.addEventListener('visibilitychange', update)
    return () => {
      document.removeEventListener('visibilitychange', update)
      audio.close()
    }
  }, [audio])
  const { part, ratio } = sceneMusic(scene === 'calendar' ? 'title' : scene, state.level, state.seconds)
  // A slow pin-sheet download must not stop an already playing song.
  const music = ready || scene === 'pause' ? part : undefined
  useEffect(() => { audio.mix(music, ratio) }, [audio, music, ratio])

  useLayoutEffect(() => {
    const focused = document.activeElement
    if (focused && focused !== document.body && focused.tagName !== 'MAIN'
      && !root.current?.contains(focused)) return
    if (mixing) {
      returnToSettings.current = true
      root.current?.querySelector<HTMLInputElement>('.tide-mixer input')?.focus({ preventScroll: true })
      return
    }
    const entry = root.current?.querySelector<HTMLElement>(returnToSettings.current ? '.tide-settings' : '[data-entry]')
    returnToSettings.current = false
    entry?.focus({ preventScroll: true })
  }, [scene, ready, failed, mixing])

  useLayoutEffect(() => {
    if (!playing) return
    const node = canvas.current!
    const ctx = node.getContext('2d', { alpha: false })!
    // Measure the drawing surface before any rotation of its host.
    const observer = new ResizeObserver(([entry]) => {
      const { width: w, height: h } = entry.contentRect
      const ratio = Math.min(devicePixelRatio || 1, 2.5)
      node.width = Math.round(w * ratio)
      node.height = Math.round(h * ratio)
      paint(ctx, round.current, w < 600)
    })
    observer.observe(node)
    // Keep one still frame (including moving cargo) and support rotation.
    // On exit the first live frame establishes a new time origin.
    if (opening) return () => observer.disconnect()
    let raf = 0
    function frame(now: number) {
      const r = round.current
      if (r.paused || (r.done && !r.settling)) return
      const before = r.phase, landed = r.landed, gift = r.gift
      const time = Math.ceil(r.remaining)
      const delta = lastFrame.current === null ? 0 : (now - lastFrame.current) / 1000
      const displayTime = r.time + delta
      r.advance(delta)
      if (before !== 'won' && before !== 'lost' && r.done) settle(r)
      if (r.settling) r.time = Math.max(r.time, displayTime)
      lastFrame.current = now
      paint(ctx, r, node.clientWidth < 600)
      if (gift !== r.gift || before !== r.phase || landed !== r.landed || time !== Math.ceil(r.remaining) || (r.done && !r.settling)) sync()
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
  }, [playing, opening])

  const status = '余额 ' + state.score + '，目标 ' + current.target + '，剩余 ' + state.seconds + ' 秒'
  return <div className="tide-board" ref={root} role="region" aria-label="退潮以后" onKeyDown={key}
    onPointerDownCapture={() => audio.unlock()} onKeyDownCapture={() => audio.unlock()}
    onBlur={e => {
      if (playing && e.relatedTarget instanceof Element && !e.currentTarget.contains(e.relatedTarget)
        && round.current.throws && !round.current.paused) togglePause()
    }}>
    <div inert={mixing}>
      {!ready && <Loading failed={failed} retry={reload}/>}
      {(!ready && group !== 'ticket') ? null
        : menu === 'calendar' ? <Calendar marks={marks} single={!nextRoute && !preview} finished={finished} sound={sound} choose={choose} home={() => setMenu('title')} turn={() => audio.play('paper')}/>
        : menu === 'title' ? <Title trial={trial?.name} start={depart} help={() => { audio.play('paper'); setMenu('help') }} sound={sound}/>
        : menu === 'help' ? <Help trial={trial?.trialHelp} close={() => setMenu('title')}/>
        : stop ? <Shop shop={stop.shop} read={stop.read} pay={(basket, loadout, reveal) => {
          return save(dayOf(stop.index), { index: stop.index, route: point.current?.route ?? round.current.route,
            wallet: stop.shop.wallet, opened: loadout.gift ?? stop.shop.opened, basket, place: reveal ? 'read' : 'play' })
        }} unpack={() => audio.play('unpack')} sound={sound} pick={adding => audio.play(adding ? 'pick' : 'put')} depart={loadout => {
          const p = point.current
          if (p?.place === 'read' && !save(dayOf(p.index), { ...p, place: 'play' })) return
          start(stop.index, loadout, false, p?.route)
        }}/>
        : ending ? <Ending moon={moon} score={state.score} again={() => choose(moon ? 2 : 1)} proceed={advance} home={() => setMenu('title')}/>
        : <>
          <div className="tide-stage" inert={!playing}>
            <canvas ref={canvas} role="button" aria-label={(opening ? current.name + '，跳过开场，' : '出钩，') + status}
              tabIndex={0} data-phase={opening ? 'arrival' : state.phase} data-entry={playing ? '' : undefined}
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
            {opening && <div className={'tide-intro' + (arrival.brief ? ' brief' : '') + (arrival.leaving ? ' leaving' : '')}
              onPointerDown={onCast} onContextMenu={e => e.preventDefault()}>
              <Arrival index={trial ? undefined : state.level >= dayTwoStart ? state.level - dayTwoStart : state.level}
                name={current.name} target={current.target}/>
            </div>}
            <div className="tide-controls">
              <Timber rail/>
              {state.powder > 0 && <button className="tide-powder" disabled={!state.canBlast} aria-label={'炸药 ×' + state.powder}
                onClick={blast}><PowderSign/><svg className="tide-times" aria-hidden="true" viewBox="0 0 28 32">
                  <path d="M4 7Q10 14 24 25M23 6Q12 15 5 25" stroke="currentColor" strokeWidth="3.2" fill="none" strokeLinecap="round"/>
                </svg><Digits value={state.powder}/></button>}
              {state.gift && <span className="tide-gift" role="img" aria-label={gifts[state.gift].name + ' ×1，' + gifts[state.gift].detail}>
                <GiftIcon gift={state.gift}/><span aria-hidden="true">×</span><Digits value={1}/>
              </span>}
              <button className="tide-cast" disabled={opening || state.phase !== 'aim' || !state.seconds} aria-label="出钩" onPointerDown={onCast}
                onClick={e => { if (!e.detail) fire() }}><CastSign/></button>
            </div>
          </div>
          {ready && ticket && <Ticket trial={!!trial} kind={ticket} score={state.score}
            sound={sound} home={() => setMenu('title')} accept={state.paused ? resume : advance}
            reselect={result === 'lost' && point.current ? reselect : undefined}/>}
        </>}
    </div>
    {notice && <div className="tide-notice" role="status">{notice}</div>}
    {mixing && <Mixer levels={levels} change={adjust}
      preview={key => key === 'music' ? audio.previewMusic() : audio.play('clink')}
      close={() => { audio.endPreview(); setMixing(false) }}/>}
  </div>
}
