import { createRoot } from 'react-dom/client'
import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, Music2, Square } from 'lucide-react'
import { Brush } from '../../../../src/arcade/low-tide/Paper'
import { Digits } from '../../../../src/arcade/low-tide/Digits'
import V7 from '../../../../offline/LowTide.html?raw'
import { coda } from './coda'
import A from './A.png'
import B from './B.png'
import C from './C.png'
import './ending.css'

const choices = [
  { name: '当场抓包', art: A, alt: '海鸥站在金块上叼着宝石，女孩托腮斜看它。' },
  { name: '收工合影', art: B, alt: '海鸥停在帽顶上，宝石垂在帽檐旁。女孩抬眼看它。' },
  { name: '一起看海', art: C, alt: '女孩在栈桥上晃着脚，海鸥陪她望着落日，嘴里还叼着宝石。' },
]
type Destination = 'title' | 'play'

function Music() {
  const [playing, setPlaying] = useState(false)
  const current = useRef<{ ctx: AudioContext; bus: GainNode } | null>(null)
  function stop() {
    const active = current.current
    if (!active) return
    current.current = null
    setPlaying(false)
    active.bus.gain.setTargetAtTime(0, active.ctx.currentTime, .01)
    setTimeout(() => void active.ctx.close(), 70)
  }
  function listen() {
    if (current.current) return stop()
    const ctx = new AudioContext()
    const { bus, sea } = coda(ctx)
    current.current = { ctx, bus }
    sea.onended = () => { if (current.current?.ctx === ctx) stop() }
    setPlaying(true)
    void ctx.resume()
  }
  useEffect(() => {
    const hide = () => { if (document.hidden) stop() }
    document.addEventListener('visibilitychange', hide)
    window.addEventListener('pagehide', stop)
    return () => {
      document.removeEventListener('visibilitychange', hide)
      window.removeEventListener('pagehide', stop)
      stop()
    }
  }, [])
  return <button className="listen" onClick={listen} aria-pressed={playing}>
    {playing ? <Square size={15} fill="currentColor"/> : <Music2 size={18}/>}
    {playing ? '停止试听' : '试听尾声'}
  </button>
}

function End({ choice, go }: { choice: number; go: (to: Destination) => void }) {
  const { name, art, alt } = choices[choice]
  return <section className={'scene ' + 'ABC'[choice]} aria-label={name}>
    <div className="print"><img className="scene-art" src={art} alt={alt}/></div>
    <div className="heading">
      <div className="title">
        <strong>收工啦</strong>
        <span className="seal">八关<br/>全通</span>
        <svg aria-hidden="true" viewBox="0 0 440 42" fill="none">
          <path fill="#e6a331" d="M6 29Q36 15 126 13Q231 3 282 8L306 9L300 12L312 14L303 16Q228 14 121 24L50 30L54 28L4 33Z"/>
          <path d="M314 23C340 23 351 1 353 10Q333 36 375 17C413 -5 370 29 404 23L426 17" stroke="#306869" strokeWidth="4.2" strokeLinecap="round"/>
        </svg>
      </div>
      <div className="sum" aria-label="最终余额 13335 元">余额<Digits value={13335}/></div>
    </div>
    <div className="choices">
      <button className="again" onClick={() => go('play')}><Brush>从头再玩</Brush></button>
      <button className="home" onClick={() => go('title')}>回标题</button>
    </div>
  </section>
}

// Review the two exits without adding a shortcut to the shipped game.
function Game({ to }: { to: Destination }) {
  const frame = useRef<HTMLIFrameElement>(null)
  useEffect(() => {
    const host = frame.current!
    // The embedded page can finish loading before its title art is decoded.
    let observer: MutationObserver
    function ready() {
      const doc = host.contentDocument!
      const launch = doc.querySelector<HTMLButtonElement>('.tide-start')
      if (!launch) {
        observer ??= new MutationObserver(ready)
        observer.observe(doc, { childList: true, subtree: true })
        return
      }
      observer?.disconnect()
      if (to === 'play') launch.click()
      else doc.querySelector<HTMLElement>('.tide-title')?.focus()
    }
    host.addEventListener('load', ready)
    host.srcdoc = V7
    return () => { observer?.disconnect(); host.removeEventListener('load', ready) }
  }, [to])
  return <iframe ref={frame} title="退潮以后 · V7 试玩"/>
}

function Review() {
  const [index, select] = useState(0)
  const [to, go] = useState<Destination | null>(null)
  useEffect(() => {
    if (to) return
    function keys(e: KeyboardEvent) {
      if (e.altKey || e.metaKey || e.ctrlKey) return
      const move = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0
      if (move) {
        const next = (index + move + choices.length) % choices.length
        select(next)
        if (document.activeElement?.closest('nav')) document.querySelectorAll<HTMLButtonElement>('nav button')[next].focus()
      }
      if (e.key === 'Escape') document.querySelector<HTMLButtonElement>('button.listen[aria-pressed=true]')?.click()
    }
    window.addEventListener('keydown', keys)
    return () => window.removeEventListener('keydown', keys)
  }, [index, to])
  return <main>
    <header>
      <h1>退潮以后<span>{to ? '八关试玩' : '通关结尾选稿'}</span></h1>
      {to ? <button className="back" onClick={() => go(null)}><ArrowLeft size={18}/>返回选稿</button> : <Music/>}
    </header>
    <div className="frame">
      {to ? <Game to={to}/> : <End choice={index} go={go}/>}
    </div>
    {!to && <>
      <nav aria-label="选择结尾">
        {choices.map(({ name }, i) => <button key={name} onClick={() => select(i)} aria-pressed={index === i}>
          <b>{'ABC'[i]}</b>{name}
        </button>)}
      </nav>
      <p>金额为示例。画面内的按钮可进入 V7 试玩。</p>
    </>}
  </main>
}

createRoot(document.getElementById('root')!).render(<Review/>)
