import { art } from '../art'
import { useEffect, useState } from 'react'
import { RotateCcw } from 'lucide-react'
import { tone, unlock, useSaved } from '../shared'

const modes = ['专注', '短休息', '长休息']
const durations = [25, 5, 15]
function timer(mode: number) {
  return { mode, end: 0, left: durations[mode] * 60 }
}

export default function Focus() {
  const [state, save] = useSaved('timer', timer(0))
  const [now, update] = useState(Date.now)
  const { mode, end, left } = state
  const remaining = end ? Math.max(0, Math.ceil((end - now) / 1000)) : left
  const display = [Math.floor(remaining / 60), remaining % 60]
    .map((n) => String(n).padStart(2, '0'))
    .join(':')
  useEffect(() => {
    if (!end) return
    const handle = setInterval(() => update(Date.now()), 250)
    return () => clearInterval(handle)
  }, [end])
  useEffect(() => {
    if (end && !remaining) {
      save({ mode, end: 0, left: 0 })
      if (now - end < 4000)
        [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.48, 0.09, 'sine', i * 0.15))
    }
  }, [remaining, end])
  useEffect(() => {
    const title = document.title
    if (end) document.title = display + ' · ' + modes[mode]
    return () => {
      document.title = title
    }
  }, [display, mode, end])
  return (
    <section className="panel">
      <div className="actions">
        {modes.map((m, i) => (
          <button
            key={m}
            className="button compact"
            aria-pressed={mode === i}
            onClick={() => {
              if (i !== mode) save(timer(i))
            }}
          >
            {m}
          </button>
        ))}
      </div>
      <div className="clock">
        <img src={art('focus')} alt="" />
        <strong role="timer">{display}</strong>
      </div>
      <p role="status">
        {!remaining
          ? mode
            ? '休息结束，开始下一轮吧。'
            : '这一轮完成了，站起来走走吧！'
          : end
            ? '计时中，保持本页打开才能听到结束提示。'
            : '选择时长，切换模式会重置计时。'}
      </p>
      <div className="actions">
        <button
          className="button"
          onClick={() => {
            unlock()
            const current = Date.now()
            update(current)
            if (end) save({ mode, end: 0, left: Math.max(0, Math.ceil((end - current) / 1000)) })
            else save({ mode, end: current + (left || durations[mode] * 60) * 1000, left })
          }}
        >
          {end ? '暂停' : left === 0 ? '再来一轮' : left === durations[mode] * 60 ? '开始计时' : '继续'}
        </button>
        <button className="button compact" onClick={() => save(timer(mode))}>
          <RotateCcw />
          重置
        </button>
      </div>
    </section>
  )
}
