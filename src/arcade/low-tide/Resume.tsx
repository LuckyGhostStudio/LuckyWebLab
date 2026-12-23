import { useLayoutEffect, useRef } from 'react'
import { texture } from './assets'
import { chapter, dayOf, shore, type Checkpoint, type Day } from './checkpoints'
import { Brush, Paper } from './Paper'
import './resume.css'

export type Choose = (day: Day, action?: 'continue' | 'restart' | 'shop') => void
export type Actions = { choose: Choose; restart: () => void }

function Tape() {
  return <svg className="tide-tape" viewBox="0 0 168 44" aria-hidden="true">
    <path d="M4 3L48 4L95 2L165 3L162 10L166 17L163 24L166 33L163 41L91 40L1 42L5 35L2 28L6 21L2 16L6 9Z" fill="#d97159" stroke="#8b4636" strokeWidth="1.2"/>
    <path d="M10 11L157 10M9 34L157 33" stroke="#ffebc7" strokeWidth="2.5" strokeDasharray="8 6"/>
  </svg>
}

function Gull() {
  return <div className="tide-nap" aria-hidden="true">
    <div>
      <img src={texture('gull').src} alt=""/>
      <svg viewBox="0 0 1774 887"><ellipse cx="1247" cy="346" rx="72" ry="43" fill="#fcf1e6"/>
        <circle cx="1260" cy="345" r="26" fill="#31241e"/></svg>
    </div>
    <svg viewBox="0 0 440 160" fill="none" stroke="#589b9d" strokeWidth="4" strokeLinecap="round">
      <path d="M18 114Q41 119 56 113M51 135Q79 140 103 134M149 148Q174 153 193 149M255 151L285 150M347 132Q367 137 401 129M389 107L427 105"/>
      <path stroke="#43352d" strokeWidth="3.5" d="M367 52L384 49L372 65L390 62M391 21L412 17L399 38L420 34"/>
    </svg>
  </div>
}

export function Resume({ mark, single, choose, restart }: Actions & { mark: Checkpoint; single?: boolean }) {
  const day = dayOf(mark.index)
  const i = shore(mark)
  const shop = mark.place === 'shop' || mark.place === 'read'
  const level = '第' + '一二三四五六七八'[i] + '关' + (shop ? '前' : '')
  const label = shop ? '小卖部' : chapter(day)[i].name
  const buttons = <>
    <button className="tide-go" onClick={() => choose(day)}><Brush>接着玩</Brush></button>
    <div className="tide-restart">
      {mark.place === 'lost' && <button onClick={() => choose(day, 'shop')}>重选道具</button>}
      <button onClick={restart}>从头开始</button>
    </div>
  </>
  if (single) return <div className="tide-memo">
    <Paper/><Tape/><Gull/>
    <div className="tide-which">第一天 · {level}</div>
    <div className="tide-place">{label}</div>
    {buttons}
  </div>
  return <>
    <div className={'tide-marker' + (shop || label.length > 3 ? ' wide' : '')}>
      <svg viewBox="0 0 435 83" preserveAspectRatio="none" aria-hidden="true">
        <path d="M5 6Q30 5 58 6L118 4Q187 7 254 4L330 6L390 4L431 6Q417 29 408 41L429 77L376 76Q330 79 270 77L161 76L114 79Q65 76 5 78L6 48Z" fill="#fff1cd" stroke="#483328" strokeWidth="2.7" strokeLinejoin="round"/>
      </svg>
      <span>{level} · {label}</span>
    </div>
    {buttons}
  </>
}

export function ConfirmRestart({ day, cancel, restart }: { day: Day; cancel: () => void; restart: () => void }) {
  const safe = useRef<HTMLButtonElement>(null)
  const opened = useRef(performance.now())
  useLayoutEffect(() => { safe.current?.focus({ preventScroll: true }) }, [])
  return <div className="tide-confirm" role="dialog" aria-label="从第一关开始？" onKeyDown={e => {
    if (e.repeat) e.preventDefault()
    if (e.key === 'Escape') cancel()
  }}>
    <div className="tide-memo">
      <Paper/><Tape/>
      <div className="tide-question">从第一关开始？</div>
      <div className="tide-hint">{day === 1 ? '第一天' : '第二天'}的进度会被替换。</div>
      <div className="tide-answers">
        <button ref={safe} onClick={cancel}><Brush>取消</Brush></button>
        <button onClick={e => {
          if (e.detail && performance.now() - opened.current < 300) return
          restart()
        }}>从头开始</button>
      </div>
    </div>
  </div>
}
