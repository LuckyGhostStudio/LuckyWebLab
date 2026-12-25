import { useState } from 'react'
import wordmark from '../brand/web/LuckyWebLab.svg?raw'
import paper from '../brand/web/paper-p6-420.webp?inline'
import './paper.css'

const mark = (svg: string) => 'data:image/svg+xml,' + encodeURIComponent(svg)
const dayLogo = mark(wordmark)
const nightLogo = mark(wordmark.replace('#182747', '#fff5dd'))

export function Wordmark({ dark = false }: { dark?: boolean }) {
  return <img className="paper-logo" src={dark ? nightLogo : dayLogo} width={883} height={124} alt="LuckyWebLab" />
}

export function PaperBox() {
  const [hiding, hide] = useState(false)
  const label = hiding ? '叫纸团出来' : '让纸团躲进纸箱'
  return (
    <button type="button" className="paper-box" data-hiding={hiding}
      onClick={() => hide(!hiding)} aria-label={label} title={label}>
      <svg viewBox="0 0 240 156" aria-hidden="true" fill="none" stroke="#231912" strokeLinejoin="round" strokeLinecap="round">
        <g strokeWidth="3.4">
          <path d="M33 144q17-2 48 0l88 1 29-2m-150 4 70 1m34-1h27" strokeWidth="2.3"/>
          <path fill="#e3a956" d="M48 87 36 55l28-12 13 30 96-3 10-23 32 8-11 34z"/>
          <path fill="#985930" d="m47 84 27-22 131 3-21 28-108 6z"/>
          <path fill="#bc7c3e" d="m178 86 26-20 1 65-26 14z"/>
          <path fill="#e7ad61" d="M46 84q52 2 98 1l36 1-1 59-67-1q-35 1-63-1z"/>
          <path fill="#f9d996" strokeWidth="2.3" d="m97 143-1-22 9 4 8-6 9 6 9-4 1 23z"/>
          <path fill="#c58643" stroke="none" d="m49 89 126 2-15 10-20-3-11 8-14-4-16 6-23-8-12 1-14 11z"/>
          <path fill="#f0b968" d="M47 84 72 65 44 54 9 78l26 22zM179 86l26-21 27 18-34 21z"/>
          <path strokeWidth="1.6" d="m53 105 7-8m-7 15 11-13m-10 19 8-10m122 25 3-6m-4 11 8-13m2 5 5-8M19 76l18-13m168 34 13-9M139 140h17"/>
          <path strokeWidth="2.2" d="m43 82 4 2 3 15m132-8-2 17M28 143l16-1m130 2 13-4"/>
        </g>
      </svg>
      <span className="paper-rim">
        <img src={paper} alt="纸团" width={420} height={261} draggable="false" />
      </span>
      <svg className="paper-sounds" viewBox="0 0 240 156" aria-hidden="true" fill="none" stroke="#231912" strokeLinecap="round">
        <path d="M19 48q0-9 7-16M8 45q0-6 3-10m208 80q5-2 8-9m-3 18q7-3 10-11" strokeWidth="3.8"/>
      </svg>
    </button>
  )
}
